# Навантаження Hold

Рядків: parcels=3000, events=3000.
Пам'ять процесу списку: rss=212016 КБ.
Команда: `make load`.

## Список без індексу подій

список раунд 1: n=80 p50=26.6мс p95=32.0мс p99=36.6мс min=25.6 max=36.6 wall=2197мс cpu=181мс wait=2016мс
список раунд 2: n=80 p50=26.2мс p95=32.4мс p99=37.8мс min=25.5 max=37.8 wall=2219мс cpu=122мс wait=2097мс
список раунд 3: n=80 p50=26.1мс p95=31.2мс p99=32.9мс min=25.4 max=32.9 wall=2156мс cpu=167мс wait=1989мс

## Одна посилка

одна раунд 1: n=80 p50=1.0мс p95=1.8мс p99=2.9мс min=0.8 max=2.9 wall=91мс cpu=68мс wait=23мс
одна раунд 2: n=80 p50=0.8мс p95=1.7мс p99=1.9мс min=0.6 max=1.9 wall=75мс cpu=57мс wait=19мс
одна раунд 3: n=80 p50=0.8мс p95=1.2мс p99=1.9мс min=0.7 max=1.9 wall=70мс cpu=62мс wait=8мс

## Список після індексу events(parcel_id)

список+індекс раунд 1: n=80 p50=26.9мс p95=30.0мс p99=35.3мс min=25.8 max=35.3 wall=2193мс cpu=253мс wait=1939мс
список+індекс раунд 2: n=80 p50=26.3мс p95=28.8мс p99=92.1мс min=25.6 max=92.1 wall=2237мс cpu=202мс wait=2035мс
список+індекс раунд 3: n=80 p50=26.7мс p95=29.3мс p99=31.8мс min=25.7 max=31.8 wall=2163мс cpu=274мс wait=1888мс

## EXPLAIN ANALYZE до індексу

```text
Sort  (cost=387.74..392.05 rows=1725 width=264) (actual time=13.083..13.148 rows=3000 loops=1)
  Sort Key: p.received_at, p.id
  Sort Method: quicksort  Memory: 565kB
  Buffers: shared hit=58
  ->  GroupAggregate  (cost=247.56..295.00 rows=1725 width=264) (actual time=8.385..12.125 rows=3000 loops=1)
        Group Key: p.id, r.name, s.code
        Buffers: shared hit=55
        ->  Sort  (cost=247.56..251.88 rows=1725 width=280) (actual time=8.103..8.171 rows=3000 loops=1)
              Sort Key: p.id, r.name, s.code
              Sort Method: quicksort  Memory: 440kB
              Buffers: shared hit=50
              ->  Hash Join  (cost=100.91..154.82 rows=1725 width=280) (actual time=0.283..1.408 rows=3000 loops=1)
                    Hash Cond: (p.shelf_id = s.id)
                    Buffers: shared hit=50
                    ->  Hash Join  (cost=72.69..122.05 rows=1725 width=248) (actual time=0.277..1.100 rows=3000 loops=1)
                          Hash Cond: (p.resident_id = r.id)
                          Buffers: shared hit=49
                          ->  Hash Right Join  (cost=48.06..92.86 rows=1725 width=216) (actual time=0.270..0.802 rows=3000 loops=1)
                                Hash Cond: (e.parcel_id = p.id)
                                Buffers: shared hit=48
                                ->  Seq Scan on events e  (cost=0.00..40.25 rows=1725 width=80) (actual time=0.002..0.093 rows=3000 loops=1)
                                      Buffers: shared hit=23
                                ->  Hash  (cost=35.25..35.25 rows=1025 width=168) (actual time=0.264..0.264 rows=3000 loops=1)
                                      Buckets: 4096 (originally 2048)  Batches: 1 (originally 1)  Memory Usage: 243kB
                                      Buffers: shared hit=25
                                      ->  Seq Scan on parcels p  (cost=0.00..35.25 rows=1025 width=168) (actual time=0.002..0.100 rows=3000 loops=1)
                                            Buffers: shared hit=25
                          ->  Hash  (cost=16.50..16.50 rows=650 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                Buffers: shared hit=1
                                ->  Seq Scan on residents r  (cost=0.00..16.50 rows=650 width=64) (actual time=0.001..0.001 rows=1 loops=1)
                                      Buffers: shared hit=1
                    ->  Hash  (cost=18.10..18.10 rows=810 width=64) (actual time=0.004..0.004 rows=1 loops=1)
                          Buckets: 1024  Batches: 1  Memory Usage: 9kB
                          Buffers: shared hit=1
                          ->  Seq Scan on shelves s  (cost=0.00..18.10 rows=810 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                Buffers: shared hit=1
Planning:
  Buffers: shared hit=42
Planning Time: 0.126 ms
Execution Time: 13.248 ms
```

