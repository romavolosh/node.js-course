# Перелік перевірок

Кожен рядок таблиці входить у `make check`. Гачки `pre-commit` і `pre-push`
викликають саме цю ціль, без скороченого набору. CI викликає її теж.

| Перевірка        | Команда                                             | Що валить                                                                                                     |
| ---------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Формат           | `prettier --check .`                                | файл, який prettier переписав би                                                                              |
| Статичний аналіз | `eslint .`                                          | рекомендовані правила ESLint                                                                                  |
| Межі модулів     | `node scripts/check-boundaries.js`                  | імпорт поза `standards/boundaries.json`                                                                       |
| Залежності       | `node scripts/check-deps.js`                        | пряма залежність поза `standards/dependencies.json`                                                           |
| HTTP-сценарії    | `node --test --test-reporter spec test/api.test.js` | сценарій spec не збігається з кодом відповіді, журналом, слотом або логом                                     |
| База             | `node --test --test-reporter spec test/db.test.js`  | той самий сценарій на Postgres не збігається; `SELECT now()` чи схема в `pool.js`; база прогону не ізольована |
| Збірка           | `node scripts/build.js`                             | синтаксична помилка JS або скрипт не пише `dist/build.json`                                                   |
| Форма DEFENSE    | `node scripts/check-defense.js`                     | немає розділу шаблону, версії або файл довший за сторінку                                                     |
| Форма spec       | `node scripts/check-spec.js`                        | немає розділу або файл довший за сторінку                                                                     |

Окремо, не в `make check`:

- `make prove-hook` — пробує закомітити навмисно брудний файл і очікує відмову.
  Ціль не входить у `make check`, інакше гачок зациклився б.
- `make report` — пише `reports/check.txt` після зеленого `make check`.
- `make hooks` — копіює `.githooks/` у `.git/hooks`. Після клону без цього
  гачка немає: GitHub не роздає клієнтські гачки сам.
