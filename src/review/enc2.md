# SECTION d3: D3 · Claude Code Configuration & Workflows

CLAUDE.md і пам'ять, slash-команди і skills, path-specific rules, plan mode, ітеративна робота, Claude Code в CI/CD.

## 3.1 Ієрархія CLAUDE.md

Рівень | Розташування | Хто бачить | 

Enterprise / managed policy | системний шлях, керує організація | Усі користувачі машини/організації | 

User | ~/.claude/CLAUDE.md | Тільки ти, у всіх проєктах. Не шариться через git | 

Project | ./CLAUDE.md або ./.claude/CLAUDE.md | Вся команда (в git) | 

Directory | ./packages/api/CLAUDE.md | Підвантажується, коли Claude працює з файлами в цій директорії | 

Local | ./CLAUDE.local.md | Тільки ти, тільки цей проєкт (додай у .gitignore). Завантажується після CLAUDE.md тієї ж директорії | 

- Claude Code читає CLAUDE.md рекурсивно від cwd вгору до кореня + підвантажує вкладені при роботі з файлами піддиректорій.

- @import: @docs/api-conventions.md або @~/.claude/my-prefs.md всередині CLAUDE.md — підключає інші файли (модульність, максимум 4 рівні вкладених імпортів).

- /memory — показати/відредагувати, які файли пам'яті завантажені. Перший крок діагностики «чому Claude не слідує правилу». Список реально завантажених memory files також показує /context all.

- /init — згенерувати стартовий CLAUDE.md для проєкту.

- Щоб додати правило в пам'ять — попроси Claude («додай це в CLAUDE.md») або відредагуй файл через /memory. (Старий шорткат # більше не документований.)

- Якщо CLAUDE.md немає, може підвантажуватися AGENTS.md.

Приклад з іспиту. Новий розробник каже, що Claude Code не дотримується командних стандартів кодування, хоча у тебе все працює.
Відповідь
Стандарти лежать у твоєму user-level ~/.claude/CLAUDE.md, який не потрапляє в git. Перенести в project-level CLAUDE.md (або .claude/rules/) у репозиторії. Перевірити можна через /memory.

### Файл .claude/rules/

Замість одного величезного CLAUDE.md — тематичні файли: .claude/rules/testing.md, api-conventions.md, deployment.md. Без frontmatter вони завантажуються завжди; з paths — тільки для відповідних файлів (див. 3.3).

## 3.2 Slash-команди і Skills

 | Project (команда) | Personal | 

Команди | .claude/commands/review.md → /review | ~/.claude/commands/ | 

Skills | .claude/skills/<name>/SKILL.md | ~/.claude/skills/<name>/SKILL.md | 

Субагенти | .claude/agents/<name>.md | ~/.claude/agents/ | 

```
<!-- .claude/commands/review.md -->
---
description: Review current changes against team standards
argument-hint: [focus-area]
allowed-tools: Bash(git diff:*), Read, Grep
---
Review the diff from `git diff main`. Focus: $ARGUMENTS
Report only: bugs, security issues, violations of .claude/rules/*.md.
```

Custom commands тепер об'єднані зі skills: файли в .claude/commands/ працюють як і раніше, а Claude може викликати їх сам, якщо не задано disable-model-invocation: true.

$ARGUMENTS — всі аргументи; $ARGUMENTS[N] / $N — позиційні (з нуля: $0 — перший аргумент). !`cmd` — вставити вивід bash-команди, @file — вміст файлу.

### Skills

```
<!-- .claude/skills/codebase-audit/SKILL.md -->
---
name: codebase-audit
description: Deep audit of a module for dead code and risky patterns.
  Use when asked to audit, analyze dependencies, or find dead code.
context: fork            # виконується в ізольованому субагенті
allowed-tools: Read, Grep, Glob
argument-hint: <module-path>
---
1. Map all exports of the module ...
2. ...
Return a concise summary (max 30 lines) — not raw search output.
```

Поле | Навіщо | 

