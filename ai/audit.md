# Аудит першого проходу

Промпт каркаса: `ai/prompts/002-scaffold.md`.

Структура відповідає spec. `registry`, `intake`, `claim` і `ledger` були в
першому spec і лишились. Розбіжність була не в цих межах, а в тому, що статусом
ніхто не володів. Модуль `parcel` додано критерієм, межі оновлені в
`standards/boundaries.json`.

## Три зрізані кути

1. Статус був вільним рядком, тест лише імпортував `createApp`. Коментар:
   `ai/feedback/001-status.md`. Додатковий критерій — у `spec.md`, розділ
   «Критерії прийняття».
2. Збірка була `process.exit(0)`. Коментар: `ai/feedback/002-build.md`.
   Критерій вимагає `node --check` і `dist/build.json`.
3. `express`, `jest` і `lodash` не входять у жоден сценарій. Коментар:
   `ai/feedback/003-deps.md`. Стандарт: `standards/dependencies.json`.

Кожне виправлення змінює spec або стандарт у тому самому коміті, що й код.
Хеші цих комітів зібрані в `DEFENSE.md`.
