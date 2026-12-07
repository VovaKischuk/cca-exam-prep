window.CONTENT = window.CONTENT || [];
window.CONTENT.push(
{ id:"d4", group:"Домени", title:"D4 · Prompt Engineering & Structured Output", weight:"20%", icon:"④", html:`
<p class="lead">Явні критерії, few-shot, структурований вивід через tool_use і JSON Schema, валідація і retry, Message Batches API, багатопрохідний review.</p>

<h2 id="d4-1">4.1 Явні критерії для точності</h2>
<p>Розмиті інструкції («be conservative», «only report high-confidence findings», «check that comments are accurate») <b>не знижують false positives</b>. Працюють <b>конкретні критерії</b>: що саме репортити, що пропускати, з прикладами.</p>
<div class="cmp">
<div class="bad"><b>Розмито</b><pre><code>Check that code comments are accurate.
Be conservative and only flag
important issues.</code></pre></div>
<div class="good"><b>Явно</b><pre><code>Flag a comment ONLY when the behavior it
claims contradicts what the code does
(e.g. "returns null on miss" but code throws).
Do NOT flag: style, typos, missing comments,
outdated TODOs.
Severity: CRITICAL = data loss/security,
HIGH = wrong result, LOW = misleading docs.</code></pre></div>
</div>
<ul>
<li><b>Високий рівень false positives руйнує довіру</b> розробників — вони починають ігнорувати й справжні знахідки.</li>
<li>Тактика: <b>тимчасово вимкнути</b> категорії з високим FP (напр. «стиль»), поки покращуєш промпт для них, щоб зберегти довіру до точних категорій.</li>
<li>Визначай <b>severity з конкретними прикладами</b> коду для кожного рівня.</li>
</ul>

<h2 id="d4-2">4.2 Few-shot prompting</h2>
<ul>
<li>Найефективніша техніка для <b>стабільного формату</b> виводу, коли детальні інструкції вже не допомагають.</li>
<li><b>2–4 цільові приклади</b> на <b>неоднозначні випадки</b>, з поясненням, <i>чому</i> обрано саме таку дію (а не лише відповідь) — модель узагальнює судження на нові випадки.</li>
<li>Приклади мають бути <b>різноманітними</b>, щоб модель не копіювала один шаблон; показуй і «що репортити», і «що НЕ репортити» (прийнятні патерни vs справжні проблеми).</li>
<li>В extraction: приклади для <b>різних структур документів</b> (inline-цитати vs бібліографія, таблиці vs проза) зменшують галюцинації і пропущені поля.</li>
<li>Огортай приклади в XML-теги: <code>&lt;example&gt;</code>, <code>&lt;examples&gt;</code>.</li>
</ul>
<pre><code class="lang-xml">&lt;examples&gt;
&lt;example&gt;
Customer: "I was charged twice and I want a manager NOW."
Decision: escalate_to_human
Why: explicit request for a human — honor it immediately,
     even though the double charge is resolvable.
&lt;/example&gt;
&lt;example&gt;
Customer: "This is ridiculous, my package is 2 days late!!"
Decision: resolve (lookup_order → explain delay → offer tracking)
Why: frustration alone is not an escalation criterion;
     issue is within standard policy.
&lt;/example&gt;
&lt;/examples&gt;</code></pre>

<h2 id="d4-3">4.3 Структурований вивід: tool_use + JSON Schema</h2>
<p>Найнадійніший спосіб отримати валідний JSON — визначити «інструмент», чий <code>input_schema</code> і є бажаною структурою, і змусити модель його викликати.</p>
<pre><code class="lang-py">tools = [{
  "name": "record_invoice",
  "description": "Record extracted invoice fields.",
  "input_schema": {
    "type": "object",
    "properties": {
      "invoice_number": {"type": "string"},
      "vendor":         {"type": "string"},
      "issue_date":     {"type": ["string", "null"], "description": "ISO 8601 or null if absent"},
      "currency":       {"type": "string", "enum": ["USD", "EUR", "UAH", "other"]},
      "currency_other": {"type": ["string", "null"]},
      "line_items": {"type": "array", "items": {
          "type": "object",
          "properties": {"desc": {"type": "string"}, "amount": {"type": "number"}},
          "required": ["desc", "amount"]}},
      "stated_total":     {"type": "number"},
      "calculated_total": {"type": "number"},
      "conflict_detected": {"type": "boolean"},
      "confidence": {"type": "string", "enum": ["high", "medium", "low"]}
    },
    "required": ["invoice_number", "vendor", "line_items", "stated_total"]
  }
}]
resp = client.messages.create(model=MODEL, tools=tools,
          tool_choice={"type": "tool", "name": "record_invoice"},
          messages=[{"role": "user", "content": doc_text}], max_tokens=2048)
data = next(b.input for b in resp.content if b.type == "tool_use")</code></pre>
<div class="trap">⚠️ <b>Реальні API 2026:</b> forced <code>tool_choice</code> (<code>"any"</code> / <code>{"type":"tool"}</code>) повертає 400 на Opus 5.5, Sonnet 5.5, Fable 5.1/5.2 і Mythos 5.1/5.2, а також разом із ручним thinking (<code>thinking.type: "enabled"</code>). На таких моделях: <code>tool_choice: "auto"</code> + <code>strict: true</code> на інструменті або structured outputs (<code>output_config.format</code>). На іспиті «tool_use + forced tool_choice» лишається правильною відповіддю за логікою exam guide.</div>
<div class="key"><b>Schema усуває синтаксичні помилки, але НЕ семантичні.</b> JSON буде валідним, але line_items можуть не сумуватись у total, значення можуть потрапити не в те поле. Потрібна програмна валідація.</div>
<h3>Дизайн схеми</h3>
<ul>
<li><b>Nullable / optional поля</b> для інформації, якої може не бути в документі → модель не <b>вигадує</b> значення, щоб заповнити required-поле.</li>
<li><b>enum + "unclear" / "other"</b> + поле деталізації (<code>currency_other</code>) для розширюваних категорій.</li>
<li>Поля для самоперевірки: <code>calculated_total</code> поряд зі <code>stated_total</code>, <code>conflict_detected</code>.</li>
<li>Варіанти форматування (дати, одиниці) — нормалізуй через інструкції у промпті поряд зі strict schema.</li>
<li><code>tool_choice: "any"</code> — коли є кілька схем (рахунок / договір / квитанція) і тип невідомий: гарантований виклик, модель обирає схему.</li>
<li>Альтернатива: <b>structured outputs</b> (параметр <code>output_config: {format: {type: "json_schema", schema: {...}}}</code> / <code>strict: true</code> на інструменті; GA на всіх актуальних моделях) — constrained decoding гарантує відповідність схемі.</li>
<li><b>Вимоги strict-режиму:</b> <code>additionalProperties: false</code> на кожному object; рекурсивні схеми, <code>oneOf</code>, <code>not</code> не підтримуються; числові/довжинні обмеження (<code>minimum</code>, <code>maxLength</code>) декодуванням не гарантуються — валідуй їх у коді. Перше використання нової схеми додає латентність (компіляція граматики, потім кеш).</li>
</ul>

<h2 id="d4-4">4.4 Валідація, retry і feedback loops</h2>
<pre><code class="lang-py">for attempt in range(3):
    data = extract(doc, feedback)
    errors = validate(data)       # суми, формати дат, перехресні правила
    if not errors:
        break
    feedback = (f"Your previous extraction:\\n{json.dumps(data)}\\n"
                f"Failed validation:\\n- " + "\\n- ".join(errors) +
                "\\nRe-read the document and fix ONLY these issues.")</code></pre>
<ul>
<li><b>Retry з конкретною помилкою:</b> передати оригінальний документ + невдалу спробу + <b>що саме</b> не так. «Спробуй ще раз» без деталей — малоефективно.</li>
<li><b>Retry марний, коли інформації немає в документі</b> (вона в іншому файлі/додатку). Тоді — null + прапорець, або запит на інший документ, а не 5 ретраїв.</li>
<li>Retry ефективний для <b>помилок формату/структури</b> (дата не в ISO, поле не туди).</li>
<li>Поле <code>detected_pattern</code> у знахідках review → можна аналізувати, які патерни розробники найчастіше відхиляють (dismiss), і цілеспрямовано покращувати промпт.</li>
</ul>

<h2 id="d4-5">4.5 Message Batches API</h2>
<table>
<tr><th>Характеристика</th><th>Значення</th></tr>
<tr><td>Вартість</td><td><b>−50%</b> від звичайних цін</td></tr>
<tr><td>Затримка</td><td>Більшість батчів — менше ніж за годину, але гарантії немає: ліміт <b>24 години</b>, після чого незавершені запити expire (і не оплачуються)</td></tr>
<tr><td>Кореляція</td><td>Кожен запит має <code>custom_id</code> → зіставлення результатів з вхідними документами</td></tr>
<tr><td>Обмеження</td><td>Кожен запит — один незалежний виклик Messages API: <b>немає багатоходового tool calling</b> всередині запиту (не можна виконати інструмент і продовжити)</td></tr>
<tr><td>Результати</td><td>Зберігаються 29 днів; до 100 000 запитів / 256 MB на батч</td></tr>
</table>
<div class="cmp">
<div class="good"><b>Підходить</b><ul><li>Нічні звіти про technical debt</li><li>Щотижневий аудит</li><li>Масова extraction 10 000 документів за ніч</li><li>Генерація тестів на ніч</li></ul></div>
<div class="bad"><b>Не підходить</b><ul><li>Блокуючі pre-merge перевірки (розробник чекає)</li><li>Чат у реальному часі</li><li>Агентні цикли з інструментами</li></ul></div>
</div>
<ul>
<li>Плануй вікно подачі під SLA: якщо результат треба до 9:00, а обробка може тривати до 24 год — подавай заздалегідь (напр. частинами кожні 4 год).</li>
<li>Збої: <b>повторно подати лише невдалі</b> запити за <code>custom_id</code> (напр. розбити задовгі документи на частини).</li>
<li><b>Спочатку відточи промпт на вибірці</b> (sync), потім запускай великий батч — інакше ризикуєш дорого переробляти все.</li>
</ul>
<div class="ex"><b>Приклад з іспиту.</b> Менеджер пропонує перевести на Batch API обидва workflow: блокуючу pre-merge перевірку і нічний звіт про tech debt, щоб зекономити 50%.
<details><summary>Відповідь</summary><p>Batch — <b>тільки для нічних звітів</b>. Pre-merge лишається синхронним, бо розробник чекає результату, а batch не гарантує час. «Batch для обох з fallback на таймаут» — ускладнення без потреби.</p></details></div>

<h3>Prompt caching (суміжна тема)</h3>
<ul>
<li><code>cache_control: {"type": "ephemeral"}</code> на стабільному префіксі (system prompt, інструменти, великі документи) → кешовані токени читаються значно дешевше (базово 0.1× ціни; на частині моделей 5.x, напр. Opus/Sonnet 5.5 і Fable, — ще дешевше) і швидше. Запис у кеш: 1.25× (5 хв) / 2× (1 год). До 4 breakpoints.</li>
<li><b>Мінімальна довжина префікса</b> залежить від моделі (сотні–тисячі токенів, напр. 1024 на Sonnet 4.6, 4096 на Haiku 4.5): коротший префікс <b>мовчки не кешується</b>, без помилки. Є й automatic caching: top-level <code>cache_control</code> сам ставить і зсуває breakpoint на кінець розмови (займає один із 4 слотів).</li>
<li>TTL за замовчуванням 5 хв (є <code>"ttl": "1h"</code>). Кеш працює за <b>точним префіксом</b>: змінні частини — в кінець.</li>
<li>Порядок кешування: tools → system → messages.</li>
</ul>

<h2 id="d4-6">4.6 Multi-instance і multi-pass review</h2>
<ul>
<li><b>Self-review обмежений:</b> модель, що згенерувала відповідь, зберігає своє міркування і рідше ставить його під сумнів. Незалежний інстанс (без контексту генерації) ефективніший.</li>
<li><b>Multi-pass:</b> per-file локальний аналіз + окремий cross-file integration pass (потоки даних, контракти між модулями).</li>
<li><b>Verification pass:</b> модель додає confidence до кожної знахідки → поріг маршрутизації <b>калібрують на розміченому validation set</b> (high → автоматично, low → людині) + вибіркова перевірка high-confidence. Сирий self-reported confidence без калібрування — не критерій (див. 5.2).</li>
</ul>

<h3>Базові техніки промптингу (корисно знати)</h3>
<ul>
<li><b>Роль</b> у system prompt («You are a senior security reviewer…»).</li>
<li><b>XML-теги</b> для структури: <code>&lt;document&gt;</code>, <code>&lt;instructions&gt;</code>, <code>&lt;output_format&gt;</code>.</li>
<li><b>Довгі документи — на початку</b>, питання/інструкції — в кінці (покращує якість на довгому контексті).</li>
<li><b>Prefill</b> відповіді асистента (напр. <code>{</code>) для формату — <i>на моделях 4.6+ повертає 400, на старіших — несумісний з thinking</i>; використовуй structured outputs (output_config.format) або tool_use.</li>
<li><b>Chain of thought</b> / extended thinking для складного міркування. На нових моделях thinking — adaptive (глибину регулює <code>effort</code>); ручний <code>thinking.type: "enabled"</code> несумісний із forced tool_choice. Без thinking-API — теги <code>&lt;thinking&gt;</code> + <code>&lt;answer&gt;</code> у промпті.</li>
<li>Кажи, <b>що робити</b>, а не лише чого не робити; пояснюй <b>чому</b> правило існує.</li>
</ul>
`},

{ id:"d5", group:"Домени", title:"D5 · Context Management & Reliability", weight:"15%", icon:"⑤", html:`
<p class="lead">Збереження критичної інформації в довгих розмовах, ескалація, поширення помилок у мультиагентних системах, дослідження великих кодових баз, калібрування confidence і human review, provenance.</p>

<h2 id="d5-1">5.1 Збереження контексту</h2>
<ul>
<li><b>Прогресивна сумаризація губить деталі:</b> числа, дати, відсотки, суми, ID замовлень перетворюються на «клієнт хоче повернення». Рішення — окремий <b>persistent «case facts» блок</b> зі структурованими фактами, що не сумаризується і включається в кожен промпт.</li>
<li><b>Lost in the middle:</b> модель найкраще використовує інформацію на <b>початку і в кінці</b> довгого контексту. Ключові знахідки/summary — на початок, з чіткими заголовками секцій.</li>
<li><b>Tool results накопичуються:</b> lookup_order повертає 40+ полів, а потрібно 5 → обрізай (PostToolUse або в самому інструменті) до релевантних полів.</li>
<li>Передавай <b>повну історію</b> розмови в кожному запиті API — модель stateless.</li>
<li>Upstream-агенти мають повертати <b>структуровані дані</b> (ключові факти, цитати, метрики), а не багатослівну прозу, щоб downstream-агент з обмеженим бюджетом контексту отримав суть.</li>
</ul>
<pre><code class="lang-xml">&lt;case_facts&gt;
customer_id: C-48213 (verified)
order: #9921, placed 2026-11-02, total $742.00
issue: duplicate charge, 2 × $742.00 on 2026-11-02
customer_requests: refund duplicate; update shipping address
policy_limits: auto-refund ≤ $500
&lt;/case_facts&gt;</code></pre>

<h2 id="d5-2">5.2 Ескалація і неоднозначність</h2>
<table>
<tr><th>Ескалювати</th><th>НЕ критерій ескалації</th></tr>
<tr><td>Клієнт <b>явно просить людину</b> — одразу, без спроб «спершу вирішити»</td><td>Негативний sentiment / роздратування саме по собі</td></tr>
<tr><td>Політика мовчить або потрібен виняток (напр. price match з конкурентом, якого політика не описує)</td><td>Self-reported confidence моделі (погано калібрований)</td></tr>
<tr><td>Агент не може просунутися (повторні невдачі, бракує даних/доступу)</td><td>«Складність» на око</td></tr>
<tr><td>Дія вище порогу повноважень (refund &gt; ліміту)</td><td></td></tr>
</table>
<ul>
<li>Якщо клієнт роздратований, але проблема проста — <b>визнати емоцію і запропонувати рішення</b>; ескалювати, якщо він <b>повторно</b> наполягає на людині.</li>
<li><b>Кілька збігів клієнта</b> (два «Іван Петренко») — <b>попросити додатковий ідентифікатор</b> (email, номер замовлення), а не обирати евристикою («найновіший акаунт»).</li>
<li>Критерії ескалації — <b>явно в system prompt + few-shot приклади</b> граничних випадків.</li>
</ul>
<div class="ex"><b>Приклад з іспиту.</b> Агент ескалює прості випадки і сам береться за складні з винятками з політики. First-contact resolution 55% при цілі 80%.
<details><summary>Відповідь</summary><p><b>Явні критерії ескалації в system prompt з few-shot прикладами</b>, що показують, коли ескалювати, а коли вирішувати самому. Не: self-reported confidence score (погано калібрований), окремий класифікатор (надмірно до спроби простого фіксу), sentiment analysis (не корелює зі складністю).</p></details></div>

<h2 id="d5-3">5.3 Поширення помилок у мультиагентних системах</h2>
<pre><code class="lang-json">{
  "status": "partial_failure",
  "failure_type": "timeout",
  "attempted": {"query": "AI adoption in film production 2025", "sources_tried": 3},
  "partial_results": [{"claim": "...", "source": "..."}],
  "alternatives": ["narrow query to 'VFX studios'", "use industry reports DB"],
  "retryable": true
}</code></pre>
<div class="trap"><b>Два анти-патерни:</b>
<ul>
<li><b>Тихе пригнічення</b> — повернути порожній результат як «успіх». Координатор вирішить, що даних нема.</li>
<li><b>Завершити весь workflow</b> через одну невдачу субагента — втрачаються всі інші результати.</li>
</ul></div>
<ul>
<li>Помилка → <b>структурований контекст</b> координатору (тип, запит, часткові результати, альтернативи) → координатор вирішує: retry з іншим запитом, інший субагент, або продовжити з частковими даними.</li>
<li>Субагент <b>сам обробляє transient</b> помилки локально; координатору — тільки нерозв'язне.</li>
<li>У фінальному синтезі — <b>анотації покриття</b>: які теми добре підтверджені, а де прогалини через недоступні джерела.</li>
</ul>

<h2 id="d5-4">5.4 Контекст у дослідженні великих кодових баз</h2>
<ul>
<li><b>Деградація контексту</b> в довгих сесіях: модель починає казати про «типові патерни» замість конкретних класів, знайдених раніше, суперечить попереднім висновкам.</li>
<li><b>Scratchpad-файли</b>: записувати ключові знахідки у файл (NOTES.md / findings.md) і звертатися до нього в наступних питаннях — переживає компакцію і нові сесії.</li>
<li><b>Делегування субагентам</b> (Explore) для багатослівного дослідження: «знайди всі тест-файли», «простеж залежності refund flow» — основний агент тримає високорівневу координацію.</li>
<li><b>Summary перед наступною фазою:</b> підсумувати знахідки фази 1 і передати в контекст фази 2 замість усього сирого виводу.</li>
<li><code>/compact</code> — стиснути історію, коли контекст заповнився багатослівним виводом; <code>/clear</code> — почати заново.</li>
<li><b>На рівні API</b> (власний агент поза Claude Code): <b>context editing</b> (beta; автоматично прибирає старі tool results / thinking-блоки) і <b>server-side compaction</b> для довгих агентних циклів. Ключові факти (case facts) все одно тримай окремим блоком — компакція губить деталі.</li>
<li><b>Crash recovery:</b> кожен агент експортує стан у відомий файл (manifest); координатор при відновленні завантажує manifest і передає в промпти агентів.</li>
</ul>

<h2 id="d5-5">5.5 Human review і калібрування confidence</h2>
<ul>
<li><b>Агрегована точність маскує проблеми:</b> 97% загалом може означати 99% на рахунках і 70% на рукописних квитанціях. Міряй <b>по типах документів і по полях</b>, перш ніж зменшувати human review.</li>
<li><b>Stratified random sampling</b> high-confidence результатів (з кожного типу/шару) — щоб ловити нові патерни помилок, а не лише перевіряти low-confidence.</li>
<li><b>Field-level confidence</b>, <b>відкалібрований на розміченому validation set</b> → поріг маршрутизації: нижче порогу → людині.</li>
<li>Пріоритизуй для людей: низький confidence, неоднозначні/суперечливі джерела.</li>
</ul>

<h2 id="d5-6">5.6 Provenance (походження інформації)</h2>
<ul>
<li>Зберігай <b>claim → source</b> зв'язки через усі етапи (URL/назва документа, сторінка, цитата, дата). Субагенти мають повертати структуру, а не прозу без джерел — інакше synthesis втрачає атрибуцію.</li>
<li><b>Конфліктні дані</b> (джерело A: 34%, джерело B: 41%) — <b>не обирати довільно</b>: показати обидва значення з атрибуцією і, можливо, поясненням різниці (методологія, рік).</li>
<li><b>Дати публікації/збору даних</b> — щоб не сприйняти різницю в часі за суперечність («ринок $2B у 2021» vs «$5B у 2025» — це зростання, а не конфлікт).</li>
<li>Структуруй звіт: <b>підтверджені знахідки</b> окремо від <b>спірних</b>.</li>
<li>Рендер за типом контенту: фінансові дані — таблицями, новини — прозою, технічне — списками; не втискати все в один формат.</li>
</ul>
`}
);
