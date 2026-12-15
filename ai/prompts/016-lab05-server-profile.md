# Промпт 016 - профіль сервера Hold

Відтворений запит агенту (сесія 15.12 після відгуку викладача по Завданню 5).

```
У load.js cpu= зараз process.cpuUsage() клієнта. Викладач вимагає:
під навантаженням зняти профіль саме серверного процесу
(node --cpu-prof для scripts/serve.js) і поділити час запиту на
CPU сервера, роботу Postgres і очікування.

Зроби make target server-profile: ізольована БД, seed 3000, serve під
--cpu-prof, N× GET /parcels?limit=50, ps time pid serve, EXPLAIN,
reports/server-profile.md + .cpuprofile. Поправ load.js щоб cpu= був
час процесу serve. Далі SPEC-05, DEFENSE-05 з цифрами, ai/ промпти і
розбір, PR з комітами яких немає в main.
```
