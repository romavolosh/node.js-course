# Вихід аудиту лабораторної 2

Відповідь агента на промпт `009-lab02-audit.md`, стисло збережена. Гілка
`lab-02-application` (`8d47f4b`). Код не змінювався.

## 1. HTTP

Дотримано щодо переходів і сховища: `http/routes.js` імпортує лише `errors.js`,
`http/server.js` не імпортує `domain/parcel` і не `stores/*`. Окрім методу,
шляху і тіла HTTP також читає заголовки `idempotency-key`, `x-request-id`,
`x-actor`.

## 2. SQL лише в stores/postgres

Порушення: SQL є в `src/db/pool.js:20-21` (`SELECT now()`) і
`src/db/pool.js:39` (застосування `schema.sql`). Транзакції `BEGIN`/`COMMIT`
лише в `stores/postgres.js`. Набір операцій memory і postgres збігається
(різниця лише `reads`/`queries` для тестів).

## 3. Атомарність кроку

Послідовний шлях дотримано. Паралельні запити з тим самим ключем: у
`memory.js` немає блокування між `replay` і `remember`; у `postgres.js`
вибірка ключа без блокування, дублікат `INSERT` стає 409 через `mapError`, а
не першою відповіддю.

## 4. Список

Дотримано: один `SELECT` з JOIN у postgres; один `read()` у memory; у відповіді
є `residentName` і `shelfCode`.

## 5. Idempotency-Key

Послідовний повтор дотримано. Паралельний повтор — те саме порушення, що в п.3.

## 6. businessProcessId

Дотримано: заголовок `x-business-process-id`, кожен рядок `log` і `db.query`.

## 7. Залежність pg

Дотримано.
