# Вихід аудиту лабораторної 4

Відповідь агента на промпт `012-lab04-audit.md`, стисло. Гілка
`lab-04-release` (`cbe2296`). Код не змінювався.

## 1. Стейдж на платформі

Порушення. `stage.yml` лише `docker build`. Стейдж — `stage-watch.js` і
`trycloudflare.com`. ADR `0005` не пояснює відмову від Render/Fly/Railway.

## 2. Listen 127.0.0.1

Порушення. `serve.js:27` і `edge.js:82` на loopback. Blue/green у compose один
одного не досягають.

## 3. Прямий push у main

Порушення історії: `4fd5bc0` і `34963aa` на main до ruleset. Ruleset з’явився
постфактум.

## 4. Префікси комітів

Порушення. `check-commits.js` без `perf`/`style`/`revert`; повного списку в
стандарті немає.

## 5. Стабільний /version

Порушення. Маршрут є; публічна адреса — тимчасовий тунель.
