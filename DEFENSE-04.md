# DEFENSE — лабораторна 4

## 1. Що і навіщо

Коміт у `main` має ставати версією, яку видно ззовні, а коміт без зеленої
перевірки не має туди потрапляти. Старт процесу застосовує лише структуру.
Індекс, оновлення даних і seed — окремі команди.

## 2. Топ-3 розбіжності

1. Довгий індекс на старті клав би процес у цикл перезапуску. Закрито
   `4fd5bc0a9a92a78be58d161efb29308f77bf8d20`: старт читає лише
   `src/db/schema.sql`.
2. Нова версія могла б прийняти трафік до того, як сама відповість. Закрито
   тим самим комітом: `scripts/edge.js` лишає трафік на готовій версії, доки
   `GET /version` нової не відповість.
3. Повідомлення `wip broke the gate` пройшло б як звичайний коміт. Перевірка
   CI на pull request #5 червона:
   https://github.com/romavolosh/node.js-course/actions/runs/46527541749
   Цей pull request не злитий. На `main` стоїть ruleset, який вимагає
   перевірку `check`.

## 3. Ключове рішення

Образ збирає workflow `stage` і не отримує адресу бази. Міграцію структури
робить старт процесу, тим самим файлом, що й локально. Раннер нікуди не
заходить по SSH. Чому так: `adr/0005-release.md`. Прогін збірки:
https://github.com/romavolosh/node.js-course/actions/runs/46527493993

## 4. Перевірка

`make test` → 17 тестів ok. Stage:
https://zealand-celebs-disturbed-technological.trycloudflare.com/version
віддав `34963aa7eea9dc02bda654b6b66f482e3aa21563`. Далі процес сам підхоплює
`origin/main`. Повторити перевірку дерева:
`git checkout 34963aa7eea9dc02bda654b6b66f482e3aa21563 && make check`.

/version: 34963aa7eea9dc02bda654b6b66f482e3aa21563
