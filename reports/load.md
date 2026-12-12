# Навантаження Hold

Рядків: parcels=3000, events=3000.
Пам'ять процесу списку: rss=89424 КБ.
Команда: `make load`.
p50 повний список (limit=3000): 28.8/26.7/28.3 мс.
p50 зі лімітом (limit=50): 16.4/17.3/16.1 мс.

## Повний список (limit=3000)

повний раунд 1: n=40 p50=28.8мс p95=34.0мс p99=42.1мс min=25.6 max=42.1 wall=1186мс cpu=133мс wait=1053мс
повний раунд 2: n=40 p50=26.7мс p95=35.8мс p99=38.7мс min=25.4 max=38.7 wall=1142мс cpu=70мс wait=1072мс
повний раунд 3: n=40 p50=28.3мс p95=36.5мс p99=56.1мс min=25.5 max=56.1 wall=1222мс cpu=60мс wait=1161мс

## Список зі лімітом (limit=50)

ліміт раунд 1: n=40 p50=16.4мс p95=24.9мс p99=57.9мс min=13.5 max=57.9 wall=738мс cpu=57мс wait=681мс
ліміт раунд 2: n=40 p50=17.3мс p95=29.6мс p99=38.0мс min=15.3 max=38.0 wall=771мс cpu=90мс wait=682мс
ліміт раунд 3: n=40 p50=16.1мс p95=20.5мс p99=23.6мс min=15.0 max=23.6 wall=672мс cpu=86мс wait=585мс

## Одна посилка

одна раунд 1: n=40 p50=1.0мс p95=3.1мс p99=3.6мс min=0.9 max=3.6 wall=54мс cpu=44мс wait=9мс
одна раунд 2: n=40 p50=1.1мс p95=1.8мс p99=5.2мс min=0.9 max=5.2 wall=51мс cpu=40мс wait=12мс
одна раунд 3: n=40 p50=1.1мс p95=1.4мс p99=1.7мс min=0.9 max=1.7 wall=45мс cpu=31мс wait=13мс

## Concurrent: GET список + GET одна

concurrent: n=40 p50=16.3мс p95=24.5мс p99=29.7мс wall=683мс cpu=159мс wait=524мс

## Concurrent: GET список + POST receive

mixed: n=20 p50=16.6мс p95=19.3мс p99=65.8мс

## EXPLAIN ANALYZE повний список

```text
Limit  (cost=387.74..392.05 rows=1725 width=264) (actual time=16.120..16.341 rows=3000 loops=1)
  Buffers: shared hit=58
  ->  Sort  (cost=387.74..392.05 rows=1725 width=264) (actual time=16.119..16.207 rows=3000 loops=1)
        Sort Key: p.received_at, p.id
        Sort Method: quicksort  Memory: 870kB
        Buffers: shared hit=58
        ->  GroupAggregate  (cost=247.56..295.00 rows=1725 width=264) (actual time=10.487..14.968 rows=3000 loops=1)
              Group Key: p.id, r.name, s.code
              Buffers: shared hit=55
              ->  Sort  (cost=247.56..251.88 rows=1725 width=280) (actual time=10.429..10.515 rows=3000 loops=1)
                    Sort Key: p.id, r.name, s.code
                    Sort Method: quicksort  Memory: 440kB
                    Buffers: shared hit=50
                    ->  Hash Join  (cost=100.91..154.82 rows=1725 width=280) (actual time=0.554..2.183 rows=3000 loops=1)
                          Hash Cond: (p.shelf_id = s.id)
                          Buffers: shared hit=50
                          ->  Hash Join  (cost=72.69..122.05 rows=1725 width=248) (actual time=0.533..1.761 rows=3000 loops=1)
                                Hash Cond: (p.resident_id = r.id)
                                Buffers: shared hit=49
                                ->  Hash Right Join  (cost=48.06..92.86 rows=1725 width=216) (actual time=0.525..1.326 rows=3000 loops=1)
                                      Hash Cond: (e.parcel_id = p.id)
                                      Buffers: shared hit=48
                                      ->  Seq Scan on events e  (cost=0.00..40.25 rows=1725 width=80) (actual time=0.014..0.156 rows=3000 loops=1)
                                            Buffers: shared hit=23
                                      ->  Hash  (cost=35.25..35.25 rows=1025 width=168) (actual time=0.499..0.499 rows=3000 loops=1)
                                            Buckets: 4096 (originally 2048)  Batches: 1 (originally 1)  Memory Usage: 243kB
                                            Buffers: shared hit=25
                                            ->  Seq Scan on parcels p  (cost=0.00..35.25 rows=1025 width=168) (actual time=0.003..0.203 rows=3000 loops=1)
                                                  Buffers: shared hit=25
                                ->  Hash  (cost=16.50..16.50 rows=650 width=64) (actual time=0.003..0.003 rows=1 loops=1)
                                      Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                      Buffers: shared hit=1
                                      ->  Seq Scan on residents r  (cost=0.00..16.50 rows=650 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                            Buffers: shared hit=1
                          ->  Hash  (cost=18.10..18.10 rows=810 width=64) (actual time=0.008..0.009 rows=1 loops=1)
                                Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                Buffers: shared hit=1
                                ->  Seq Scan on shelves s  (cost=0.00..18.10 rows=810 width=64) (actual time=0.006..0.006 rows=1 loops=1)
                                      Buffers: shared hit=1
Planning:
  Buffers: shared hit=42
Planning Time: 0.304 ms
Execution Time: 16.472 ms
```