## EXPLAIN ANALYZE після індексу

```text
Sort  (cost=651.11..658.61 rows=3000 width=264) (actual time=13.301..13.365 rows=3000 loops=1)
  Sort Key: p.received_at, p.id
  Sort Method: quicksort  Memory: 565kB
  Buffers: shared hit=50
  ->  GroupAggregate  (cost=395.35..477.85 rows=3000 width=264) (actual time=8.274..12.283 rows=3000 loops=1)
        Group Key: p.id, r.name, s.code
        Buffers: shared hit=50
        ->  Sort  (cost=395.35..402.85 rows=3000 width=280) (actual time=8.255..8.330 rows=3000 loops=1)
              Sort Key: p.id, r.name, s.code
              Sort Method: quicksort  Memory: 440kB
              Buffers: shared hit=50
              ->  Hash Join  (cost=145.35..222.09 rows=3000 width=280) (actual time=0.334..1.509 rows=3000 loops=1)
                    Hash Cond: (p.shelf_id = s.id)
                    Buffers: shared hit=50
                    ->  Hash Join  (cost=117.12..185.94 rows=3000 width=248) (actual time=0.322..1.186 rows=3000 loops=1)
                          Hash Cond: (p.resident_id = r.id)
                          Buffers: shared hit=49
                          ->  Hash Right Join  (cost=92.50..153.39 rows=3000 width=216) (actual time=0.311..0.870 rows=3000 loops=1)
                                Hash Cond: (e.parcel_id = p.id)
                                Buffers: shared hit=48
                                ->  Seq Scan on events e  (cost=0.00..53.00 rows=3000 width=80) (actual time=0.003..0.108 rows=3000 loops=1)
                                      Buffers: shared hit=23
                                ->  Hash  (cost=55.00..55.00 rows=3000 width=168) (actual time=0.299..0.299 rows=3000 loops=1)
                                      Buckets: 4096  Batches: 1  Memory Usage: 243kB
                                      Buffers: shared hit=25
                                      ->  Seq Scan on parcels p  (cost=0.00..55.00 rows=3000 width=168) (actual time=0.002..0.106 rows=3000 loops=1)
                                            Buffers: shared hit=25
                          ->  Hash  (cost=16.50..16.50 rows=650 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                Buffers: shared hit=1
                                ->  Seq Scan on residents r  (cost=0.00..16.50 rows=650 width=64) (actual time=0.001..0.001 rows=1 loops=1)
                                      Buffers: shared hit=1
                    ->  Hash  (cost=18.10..18.10 rows=810 width=64) (actual time=0.004..0.005 rows=1 loops=1)
                          Buckets: 1024  Batches: 1  Memory Usage: 9kB
                          Buffers: shared hit=1
                          ->  Seq Scan on shelves s  (cost=0.00..18.10 rows=810 width=64) (actual time=0.003..0.003 rows=1 loops=1)
                                Buffers: shared hit=1
Planning:
  Buffers: shared hit=34 read=2
Planning Time: 0.276 ms
Execution Time: 13.484 ms
```
