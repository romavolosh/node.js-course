---
status: accepted
date: 2026-11-30
decision-makers: автор репозиторію
---

# Сховище — Postgres через pg, без ORM

## Context and Problem Statement

Сценарії HTTP уже проходять на пам'яті. Їх треба перенести в базу так, щоб
крок лишався однією транзакцією, а SQL не з'явився в маршруті. Який клієнт
брати?

## Decision Drivers

- Транзакція, пул і `SELECT now()` на старті мають бути явними.
- Запити сценаріїв — кілька вставок і один JOIN списку, не граф об'єктів.
- Порт бази не 5432, 5433 і не 5434. На прогін тестів — окрема база.
- Залежність має випливати з критерію spec, а не з звички.

## Considered Options

- ORM (`prisma` або `drizzle`), моделі поруч із сервісом.
- Клієнт `postgres` з готовими tagged templates.
- `pg`: пул, параметри через власний tagged template, SQL лише в сховищі.

## Decision Outcome

Chosen option: "`pg` і tagged template у `src/db/sql.js`", because пул і
транзакція лишаються видимими, а новий пакет не ховає SQL за моделями.
Залежності процесу ті самі, що в adr/0003: пул створює `scripts/serve.js` і
тест, сховище його отримує. Ідентифікатор бізнес-процесу в рядок `db.query`
як і раніше читає логер з `AsyncLocalStorage`.

### Consequences

- Good, because заміна пам'яті не змінює маршрути і `services/hold`.
- Good, because відкат після збою приймання перевіряється `make test-db`.
- Bad, because відповідність рядка і JSON відповіді написана руками в
  `stores/postgres.js`.

## Pros and Cons of the Options

### ORM

- Good, because менше SQL у файлі.
- Bad, because схема і запит розходяться між клієнтом і базою, а транзакцію
  легко випадково розірвати двома викликами.
- Bad, because жоден сценарій не вимагає міграцій моделей.

### Пакет postgres

- Good, because tagged template є в самому клієнті.
- Bad, because це другий спосіб говорити з тією ж базою, а пул `pg` і так
  потрібен для явного `SELECT now()`.

### pg і свій tagged template

- Good, because значення не склеюються в текст запиту.
- Good, because `BEGIN` / `COMMIT` / `ROLLBACK` стоять в одному місці сховища.
- Bad, because template на десяток рядків — ще один файл, `src/db/sql.js`.

## More Information

Схема — `src/db/schema.sql`. Локальний порт `55432`, опис у
`docker-compose.yml`. Критерій — `make test-db`.
