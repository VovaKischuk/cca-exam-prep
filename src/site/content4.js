window.CONTENT = window.CONTENT || [];
window.CONTENT.push(
{ id:"scenarios", group:"Практика", title:"Сценарії іспиту", icon:"◇", html:`
<p class="lead">На іспиті випадково 4 з 6 сценаріїв. Для кожного — архітектура, що тестують і типові «правильні» рішення.</p>

<h2 id="sc-support">1. Customer Support Resolution Agent</h2>
<p><b>Контекст:</b> Agent SDK агент обробляє звернення (повернення, проблеми з оплатою, акаунти). MCP-інструменти: <code>get_customer</code>, <code>lookup_order</code>, <code>process_refund</code>, <code>escalate_to_human</code>. Ціль — 80%+ first-contact resolution, ескалювати лише коли треба.</p>
<table>
<tr><th>Ситуація</th><th>Правильне рішення</th></tr>
<tr><td>Агент іноді пропускає верифікацію</td><td>Програмний prerequisite / PreToolUse hook</td></tr>
<tr><td>Refund &gt; $500 має йти людині</td><td>PreToolUse hook: deny + redirect на escalate_to_human</td></tr>
<tr><td>Плутає get_customer і lookup_order</td><td>Розширити описи інструментів</td></tr>
<tr><td>Ескалює прості, вирішує складні</td><td>Явні критерії + few-shot</td></tr>
<tr><td>Клієнт: «покличте людину»</td><td>Ескалювати одразу</td></tr>
<tr><td>Два клієнти з однаковим ім'ям</td><td>Попросити додатковий ідентифікатор</td></tr>
<tr><td>Довга розмова, губляться суми/дати</td><td>Persistent case facts блок</td></tr>
<tr><td>lookup_order повертає 40 полів</td><td>Обрізати до релевантних (PostToolUse)</td></tr>
<tr><td>Різні формати дат з різних систем</td><td>PostToolUse нормалізація</td></tr>
<tr><td>Оператор не має контексту ескалації</td><td>Структурований handoff summary</td></tr>
<tr><td>Політика не покриває випадок (price match)</td><td>Ескалація (policy gap)</td></tr>
<tr><td>Тимчасова помилка БД</td><td>isError + transient + isRetryable → retry</td></tr>
</table>

<h2 id="sc-codegen">2. Code Generation with Claude Code</h2>
<p><b>Контекст:</b> команда використовує Claude Code для генерації коду, рефакторингу, дебагу, документації. Треба інтегрувати в workflow через команди, CLAUDE.md, розуміти plan mode.</p>
<table>
<tr><th>Ситуація</th><th>Рішення</th></tr>
<tr><td>Команда для всіх розробників при клонуванні</td><td><code>.claude/commands/</code> у репо</td></tr>
<tr><td>Новий розробник не отримує стандартів</td><td>Перенести з ~/.claude/CLAUDE.md у project CLAUDE.md</td></tr>
<tr><td>Конвенції для тестів, розкиданих по репо</td><td><code>.claude/rules/</code> з <code>paths</code> glob</td></tr>
<tr><td>Моноліт → мікросервіси / міграція 45+ файлів</td><td>Plan mode</td></tr>
<tr><td>Баг з відомим stack trace в одній функції</td><td>Пряме виконання</td></tr>
<tr><td>Великий CLAUDE.md, важко підтримувати</td><td>Розбити на .claude/rules/*.md або @import</td></tr>
<tr><td>Skill з великим виводом засмічує контекст</td><td><code>context: fork</code></td></tr>
<tr><td>Claude неправильно розуміє трансформацію</td><td>2–3 конкретні приклади input→output</td></tr>
<tr><td>Незнайомий домен (кешування)</td><td>Interview pattern</td></tr>
<tr><td>Не слідує правилу — чому?</td><td><code>/memory</code> перевірити завантажені файли</td></tr>
</table>

<h2 id="sc-research">3. Multi-Agent Research System</h2>
<p><b>Контекст:</b> координатор делегує субагентам: пошук у вебі, аналіз документів, синтез, генерація звіту. Звіт з повними цитатами.</p>
<table>
<tr><th>Ситуація</th><th>Рішення</th></tr>
<tr><td>Звіт покриває лише частину теми</td><td>Корінь — вузька декомпозиція координатора</td></tr>
<tr><td>Субагент впав по таймауту</td><td>Структурована помилка + часткові результати координатору</td></tr>
<tr><td>Synthesis часто перевіряє прості факти</td><td>Scoped <code>verify_fact</code> tool</td></tr>
<tr><td>Пошукові субагенти запускаються послідовно</td><td>Кілька Task-викликів в одній відповіді (паралельно)</td></tr>
<tr><td>Synthesis не бачить результатів пошуку</td><td>Координатор явно передає їх у промпт</td></tr>
<tr><td>Втрачаються джерела цитат</td><td>Структурований вивід claim/source/date</td></tr>
<tr><td>Два джерела з різною статистикою</td><td>Обидва значення з атрибуцією</td></tr>
<tr><td>Субагент synthesis лізе у веб сам</td><td>Обмежити tools за роллю</td></tr>
</table>

<h2 id="sc-devtools">4. Developer Productivity with Claude (Agent SDK)</h2>
<p><b>Контекст:</b> внутрішній агент допомагає інженерам досліджувати незнайомі кодові бази, legacy, генерувати boilerplate, автоматизувати рутину. Built-in tools + MCP.</p>
<table>
<tr><th>Ситуація</th><th>Рішення</th></tr>
<tr><td>Знайти всі виклики функції</td><td>Grep</td></tr>
<tr><td>Знайти всі файли певного типу</td><td>Glob</td></tr>
<tr><td>Edit падає: фрагмент не унікальний</td><td>Більше контексту або Read+Write</td></tr>
<tr><td>Довга сесія: модель «забуває» знайдені класи</td><td>Scratchpad-файл, summary, субагенти</td></tr>
<tr><td>Агент ігнорує MCP-інструмент</td><td>Покращити його description</td></tr>
<tr><td>Порівняти два підходи рефакторингу</td><td><code>fork_session</code></td></tr>
<tr><td>Продовжити вчорашнє дослідження</td><td><code>--resume</code> + повідомити про змінені файли</td></tr>
<tr><td>Стандартна інтеграція (GitHub)</td><td>Готовий MCP-сервер, а не власний</td></tr>
</table>

<h2 id="sc-cicd">5. Claude Code for CI/CD</h2>
<p><b>Контекст:</b> автоматичний code review, генерація тестів, фідбек на PR. Структурований вивід, мінімум false positives.</p>
<table>
<tr><th>Ситуація</th><th>Рішення</th></tr>
<tr><td>Pipeline зависає</td><td><code>-p</code></td></tr>
<tr><td>Треба inline-коментарі з JSON</td><td><code>--output-format json</code> + <code>--json-schema</code></td></tr>
<tr><td>Дубльовані коментарі після нових комітів</td><td>Передати попередні знахідки, звітувати лише нові</td></tr>
<tr><td>Генерує тести, що вже існують</td><td>Передати існуючі тест-файли в контекст</td></tr>
<tr><td>Багато false positives, розробники ігнорують</td><td>Явні критерії; вимкнути шумні категорії</td></tr>
<tr><td>Review власного щойно згенерованого коду</td><td>Незалежний інстанс</td></tr>
<tr><td>Великий PR — непослідовна якість</td><td>Per-file + cross-file passes</td></tr>
<tr><td>Економія на pre-merge через Batch</td><td>Ні — Batch лише для неблокуючих</td></tr>
</table>

<h2 id="sc-extraction">6. Structured Data Extraction</h2>
<p><b>Контекст:</b> витяг інформації з неструктурованих документів, валідація JSON-схемами, висока точність, edge cases, інтеграція з downstream-системами.</p>
<table>
<tr><th>Ситуація</th><th>Рішення</th></tr>
<tr><td>Іноді невалідний JSON</td><td>tool_use з input_schema (+ forced tool_choice)</td></tr>
<tr><td>JSON валідний, але суми не сходяться</td><td>Програмна валідація + retry з конкретною помилкою</td></tr>
<tr><td>Модель вигадує відсутні дати</td><td>Nullable поля</td></tr>
<tr><td>Нові категорії, яких нема в enum</td><td>"other" + поле деталізації</td></tr>
<tr><td>Тип документа невідомий, кілька схем</td><td><code>tool_choice: "any"</code></td></tr>
<tr><td>Ретраї не допомагають — даних нема в документі</td><td>Зупинити retry, null/прапорець</td></tr>
<tr><td>Різні структури документів, пропуски полів</td><td>Few-shot для різних структур</td></tr>
<tr><td>10 000 документів за ніч, дешево</td><td>Message Batches API, custom_id</td></tr>
<tr><td>97% точність — можна прибрати людей?</td><td>Спершу метрики по типах/полях + stratified sampling</td></tr>
<tr><td>Що віддавати на ручну перевірку</td><td>Low field-level confidence (калібрований)</td></tr>
</table>
`},

{ id:"reference", group:"Довідник", title:"Шпаргалка: файли, CLI, API", icon:"▤", html:`
<h2>Де що лежить (Claude Code)</h2>
<table>
<tr><th>Що</th><th>Project (shared, git)</th><th>User (personal)</th></tr>
<tr><td>Пам'ять</td><td><code>CLAUDE.md</code>, <code>.claude/CLAUDE.md</code>, піддиректорії</td><td><code>~/.claude/CLAUDE.md</code></td></tr>
<tr><td>Тематичні правила</td><td><code>.claude/rules/*.md</code> (+ <code>paths</code>)</td><td><code>~/.claude/rules/</code></td></tr>
<tr><td>Slash-команди</td><td><code>.claude/commands/*.md</code></td><td><code>~/.claude/commands/</code></td></tr>
<tr><td>Skills</td><td><code>.claude/skills/*/SKILL.md</code></td><td><code>~/.claude/skills/</code></td></tr>
<tr><td>Субагенти</td><td><code>.claude/agents/*.md</code></td><td><code>~/.claude/agents/</code></td></tr>
<tr><td>Налаштування / hooks / permissions</td><td><code>.claude/settings.json</code> (+ <code>.local.json</code> персонально)</td><td><code>~/.claude/settings.json</code></td></tr>
<tr><td>MCP-сервери</td><td><code>.mcp.json</code></td><td><code>~/.claude.json</code></td></tr>
</table>

<h2>Субагент у Claude Code</h2>
<pre><code class="lang-md">&lt;!-- .claude/agents/security-reviewer.md --&gt;
---
name: security-reviewer
description: Reviews code for security vulnerabilities. Use proactively after changes to auth or payments.
tools: Read, Grep, Glob
model: sonnet
---
You are a security reviewer. Report only exploitable issues with file:line ...</code></pre>

<h2>CLI</h2>
<table>
<tr><th>Команда / флаг</th><th>Що робить</th></tr>
<tr><td><code>claude</code></td><td>Інтерактивна сесія</td></tr>
<tr><td><code>claude -p "..."</code></td><td>Headless, один запит і вихід (CI)</td></tr>
<tr><td><code>cat log | claude -p "explain"</code></td><td>Передати дані через stdin</td></tr>
<tr><td><code>-c</code> / <code>--continue</code></td><td>Продовжити останню сесію</td></tr>
<tr><td><code>-r</code> / <code>--resume &lt;id&gt;</code></td><td>Продовжити конкретну сесію</td></tr>
<tr><td><code>--fork-session</code></td><td>При resume створити нову гілку сесії</td></tr>
<tr><td><code>--output-format json|stream-json</code></td><td>Формат виводу</td></tr>
<tr><td><code>--json-schema</code></td><td>Структурований вивід за схемою</td></tr>
<tr><td><code>--tools</code> / <code>--allowedTools</code> / <code>--disallowedTools</code></td><td>Обмежити набір / лише auto-approve / заборонити</td></tr>
<tr><td><code>--permission-mode plan</code></td><td>Старт у plan mode</td></tr>
<tr><td><code>--max-turns N</code></td><td>Ліміт ходів</td></tr>
<tr><td><code>--model</code></td><td>Вибір моделі</td></tr>
<tr><td><code>--mcp-config</code></td><td>Завантажити MCP-конфіг з файлу</td></tr>
<tr><td><code>--append-system-prompt</code></td><td>Додати до system prompt</td></tr>
<tr><td><code>claude mcp add [-s project|user|local]</code></td><td>Додати MCP-сервер</td></tr>
</table>

<h2>Slash-команди в сесії</h2>
<table>
<tr><td><code>/init</code></td><td>Створити CLAUDE.md</td></tr>
<tr><td><code>/memory</code></td><td>Переглянути/редагувати завантажену пам'ять</td></tr>
<tr><td><code>/compact [інструкції]</code></td><td>Стиснути історію</td></tr>
<tr><td><code>/clear</code></td><td>Очистити контекст</td></tr>
<tr><td><code>/context</code></td><td>Що займає контекст</td></tr>
<tr><td><code>/agents</code></td><td>Субагенти (зараз — підказка редагувати <code>.claude/agents/</code> або попросити Claude)</td></tr>
<tr><td><code>/mcp</code></td><td>Статус MCP-серверів, авторизація</td></tr>
<tr><td><code>/hooks</code>, <code>/permissions</code>, <code>/config</code></td><td>Налаштування</td></tr>
<tr><td><code>/code-review</code> (alias <code>/review</code>), <code>/usage</code> (alias <code>/cost</code>), <code>/model</code>, <code>/resume</code></td><td>Інше</td></tr>
<tr><td>Shift+Tab</td><td>Цикл режимів: default → acceptEdits → plan (→ auto / bypassPermissions, якщо доступні)</td></tr>
<tr><td>Esc / Esc Esc</td><td>Перервати / меню rewind (повернути код і розмову до попередньої точки)</td></tr>
</table>

<h2>Messages API — основне</h2>
<pre><code class="lang-json">POST /v1/messages
{
  "model": "claude-...",
  "max_tokens": 1024,
  "system": "You are ...",
  "messages": [{"role": "user", "content": "..."}],
  "tools": [{"name": "...", "description": "...", "input_schema": {...}}],
  "tool_choice": {"type": "auto"},
  "stop_sequences": ["###"]
}</code></pre>
<table>
<tr><th>Блок контенту</th><th>Де</th></tr>
<tr><td><code>text</code></td><td>user / assistant</td></tr>
<tr><td><code>tool_use</code> (id, name, input)</td><td>assistant</td></tr>
<tr><td><code>tool_result</code> (tool_use_id, content, is_error)</td><td>user</td></tr>
<tr><td><code>image</code>, <code>document</code> (PDF)</td><td>user</td></tr>
<tr><td><code>thinking</code></td><td>assistant (extended thinking; треба повертати назад в історії при tool use)</td></tr>
</table>
<ul>
<li>API <b>stateless</b> — щоразу передавай всю історію.</li>
<li>Ролі чергуються user/assistant; system — окремий параметр.</li>
<li>Thinking: актуальний режим — <code>thinking: {"type": "adaptive"}</code> з глибиною через <code>output_config: {effort: ...}</code> (на Claude 5+ увімкнений за замовчуванням). Старий <code>{"type": "enabled", "budget_tokens": N}</code> (min 1024, &lt; max_tokens) — legacy: на моделях 4.7+ повертає 400.</li>
<li>Prefill (останнє повідомлення assistant) на моделях 4.6+ не підтримується (400) — використовуй structured outputs.</li>
<li>Помилки API: 429 rate limit, 500 api_error, 529 overloaded (а також 408/409/504) → retry з exponential backoff, з урахуванням заголовків <code>retry-after</code> / <code>x-should-retry</code> (SDK за замовчуванням робить 2 повтори). 429 через spend cap ретраї не вилікують. 400/401/403/404/413 — помилка запиту чи доступу: не ретраїти без виправлення.</li>
<li>Sampling-параметри: на Opus 4.7+ і моделях Claude 5 нестандартні <code>temperature</code> / <code>top_p</code> / <code>top_k</code> повертають 400. Стабільність формату дають structured outputs / strict tool use, а не temperature 0 (на іспиті «temperature 0» — типовий хибний варіант).</li>
<li><code>tool_choice</code>: <code>auto</code> (default) / <code>any</code> / <code>tool</code> / <code>none</code>. Forced <code>any</code>/<code>tool</code> несумісні з ручним thinking, а на Opus 5.5 / Sonnet 5.5 / Fable 5.1–5.2 повертають 400 завжди — там <code>auto</code> + <code>strict: true</code>.</li>
</ul>

<h2>Agent SDK — основне</h2>
<pre><code class="lang-py">from claude_agent_sdk import query, ClaudeAgentOptions

options = ClaudeAgentOptions(
    system_prompt="...",
    allowed_tools=["Read", "Grep", "Agent", "mcp__crm__get_customer"],  # лише auto-approve; обмеження — tools / disallowed_tools
    mcp_servers={"crm": {"command": "python", "args": ["crm_server.py"]}},
    permission_mode="default",
    max_turns=20,
    agents={...},          # AgentDefinition для субагентів
    hooks={...},           # PreToolUse / PostToolUse ...
    resume=None,           # session_id для продовження
    fork_session=False,
)
async for msg in query(prompt="Resolve ticket #123", options=options):
    print(msg)</code></pre>
<p>SDK дає той самий agent harness, що і Claude Code: цикл, built-in tools, контекст-менеджмент (автокомпакція), субагенти, hooks, MCP, permissions, сесії.</p>
`},

{ id:"antipatterns", group:"Довідник", title:"Анти-патерни → правильно", icon:"✕", html:`
<p class="lead">Більшість неправильних варіантів на іспиті — це один з цих анти-патернів. Вивчи ліву колонку як «червоні прапорці».</p>
<table class="ap">
<tr><th>❌ Анти-патерн (дистрактор)</th><th>✅ Правильно</th></tr>
<tr><td>Додати в system prompt «ЗАВЖДИ перевіряй клієнта»</td><td>Програмний prerequisite / hook</td></tr>
<tr><td>Завершувати цикл, коли текст містить «готово»</td><td><code>stop_reason == "end_turn"</code></td></tr>
<tr><td>Ліміт ітерацій як основний стоп</td><td>stop_reason; cap лише як страховка</td></tr>
<tr><td>Не додавати tool_result в історію</td><td>Завжди tool_result з tool_use_id</td></tr>
<tr><td>Субагент «сам знає» контекст координатора</td><td>Явно передати все в промпт</td></tr>
<tr><td>Послідовний запуск незалежних субагентів</td><td>Кілька Task в одній відповіді</td></tr>
<tr><td>Звинуватити субагентів у вузькому звіті</td><td>Виправити декомпозицію координатора</td></tr>
<tr><td>Повернути [] при таймауті</td><td>isError + категорія + часткові результати</td></tr>
<tr><td>Впасти весь workflow через одну помилку</td><td>Продовжити з частковими, анотувати прогалини</td></tr>
<tr><td>«Operation failed»</td><td>errorCategory, isRetryable, опис, підказка</td></tr>
<tr><td>Ретраїти business/permission помилки</td><td>Ретраїти лише transient</td></tr>
<tr><td>18 інструментів кожному агенту</td><td>4–5 за роллю + вузький cross-role за потреби</td></tr>
<tr><td>Routing-класифікатор для вибору інструментів</td><td>Спершу покращити descriptions</td></tr>
<tr><td>Писати власний MCP для GitHub</td><td>Готовий сервер</td></tr>
<tr><td>Секрети в .mcp.json</td><td><code>\${ENV_VAR}</code></td></tr>
<tr><td>Командні стандарти в ~/.claude/CLAUDE.md</td><td>Project CLAUDE.md / .claude/rules/</td></tr>
<tr><td>Directory CLAUDE.md для тестів по всьому репо</td><td><code>.claude/rules/</code> з glob <code>paths</code></td></tr>
<tr><td>Пряме виконання міграції 45 файлів</td><td>Plan mode</td></tr>
<tr><td>Plan mode для одного очевидного фіксу</td><td>Пряме виконання</td></tr>
<tr><td>Skill з багатослівним виводом в основному контексті</td><td><code>context: fork</code></td></tr>
<tr><td><code>claude "..."</code> в CI</td><td><code>claude -p "..."</code></td></tr>
<tr><td>Self-review в тій самій сесії</td><td>Незалежний інстанс</td></tr>
<tr><td>Весь PR одним промптом</td><td>Per-file + cross-file</td></tr>
<tr><td>«Be conservative», «only high confidence»</td><td>Явні критерії що репортити/не репортити</td></tr>
<tr><td>Довгі інструкції без прикладів для формату</td><td>2–4 few-shot на неоднозначні випадки</td></tr>
<tr><td>«Відповідай тільки JSON» у промпті</td><td>tool_use + input_schema / structured outputs</td></tr>
<tr><td>Required для поля, якого може не бути</td><td>Nullable / optional</td></tr>
<tr><td>Вважати schema-валідний JSON коректним</td><td>Семантична валідація</td></tr>
<tr><td>Retry «спробуй ще» без деталей</td><td>Retry з конкретною помилкою</td></tr>
<tr><td>Ретраїти, коли даних немає в документі</td><td>Null + прапорець / інше джерело</td></tr>
<tr><td>Batch API для pre-merge</td><td>Sync для блокуючих, Batch для нічних</td></tr>
<tr><td>Переподати весь батч при частковому збої</td><td>Лише невдалі за custom_id</td></tr>
<tr><td>Ескалація за sentiment</td><td>Явні критерії</td></tr>
<tr><td>Ескалація за self-reported confidence</td><td>Явні критерії + few-shot</td></tr>
<tr><td>«Спершу спробую вирішити», коли просять людину</td><td>Ескалювати одразу</td></tr>
<tr><td>Обрати клієнта евристикою при кількох збігах</td><td>Попросити ідентифікатор</td></tr>
<tr><td>Прогресивна сумаризація всього</td><td>Case facts блок</td></tr>
<tr><td>Ключова інформація посередині контексту</td><td>На початок, з заголовками</td></tr>
<tr><td>Передавати 40 полів tool result</td><td>Обрізати до релевантних</td></tr>
<tr><td>Знизити human review за 97% агрегованої точності</td><td>Метрики по типах + stratified sampling</td></tr>
<tr><td>Обрати одне з конфліктних чисел</td><td>Обидва з атрибуцією</td></tr>
<tr><td>Прибрати джерела при синтезі</td><td>Зберегти claim→source</td></tr>
<tr><td>Збільшити context window / max_tokens як фікс якості</td><td>Розбити задачу / керувати контекстом</td></tr>
<tr><td>Fine-tune моделі як перший крок</td><td>Промпт, інструменти, архітектура</td></tr>
</table>
`},

{ id:"glossary", group:"Довідник", title:"Глосарій", icon:"Aa", html:`
<dl class="gloss">
<dt>Agentic loop</dt><dd>Цикл запит → tool_use → виконання → tool_result → запит, поки stop_reason == tool_use (pause_turn — відправити відповідь назад і продовжити); end_turn — нормальне завершення, max_tokens / refusal / model_context_window_exceeded — обробити окремо.</dd>
<dt>Agent SDK</dt><dd>Claude Agent SDK (Python/TS) — бібліотека з agent harness Claude Code для побудови власних агентів.</dd>
<dt>AgentDefinition</dt><dd>Опис субагента в SDK: description, prompt, tools, model.</dd>
<dt>allowedTools</dt><dd>Список інструментів, які агент може використовувати без запиту дозволу. Не обмежує набір (для цього tools / disallowedTools). Для автоматичного запуску субагентів має містити Agent (alias Task).</dd>
<dt>Attention dilution</dt><dd>Розпорошення уваги моделі у великому контексті — непослідовна якість аналізу.</dd>
<dt>Batch API</dt><dd>Message Batches API: асинхронно, −50%, зазвичай &lt; 1 год, ліміт 24 год, custom_id.</dd>
<dt>Case facts</dt><dd>Постійний структурований блок ключових фактів, що не сумаризується.</dd>
<dt>CLAUDE.md</dt><dd>Файл пам'яті/інструкцій Claude Code; ієрархія user/project/directory.</dd>
<dt>Compaction</dt><dd>Стиснення історії розмови (/compact або автоматично) при наближенні до ліміту контексту.</dd>
<dt>context: fork</dt><dd>Поле SKILL.md: виконати skill в ізольованому субагенті.</dd>
<dt>Coordinator (orchestrator)</dt><dd>Головний агент, що декомпозує задачу і керує субагентами (hub-and-spoke).</dd>
<dt>custom_id</dt><dd>Ідентифікатор запиту в батчі для зіставлення результатів.</dd>
<dt>errorCategory / isRetryable</dt><dd>transient / validation / business / permission — тип помилки для прийняття рішення. Це не поля MCP-специфікації (там лише <code>isError</code>), а рекомендований exam guide формат структурованої помилки в content результату.</dd>
<dt>Explore subagent</dt><dd>Вбудований read-only субагент Claude Code для дослідження коду з ізоляцією виводу.</dd>
<dt>Few-shot</dt><dd>Кілька прикладів вхід→вихід у промпті.</dd>
<dt>fork_session</dt><dd>Відгалуження сесії для паралельного дослідження альтернатив.</dd>
<dt>Headless mode</dt><dd>Неінтерактивний запуск Claude Code (-p).</dd>
<dt>Hook</dt><dd>Детермінований код/команда на подію агента (PreToolUse, PostToolUse, Stop…).</dd>
<dt>isError</dt><dd>Прапорець помилки в результаті MCP-інструменту (у Messages API — is_error у tool_result).</dd>
<dt>Lost in the middle</dt><dd>Ефект гіршого використання інформації з середини довгого контексту.</dd>
<dt>MCP</dt><dd>Model Context Protocol: tools, resources, prompts; транспорти stdio і Streamable HTTP.</dd>
<dt>.mcp.json</dt><dd>Project-scoped конфіг MCP-серверів у репо.</dd>
<dt>Plan mode</dt><dd>Режим Claude Code: read-only дослідження і план без змін файлів.</dd>
<dt>Prompt caching</dt><dd>Кешування стабільного префікса промпта (cache_control), дешевше і швидше.</dd>
<dt>Prompt chaining</dt><dd>Фіксована послідовність промптів, де вихід одного — вхід наступного.</dd>
<dt>Provenance</dt><dd>Відстеження походження кожного твердження (джерело, дата, цитата).</dd>
<dt>Scratchpad file</dt><dd>Файл для збереження знахідок між фазами/сесіями.</dd>
<dt>Skill</dt><dd>Пакет інструкцій (SKILL.md + файли), що підвантажується на вимогу.</dd>
<dt>stop_reason</dt><dd>end_turn / tool_use / max_tokens / stop_sequence / pause_turn / refusal / model_context_window_exceeded.</dd>
<dt>Stratified sampling</dt><dd>Вибірка з кожного шару (типу документа) для оцінки якості.</dd>
<dt>Structured outputs</dt><dd>Constrained decoding за JSON Schema (output_config.format / strict: true на інструментах).</dd>
<dt>Subagent</dt><dd>Агент з ізольованим контекстом, обмеженими інструментами, запущений координатором.</dd>
<dt>Task / Agent tool</dt><dd>Інструмент запуску субагентів: з v2.1.63 називається Agent, Task лишився alias.</dd>
<dt>tool_choice</dt><dd>auto / any / tool (forced) / none.</dd>
</dl>
`}
);

