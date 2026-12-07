# CCA-F Енциклопедія — вихідний код

Офлайн-сайт для підготовки до Claude Certified Architect – Foundations.

- `site/content1.js`–`content4.js` — текст енциклопедії (огляд, D1–D5, сценарії, довідник, глосарій, флешкартки)
- `site/questions.js` — питання тестового іспиту
- `site/figures.js` — SVG-схеми
- `site/app.js` — навігація, пошук, екзамен, картки
- `site/shell.html` — стилі й каркас сторінки
- `review/` — звіти перевірок

Зібрати сайт в один HTML-файл (потрібен Node.js):

    node build.js site ../CCA-F-Encyclopedia.html

У `content*.js` текст — це JS template literal: `${` пиши як `\${`.
