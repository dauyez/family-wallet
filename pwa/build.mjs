// Собирает устанавливаемое приложение: экраны из ../app + вход, хранение и работа без интернета.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const here = import.meta.dirname, app = path.join(here, '../app'), out = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, 'dist');
const require = createRequire(import.meta.url);
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(app, out, { recursive: true });
fs.cpSync(path.join(here, 'static'), out, { recursive: true });

await build({ entryPoints: [path.join(here, 'src/platform.js')], bundle: true, minify: true, format: 'iife', target: 'es2022', outfile: path.join(out, 'platform.js') });

// шрифт кладём рядом, чтобы приложение открывалось без сети
const fontCss = require.resolve('@fontsource-variable/golos-text/index.css');
fs.mkdirSync(path.join(out, 'files'), { recursive: true });
for (const f of fs.readdirSync(path.join(path.dirname(fontCss), 'files'))) if (/wght-normal\.woff2$/.test(f)) fs.copyFileSync(path.join(path.dirname(fontCss), 'files', f), path.join(out, 'files', f));
fs.writeFileSync(path.join(out, 'font.css'), fs.readFileSync(fontCss, 'utf8').replaceAll('Golos Text Variable', 'Golos Text'));

let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const swap = (a, b) => { if (!html.includes(a)) throw new Error('Не найдено в index.html: ' + a); html = html.replace(a, b); };
swap(/<meta name="claude:search".*\n/.exec(html)[0], '');
swap(/<link rel="stylesheet" href="https:\/\/fonts.*\n/.exec(html)[0], `<link rel="stylesheet" href="font.css">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Кошелёк">
<meta name="theme-color" content="#19c0d4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0b5663" media="(prefers-color-scheme: dark)">
`);
swap('initial-scale=1">', 'initial-scale=1,viewport-fit=cover">');
swap('<script src="logic.js"></script>', '<div id="gate"><div><img src="icon-192.png" alt="" width="96" height="96"><h2>Кошелёк</h2><p id="gateText">Загрузка</p><input id="gateCode" hidden autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Код приглашения" placeholder="Код приглашения"><button type="button" id="gateBtn" class="main" hidden>Войти через Google</button><button type="button" id="gateMore" hidden></button><small>Версия __VERSION__</small></div></div>\n<script src="config.js"></script>\n<script src="platform.js"></script>\n<script src="logic.js"></script>');
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.appendFileSync(path.join(out, 'style.css'), `#gate{position:fixed;inset:0;z-index:20;display:grid;place-items:center;text-align:center;padding:24px;background:var(--field);color:var(--onfield)}
body:has(#gate:not([hidden])){background:var(--field)}body:has(#gate:not([hidden])) :is(nav,main,.hero){visibility:hidden}
#gate>div{display:grid;justify-items:center;gap:14px;max-width:340px}#gate img{border-radius:22px}#gate h2{font-size:32px}#gateCode{text-align:center;letter-spacing:.08em}#gateMore{background:none;border:0;color:inherit;text-decoration:underline;min-height:44px}
`);

const list = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (!/LICENSE|^sw\.js$/.test(e.name)) list.push(path.relative(out, p)); } })(out);
list.sort();
const page = path.join(out, 'index.html'), number = fs.readFileSync(path.join(here, 'version.txt'), 'utf8').trim(); // номер для людей, меняется с каждым выпуском
if (!/^\d+\.\d+$/.test(number)) throw new Error('version.txt: нужен номер вида 1.2');
fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace('__VERSION__', 'v' + number));
const h = createHash('sha256');
for (const f of list) h.update(f).update(fs.readFileSync(path.join(out, f)));
const version = h.digest('hex').slice(0, 12), sw = path.join(out, 'sw.js');
fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace('__VERSION__', version).replace("'__FILES__'", JSON.stringify(['./', ...list.filter(f => f !== 'index.html')])));
if (process.env.CI) { // по номеру проверяют, обновился ли телефон, поэтому разные выпуски с одним номером не публикуем
  const live = f => fetch(`https://dauyez.github.io/family-wallet/${f}?${Date.now()}`).then(r => r.ok ? r.text() : '').catch(() => '');
  const [html, code] = await Promise.all([live('index.html'), live('sw.js')]);
  if (html.includes(`Версия v${number}<`) && code && !code.includes('app-' + version)) throw new Error(`Номер v${number} уже опубликован. Увеличьте его в pwa/version.txt.`);
}
console.log('Готово:', 'v' + number, version.slice(0, 6), out, list.length, 'файлов');
