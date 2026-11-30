# Hold

Камера зберігання посилок у гуртожитку. Стійка приймає посилку на полицю,
мешканець забирає її або строк минає. Кожен крок лишає подію в журналі.
Стан змінюється через HTTP. Ті самі сценарії проходять на пам'яті і на
Postgres.

## Відтворення

```bash
npm ci
make hooks
make db
make check
make prove-hook
```

`make test` піднімає Postgres на порту 55432, якщо він ще не слухає, і
запускає unit-тест політики статусу, HTTP-сценарії, ті самі сценарії на
базі й окремий процес `scripts/serve.js`. `make check` викликає цю ціль
разом із форматом, лінтером, межами, залежностями, збіркою, формою spec і
формою DEFENSE. Ту саму ціль викликають гачки `pre-commit` і `pre-push`, і
CI. Для бази вручну: `make db`
піднімає Postgres на порту `55432` (не 5432, 5433 і не 5434). Адреса за
замовчуванням — `postgres://hold:hold@127.0.0.1:55432/hold`. Кожен
`make test-db` створює окрему базу і зносить її в кінці.
`make mutation` мутує `domain/parcel` і пише `reports/mutation.md`.
`GET /version` віддає SHA з `GIT_SHA`. Старт застосовує лише структуру.
Індекси, дані і seed — окремі команди `scripts/apply-sql.js`. Трафік тримає
`scripts/edge.js`, доки нова версія не відповість на `/version`. Workflow
`stage` збирає образ на `main` і не бачить адресу бази stage.
`node scripts/stage-watch.js` підхоплює `origin/main` і перезапускає процес.
`make load` міряє список на 3000 посилках і пише `reports/load.md`.
`make profile` міряє сторінку `/desk` і пише `reports/lighthouse.md`.
Список збирає `@hold/ledger`: сховище передає йому функцію запиту.
`make prove-hook` пробує закомітити брудний файл і має завершитись відмовою.
`make report` пише `reports/check.txt`.

Після клону гачка ще немає, доки не виконано `make hooks`. GitHub клієнтські
гачки не встановлює, тому на сервері ту саму перевірку виконує workflow
`check`.

Сервер: `DATABASE_URL=postgres://hold:hold@127.0.0.1:55432/hold node scripts/serve.js`.
Порт HTTP — `PORT`, інакше `3000`. Якщо `SELECT now()` не пройшов, процес
завершується і порт не відкриває.

## Документи

- [spec.md](spec.md) — модулі, дані, сценарії, критерії
- [DEFENSE.md](DEFENSE.md) — рев'ю лабораторної 1
- [DEFENSE-02.md](DEFENSE-02.md) — рев'ю лабораторної 2
- [DEFENSE-03.md](DEFENSE-03.md) — рев'ю лабораторної 3
- [DEFENSE-04.md](DEFENSE-04.md) — рев'ю лабораторної 4
- [DEFENSE-05.md](DEFENSE-05.md) — рев'ю лабораторної 5
- [adr/](adr/) — межі модулів, інструменти, шари HTTP, вибір бази
- [standards/](standards/) — формат spec, ADR, Definition of Done, перевірки
- [ai/](ai/) — промпти і аудит першого проходу