window.FLASHCARDS = [
["Що означає stop_reason \"tool_use\"?","Модель хоче викликати інструмент: виконай, поверни tool_result з тим самим tool_use_id, продовж цикл."],
["Коли виходити з агентного циклу?","Продовжувати, поки stop_reason == \"tool_use\"; end_turn — нормальне завершення (а не текст відповіді чи лічильник). pause_turn — відправити відповідь назад і продовжити; max_tokens / refusal — обробити окремо."],
["Чи бачить субагент історію координатора?","Ні. Контекст ізольований — усе потрібне передається явно в промпт."],
["Як запустити субагентів паралельно?","Координатор видає кілька Agent- (Task-) викликів в одній відповіді."],
["Що має бути в allowedTools координатора для субагентів?","Agent (раніше Task) — щоб виклики субагентів схвалювались автоматично."],
["Верифікація клієнта перед refund пропускається в 12%. Фікс?","Програмний prerequisite / hook, що блокує фінансові інструменти до верифікації."],
["Refund > $500 має йти людині. Механізм?","PreToolUse hook: deny + перенаправлення на escalate_to_human."],
["Різні формати дат з різних інструментів?","PostToolUse hook для нормалізації."],
["Звіт про 'AI в creative industries' лише про visual arts. Причина?","Надто вузька декомпозиція координатора."],
["14 файлів у PR, непослідовний review. Фікс?","Per-file локальні проходи + окремий cross-file integration pass."],
["Prompt chaining vs dynamic decomposition?","Chaining — передбачувані задачі; dynamic — відкриті (дослідження, legacy)."],
["Для чого fork_session?","Дослідити кілька альтернативних підходів від спільної точки."],
["Tool results застаріли після змін у коді?","Нова сесія зі структурованим summary, а не resume."],
["Агент плутає два схожих інструменти?","Покращити descriptions: формати, приклади, коли використовувати / коли ні."],
["4 категорії помилок інструментів?","transient, validation, business, permission."],
["Які помилки ретраїти?","Transient (таймаут, 503, rate limit). Business/permission — ні."],
["Access failure vs empty result?","Помилка → isError + категорія; 0 результатів → успіх з порожнім списком. Не плутати."],
["Скільки інструментів давати агенту?","4–5 релевантних ролі; 18 погіршує вибір."],
["tool_choice \"any\"?","Мусить викликати якийсь інструмент, сам обирає який."],
["Forced tool_choice?","{\"type\":\"tool\",\"name\":\"X\"} — обов'язково саме X (напр. перший крок)."],
["Спільні MCP-сервери команди?",".mcp.json у корені репо з ${ENV} для секретів."],
["Персональні MCP-сервери?","~/.claude.json (user scope)."],
["MCP resources vs tools?","Resources — дані/каталоги для контексту (app-controlled); tools — дії (model-controlled)."],
["Grep vs Glob?","Grep — вміст файлів; Glob — шляхи/імена файлів."],
["Edit падає через неунікальний фрагмент?","Більше контексту в old_string або Read + Write."],
["Новий розробник не отримує стандартів?","Вони в ~/.claude/CLAUDE.md → перенести в project CLAUDE.md."],
["Як перевірити, які файли пам'яті завантажені?","/memory"],
["Модульний CLAUDE.md?","@import (@path/to/file.md) або .claude/rules/*.md."],
["Командна slash-команда?",".claude/commands/<name>.md у репо."],
["context: fork у SKILL.md?","Skill виконується в ізольованому субагенті, вивід не засмічує основний контекст."],
["allowed-tools у SKILL.md?","Pre-approve: перелічені інструменти виконуються без запиту дозволу. Не обмежує — для заборони є disallowed-tools."],
["Skill vs CLAUDE.md?","Skill — на вимогу для задачі; CLAUDE.md — завжди завантажені стандарти."],
["Конвенції для **/*.test.tsx по всьому репо?",".claude/rules/ з frontmatter paths (glob)."],
["Моноліт → мікросервіси?","Plan mode."],
["Баг в одній функції з відомим stack trace?","Пряме виконання."],
["Interview pattern?","Попросити Claude спершу поставити питання про вимоги в незнайомому домені."],
["CI pipeline зависає в очікуванні вводу?","-p / --print."],
["Структурований вивід у CI?","--output-format json + --json-schema."],
["Чому окремий інстанс для review?","Генеруюча сесія зберігає своє міркування і гірше знаходить власні помилки."],
["Дублікати коментарів після нових комітів?","Передати попередні знахідки, просити лише нові/невиправлені."],
["'Be conservative' зменшить false positives?","Ні. Потрібні явні критерії, що репортити і що ні."],
["Скільки few-shot прикладів?","2–4 цільові на неоднозначні випадки, з поясненням чому."],
["Найнадійніший спосіб отримати валідний JSON?","Логіка іспиту: tool_use з input_schema + forced tool_choice (або structured outputs). Реально на Opus/Sonnet 5.5 forced tool_choice → 400, тому там structured outputs (output_config.format) або auto + strict: true."],
["Що schema НЕ гарантує?","Семантичну коректність (суми, правильні поля)."],
["Модель вигадує відсутні значення?","Зробити поля nullable/optional."],
["Розширювані категорії в enum?","Додати \"other\"/\"unclear\" + поле деталізації."],
["Retry з чим?","Документ + невдала спроба + конкретні помилки валідації."],
["Коли retry марний?","Коли інформації немає в документі."],
["Batch API: знижка і вікно?","−50%, зазвичай < 1 год, але гарантія лише 24 год — без гарантій латентності."],
["Batch API: багатоходовий tool use?","Не підтримується в межах одного запиту."],
["Частковий збій батчу?","Переподати лише невдалі за custom_id."],
["Pre-merge перевірка через Batch?","Ні — блокуюча задача, лишити sync."],
["Прогресивна сумаризація губить суми й дати?","Persistent case facts блок."],
["Lost in the middle — що робити?","Ключові факти/summary на початок, чіткі заголовки."],
["Клієнт просить людину?","Ескалювати одразу."],
["Sentiment як критерій ескалації?","Ні. Явні критерії (запит людини, policy gap, нема прогресу, поріг повноважень)."],
["Два клієнти з однаковим ім'ям?","Попросити додатковий ідентифікатор."],
["Субагент впав по таймауту?","Структурована помилка: тип, запит, часткові результати, альтернативи."],
["Synthesis часто перевіряє прості факти?","Вузький scoped verify_fact tool."],
["Модель 'забуває' знайдені класи в довгій сесії?","Scratchpad-файл, summary між фазами, субагенти, /compact."],
["97% точності — прибрати human review?","Ні, спершу точність по типах документів і полях + stratified sampling."],
["Конфліктні статистики з двох джерел?","Показати обидва з атрибуцією (і датами)."],
["Prompt caching: що кешувати?","Стабільний префікс: tools, system, великі документи; змінне — в кінець."],
["Handoff людині має містити?","Customer ID, суть, root cause, що зроблено, суму, чому ескалація, рекомендовану дію."],
["Агент ігнорує MCP-інструмент і юзає Grep?","Покращити опис MCP-інструменту."],
["Власний MCP для GitHub?","Ні — готовий сервер; власний лише для унікальних workflow."]
];
