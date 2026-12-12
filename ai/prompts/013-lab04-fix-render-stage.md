# Промпт 013 - стейдж на Render, тунель прибрано

Розбір: `ai/feedback/011-lab04-audit-review.md`, пункт 1. Коміт `c97a8cb`.

Зараз CI лише збирає образ, а стейдж - `stage-watch.js` на ноутбуці і
`trycloudflare.com`. URL зникає з тунелем. ADR не пояснює відмову від Render /
Fly / Railway.

Прибери ноутбук-тунель зі стейджу. CI на `main` пушить образ у GHCR і викликає
Render deploy hook. `render.yaml` описує сервіс із `/version` як health.
Онови ADR і spec: постійний URL платформи, база лише в панелі Render.

- Не лишай `stage-watch.js` як шлях стейджу.
- `make check` / тест платформи падає, якщо знову з'являється тунель як stage.
- `GET /version` має постійний hostname сервісу.
