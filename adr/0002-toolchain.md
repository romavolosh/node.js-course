---
status: accepted
date: 2026-11-30
decision-makers: автор репозиторію
---

# Формат і лінт окремо, тести на node:test, гачки без husky

## Context and Problem Statement

Лабораторна вимагає форматер, лінтер, smoke, збірку і гачки на commit та push.
Який набір це закриває, не тягнучи сервер, другий тест-ранер і пакет, який
переписує локальний git config?

## Decision Drivers

- Формат і лінт мають падати окремими кроками `make check`.
- Smoke має виконувати сценарії spec, а не лише імпорт.
- Збірка не компілює: у spec немає цільового артефакту, крім перевіреного JS.
- Гачок ставиться без `git config`.
- Той самий `make check` іде в CI, бо GitHub не запускає клієнтські гачки.

## Considered Options

- Стартер з Express, Jest, Husky і TypeScript.
- Biome як єдиний форматер і лінтер.
- ESLint, Prettier, `node --test`, `node --check`, відстежувані гачки.

## Decision Outcome

Chosen option: "ESLint, Prettier, node:test і відстежувані гачки", because
кожен пункт лабораторної має окрему команду, а зайву пряму залежність відхиляє
`standards/dependencies.json`.

### Consequences

- Good, because `make prove-hook` показує відмову брудного коміту без фреймворку
  гачків.
- Good, because CI повторює `make check` і не залежить від `make hooks` на
  машині рев'юера.
- Bad, because після клону гачок мовчить, доки не виконано `make hooks`. Це
  написано в README: Git не роздає `.git/hooks` з remote.

## Pros and Cons of the Options

### Express, Jest, Husky, TypeScript

- Good, because так виглядає більшість стартерів, і пізніше є куди покласти HTTP.
- Bad, because HTTP і компіляція зараз у «Поза межами», а Jest дублює `node:test`.
- Bad, because Husky записує `core.hooksPath` через git config.

### Biome

- Good, because один пакет закриває формат і частину аналізу.
- Bad, because збій формату і збій лінта стають одним кроком, а лабораторна
  називає їх окремо.
- Bad, because дозволений список тоді описує інструмент, а не дві перевірки.

### ESLint, Prettier, node:test, відстежувані гачки

- Good, because прямі залежності — лише ці інструменти і `globals` для конфіга
  ESLint.
- Good, because збірка — `node --check`, без другого ланцюга компіляції.
- Bad, because стиль тримають два інструменти. Стилістичних правил ESLint тому
  немає: лапки і коми віддані Prettier.

## More Information

Список і відмови: `standards/dependencies.md`. Перевірка: `make deps`.
