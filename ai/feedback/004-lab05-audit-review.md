# Розбір аудиту лабораторної 5

Текст автора, своїми словами.

Перевірив `reports/load.md` до правки: у рядках `cpu=` стояв час
`process.cpuUsage()` процесу `scripts/load.js`. На «одна посилка» wall ≈ 50 мс
і cpu ≈ 40 мс виглядало так, ніби Node майже не чекає, хоча це CPU клієнта на
fetch/parse. Після заміру `ps time` pid serve на тих самих 40 запитах
limit=50: wall ≈ 600–900 мс, cpu serve ≈ 80–110 мс, wait ≈ 500–800 мс.

`make server-profile` (`node --cpu-prof`, 80 × limit=50): avg клієнта 14.5 мс;
CPU serve / запит ≈ 4.3 мс; EXPLAIN limit=50 ≈ 10.4 мс; у `.cpuprofile` більшість
зразків `(idle)`, далі GC і `packages/ledger/dist`. Висновок «час у списку /
Postgres, не в CPU HTTP» підтверджується; старий поділ cpu/wait з load.md -
ні.

Індекс `events(parcel_id)`: у EXPLAIN лишається Seq Scan + GroupAggregate по
3000 рядках навіть з LIMIT 50. З індексом у `src/db/002_indexes.sql` план для
цього запиту не стає index-only по одній сторінці. Тут згоден із старим
аудитом, цифри свіжі з сьогоднішнього прогону.

`limit`/`offset` (`41fd9d0`): p50 повного списку ≈ 26 мс, сторінки ≈ 14–20 мс.
Винесення в `@hold/ledger` (`53538b5`) лишаю як третю розбіжність аудиту
(тест без Postgres через підміну `query`), не як причину wall time.

Не згоден тягнути в топ-3 Lighthouse `/desk`: performance 1, сторінка список не
вантажить - це не вузьке місце `make load`.