description | За ним Claude вирішує, коли автоматично застосувати skill | 

context: fork | Запуск як новий субагент (тип задає agent, default general-purpose) без історії розмови — багатослівний вивід не засмічує основну розмову, повертається лише результат. За замовчуванням у фоні; background: false — чекати результат | 

allowed-tools | Інструменти, які під час skill виконуються без запиту дозволу (pre-approve). Це не обмеження: інші інструменти лишаються доступні за звичайними правилами. Обмежити — disallowed-tools | 

argument-hint | Підказка про аргументи при виклику | 

Skill vs CLAUDE.md: CLAUDE.md — завжди завантажені універсальні стандарти. Skill — на вимогу, для конкретних задач/workflow (завантажується лише коли потрібен, економить контекст). Персональну варіацію командного skill — клади у ~/.claude/skills/ під іншим іменем, а не правку командного.

## 3.3 Path-specific rules

```
<!-- .claude/rules/tests.md -->
---
paths:
  - "**/*.test.tsx"
  - "**/*.spec.ts"
---
- Use React Testing Library, never enzyme.
- One describe block per component; name tests "should ...".
```

```
<!-- .claude/rules/terraform.md -->
---
paths: ["terraform/**/*"]
---
Always pin provider versions. Never hardcode regions.
```

- Правило завантажується тільки коли Claude працює з файлами, що відповідають glob → менше шуму в контексті.

- Краще за directory CLAUDE.md, коли конвенція стосується файлів, розкиданих по всьому репо (тести поруч з кодом у десятках директорій). Directory CLAUDE.md прив'язаний до однієї директорії.

## 3.4 Plan mode vs пряме виконання

Plan mode | Пряме виконання | 

Великі зміни, кілька валідних підходів, архітектурні рішення | Чітко окреслена локальна зміна | 

Моноліт → мікросервіси; міграція бібліотеки, що зачіпає 45+ файлів; вибір між підходами з різними інфраструктурними вимогами | Баг-фікс з відомим stack trace в одній функції; додати валідацію в одне поле | 

Безпечне дослідження (read-only) перед змінами | Коли зрозуміло, що і де міняти | 

- Увімкнути: Shift+Tab (цикл default → acceptEdits → plan → …) або --permission-mode plan.

- Комбінація: plan mode для дослідження й плану → пряме виконання узгодженого плану.

- Explore subagent — ізолює багатослівне дослідження (сотні рядків grep-виводу) і повертає стислий summary, зберігаючи контекст основної сесії.

## 3.5 Ітеративне уточнення

- Конкретні приклади input → output (2–3) працюють краще за прозові описи, коли Claude неправильно трактує вимогу трансформації.

- Test-driven iteration: спершу написати тести (очікувана поведінка, edge cases, вимоги до швидкодії), далі ітерувати, передаючи Claude конкретні падіння тестів.

- Interview pattern: попросити Claude спочатку поставити питання про незнайомий домен (інвалідація кешу, режими відмов) перед реалізацією — виявляє неочевидні вимоги.

- Взаємопов'язані проблеми — одним повідомленням (щоб фікс одного не зламав інше); незалежні — по черзі.

## 3.6 Claude Code в CI/CD

```
# Неінтерактивний режим: виконати і вийти
claude -p "Review this PR for security issues" \
  --output-format json \
  --json-schema '{"type":"object","properties":{"findings":{"type":"array"}}}' \
  --tools "Read,Grep,Glob" \
  --max-turns 10
```

Флаг | Призначення | 

-p / --print | Headless: виконати промпт, вивести результат, завершитись. Без нього pipeline «зависає», чекаючи інтерактивного вводу | 

--output-format text|json|stream-json | Машинозчитуваний вивід (json містить result, session_id, cost, тощо) | 

--json-schema | Валідований структурований вивід за схемою (напр. для inline-коментарів у PR) | 

--tools | Обмежити, які вбудовані інструменти взагалі доступні | 

