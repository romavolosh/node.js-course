# Навантаження Hold

Рядків: parcels=3000, events=3000.
Пам'ять процесу списку: rss=89184 КБ.
Команда: `make load`.
cpu= у рядках нижче - час CPU процесу `scripts/serve.js` (`ps time`), не клієнта.
p50 повний список (limit=3000): 26.8/25.6/25.6 мс.
p50 зі лімітом (limit=50): 13.7/20.5/15.6 мс.

## Повний список (limit=3000)

повний раунд 1: n=40 p50=26.8мс p95=41.1мс p99=55.3мс min=25.2 max=55.3 wall=1162мс cpu=710мс wait=452мс
повний раунд 2: n=40 p50=25.6мс p95=30.5мс p99=32.3мс min=24.7 max=32.3 wall=1043мс cpu=620мс wait=423мс
повний раунд 3: n=40 p50=25.6мс p95=31.1мс p99=32.4мс min=24.6 max=32.4 wall=1060мс cpu=630мс wait=430мс

## Список зі лімітом (limit=50)

ліміт раунд 1: n=40 p50=13.7мс p95=22.1мс p99=67.6мс min=10.5 max=67.6 wall=615мс cpu=80мс wait=535мс
ліміт раунд 2: n=40 p50=20.5мс p95=47.2мс p99=52.0мс min=13.4 max=52.0 wall=955мс cpu=110мс wait=845мс
ліміт раунд 3: n=40 p50=15.6мс p95=58.8мс p99=68.8мс min=13.3 max=68.8 wall=883мс cpu=100мс wait=783мс

## Одна посилка

одна раунд 1: n=40 p50=2.8мс p95=6.8мс p99=14.4мс min=1.8 max=14.4 wall=136мс cpu=40мс wait=96мс
одна раунд 2: n=40 p50=2.9мс p95=6.5мс p99=9.5мс min=1.7 max=9.5 wall=134мс cpu=40мс wait=94мс
одна раунд 3: n=40 p50=2.9мс p95=6.9мс p99=9.5мс min=1.7 max=9.5 wall=134мс cpu=30мс wait=104мс

## Concurrent: GET список + GET одна

concurrent: n=40 p50=15.3мс p95=25.4мс p99=27.3мс wall=662мс cpu=170мс wait=492мс

## Concurrent: GET список + POST receive

mixed: n=20 p50=13.4мс p95=16.3мс p99=18.0мс

## EXPLAIN ANALYZE повний список

```text
Limit  (cost=387.74..392.05 rows=1725 width=264) (actual time=11.617..11.938 rows=3000 loops=1)
  Buffers: shared hit=58
  ->  Sort  (cost=387.74..392.05 rows=1725 width=264) (actual time=11.617..11.751 rows=3000 loops=1)
        Sort Key: p.received_at, p.id
        Sort Method: quicksort  Memory: 870kB
        Buffers: shared hit=58
        ->  GroupAggregate  (cost=247.56..295.00 rows=1725 width=264) (actual time=5.885..10.402 rows=3000 loops=1)
              Group Key: p.id, r.name, s.code
              Buffers: shared hit=55
              ->  Sort  (cost=247.56..251.88 rows=1725 width=280) (actual time=5.859..5.986 rows=3000 loops=1)
                    Sort Key: p.id, r.name, s.code
                    Sort Method: quicksort  Memory: 440kB
                    Buffers: shared hit=50
                    ->  Hash Join  (cost=100.91..154.82 rows=1725 width=280) (actual time=0.791..2.376 rows=3000 loops=1)
                          Hash Cond: (p.shelf_id = s.id)
                          Buffers: shared hit=50
                          ->  Hash Join  (cost=72.69..122.05 rows=1725 width=248) (actual time=0.748..1.924 rows=3000 loops=1)
                                Hash Cond: (p.resident_id = r.id)
                                Buffers: shared hit=49
                                ->  Hash Right Join  (cost=48.06..92.86 rows=1725 width=216) (actual time=0.703..1.463 rows=3000 loops=1)
                                      Hash Cond: (e.parcel_id = p.id)
                                      Buffers: shared hit=48
                                      ->  Seq Scan on events e  (cost=0.00..40.25 rows=1725 width=80) (actual time=0.002..0.179 rows=3000 loops=1)
                                            Buffers: shared hit=23
                                      ->  Hash  (cost=35.25..35.25 rows=1025 width=168) (actual time=0.668..0.669 rows=3000 loops=1)
                                            Buckets: 4096 (originally 2048)  Batches: 1 (originally 1)  Memory Usage: 243kB
                                            Buffers: shared hit=25
                                            ->  Seq Scan on parcels p  (cost=0.00..35.25 rows=1025 width=168) (actual time=0.010..0.190 rows=3000 loops=1)
                                                  Buffers: shared hit=25
                                ->  Hash  (cost=16.50..16.50 rows=650 width=64) (actual time=0.008..0.008 rows=1 loops=1)
                                      Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                      Buffers: shared hit=1
                                      ->  Seq Scan on residents r  (cost=0.00..16.50 rows=650 width=64) (actual time=0.003..0.003 rows=1 loops=1)
                                            Buffers: shared hit=1
                          ->  Hash  (cost=18.10..18.10 rows=810 width=64) (actual time=0.027..0.027 rows=1 loops=1)
                                Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                Buffers: shared hit=1
                                ->  Seq Scan on shelves s  (cost=0.00..18.10 rows=810 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                      Buffers: shared hit=1
Planning:
  Buffers: shared hit=42
Planning Time: 0.188 ms
Execution Time: 12.115 ms
```

