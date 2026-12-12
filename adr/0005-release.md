---
status: accepted
date: 2026-12-09
decision-makers: автор репозиторію
---

# Виклад — Render, старт без індексу, трафік після /version

## Context and Problem Statement

Сценарії вже йдуть через Postgres. Коміт у `main` має ставати версією зі
стабільною адресою `GET /version`. Як збирати і викладати, щоб не тримати
стейдж на ноутбуці з тимчасовим тунелем і щоб повільний індекс не клав процес?

## Decision Drivers

- Публічна адреса `/version` має переживати перезапуск ноутбука і тунелю.
- Старт контейнера має встигати: структура коротка, індекс — окремо.
- Нова версія не приймає запит, доки сама не відповіла на `/version`.
- Раннер CI не отримує `DATABASE_URL` stage і нікуди не заходить по SSH.

## Considered Options

- Ноутбук + `stage-watch.js` + Cloudflare quick tunnel.
- SSH із GitHub Actions на довільну машину.
- Образ у GHCR і деплой на Render (або Fly.io / Railway) з постійним hostname.

## Decision Outcome

Chosen option: "GHCR + Render", because тунель `trycloudflare.com` змінює URL
на кожному старті й не є стейджем. `stage-watch.js` на ноутбуці відхилено з
тієї ж причини. Fly.io і Railway розглянуті як рівноцінні PaaS; обрано Render
через `render.yaml` і deploy hook без SSH.

CI на `main` збирає образ з `--build-arg GIT_SHA=<sha>`, пушить у
`ghcr.io/<owner>/hold:<sha>` (і `:latest`) і викликає `RENDER_DEPLOY_HOOK` з
`?imgURL=` цього тега. Render тягне саме цей образ, а не збирає Dockerfile
знову - інакше `GET /version` лишається `dev`. Стабільна адреса - URL сервісу
Render (`STAGE_PUBLIC_URL` у середовищі рев'ю). Базу stage задають у панелі
Render, не в журналі Actions. Пакет GHCR має бути читабельним для Render
(публічний або credential у панелі).
Структуру застосовує старт процесу; індекс, дані і seed — окремі команди.
Трафік між версіями тримає `scripts/edge.js`, доки нова не відповість на
`/version`. Процеси слухають `0.0.0.0`, інакше blue/green в одній мережі один
одного не бачать.

## Consequences

- Good, бо `/version` має постійний hostname платформи, а не тунелю.
- Good, бо зелений старт на stage той самий, що локально: лише
  `src/db/schema.sql`.
- Bad, бо без секрету `RENDER_DEPLOY_HOOK` і сервісу в Render CI не завершить
  виклад; образ усе одно лишається в GHCR.
