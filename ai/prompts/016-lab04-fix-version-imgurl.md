# Промпт 016 - /version на Render віддає SHA з образу GHCR

Власна розбіжність після пункту 1 аудиту. Коміт `b899aaa`.

Критерій: `GET /version` віддає SHA зібраного коміту. CI запікає `GIT_SHA` у
образ GHCR, але Render з `runtime: docker` збирає Dockerfile сам без
build-arg, тож стейдж відповідає `{"sha":"dev"}`.

Переведи стейдж на образ із GHCR: `runtime: image` у `render.yaml`, deploy
hook з `?imgURL=` тега, зібраного з `--build-arg GIT_SHA`. Онови ADR/spec/
тест платформи. Після деплою `curl` на постійний URL показує SHA, не `dev`.

- Не став `GIT_SHA` вручну в панелі як єдиний шлях без образу.
- Пакет GHCR має бути читабельним для Render (public або credential).