## EXPLAIN ANALYZE limit=50

```text
Limit  (cost=352.30..352.43 rows=50 width=264) (actual time=10.412..10.418 rows=50 loops=1)
  Buffers: shared hit=50
  ->  Sort  (cost=352.30..356.62 rows=1725 width=264) (actual time=10.412..10.415 rows=50 loops=1)
        Sort Key: p.received_at, p.id
        Sort Method: top-N heapsort  Memory: 37kB
        Buffers: shared hit=50
        ->  GroupAggregate  (cost=247.56..295.00 rows=1725 width=264) (actual time=5.224..9.626 rows=3000 loops=1)
              Group Key: p.id, r.name, s.code
              Buffers: shared hit=50
              ->  Sort  (cost=247.56..251.88 rows=1725 width=280) (actual time=5.219..5.343 rows=3000 loops=1)
                    Sort Key: p.id, r.name, s.code
                    Sort Method: quicksort  Memory: 440kB
                    Buffers: shared hit=50
                    ->  Hash Join  (cost=100.91..154.82 rows=1725 width=280) (actual time=0.424..1.996 rows=3000 loops=1)
                          Hash Cond: (p.shelf_id = s.id)
                          Buffers: shared hit=50
                          ->  Hash Join  (cost=72.69..122.05 rows=1725 width=248) (actual time=0.420..1.582 rows=3000 loops=1)
                                Hash Cond: (p.resident_id = r.id)
                                Buffers: shared hit=49
                                ->  Hash Right Join  (cost=48.06..92.86 rows=1725 width=216) (actual time=0.418..1.157 rows=3000 loops=1)
                                      Hash Cond: (e.parcel_id = p.id)
                                      Buffers: shared hit=48
                                      ->  Seq Scan on events e  (cost=0.00..40.25 rows=1725 width=80) (actual time=0.001..0.171 rows=3000 loops=1)
                                            Buffers: shared hit=23
                                      ->  Hash  (cost=35.25..35.25 rows=1025 width=168) (actual time=0.415..0.415 rows=3000 loops=1)
                                            Buckets: 4096 (originally 2048)  Batches: 1 (originally 1)  Memory Usage: 243kB
                                            Buffers: shared hit=25
                                            ->  Seq Scan on parcels p  (cost=0.00..35.25 rows=1025 width=168) (actual time=0.001..0.162 rows=3000 loops=1)
                                                  Buffers: shared hit=25
                                ->  Hash  (cost=16.50..16.50 rows=650 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                      Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                      Buffers: shared hit=1
                                      ->  Seq Scan on residents r  (cost=0.00..16.50 rows=650 width=64) (actual time=0.001..0.001 rows=1 loops=1)
                                            Buffers: shared hit=1
                          ->  Hash  (cost=18.10..18.10 rows=810 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                Buffers: shared hit=1
                                ->  Seq Scan on shelves s  (cost=0.00..18.10 rows=810 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                      Buffers: shared hit=1
Planning Time: 0.104 ms
Execution Time: 10.438 ms
```