--allowedTools | Лише auto-approve перелічених інструментів (без запиту дозволу); інші не прибирає | 

--disallowedTools | Прибрати інструменти з контексту (заборона) | 

--max-turns | Страховочний ліміт ходів (як і --json-schema, лише в print mode) | 

--append-system-prompt | Додати інструкції до system prompt | 

--permission-mode | default / acceptEdits / plan / auto / dontAsk / bypassPermissions | 

--resume, -c | Продовжити сесію | 

- CLAUDE.md дає контекст і в CI: стандарти тестування, які фікстури використовувати, критерії review.

- Незалежний reviewer: та сама сесія, що згенерувала код, гірше його рев'юїть (вона «пам'ятає» своє міркування і схильна погоджуватись). Окремий інстанс без контексту генерації ловить більше.

- При повторному review після нових комітів — передати попередні знахідки і попросити звітувати лише нові/невиправлені, щоб не дублювати коментарі.

- Для генерації тестів — передати існуючі тестові файли, щоб не дублювати сценарії.

- Є офіційний GitHub Action (anthropics/claude-code-action) для @claude у PR/issues.

Приклад з іспиту. CI-скрипт claude "Analyze this PR" зависає і падає по таймауту, логи показують, що Claude чекає вводу.
Відповідь
Додати -p (--print). Не існує флагів типу --batch/--non-interactive чи змінної CLAUDE_HEADLESS; перенаправлення stdin з /dev/null — не правильний механізм.

### Settings і permissions

Файл | Scope | 

~/.claude/settings.json | User, всі проєкти | 

.claude/settings.json | Project, в git (команда) | 

.claude/settings.local.json | Project, персональне (gitignore) | 

managed-settings.json | Enterprise, найвищий пріоритет, не перевизначається | 

Пріоритет: managed > CLI-аргументи > local > project > user. Правила deny переважають allow.

```
{
  "permissions": {
    "allow": ["Bash(npm run test:*)", "Read(./src/**)"],
    "deny":  ["Read(./.env)", "Bash(rm -rf:*)"]
  },
  "hooks": {
    "PostToolUse": [{"matcher": "Edit|Write",
      "hooks": [{"type": "command", "command": "jq -r '.tool_input.file_path' | xargs npx prettier --write"}]}]
  }
}
```

Hooks у Claude Code — shell-команди на події. Основні для іспиту: PreToolUse, PostToolUse, UserPromptSubmit, Stop, SubagentStop, SessionStart, SessionEnd, PreCompact, Notification (всього подій понад 30, напр. PermissionRequest, PostToolUseFailure, SubagentStart). Hook отримує дані події JSON-ом через stdin (напр. tool_input.file_path); доступна змінна CLAUDE_PROJECT_DIR. Exit code 2 у PreToolUse блокує дію і передає stderr Claude. Це детерміновані правила (форматування після кожного редагування, заборона змін у prod-конфігах), на відміну від інструкцій у CLAUDE.md.



# SECTION reference: Шпаргалка: файли, CLI, API


## Де що лежить (Claude Code)

Що | Project (shared, git) | User (personal) | 

Пам'ять | CLAUDE.md, .claude/CLAUDE.md, піддиректорії | ~/.claude/CLAUDE.md | 

Тематичні правила | .claude/rules/*.md (+ paths) | ~/.claude/rules/ | 

Slash-команди | .claude/commands/*.md | ~/.claude/commands/ | 

Skills | .claude/skills/*/SKILL.md | ~/.claude/skills/ | 

