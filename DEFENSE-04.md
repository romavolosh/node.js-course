# DEFENSE - лабораторна 4

## 1. Що і навіщо

Коміт у `main` має ставати версією зі стабільною адресою `GET /version`, а
коміт без зеленої перевірки не має потрапляти в `main`. Старт процесу
застосовує лише структуру; індекс і seed - окремі команди. У цій здачі я
закрив три дірки повторного аудиту: стейдж на Render замість тунелю, слухання
`0.0.0.0` і префікси комітів, плюс власну розбіжність - на стейджі `/version`
був `dev`.

## 2. Топ-3 розбіжності

Правила були в spec, але виклад і перевірка їх не тримали. Закрив на
`lab-04-audit` / `lab-04-version`. Розбір: `ai/feedback/011-lab04-audit-review.md`.

1. Стейдж жив на ноутбуці з `stage-watch.js` і `trycloudflare`, URL зникав разом
   із тунелем. Закрито `c97a8cb1ed91f659d3e10b2d02c020dc691f767d`: CI пушить
   образ у GHCR і викликає Render deploy hook. Далі власна розбіжність: Render
   збирав Dockerfile сам, тож `/version` лишався `dev`. Закрито
   `b899aaa724af1914182f9e7ee9ea47ac11d0dcb8`: hook передає `imgURL` образу з
   запеченим `GIT_SHA`.
2. `serve` і `edge` слухали `127.0.0.1`, тож blue/green в одній мережі один
   одного не бачили. Закрито `6ef0c5ee70344fe6440ac4e6b4afacaafef7389f`: процеси
   слухають `0.0.0.0`.
3. `check-commits` не приймав `perf`, `style`, `revert`, а повного списку в
   стандарті не було. Закрито `93c7d364096a9a31058793c88d53b7682706c713`.

Ruleset на `main` вимагає PR і зелений `check`. Червоний приклад - PR #5
(`wip broke the gate`):
https://github.com/romavolosh/node.js-course/actions/runs/46527541749
Історію ранніх прямих push у `main` не переписую.

## 3. Ключове рішення

Образ збирає workflow `stage` на `main` з `GIT_SHA`, пушить у GHCR і деплоїть
на Render через `RENDER_DEPLOY_HOOK?imgURL=...`. Трафік між версіями тримає
`scripts/edge.js`, доки нова не відповість на `/version`. Адресу бази stage
раннер не отримує. Чому так: `adr/0005-release.md`. Прогін `stage` після
merge #11:
https://github.com/romavolosh/node.js-course/actions/runs/48387485017

## 4. Перевірка

`make test` / `make check` - ok. Постійна адреса:
https://hold-stage.onrender.com/version
Після злиття `b899aaa` і runtime Image на Render відповідь має бути SHA
коміту, не `dev`. Повторити на коміті фіксу `/version`:
`git checkout b899aaa724af1914182f9e7ee9ea47ac11d0dcb8 && make check`.

/version: b899aaa724af1914182f9e7ee9ea47ac11d0dcb8
