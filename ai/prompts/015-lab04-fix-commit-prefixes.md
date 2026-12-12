# Промпт 015 - коміти приймають perf, style і revert

Розбір: `ai/feedback/011-lab04-audit-review.md`, пункт 3. Коміт `93c7d36`.

`scripts/check-commits.js` не пропускає `perf`, `style`, `revert`, а повного
переліку дозволених префіксів у стандарті немає.

Додай ці префікси до перевірки і запиши повний список у
`standards/commit-messages.md` (і згадку в `standards/checks.md`, якщо треба).
Тест або прогін `check-commits` приймає `perf:` і відхиляє сміття на кшталт
`wip broke the gate`.

- Не послаблюй conventional commit до «будь-який текст».
- CI workflow `check` як і раніше ганяє `check-commits.js`.
