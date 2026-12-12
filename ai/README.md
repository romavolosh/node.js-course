# Слід AI

Робота йде шляхом «з AI» з Definition of Done цього репозиторію. Тут не
переказ коду, а те, що було подано моделі, і де вихід розійшовся зі spec.

- `prompts/001-lab.md` — завдання лабораторної.
- `prompts/002-scaffold.md` — промпт першого проходу, який зібрав каркас.
- `prompts/003-status.md`, `004-build.md`, `005-deps.md` і файли в `feedback/`
  — по одному на розбіжність. У тому самому коміті змінюється критерій або
  стандарт. Коментар називає зрізаний кут і цитує доданий критерій.
- `audit.md` — зведення: структура зі spec збігається, три кути закриті
  зміною правила.

## Повторний аудит лабораторної 4

Після відгуку викладача аудит гілки `lab-04-release`. Топ-3 — автора.

- `prompts/012-lab04-audit.md` - промпт і правила.
- `feedback/010-lab04-audit-output.md` - вихід агента.
- `feedback/011-lab04-audit-review.md` - розбір і три розбіжності.
- `prompts/013-lab04-fix-render-stage.md` - стейдж на Render (`c97a8cb`).
- `prompts/014-lab04-fix-listen-all-interfaces.md` - listen `0.0.0.0`
  (`6ef0c5e`).
- `prompts/015-lab04-fix-commit-prefixes.md` - префікси комітів (`93c7d36`).
- `prompts/016-lab04-fix-version-imgurl.md` - `/version` SHA через `imgURL`
  (`b899aaa`).
