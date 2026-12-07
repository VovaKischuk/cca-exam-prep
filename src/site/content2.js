window.CONTENT = window.CONTENT || [];
window.CONTENT.push(
{ id:"d2", group:"Домени", title:"D2 · Tool Design & MCP Integration", weight:"18%", icon:"②", html:`
<p class="lead">Як проєктувати інструменти, щоб модель правильно їх обирала; як повертати помилки; скільки інструментів давати агенту; як підключати MCP-сервери; як використовувати built-in tools.</p>

<h2 id="d2-1">2.1 Інтерфейси інструментів і описи</h2>
<p>Модель обирає інструмент насамперед за його <b>description</b>. Мінімальні описи → плутанина між схожими інструментами.</p>
<div class="cmp">
<div class="bad"><b>Погано</b><pre><code class="lang-json">{"name": "get_customer",
 "description": "Gets customer"}
{"name": "lookup_order",
 "description": "Gets order info"}</code></pre></div>
<div class="good"><b>Добре</b><pre><code class="lang-json">{"name": "lookup_order",
 "description": "Look up an order by order ID
 (format ORD-12345) or by customer email.
 Returns status, items, shipping, payment.
 Use when the user asks about a specific order,
 delivery, return or charge. Do NOT use to
 verify identity — use get_customer for that.",
 "input_schema": {...}}</code></pre></div>
</div>
<p>Що має бути в доброму описі:</p>
<ul>
<li>що робить і що повертає;</li>
<li>формат вхідних даних (з прикладом), обов'язкові/опційні параметри;</li>
<li><b>коли використовувати і коли НІ</b> (межі з сусідніми інструментами);</li>
<li>edge cases (нема результатів, кілька збігів).</li>
</ul>
<div class="ex"><b>Приклад з іспиту.</b> Агент часто викликає <code>get_customer</code> там, де потрібен <code>lookup_order</code>. Обидва мають короткі описи на одне речення.
<details><summary>Відповідь</summary><p><b>Розширити описи інструментів</b> (формати входу, приклади запитів, межі «коли використовувати / коли ні»). Це найпряміше рішення кореневої причини. Few-shot у system prompt, окремий routing-шар чи об'єднання інструментів — надмірні або не адресують причину.</p></details></div>
<ul>
<li>Якщо два інструменти з <b>перекривними описами</b> (<code>analyze_content</code> vs <code>analyze_document</code>) — перейменуй і розмежуй, або <b>розділи</b> загальний інструмент на вузькі з чіткими контрактами (<code>extract_data_points</code>, <code>summarize_content</code>, <code>verify_claim_against_source</code>). Критерій — однозначність: розділяй семантично різні дії з перекривними описами, а однотипні CRUD-операції одного ресурсу можна об'єднати в один інструмент з параметром <code>action</code>.</li>
<li>Ключові слова в system prompt можуть створювати <b>небажані асоціації</b> з інструментами (напр. часто вжите слово «аналіз» тягне модель до <code>analyze_*</code>). Перевіряй system prompt, коли вибір інструментів «дивний».</li>
</ul>

<h2 id="d2-2">2.2 Структуровані помилки (MCP)</h2>
<p>MCP-інструмент повідомляє про помилку прапорцем <code>isError: true</code> у результаті. Але самого прапорця мало — агенту потрібно знати, <b>що робити далі</b>.</p>
<p class="muted">У власному циклі Messages API помилку інструменту повертають як <code>{"type": "tool_result", "tool_use_id": …, "content": "…", "is_error": true}</code>. У MCP розрізняють <b>protocol errors</b> (невідомий інструмент, невалідний запит → JSON-RPC error) і <b>помилки виконання</b> (збій API, валідація вхідних даних, бізнес-правила → результат з <code>isError: true</code>, щоб модель могла виправитись і повторити).</p>
<pre><code class="lang-json">{
  "isError": true,
  "content": [{"type": "text", "text": "{\\"errorCategory\\": \\"transient\\", \\"isRetryable\\": true, \\"message\\": \\"Orders DB timeout after 5s\\", \\"suggestion\\": \\"Retry once; if fails, inform customer of delay\\"}"}]
}</code></pre>
<table>
<tr><th>Категорія</th><th>Приклад</th><th>Поведінка агента</th></tr>
<tr><td><b>transient</b></td><td>timeout, 503, rate limit</td><td>retry (з backoff)</td></tr>
<tr><td><b>validation</b></td><td>невірний формат ID</td><td>виправити вхід і повторити / уточнити у користувача</td></tr>
<tr><td><b>business</b></td><td>повернення поза 30-денним вікном</td><td>НЕ ретраїти; пояснити клієнту / ескалювати; дати customer-friendly пояснення</td></tr>
<tr><td><b>permission</b></td><td>немає доступу</td><td>НЕ ретраїти; ескалювати</td></tr>
</table>
<div class="key"><b>Access failure ≠ valid empty result.</b> «Пошук не вдався через таймаут» і «пошук успішний, але 0 збігів» — різні речі. Якщо повертати порожній список у обох випадках, агент вирішить, що даних немає, і зробить неправильний висновок. Помилка → <code>isError</code> + категорія; порожній результат → успіх з <code>results: []</code>.</div>
<ul>
<li>Субагент має <b>відновлюватись локально</b> від transient-помилок і передавати координатору лише те, що не вдалося розв'язати — разом із частковими результатами і тим, що вже пробували.</li>
<li>Generic «Operation failed» — анти-патерн: агент не може прийняти рішення.</li>
</ul>

<h2 id="d2-3">2.3 Розподіл інструментів між агентами і tool_choice</h2>
<ul>
<li><b>Забагато інструментів</b> (напр. 18 замість 4–5) погіршує точність вибору: більше схожих варіантів → більше помилок.</li>
<li>Агенти з інструментами <b>поза своєю роллю</b> схильні їх неправильно використовувати (synthesis-агент починає сам шукати в вебі).</li>
<li>Давай кожному субагенту <b>лише інструменти його ролі</b>. Виняток — вузький <b>scoped cross-role tool</b> для частих простих потреб.</li>
</ul>
<div class="ex"><b>Приклад з іспиту.</b> Synthesis-агенту часто треба перевірити прості факти (дата, назва). Зараз він повертає запит координатору, той запускає search-агента — це +2-3 раунди і затримка. 85% перевірок — прості lookups.
<details><summary>Відповідь</summary><p>Дати synthesis-агенту <b>вузький scoped інструмент <code>verify_fact</code></b> для простих перевірок; складні верифікації й далі йдуть через координатора. Не давати йому повний набір web-search інструментів (розмиття ролі) і не батчити все в кінці (запізно).</p></details></div>

<h3><code>tool_choice</code></h3>
<table>
<tr><th>Значення</th><th>Поведінка</th><th>Коли</th></tr>
<tr><td><code>{"type":"auto"}</code></td><td>Модель вирішує: інструмент або текст (default)</td><td>Звичайний агент</td></tr>
<tr><td><code>{"type":"any"}</code></td><td>Модель <b>мусить</b> викликати якийсь інструмент, але сама обирає який</td><td>Гарантувати структурований вивід, коли є кілька схем (тип документа невідомий)</td></tr>
<tr><td><code>{"type":"tool","name":"extract_invoice"}</code></td><td>Мусить викликати <b>саме цей</b> інструмент</td><td>Перший обов'язковий крок (напр. спершу <code>extract_metadata</code>, далі збагачення), або єдина схема extraction</td></tr>
<tr><td><code>{"type":"none"}</code></td><td>Заборонити інструменти</td><td>Фінальна текстова відповідь</td></tr>
</table>
<div class="key"><b>Актуально на кінець 2026:</b> на Opus 5.5, Sonnet 5.5, Fable 5.1/5.2 і Mythos 5.1/5.2 значення <code>any</code> і <code>tool</code> повертають 400 незалежно від thinking — документація радить <code>auto</code> + <code>strict: true</code> на інструменті або <code>output_config.format</code>. На моделях, що підтримують forced tool use, примусовий виклик пропускає thinking, а з ручним <code>thinking: {type:"enabled"}</code> <code>any</code>/<code>tool</code> несумісні. Іспит (exam guide) усе ще вчить forced <code>tool_choice</code> як спосіб гарантувати структурований вивід — на іспиті обирай його, у реальному коді перевір модель.</div>
<p class="muted"> Поле <code>disable_parallel_tool_use: true</code> всередині <code>tool_choice</code> (напр. <code>{"type": "auto", "disable_parallel_tool_use": true}</code>) — не більше одного виклику за відповідь (з any/tool — рівно один).</p>

<h2 id="d2-4">2.4 Інтеграція MCP-серверів</h2>
<p><b>MCP (Model Context Protocol)</b> — відкритий протокол для підключення інструментів і даних. Примітиви сервера:</p>
<table>
<tr><th>Примітив</th><th>Хто керує</th><th>Призначення</th></tr>
<tr><td><b>Tools</b></td><td>Модель</td><td>Дії/запити з побічними ефектами (create_issue, run_query)</td></tr>
<tr><td><b>Resources</b></td><td>Застосунок</td><td>Дані для читання/контексту: каталоги, схеми БД, документація, ієрархії задач. Дають агенту «карту» без купи exploratory tool calls</td></tr>
<tr><td><b>Prompts</b></td><td>Користувач</td><td>Шаблони промптів (у Claude Code стають slash-командами)</td></tr>
</table>
<p>Транспорти: <b>stdio</b> (локальний процес), <b>Streamable HTTP</b> (віддалений; SSE — застарілий варіант).</p>

<h3>Де конфігурувати (Claude Code)</h3>
<table>
<tr><th>Scope</th><th>Файл</th><th>Для чого</th></tr>
<tr><td><b>project</b></td><td><code>.mcp.json</code> у корені репо (в git)</td><td>Спільні командні інтеграції (GitHub, Jira, БД)</td></tr>
<tr><td><b>user</b></td><td><code>~/.claude.json</code></td><td>Персональні/експериментальні сервери для всіх твоїх проєктів</td></tr>
<tr><td><b>local</b></td><td><code>~/.claude.json</code> (прив'язано до проєкту)</td><td>Лише ти і лише в цьому проєкті (default для <code>claude mcp add</code>)</td></tr>
</table>
<pre><code class="lang-json">// .mcp.json — комітиться в репо, секретів НЕМАЄ
{
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": { "GITHUB_PERSONAL_ACCESS_TOKEN": "\${GITHUB_PAT}" }
    },
    "jira": {
      "type": "http",
      "url": "\${JIRA_MCP_URL:-https://jira.internal/mcp}",
      "headers": { "Authorization": "Bearer \${JIRA_TOKEN}" }
    }
  }
}</code></pre>
<ul>
<li><b>Env var expansion</b> <code>\${VAR}</code> і <code>\${VAR:-default}</code> — секрети лишаються в оточенні кожного розробника, конфіг спільний.</li>
<li>Інструменти з <b>усіх</b> підключених серверів виявляються при підключенні й доступні одночасно (імена виду <code>mcp__github__create_issue</code>).</li>
<li>Для стандартних інтеграцій (GitHub, Jira, Slack) — <b>спершу готовий community/офіційний сервер</b>; власний — лише для унікальних командних workflow.</li>
<li>Якщо агент ігнорує MCP-інструмент і користується Grep замість нього — <b>покращ опис MCP-інструменту</b> (що він дає краще за built-in).</li>
<li>Project-scoped сервери з <code>.mcp.json</code> потребують підтвердження в інтерактивній сесії; у режимі <code>-p</code> і через SDK завантажуються без запиту.</li>
<li>Транспорт SSE застарів — використовуй HTTP (Streamable HTTP).</li>
</ul>

<h2 id="d2-5">2.5 Built-in інструменти</h2>
<table>
<tr><th>Інструмент</th><th>Призначення</th><th>Приклад</th></tr>
<tr><td><b>Grep</b></td><td>Пошук по <b>вмісту</b> файлів (regex)</td><td>Знайти всі виклики <code>processPayment(</code>, усі місця з повідомленням помилки</td></tr>
<tr><td><b>Glob</b></td><td>Пошук файлів за <b>шляхом/іменем</b> (патерн)</td><td><code>**/*.test.tsx</code>, <code>src/**/config.*</code></td></tr>
<tr><td><b>Read</b></td><td>Прочитати файл (можна частину)</td><td>Подивитись реалізацію</td></tr>
<tr><td><b>Write</b></td><td>Записати файл повністю</td><td>Новий файл / повна заміна</td></tr>
<tr><td><b>Edit</b></td><td>Точкова заміна за <b>унікальним</b> фрагментом тексту</td><td>Змінити одну функцію</td></tr>
<tr><td><b>Bash</b></td><td>Shell-команди</td><td>Тести, git, білд</td></tr>
</table>
<div class="key"><b>Edit провалюється</b>, якщо <code>old_string</code> не унікальний у файлі. Рішення: додати більше контексту навколо, або fallback — <b>Read + Write</b> (прочитати весь файл, записати змінену версію).</div>
<p><b>Інкрементальне дослідження коду:</b> не читати все підряд. Grep → знайти точки входу → Read цих файлів → простежити імпорти/виклики → наступний Grep. Для wrapper-модулів: знайти всі експортовані імена, потім Grep по кожному в проєкті.</p>
<div class="trap">Пастка: «Використати Glob, щоб знайти всі місця, де викликається функція» — ні, Glob шукає <i>файли за іменем</i>, а для вмісту — Grep.</div>
`},

{ id:"d3", group:"Домени", title:"D3 · Claude Code Configuration & Workflows", weight:"20%", icon:"③", html:`
<p class="lead">CLAUDE.md і пам'ять, slash-команди і skills, path-specific rules, plan mode, ітеративна робота, Claude Code в CI/CD.</p>

<h2 id="d3-1">3.1 Ієрархія CLAUDE.md</h2>
<table>
<tr><th>Рівень</th><th>Розташування</th><th>Хто бачить</th></tr>
<tr><td>Enterprise / managed policy</td><td>системний шлях, керує організація</td><td>Усі користувачі машини/організації</td></tr>
<tr><td><b>User</b></td><td><code>~/.claude/CLAUDE.md</code></td><td>Тільки ти, у всіх проєктах. <b>Не шариться через git</b></td></tr>
<tr><td><b>Project</b></td><td><code>./CLAUDE.md</code> або <code>./.claude/CLAUDE.md</code></td><td>Вся команда (в git)</td></tr>
<tr><td><b>Directory</b></td><td><code>./packages/api/CLAUDE.md</code></td><td>Підвантажується, коли Claude працює з файлами в цій директорії</td></tr>
<tr><td>Local</td><td><code>./CLAUDE.local.md</code></td><td>Тільки ти, тільки цей проєкт (додай у .gitignore). Завантажується після CLAUDE.md тієї ж директорії</td></tr>
</table>
<ul>
<li>Claude Code читає CLAUDE.md рекурсивно від cwd вгору до кореня + підвантажує вкладені при роботі з файлами піддиректорій.</li>
<li><b>@import:</b> <code>@docs/api-conventions.md</code> або <code>@~/.claude/my-prefs.md</code> всередині CLAUDE.md — підключає інші файли (модульність, максимум 4 рівні вкладених імпортів).</li>
<li><code>/memory</code> — відкрити й відредагувати файли пам'яті (CLAUDE.md, CLAUDE.local.md, auto memory), увімкнути/вимкнути auto memory. Щоб перевірити, що файл <b>реально завантажився</b>, використовуй <code>/context all</code> → Memory files. Це <b>перший крок діагностики</b> «чому Claude не слідує правилу».</li>
<li><code>/init</code> — згенерувати стартовий CLAUDE.md для проєкту.</li>
<li>Щоб додати правило в пам'ять — попроси Claude («додай це в CLAUDE.md») або відредагуй файл через <code>/memory</code>. (Старий шорткат <code>#</code> більше не документований.)</li>
<li><b>Auto memory:</b> на прохання «запам'ятай X» Claude пише в auto memory (<code>~/.claude/projects/&lt;project&gt;/memory/MEMORY.md</code>; на початку сесії завантажується перша частина файлу). Вона локальна для машини й не шариться через git, тож командні правила мають бути в project CLAUDE.md або <code>.claude/rules/</code>.</li>
<li>Якщо CLAUDE.md немає, може підвантажуватися <code>AGENTS.md</code>.</li>
</ul>
<div class="ex"><b>Приклад з іспиту.</b> Новий розробник каже, що Claude Code не дотримується командних стандартів кодування, хоча у тебе все працює.
<details><summary>Відповідь</summary><p>Стандарти лежать у твоєму <b>user-level</b> <code>~/.claude/CLAUDE.md</code>, який не потрапляє в git. Перенести в <b>project-level</b> CLAUDE.md (або .claude/rules/) у репозиторії. Перевірити можна через <code>/memory</code>.</p></details></div>

<h3>Файл <code>.claude/rules/</code></h3>
<p>Замість одного величезного CLAUDE.md — тематичні файли: <code>.claude/rules/testing.md</code>, <code>api-conventions.md</code>, <code>deployment.md</code>. Без frontmatter вони завантажуються завжди; з <code>paths</code> — тільки для відповідних файлів (див. 3.3).</p>

<h2 id="d3-2">3.2 Slash-команди і Skills</h2>
<table>
<tr><th></th><th>Project (команда)</th><th>Personal</th></tr>
<tr><td>Команди</td><td><code>.claude/commands/review.md</code> → <code>/review</code></td><td><code>~/.claude/commands/</code></td></tr>
<tr><td>Skills</td><td><code>.claude/skills/&lt;name&gt;/SKILL.md</code></td><td><code>~/.claude/skills/&lt;name&gt;/SKILL.md</code></td></tr>
<tr><td>Субагенти</td><td><code>.claude/agents/&lt;name&gt;.md</code></td><td><code>~/.claude/agents/</code></td></tr>
</table>
<pre><code class="lang-md">&lt;!-- .claude/commands/review.md --&gt;
---
description: Review current changes against team standards
argument-hint: [focus-area]
allowed-tools: Bash(git diff:*), Read, Grep
---
Review the diff from \`git diff main\`. Focus: $ARGUMENTS
Report only: bugs, security issues, violations of .claude/rules/*.md.</code></pre>
<p class="muted">Custom commands тепер об'єднані зі skills: файли в <code>.claude/commands/</code> працюють як і раніше, а Claude може викликати їх сам, якщо не задано <code>disable-model-invocation: true</code>.</p>
<p><code>$ARGUMENTS</code> — всі аргументи; <code>$ARGUMENTS[N]</code> / <code>$N</code> — позиційні (<b>з нуля</b>: <code>$0</code> — перший аргумент). <code>!\`cmd\`</code> — вставити вивід bash-команди, <code>@file</code> — вміст файлу.</p>

<h3>Skills</h3>
<pre><code class="lang-md">&lt;!-- .claude/skills/codebase-audit/SKILL.md --&gt;
---
name: codebase-audit
description: Deep audit of a module for dead code and risky patterns.
  Use when asked to audit, analyze dependencies, or find dead code.
context: fork            # виконується в ізольованому субагенті
allowed-tools: Read, Grep, Glob
argument-hint: &lt;module-path&gt;
---
1. Map all exports of the module ...
2. ...
Return a concise summary (max 30 lines) — not raw search output.</code></pre>
<table>
<tr><th>Поле</th><th>Навіщо</th></tr>
<tr><td><code>description</code></td><td>За ним Claude вирішує, коли автоматично застосувати skill</td></tr>
<tr><td><code>context: fork</code></td><td>Запуск як новий субагент (тип задає <code>agent</code>, default general-purpose) без історії розмови — <b>багатослівний вивід не засмічує основну розмову</b>, повертається лише результат. За замовчуванням у фоні; <code>background: false</code> — чекати результат</td></tr>
<tr><td><code>allowed-tools</code></td><td>Інструменти, які під час skill <b>виконуються без запиту дозволу</b> (pre-approve). Це <b>не обмеження</b>: інші інструменти лишаються доступні за звичайними правилами. Обмежити — <code>disallowed-tools</code></td></tr>
<tr><td><code>argument-hint</code></td><td>Підказка про аргументи при виклику</td></tr>
</table>
<div class="key"><b>Skill vs CLAUDE.md:</b> CLAUDE.md — завжди завантажені універсальні стандарти. Skill — <b>на вимогу</b>, для конкретних задач/workflow (завантажується лише коли потрібен, економить контекст). Персональну варіацію командного skill — клади у ~/.claude/skills/ під іншим іменем, а не правку командного.</div>

<h2 id="d3-3">3.3 Path-specific rules</h2>
<pre><code class="lang-md">&lt;!-- .claude/rules/tests.md --&gt;
---
paths:
  - "**/*.test.tsx"
  - "**/*.spec.ts"
---
- Use React Testing Library, never enzyme.
- One describe block per component; name tests "should ...".</code></pre>
<pre><code class="lang-md">&lt;!-- .claude/rules/terraform.md --&gt;
---
paths: ["terraform/**/*"]
---
Always pin provider versions. Never hardcode regions.</code></pre>
<ul>
<li>Правило завантажується <b>тільки коли Claude працює з файлами, що відповідають glob</b> → менше шуму в контексті.</li>
<li><b>Краще за directory CLAUDE.md</b>, коли конвенція стосується файлів, <b>розкиданих по всьому репо</b> (тести поруч з кодом у десятках директорій). Directory CLAUDE.md прив'язаний до однієї директорії.</li>
</ul>

<h2 id="d3-4">3.4 Plan mode vs пряме виконання</h2>
<table>
<tr><th>Plan mode</th><th>Пряме виконання</th></tr>
<tr><td>Великі зміни, кілька валідних підходів, архітектурні рішення</td><td>Чітко окреслена локальна зміна</td></tr>
<tr><td>Моноліт → мікросервіси; міграція бібліотеки, що зачіпає 45+ файлів; вибір між підходами з різними інфраструктурними вимогами</td><td>Баг-фікс з відомим stack trace в одній функції; додати валідацію в одне поле</td></tr>
<tr><td>Безпечне дослідження (read-only) перед змінами</td><td>Коли зрозуміло, що і де міняти</td></tr>
</table>
<ul>
<li>Увімкнути: <b>Shift+Tab</b> (цикл default → acceptEdits → plan → …) або <code>--permission-mode plan</code>.</li>
<li>Комбінація: <b>plan mode для дослідження й плану → пряме виконання</b> узгодженого плану.</li>
<li><b>Explore subagent</b> — ізолює багатослівне дослідження (сотні рядків grep-виводу) і повертає стислий summary, зберігаючи контекст основної сесії.</li>
</ul>

<h2 id="d3-5">3.5 Ітеративне уточнення</h2>
<ul>
<li><b>Конкретні приклади input → output</b> (2–3) працюють краще за прозові описи, коли Claude неправильно трактує вимогу трансформації.</li>
<li><b>Test-driven iteration:</b> спершу написати тести (очікувана поведінка, edge cases, вимоги до швидкодії), далі ітерувати, передаючи Claude <b>конкретні падіння тестів</b>.</li>
<li><b>Interview pattern:</b> попросити Claude <b>спочатку поставити питання</b> про незнайомий домен (інвалідація кешу, режими відмов) перед реалізацією — виявляє неочевидні вимоги.</li>
<li><b>Взаємопов'язані</b> проблеми — одним повідомленням (щоб фікс одного не зламав інше); <b>незалежні</b> — по черзі.</li>
</ul>

<h2 id="d3-6">3.6 Claude Code в CI/CD</h2>
<pre><code class="lang-bash"># Неінтерактивний режим: виконати і вийти
claude -p "Review this PR for security issues" \\
  --output-format json \\
  --json-schema '{"type":"object","properties":{"findings":{"type":"array"}}}' \\
  --tools "Read,Grep,Glob" \\
  --max-turns 10</code></pre>
<table>
<tr><th>Флаг</th><th>Призначення</th></tr>
<tr><td><code>-p</code> / <code>--print</code></td><td>Headless: виконати промпт, вивести результат, завершитись. <b>Без нього pipeline «зависає», чекаючи інтерактивного вводу</b></td></tr>
<tr><td><code>--output-format text|json|stream-json</code></td><td>Машинозчитуваний вивід (json містить result, session_id, cost, тощо)</td></tr>
<tr><td><code>--json-schema</code></td><td>Валідований структурований вивід за схемою (напр. для inline-коментарів у PR)</td></tr>
<tr><td><code>--tools</code></td><td><b>Обмежити</b>, які вбудовані інструменти взагалі доступні</td></tr>
<tr><td><code>--allowedTools</code></td><td>Лише <b>auto-approve</b> перелічених інструментів (без запиту дозволу); інші не прибирає</td></tr>
<tr><td><code>--disallowedTools</code></td><td>Deny-правила: голе ім'я (<code>"Edit"</code>, <code>"mcp__*"</code>) прибирає інструмент з контексту; scoped-правило (<code>Bash(rm *)</code>) лише блокує відповідні виклики</td></tr>
<tr><td><code>--max-turns</code></td><td>Страховочний ліміт ходів (як і <code>--json-schema</code>, лише в print mode)</td></tr>
<tr><td><code>--append-system-prompt</code></td><td>Додати інструкції до system prompt</td></tr>
<tr><td><code>--permission-mode</code></td><td>default / acceptEdits / plan / auto / dontAsk / bypassPermissions</td></tr>
<tr><td><code>--continue</code> / <code>-c</code>; <code>--resume</code> / <code>-r &lt;id|name&gt;</code></td><td>Продовжити останню сесію в директорії / конкретну сесію</td></tr>
</table>
<ul>
<li><b>CLAUDE.md дає контекст і в CI</b>: стандарти тестування, які фікстури використовувати, критерії review.</li>
<li><b>Незалежний reviewer:</b> та сама сесія, що згенерувала код, гірше його рев'юїть (вона «пам'ятає» своє міркування і схильна погоджуватись). Окремий інстанс без контексту генерації ловить більше.</li>
<li>При повторному review після нових комітів — <b>передати попередні знахідки</b> і попросити звітувати лише нові/невиправлені, щоб не дублювати коментарі.</li>
<li>Для генерації тестів — <b>передати існуючі тестові файли</b>, щоб не дублювати сценарії.</li>
<li>Є офіційний GitHub Action (<code>anthropics/claude-code-action</code>) для @claude у PR/issues.</li>
</ul>
<div class="ex"><b>Приклад з іспиту.</b> CI-скрипт <code>claude "Analyze this PR"</code> зависає і падає по таймауту, логи показують, що Claude чекає вводу.
<details><summary>Відповідь</summary><p>Додати <b><code>-p</code></b> (<code>--print</code>). Не існує флагів типу <code>--batch</code>/<code>--non-interactive</code> чи змінної <code>CLAUDE_HEADLESS</code>; перенаправлення stdin з /dev/null — не правильний механізм.</p></details></div>

<h3>Settings і permissions</h3>
<table>
<tr><th>Файл</th><th>Scope</th></tr>
<tr><td><code>~/.claude/settings.json</code></td><td>User, всі проєкти</td></tr>
<tr><td><code>.claude/settings.json</code></td><td>Project, в git (команда)</td></tr>
<tr><td><code>.claude/settings.local.json</code></td><td>Project, персональне (gitignore)</td></tr>
<tr><td>managed-settings.json</td><td>Enterprise, найвищий пріоритет, не перевизначається</td></tr>
</table>
<p>Пріоритет: managed &gt; CLI-аргументи &gt; local &gt; project &gt; user. Правила <code>deny</code> переважають <code>allow</code>.</p>
<pre><code class="lang-json">{
  "permissions": {
    "allow": ["Bash(npm run test:*)", "Read(./src/**)"],
    "deny":  ["Read(./.env)", "Bash(rm -rf:*)"]
  },
  "hooks": {
    "PostToolUse": [{"matcher": "Edit|Write",
      "hooks": [{"type": "command", "command": "jq -r '.tool_input.file_path' | xargs npx prettier --write"}]}]
  }
}</code></pre>
<p>Hooks у Claude Code — обробники подій (типи: command, http, mcp_tool, prompt, agent; найчастіше — shell-команда). Основні для іспиту: PreToolUse, PostToolUse, UserPromptSubmit, Stop, SubagentStop, SessionStart, SessionEnd, PreCompact, Notification (всього подій понад 30, напр. PermissionRequest, PostToolUseFailure, SubagentStart). Hook отримує дані події <b>JSON-ом через stdin</b> (напр. <code>tool_input.file_path</code>); доступна змінна <code>CLAUDE_PROJECT_DIR</code>. Exit code 2 у PreToolUse блокує дію і передає stderr Claude; у PostToolUse нічого не блокує (інструмент уже виконався), лише показує stderr Claude. Це <b>детерміновані</b> правила (форматування після кожного редагування, заборона змін у prod-конфігах), на відміну від інструкцій у CLAUDE.md.</p>
`}
);
