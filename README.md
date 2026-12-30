# Общий кошелёк

- `app/` экраны и расчёты. Этот же код работает внутри Claude и в приложении для телефона.
  - `logic.js` деньги, фразы, обязательные платежи; `statement.js` разбор выписок и поиск дублей; `files.js` чтение PDF, Excel, CSV; `import.js` экран загрузки; `backup.js` резервная копия; `app.js` остальные экраны.
- `pwa/` устанавливаемая версия: вход через Google, хранение в Firebase, работа без интернета. Сборка: `cd pwa && npm install && npm run build`.
  - `static/config.js` настройки проекта Firebase, `firestore.rules` список аккаунтов с доступом.
- `tests/` проверки: `node --test tests/*.test.js`. Выписки в `fixtures` вымышленные.
