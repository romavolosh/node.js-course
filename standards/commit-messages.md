# Повідомлення комітів

Кожен коміт у діапазоні pull request або push на `main` має починатися з
дозволеного префікса. Перевіряє `scripts/check-commits.js` у workflow `check`.

## Дозволені префікси

`feat`, `fix`, `docs`, `test`, `chore`, `refactor`, `build`, `ci`, `perf`,
`style`, `revert`.

Форма: `<префікс>(необов'язкова-зона): опис`. Merge-коміти GitHub
(`Merge …`) не перевіряються.

Усе інше відхиляється.
