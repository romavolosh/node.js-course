# Профіль сервера Hold

Команда: `node --cpu-prof scripts/serve-for-profile.js` (`make server-profile`).
Обгортка ловить SIGINT і робить `process.exit(0)`, інакше V8 не пише профіль.
Навантаження: 80 × GET /parcels?limit=50 на 3000 посилках.

## Поділ часу одного запиту (середнє, limit=50)

| Частина | мс | Як виміряно |
| --- | ---: | --- |
| Відповідь клієнту (avg) | 14.5 | fetch wall |
| CPU процесу serve | 4.3 | `ps time` pid serve до/після вікна / 80 |
| Postgres (EXPLAIN) | 10.4 | Execution Time LIMIT 50 |
| Інше очікування (оцінка) | 0.0 | avg − CPU serve − Postgres |

p50 клієнта: 14.5 мс. Wall вікна: 1164 мс. CPU serve за вікно: 340 мс (`69097   0:00.16` → `69097   0:00.50`).

Повний список EXPLAIN Execution Time: 13.4 мс (LIMIT 3000).

Висновок: CPU Node на запит ≈ 4.3 мс (29% avg). Postgres на сторінку ≈ 10.4 мс. Решта wall - очікування сокета/пулу і серіалізація поза виміряним SQL.

## CPU profile (топ зразків)

Файл: `reports/cpu/serve-load.cpuprofile`. Зразків: 2884, тривалість профілю ≈ 1391 мс.

1. 2269× `(idle)` 
2. 32× `(garbage collector)` 
3. 30× `iso` file://./packages/ledger/dist/index.js
4. 25× `iso` file://./packages/ledger/dist/index.js
5. 22× `(program)` 
6. 15× `send` file://./src/http/server.js
7. 15× `parseRow` file://./node_modules/pg/lib/result.js
8. 13× `writeBuffer` 
9. 11× `slice` node:buffer
10. 11× `utf8Slice` 
11. 11× `(anonymous)` 
12. 10× `parseDate` file://./node_modules/postgres-date/index.js

## EXPLAIN ANALYZE limit=50

```text
Limit  (cost=352.30..352.43 rows=50 width=264) (actual time=10.355..10.361 rows=50 loops=1)
  Buffers: shared hit=50
  ->  Sort  (cost=352.30..356.62 rows=1725 width=264) (actual time=10.355..10.358 rows=50 loops=1)
        Sort Key: p.received_at, p.id
        Sort Method: top-N heapsort  Memory: 37kB
        Buffers: shared hit=50
        ->  GroupAggregate  (cost=247.56..295.00 rows=1725 width=264) (actual time=5.210..9.565 rows=3000 loops=1)
              Group Key: p.id, r.name, s.code
              Buffers: shared hit=50
              ->  Sort  (cost=247.56..251.88 rows=1725 width=280) (actual time=5.205..5.327 rows=3000 loops=1)
                    Sort Key: p.id, r.name, s.code
                    Sort Method: quicksort  Memory: 440kB
                    Buffers: shared hit=50
                    ->  Hash Join  (cost=100.91..154.82 rows=1725 width=280) (actual time=0.456..2.046 rows=3000 loops=1)
                          Hash Cond: (p.shelf_id = s.id)
                          Buffers: shared hit=50
                          ->  Hash Join  (cost=72.69..122.05 rows=1725 width=248) (actual time=0.451..1.611 rows=3000 loops=1)
                                Hash Cond: (p.resident_id = r.id)
                                Buffers: shared hit=49
                                ->  Hash Right Join  (cost=48.06..92.86 rows=1725 width=216) (actual time=0.448..1.199 rows=3000 loops=1)
                                      Hash Cond: (e.parcel_id = p.id)
                                      Buffers: shared hit=48
                                      ->  Seq Scan on events e  (cost=0.00..40.25 rows=1725 width=80) (actual time=0.002..0.174 rows=3000 loops=1)
                                            Buffers: shared hit=23
                                      ->  Hash  (cost=35.25..35.25 rows=1025 width=168) (actual time=0.445..0.445 rows=3000 loops=1)
                                            Buckets: 4096 (originally 2048)  Batches: 1 (originally 1)  Memory Usage: 243kB
                                            Buffers: shared hit=25
                                            ->  Seq Scan on parcels p  (cost=0.00..35.25 rows=1025 width=168) (actual time=0.002..0.184 rows=3000 loops=1)
                                                  Buffers: shared hit=25
                                ->  Hash  (cost=16.50..16.50 rows=650 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                      Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                      Buffers: shared hit=1
                                      ->  Seq Scan on residents r  (cost=0.00..16.50 rows=650 width=64) (actual time=0.001..0.001 rows=1 loops=1)
                                            Buffers: shared hit=1
                          ->  Hash  (cost=18.10..18.10 rows=810 width=64) (actual time=0.003..0.003 rows=1 loops=1)
                                Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                Buffers: shared hit=1
                                ->  Seq Scan on shelves s  (cost=0.00..18.10 rows=810 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                      Buffers: shared hit=1
Planning Time: 0.129 ms
Execution Time: 10.383 ms
```