## EXPLAIN ANALYZE limit=50

```text
Limit  (cost=352.30..352.43 rows=50 width=264) (actual time=13.683..13.689 rows=50 loops=1)
  Buffers: shared hit=50
  ->  Sort  (cost=352.30..356.62 rows=1725 width=264) (actual time=13.683..13.686 rows=50 loops=1)
        Sort Key: p.received_at, p.id
        Sort Method: top-N heapsort  Memory: 37kB
        Buffers: shared hit=50
        ->  GroupAggregate  (cost=247.56..295.00 rows=1725 width=264) (actual time=8.614..12.690 rows=3000 loops=1)
              Group Key: p.id, r.name, s.code
              Buffers: shared hit=50
              ->  Sort  (cost=247.56..251.88 rows=1725 width=280) (actual time=8.599..8.677 rows=3000 loops=1)
                    Sort Key: p.id, r.name, s.code
                    Sort Method: quicksort  Memory: 440kB
                    Buffers: shared hit=50
                    ->  Hash Join  (cost=100.91..154.82 rows=1725 width=280) (actual time=0.305..1.539 rows=3000 loops=1)
                          Hash Cond: (p.shelf_id = s.id)
                          Buffers: shared hit=50
                          ->  Hash Join  (cost=72.69..122.05 rows=1725 width=248) (actual time=0.296..1.211 rows=3000 loops=1)
                                Hash Cond: (p.resident_id = r.id)
                                Buffers: shared hit=49
                                ->  Hash Right Join  (cost=48.06..92.86 rows=1725 width=216) (actual time=0.292..0.895 rows=3000 loops=1)
                                      Hash Cond: (e.parcel_id = p.id)
                                      Buffers: shared hit=48
                                      ->  Seq Scan on events e  (cost=0.00..40.25 rows=1725 width=80) (actual time=0.002..0.113 rows=3000 loops=1)
                                            Buffers: shared hit=23
                                      ->  Hash  (cost=35.25..35.25 rows=1025 width=168) (actual time=0.288..0.288 rows=3000 loops=1)
                                            Buckets: 4096 (originally 2048)  Batches: 1 (originally 1)  Memory Usage: 243kB
                                            Buffers: shared hit=25
                                            ->  Seq Scan on parcels p  (cost=0.00..35.25 rows=1025 width=168) (actual time=0.002..0.128 rows=3000 loops=1)
                                                  Buffers: shared hit=25
                                ->  Hash  (cost=16.50..16.50 rows=650 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                      Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                      Buffers: shared hit=1
                                      ->  Seq Scan on residents r  (cost=0.00..16.50 rows=650 width=64) (actual time=0.002..0.002 rows=1 loops=1)
                                            Buffers: shared hit=1
                          ->  Hash  (cost=18.10..18.10 rows=810 width=64) (actual time=0.007..0.007 rows=1 loops=1)
                                Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                Buffers: shared hit=1
                                ->  Seq Scan on shelves s  (cost=0.00..18.10 rows=810 width=64) (actual time=0.006..0.006 rows=1 loops=1)
                                      Buffers: shared hit=1
Planning Time: 0.151 ms
Execution Time: 13.722 ms
```