Субагенти | .claude/agents/*.md | ~/.claude/agents/ | 

Налаштування / hooks / permissions | .claude/settings.json (+ .local.json персонально) | ~/.claude/settings.json | 

MCP-сервери | .mcp.json | ~/.claude.json | 

## Субагент у Claude Code

```
<!-- .claude/agents/security-reviewer.md -->
---
name: security-reviewer
description: Reviews code for security vulnerabilities. Use proactively after changes to auth or payments.
tools: Read, Grep, Glob
model: sonnet
---
You are a security reviewer. Report only exploitable issues with file:line ...
```

## CLI

Команда / флаг | Що робить | 

claude | Інтерактивна сесія | 

claude -p "..." | Headless, один запит і вихід (CI) | 

cat log | claude -p "explain" | Передати дані через stdin | 

-c / --continue | Продовжити останню сесію | 

-r / --resume <id> | Продовжити конкретну сесію | 

--fork-session | При resume створити нову гілку сесії | 

--output-format json|stream-json | Формат виводу | 

--json-schema | Структурований вивід за схемою | 

--tools / --allowedTools / --disallowedTools | Обмежити набір / лише auto-approve / заборонити | 

--permission-mode plan | Старт у plan mode | 

--max-turns N | Ліміт ходів | 

--model | Вибір моделі | 

--mcp-config | Завантажити MCP-конфіг з файлу | 

--append-system-prompt | Додати до system prompt | 

claude mcp add [-s project|user|local] | Додати MCP-сервер | 

## Slash-команди в сесії

/init | Створити CLAUDE.md | 

/memory | Переглянути/редагувати завантажену пам'ять | 

/compact [інструкції] | Стиснути історію | 

/clear | Очистити контекст | 

/context | Що займає контекст | 

/agents | Субагенти (зараз — підказка редагувати .claude/agents/ або попросити Claude) | 

/mcp | Статус MCP-серверів, авторизація | 

/hooks, /permissions, /config | Налаштування | 

/code-review (alias /review), /usage (alias /cost), /model, /resume | Інше | 

Shift+Tab | Цикл режимів: default → acceptEdits → plan (→ auto / bypassPermissions, якщо доступні) | 

Esc / Esc Esc | Перервати / меню rewind (повернути код і розмову до попередньої точки) | 

## Messages API — основне

```
POST /v1/messages
{
  "model": "claude-...",
  "max_tokens": 1024,
  "system": "You are ...",
  "messages": [{"role": "user", "content": "..."}],
  "tools": [{"name": "...", "description": "...", "input_schema": {...}}],
  "tool_choice": {"type": "auto"},
  "temperature": 0.0,
  "stop_sequences": ["###"]
}
```

Блок контенту | Де | 

text | user / assistant | 

tool_use (id, name, input) | assistant | 

tool_result (tool_use_id, content, is_error) | user | 

image, document (PDF) | user | 

thinking | assistant (extended thinking; треба повертати назад в історії при tool use) | 

- API stateless — щоразу передавай всю історію.

- Ролі чергуються user/assistant; system — окремий параметр.

- Thinking: актуальний режим — thinking: {"type": "adaptive"} з глибиною через output_config: {effort: ...} (на Claude 5+ увімкнений за замовчуванням). Старий {"type": "enabled", "budget_tokens": N} (min 1024, < max_tokens) — legacy: на моделях 4.7+ повертає 400.

- Prefill (останнє повідомлення assistant) на моделях 4.6+ не підтримується (400) — використовуй structured outputs.

- Помилки API: 429 rate limit, 529 overloaded → retry з exponential backoff; 400 — помилка запиту (не ретраїти).

## Agent SDK — основне

```
from claude_agent_sdk import query, ClaudeAgentOptions

options = ClaudeAgentOptions(
    system_prompt="...",
    allowed_tools=["Read", "Grep", "Task", "mcp__crm__get_customer"],
    mcp_servers={"crm": {"command": "python", "args": ["crm_server.py"]}},
    permission_mode="default",
    max_turns=20,
    agents={...},          # AgentDefinition для субагентів
    hooks={...},           # PreToolUse / PostToolUse ...
    resume=None,           # session_id для продовження
    fork_session=False,
)
async for msg in query(prompt="Resolve ticket #123", options=options):
    print(msg)
```

SDK дає той самий agent harness, що і Claude Code: цикл, built-in tools, контекст-менеджмент (автокомпакція), субагенти, hooks, MCP, permissions, сесії.

