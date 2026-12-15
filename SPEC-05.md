# SPEC - лабораторна 5

Своїми словами. Повний `spec.md` лишається каноном для `make check`.

## Що перевіряємо

Швидкодія списку посилок на живій системі: цифри з `make load` і
`make server-profile`, не здогадка. Найповільніший шматок винесений у
`@hold/ledger` з DI (`query`), публічний контракт - TypeScript.

## Сценарії навантаження

1. 3000 посилок + 3000 подій. Повний список (`limit=3000`) і сторінка
   (`limit=50`): p50/p95/p99, три раунди, RAM процесу serve.
2. Concurrent: GET список + GET одна; GET список + POST receive.
3. `EXPLAIN ANALYZE` того самого SQL (повний і з LIMIT).
4. Профіль саме процесу serve: `node --cpu-prof` під навантаженням; поділ
   часу запиту на CPU serve (`ps`), Postgres (EXPLAIN) і очікування.

## Що додаю сам у цій здачі

1. `make server-profile` → `reports/server-profile.md` + `.cpuprofile`.
2. У `make load` поле `cpu=` - час CPU процесу serve, не клієнта.
3. Топ-3 розбіжності в DEFENSE зі звіреними цифрами і комітами.

## Критерії прийняття (коротко)

- `make load` і `make server-profile` зелені, звіти в `reports/`.
- `make profile` → Lighthouse `/desk` у `reports/lighthouse.md`.
- SQL списку - у `@hold/ledger`; сховище передає `query`.
- `make check` проходить.
