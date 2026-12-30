// Экраны не должны подменять встроенные функции браузера: из-за window.open ломался вход через Google.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
for (const f of ['app.js', 'import.js', 'backup.js']) test(f + ' работает в строгом режиме', () => assert.match(fs.readFileSync(path.join(__dirname, '../app', f), 'utf8'), /^'use strict'/));
