window.CONTENT = window.CONTENT || [];
window.CONTENT.push(
{ id:"overview", group:"Старт", title:"Огляд іспиту", icon:"◎", html:`
<p class="lead">Claude Certified Architect – Foundations (CCA-F) перевіряє, чи вмієш ти <b>проєктувати production-рішення на Claude</b>: агентні цикли, мультиагентні системи, інструменти та MCP, Claude Code в команді й CI, промпти зі структурованим виводом, керування контекстом і надійність. Це не тест на запам'ятовування API — це тест на <b>архітектурні рішення і компроміси</b>.</p>

<h2>Формат</h2>
<table>
<tr><th>Параметр</th><th>Значення</th></tr>
<tr><td>Кількість питань</td><td>60, multiple choice (один найкращий варіант із 4)</td></tr>
<tr><td>Час</td><td>120 хвилин (≈2 хв на питання)</td></tr>
<tr><td>Прохідний бал</td><td>720 зі шкали 100–1000 (scaled score)</td></tr>
<tr><td>Структура</td><td>Сценарна: на кожну спробу випадково обирається <b>4 сценарії з 6</b>, питання прив'язані до них</td></tr>
<tr><td>Штраф за неправильну</td><td>Немає — завжди відповідай на всі питання</td></tr>
</table>
<p class="muted">Назва/ціна/умови реєстрації в різних джерелах відрізняються (CCA-F / CCA-001; доступ через Claude Partner Network). Перед реєстрацією звір з офіційним exam guide.</p>

<h2>Домени та вага</h2>
<div class="bars">
<div class="bar"><span>1. Agentic Architecture &amp; Orchestration</span><i style="--w:27%"></i><b>27%</b></div>
<div class="bar"><span>3. Claude Code Configuration &amp; Workflows</span><i style="--w:20%"></i><b>20%</b></div>
<div class="bar"><span>4. Prompt Engineering &amp; Structured Output</span><i style="--w:20%"></i><b>20%</b></div>
<div class="bar"><span>2. Tool Design &amp; MCP Integration</span><i style="--w:18%"></i><b>18%</b></div>
<div class="bar"><span>5. Context Management &amp; Reliability</span><i style="--w:15%"></i><b>15%</b></div>
</div>
<p>Домени 1 + 3 + 4 = 67% іспиту. Але сценарії змішують домени: одне питання про customer support агента може перевіряти і hooks (D1), і описи інструментів (D2), і ескалацію (D5).</p>

<h2>6 сценаріїв</h2>
<table>
<tr><th>Сценарій</th><th>Що перевіряють найчастіше</th></tr>
<tr><td>Customer Support Resolution Agent</td><td>Agent SDK, MCP-інструменти (get_customer, lookup_order, process_refund, escalate_to_human), програмні гарантії, ескалація, handoff</td></tr>
<tr><td>Code Generation with Claude Code</td><td>CLAUDE.md, slash-команди, skills, rules, plan mode, ітеративне уточнення</td></tr>
<tr><td>Multi-Agent Research System</td><td>Coordinator + subagents, декомпозиція, передача контексту, помилки, provenance</td></tr>
<tr><td>Developer Productivity with Claude (Agent SDK)</td><td>Built-in tools (Read/Grep/Glob/Edit/Bash), MCP, дослідження великих кодових баз</td></tr>
<tr><td>Claude Code for CI/CD</td><td>-p, --output-format json, --json-schema, незалежний review, Batch API</td></tr>
<tr><td>Structured Data Extraction</td><td>tool_use + JSON Schema, валідація, retry, few-shot, confidence, human review</td></tr>
</table>

<h2>Як думає іспит — 12 золотих правил</h2>
<ol class="rules">
<li><b>Детермінізм &gt; промпт.</b> Якщо правило <i>обов'язково</i> має виконуватись (верифікація, ліміт суми, політика) — програмна гарантія (hook, prerequisite gate), а не «додати в system prompt».</li>
<li><b>Цикл агента керується <code>stop_reason</code>,</b> а не парсингом тексту чи лічильником ітерацій.</li>
<li><b>Субагенти не мають спільної пам'яті.</b> Все потрібне — явно в промпт субагента.</li>
<li><b>Опис інструменту — головний механізм вибору інструменту.</b> Погано обирає — спершу покращ description.</li>
<li><b>Менше інструментів на агента</b> (4–5 релевантних) краще, ніж 18 «на всяк випадок».</li>
<li><b>Помилки — структуровані</b> (тип, чи retryable, що пробували, часткові результати). Не мовчати і не валити весь workflow.</li>
<li><b>Shared конфіг — у репозиторії</b> (.claude/, .mcp.json, CLAUDE.md проєкту), персональне — у ~/.</li>
<li><b>Plan mode</b> — для великих/архітектурних/багатофайлових змін; пряме виконання — для чітких локальних.</li>
<li><b>Явні критерії &gt; розмиті інструкції</b> («be conservative», «only high-confidence» не працюють).</li>
<li><b>Schema гарантує синтаксис, не семантику.</b> Потрібна валідація + retry з конкретною помилкою.</li>
<li><b>Batch API — тільки для неблокуючих задач</b> (нічні звіти), не для pre-merge перевірок.</li>
<li><b>Ескалація — за явними критеріями</b>, а не за sentiment чи self-reported confidence. Клієнт просить людину — ескалюй одразу.</li>
</ol>

<h2>Як відповідати на питання</h2>
<ul>
<li>Шукай <b>корінну причину</b>, а не симптом. «Агент пропускає крок у 12% випадків» → потрібна гарантія, а не краща інструкція.</li>
<li>Обирай <b>найменш інвазивне, але достатнє</b> рішення. Якщо проблема в описі інструменту — не будуй окремий routing-класифікатор.</li>
<li>Відкидай варіанти з <b>абсолютами</b> й «магічними» підходами: «натренувати окрему модель», «збільшити max_tokens», «додати більше ретраїв».</li>
<li>Слова-маркери: <i>«гарантувати», «завжди», «compliance», «фінансова операція»</i> → програмне рішення. <i>«Команда», «кожен розробник», «при клонуванні»</i> → project-level у репо. <i>«Без участі людини», «у pipeline»</i> → -p / headless.</li>
</ul>

<h2>План підготовки (3–4 тижні)</h2>
<table>
<tr><th>Тиждень</th><th>Фокус</th></tr>
<tr><td>1</td><td>Домен 1 + Домен 2. Збери власний агентний цикл з 2–3 інструментами, повертай structured errors.</td></tr>
<tr><td>2</td><td>Домен 3. Налаштуй Claude Code у тестовому репо: CLAUDE.md, .claude/rules/, команда, skill, hook, .mcp.json, запуск з -p.</td></tr>
<tr><td>3</td><td>Домени 4 + 5. Extraction через tool_use з JSON Schema, валідація + retry, Batch API.</td></tr>
<tr><td>4</td><td>Тестові іспити в режимі «Повний іспит», розбір кожної помилки, картки, шпаргалка анти-патернів.</td></tr>
</table>
`},

{ id:"d1", group:"Домени", title:"D1 · Agentic Architecture & Orchestration", weight:"27%", icon:"①", html:`
<p class="lead">Найважчий за вагою домен. Агентний цикл, coordinator–subagent, передача контексту, програмні гарантії, hooks, декомпозиція, сесії.</p>

<h2 id="d1-1">1.1 Агентний цикл (agentic loop)</h2>
<p>Агент = цикл: відправити запит → якщо модель просить інструмент, виконати його → додати результат в історію → повторити, поки модель не закінчить.</p>
<pre><code class="lang-py">messages = [{"role": "user", "content": task}]
while True:
    resp = client.messages.create(model=MODEL, max_tokens=4096,
                                  system=SYSTEM, tools=TOOLS, messages=messages)
    messages.append({"role": "assistant", "content": resp.content})

    if resp.stop_reason == "tool_use":
        results = []
        for block in resp.content:
            if block.type == "tool_use":
                out = run_tool(block.name, block.input)
                results.append({"type": "tool_result",
                                "tool_use_id": block.id,
                                "content": out})
        messages.append({"role": "user", "content": results})
        continue                       # модель сама вирішить, що далі
    if resp.stop_reason == "pause_turn":
        continue                       # server-tool ліміт: контент уже додано, повторити запит
    if resp.stop_reason == "max_tokens":
        ...                            # відповідь неповна — не вважати завершенням
    break                              # end_turn → задача завершена (refusal тощо — обробити окремо)</code></pre>

<h3>Значення <code>stop_reason</code></h3>
<table>
<tr><th>stop_reason</th><th>Що означає</th><th>Що робити</th></tr>
<tr><td><code>tool_use</code></td><td>Модель хоче викликати інструмент(и)</td><td>Виконати всі tool_use блоки, повернути tool_result, продовжити цикл</td></tr>
<tr><td><code>end_turn</code></td><td>Модель завершила відповідь</td><td>Вийти з циклу</td></tr>
<tr><td><code>max_tokens</code></td><td>Обрізано лімітом токенів</td><td>Відповідь неповна — збільшити ліміт / продовжити</td></tr>
<tr><td><code>stop_sequence</code></td><td>Зустріли stop sequence</td><td>Обробити згідно з логікою</td></tr>
<tr><td><code>pause_turn</code></td><td>Цикл server tools (напр. web search) досяг ліміту ітерацій (default 10)</td><td>Додати <code>response.content</code> без змін як assistant-повідомлення і відправити знову (без нового user-повідомлення), щоб модель продовжила</td></tr>
<tr><td><code>model_context_window_exceeded</code></td><td>Відповідь заповнила контекстне вікно</td><td>Вважати обрізаною, як max_tokens</td></tr>
<tr><td><code>refusal</code></td><td>Модель відмовилась</td><td>Обробити як відмову</td></tr>
</table>

<div class="key"><b>Ключове:</b> результати інструментів додаються в історію повідомлень як <code>tool_result</code> блоки в user-повідомленні, з тим самим <code>tool_use_id</code>. Без цього модель «не бачить», що інструмент виконано, і може зациклитись. Якщо в одній відповіді кілька tool_use — повертай <b>усі</b> результати в одному user-повідомленні.</div>

<div class="trap"><b>Анти-патерни (дистрактори на іспиті):</b>
<ul>
<li>Визначати завершення через парсинг тексту («якщо відповідь містить DONE…»).</li>
<li>Довільний ліміт ітерацій як <i>основний</i> механізм зупинки (страховочний cap — ок, але не головний).</li>
<li>Перевіряти «чи є текст у відповіді» як ознаку завершення — модель може писати текст і разом з тим викликати інструмент.</li>
<li>Жорстко зашита послідовність інструментів замість того, щоб модель вирішувала на основі результатів.</li>
</ul></div>

<h3>Model-driven vs pre-configured</h3>
<p>В агентному циклі <b>модель сама вирішує</b>, який інструмент викликати наступним, ґрунтуючись на контексті. Це відрізняє агент від фіксованого pipeline. Використовуй жорсткі послідовності лише там, де порядок критичний (і тоді — з програмним контролем).</p>

<h2 id="d1-2">1.2 Coordinator–subagent (hub-and-spoke)</h2>

<ul>
<li><b>Coordinator</b> декомпозує задачу, вирішує яких субагентів запускати, передає їм контекст, агрегує результати, обробляє помилки, ітерує якщо є прогалини.</li>
<li><b>Вся комунікація йде через координатора</b> — це дає observability, єдину точку обробки помилок і контроль якості.</li>
<li><b>Субагенти мають ізольований контекст</b>: вони НЕ успадковують історію координатора і не бачать один одного. (Виняток у нових версіях — fork-субагент, що копіює розмову; але для іспиту і для якості — передавай потрібне явно.)</li>
<li>Координатор має <b>динамічно</b> обирати субагентів за складністю запиту, а не завжди проганяти весь ланцюжок.</li>
</ul>
<div class="trap"><b>Ризик: надто вузька декомпозиція.</b> Задача «вплив AI на creative industries» → координатор створює підзадачі лише про digital art, graphic design, photography. Субагенти відпрацювали ідеально, але звіт покриває тільки візуальне мистецтво (без музики, кіно, літератури, геймдеву). <b>Корінна причина — декомпозиція координатора</b>, а не субагенти пошуку чи синтезу.</div>
<p>Лікування: координатор після синтезу перевіряє покриття (gap analysis) і запускає додаткові раунди; у промпті координатора — явна вимога покрити всі підобласті.</p>

<h2 id="d1-3">1.3 Виклик субагентів і передача контексту</h2>
<ul>
<li>У Claude Agent SDK і Claude Code субагенти запускаються інструментом <b>Agent</b> (до v2.1.63 він називався <b>Task</b>; назва <code>Task</code> досі працює як alias, тож на іспиті і в старих матеріалах зустрінеш саме «Task»). Сам Agent не потребує дозволу, але <b>інструменти, якими користуються субагенти</b>, мають бути дозволені (<code>allowedTools</code> / hooks / <code>can_use_tool</code>): <code>tools</code> в AgentDefinition лише обмежує набір субагента і нічого не auto-approve-ить — у headless-режимі недозволені виклики відхиляються. <i>Exam guide при цьому формулює: «allowedTools координатора має містити Task» — на іспиті це очікувана відповідь.</i> Нюанс: <code>allowedTools</code> лише auto-approve-ить інструменти і сам не обмежує набір — для обмеження є <code>disallowedTools</code> / <code>tools</code> в AgentDefinition.</li>
<li>Субагента описують через <b>AgentDefinition</b>: <code>description</code> (коли використовувати), <code>prompt</code> (system prompt), <code>tools</code> (обмежений набір), опційно <code>model</code>.</li>
<li><b>Паралельність:</b> координатор видає кілька Agent- (Task-) викликів <i>в одній відповіді</i> — вони виконуються паралельно. Послідовні виклики в різних ходах = повільно.</li>
<li><b>Контекст передається явно</b> в промпті субагента: повні результати попередніх кроків, обмеження, формат відповіді, критерії якості. Відокремлюй дані від метаданих (URL, назва документа, сторінка) — це потрібно для атрибуції.</li>
<li>Промпт субагента має описувати <b>ціль і критерії якості</b>, а не покрокову інструкцію — щоб субагент міг адаптуватися.</li>
</ul>
<pre><code class="lang-py">options = ClaudeAgentOptions(
    allowed_tools=["Agent", "Read", "Grep", "Glob", "WebSearch", "WebFetch"],
    agents={
        "web-researcher": AgentDefinition(
            description="Searches the web for sources on a given subtopic. "
                        "Use for any fact-finding that needs external sources.",
            prompt="You research ONE subtopic. Return findings as JSON: "
                   "[{claim, source_url, source_title, published_date, excerpt}]",
            tools=["WebSearch", "WebFetch"],
        ),
        "doc-analyst": AgentDefinition(
            description="Analyzes local documents provided by path.",
            prompt="...", tools=["Read", "Grep", "Glob"],
        ),
    },
)</code></pre>
<div class="trap">Пастка: «субагент автоматично бачить, що знайшли інші субагенти / що обговорював координатор». <b>Ні.</b> Якщо synthesis-агенту потрібні результати search-агента — координатор має покласти їх у його промпт.</div>

<h2 id="d1-4">1.4 Багатокрокові workflow: гарантії та handoff</h2>
<h3>Програмна гарантія vs промпт</h3>
<table>
<tr><th></th><th>Prompt-based guidance</th><th>Programmatic enforcement</th></tr>
<tr><td>Як</td><td>Інструкція в system prompt, few-shot</td><td>Hook, prerequisite gate, перевірка в коді інструменту</td></tr>
<tr><td>Надійність</td><td>Імовірнісна (працює в ~90-99%)</td><td>Детермінована (за умови, що сам guard коректний і не падає)</td></tr>
<tr><td>Коли</td><td>Стиль, пріоритети, м'які преференції</td><td>Compliance, безпека, фінанси, обов'язковий порядок кроків</td></tr>
</table>
<div class="ex"><b>Приклад з іспиту.</b> Support-агент у 12% випадків викликає <code>lookup_order</code>/<code>process_refund</code> без попередньої верифікації клієнта через <code>get_customer</code>. Що зробити?
<details><summary>Відповідь</summary><p><b>Програмний prerequisite:</b> блокувати <code>lookup_order</code> і <code>process_refund</code>, доки <code>get_customer</code> не повернув верифікований customer ID. Посилення system prompt, few-shot чи routing-класифікатор зменшать, але не усунуть пропуски — а тут фінансові операції, потрібна гарантія.</p></details></div>

<h3>Мультиконцерн-запити</h3>
<p>Клієнт в одному повідомленні: повернення за замовлення + зміна адреси + питання про акцію. Агент має <b>декомпозувати</b> на окремі питання, обробити кожне (можна паралельно використовуючи спільний контекст клієнта) і дати <b>одну зведену відповідь</b>.</p>

<h3>Структурований handoff людині</h3>
<p>Оператор, що приймає ескалацію, <b>не бачить транскрипт</b> розмови. Тому handoff має бути самодостатнім:</p>
<pre><code class="lang-json">{
  "customer_id": "C-48213",
  "verified": true,
  "issue_summary": "Подвійне списання за замовлення #9921",
  "root_cause": "Платіж пройшов двічі через таймаут шлюзу",
  "actions_taken": ["lookup_order", "перевірка транзакцій"],
  "amount_in_question": 742.00,
  "why_escalated": "Сума повернення > ліміту автоматичних повернень ($500)",
  "recommended_action": "Повернути дубль платежу $742",
  "customer_sentiment_note": "Клієнт просив вирішити сьогодні"
}</code></pre>

<h2 id="d1-5">1.5 Hooks в Agent SDK</h2>
<table>
<tr><th>Hook</th><th>Коли спрацьовує</th><th>Типове застосування</th></tr>
<tr><td><code>PreToolUse</code></td><td>Перед викликом інструменту</td><td>Блокувати порушення політики (refund &gt; $500 → заблокувати і перенаправити на escalate), валідація аргументів, prerequisite-перевірки</td></tr>
<tr><td><code>PostToolUse</code></td><td>Після виконання, до того як результат побачить модель</td><td>Нормалізація даних (Unix timestamp → ISO 8601, числові статус-коди → назви), обрізання зайвих полів, маскування PII</td></tr>
<tr><td><code>UserPromptSubmit</code></td><td>При надходженні промпта</td><td>Додавання контексту, фільтрація</td></tr>
<tr><td><code>Stop</code> / <code>SubagentStop</code></td><td>Агент/субагент завершує</td><td>Перевірка, що задача справді виконана; логування</td></tr>
<tr><td><code>PreCompact</code>, <code>Notification</code>, <code>PostToolUseFailure</code>, <code>SubagentStart</code>, <code>SessionStart</code>/<code>SessionEnd</code></td><td>Компакція / сповіщення / збій інструменту / старт субагента / сесія (SessionStart/End в Agent SDK — лише TypeScript; у Python — shell-hooks Claude Code)</td><td>Збереження стану, ініціалізація</td></tr>
</table>
<pre><code class="lang-py">async def enforce_refund_limit(input_data, tool_use_id, context):
    if input_data["tool_name"].endswith("__process_refund") and \\
       input_data["tool_input"].get("amount", 0) &gt; 500:
        return {"hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason":
                "Refunds over $500 require a human. Call escalate_to_human."}}
    return {}

async def normalize_dates(input_data, tool_use_id, context):
    # PostToolUse: різні MCP-сервери повертають дати у різних форматах
    normalized = ...  # привести все до ISO 8601
    return {"hookSpecificOutput": {"hookEventName": "PostToolUse",
            "updatedMCPToolOutput": normalized}}  # замінює результат; additionalContext лише дописує

options = ClaudeAgentOptions(hooks={
    "PreToolUse":  [HookMatcher(matcher="mcp__support__process_refund", hooks=[enforce_refund_limit])],
    "PostToolUse": [HookMatcher(matcher="mcp__.*", hooks=[normalize_dates])],
})</code></pre>
<div class="trap"><b>Пастки в коді hooks:</b> MCP-інструменти мають повне ім'я <code>mcp__&lt;server&gt;__&lt;tool&gt;</code>. Matcher із самих літер, цифр і <code>_</code> порівнюється як точний рядок, тому <code>"process_refund"</code> не спрацює для <code>mcp__support__process_refund</code> (пиши повне ім'я або regex <code>mcp__support__.*</code>). Якщо callback кидає виняток (напр. KeyError на відсутньому полі), дія за замовчуванням <b>не блокується</b>, тож пиши guard обережно (<code>.get()</code>) і перевір у SDK опцію fail-closed.</div>
<div class="tip">Маркер на іспиті: «різні інструменти повертають дані в різних форматах, модель плутається» → <b>PostToolUse</b> нормалізація. «Треба гарантовано не допустити дію» → <b>PreToolUse</b>.</div>

<h2 id="d1-6">1.6 Стратегії декомпозиції задач</h2>
<table>
<tr><th>Підхід</th><th>Коли</th></tr>
<tr><td><b>Prompt chaining</b> (фіксований послідовний pipeline)</td><td>Передбачувані багатоаспектні задачі: code review (кожен файл → потім cross-file), extraction → validation → summary</td></tr>
<tr><td><b>Dynamic adaptive decomposition</b></td><td>Відкриті задачі: дослідження, «додай тести до legacy-коду» — спершу скласти карту, знайти high-impact області, план адаптується до знахідок</td></tr>
</table>
<div class="ex"><b>Приклад з іспиту.</b> Review PR з 14 файлів одним проходом дає непослідовну глибину, пропущені баги і суперечливі коментарі (в одному файлі патерн позначений, в іншому такий самий — ні).
<details><summary>Відповідь</summary><p>Розбити на <b>per-file локальні проходи</b> (кожен файл аналізується з повною увагою) + <b>окремий cross-file integration pass</b> (потоки даних між файлами, контракти). Причина — attention dilution у великому контексті. Не допоможе: більший контекст, «будь уважнішим» у промпті, кілька прогонів того самого запиту з голосуванням.</p></details></div>

<h2 id="d1-7">1.7 Сесії: resume, fork, свіжий старт</h2>
<ul>
<li><code>--resume &lt;session-id|name&gt;</code> (CLI) / <code>resume</code> в SDK — продовжити іменовану сесію з усією історією. <code>--continue</code> / <code>-c</code> — останню сесію в директорії.</li>
<li><code>fork_session</code> — відгалузити сесію від спільної точки, щоб дослідити <b>два різні підходи</b> (напр. дві стратегії рефакторингу) без взаємного забруднення контексту.</li>
<li>Після resume <b>повідом агента про зміни</b>: «файли X, Y змінились після нашої останньої сесії» — щоб він перечитав їх, а не покладався на застарілі tool results.</li>
<li>Якщо попередні tool results <b>застаріли</b> (код суттєво змінився) — краще <b>нова сесія зі структурованим summary</b> знахідок, ніж resume з купою неактуального контексту.</li>
</ul>
`}
);
