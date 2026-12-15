# DEFENSE - лабораторна 5

## 1. Що і навіщо

Треба було знайти вузьке місце на живій системі. На 3000 посилках
`make load` дає p50 повного списку ≈ 26 мс, зі `limit=50` ≈ 14–20 мс.
`make server-profile` під `--cpu-prof`: avg ≈ 14.5 мс, з них CPU serve
≈ 4.3 мс, Postgres (EXPLAIN limit=50) ≈ 10.4 мс. Одна посилка ≈ 3 мс.
`/desk` у Lighthouse performance 1 і список не тягне.

## 2. Топ-3 розбіжності

1. `make load` писав `cpu=` з `process.cpuUsage()` клієнта, тож «CPU vs
   очікування» було про скрипт замірів, не про serve. Під навантаженням
   профіль serve показує більшість зразків `(idle)`, а не JSON. Закрито
   виміром `ps time` pid serve в `scripts/load.js` і
   `make server-profile` (`node --cpu-prof scripts/serve-for-profile.js`).
   Звіти: `reports/load.md`, `reports/server-profile.md`.
2. Індекс `events(parcel_id)` здавався відповіддю на повільний список.
   `EXPLAIN ANALYZE` лишає Seq Scan / GroupAggregate по всіх 3000 рядках
   навіть при `LIMIT 50` (Execution Time ≈ 10 мс). Індекс план не рятує:
   запит збирає події для всієї таблиці. Зафіксовано в `reports/load.md`.
3. SQL списку сидів у сховищі без DI, тож форму рядка не перевірити без
   бази, а клієнт завжди тягнув повний список. Закрито
   `53538b5a28a9bb3fc07eac7e9acdce7ec2b74d7f` (`@hold/ledger` + `query`) і
   `41fd9d065793e6beee138a8fdb1ee4271fb6188a` (`limit`/`offset`, p50 до/після
   в `make load`).

## 3. Ключове рішення

Винесений модуль - збірка списку: час сидить у SQL + очікуванні, не в
`domain/parcel`. Контракт пакета типований, застосунок лишається на JS.
Чому так: `adr/0006-ledger.md`.

## 4. Перевірка

`make test` ok. `make load` → `reports/load.md`. `make profile` →
`reports/lighthouse.md`. `make server-profile` →
`reports/server-profile.md` і `reports/cpu/serve-load.cpuprofile`.
Повторити: `git checkout <sha-профілю> && make check && make load && make server-profile`.

/version: 92f728c694e797412872c27782653c1c22a4f590
