'use strict';
// Резервная копия: все данные в одном файле и возврат из него.
{
const A = window.App, { $, esc, S, L, forms, submit, act, openSheet, foot, opsN, some, bulk, dayName, dayOf, today, toast, why, local } = A;
const LISTS = ['accounts', 'cats', 'pays', 'members'], NAME = 'koshelek-kopiya';
let ready = null, picked = null, old = null; // ready: готовый файл; picked: выбранная копия; old: что было до прошлого восстановления

const docs = async path => Object.fromEntries((await A.db.collection(path).get()).docs.map(d => [d.id, d.data()]));
async function read() { // берём записи как они лежат в хранилище, чтобы ничего не потерять
  const data = {}, months = {};
  const all = await Promise.all([...LISTS, 'months'].map(docs));
  LISTS.forEach((k, i) => { data[k] = all[i]; });
  await Promise.all(Object.keys(all[4]).filter(m => /^\d{4}-\d\d$/.test(m)).map(async m => {
    const list = Object.entries(await docs(`months/${m}/ops`)).filter(([, o]) => ['out', 'in', 'tr'].includes(o.t) && Number.isSafeInteger(o.a) && o.a > 0 && String(o.d).slice(0, 7) === m);
    months[m] = Object.fromEntries(list);
  }));
  data.months = months;
  // без сети хранилище может отдать не всё: неполную копию не делаем
  if (new Set(L.copyOps(data).map(x => x[0])).size < A.ops().length || Object.keys(data.accounts).length < S.accs.size) throw { code: 'partial' };
  return data;
}
const choices = () => { const x = {}; try { for (let i = 0; i < localStorage.length; i++) { const full = localStorage.key(i), p = local.mark(), k = full.startsWith(p) ? full.slice(p.length) : ''; if (k === 'noPair' || k.startsWith('noKin:')) x[k] = localStorage.getItem(full); } } catch { /* память браузера недоступна */ } return x; };
const pack = data => ({ app: 'family-wallet', v: 1, at: new Date().toISOString(), by: S.mem.get(A.uid)?.name || '', n: L.copyOps(data).length, data, choices: choices() });

// ---------- что было до восстановления, хранится на этом телефоне ----------
const box = () => caches.open('before-restore');
const keepOld = async x => { const c = await box(); await c.put('./before' + encodeURIComponent(local.mark()), new Response(JSON.stringify(x))); old = x; };
const loadOld = async () => { try { const r = await (await box()).match('./before' + encodeURIComponent(local.mark())); return r ? await r.json() : null; } catch { return null; } };

const stamp = iso => { const d = new Date(iso); return dayName(L.iso(d)).toLowerCase() + ', ' + d.toTimeString().slice(0, 5); };
const oops = e => e?.code === 'partial' ? 'Данные загрузились не полностью. Проверьте интернет и попробуйте ещё раз.' : 'Не получилось собрать данные. Проверьте интернет и попробуйте ещё раз.';

Object.assign(forms, {
  backup: () => `<h2>Резервная копия</h2>
    <p>В файле будут все операции, счета, категории, платежи и имена. Пароля на файле нет, поэтому храните его там, куда не заходят другие люди, и не пересылайте.</p>
    <div><button type="button" class="main" id="bkSave" data-act="backupSave" disabled>Готовлю файл</button><p class="soft" id="bkLast" style="margin-top:8px"></p></div>
    <div><h3>Восстановить</h3><p class="soft">Выберите сохранённый файл. Сначала покажу, что в нём и что изменится.</p>
    <label class="drop small"><input type="file" id="bkFile"><strong>Выбрать файл копии</strong></label><p id="bkErr" class="bad" role="alert" hidden></p></div>
    <div id="bkOld" hidden></div><div class="foot one"><button type="button" data-act="close">Закрыть</button></div>`,
  restore() {
    const { file, diff, now } = picked, d = file.data, days = L.copyOps(d).map(x => x[1].d).sort(), n = diff.n, live = k => Object.values(d[k]).filter(x => !x.off).length;
    const row = (name, a, b) => `<tr><th>${name}</th><td>${a}</td><td>${b}</td></tr>`, cnt = (x, k) => Object.values(x[k]).filter(v => !v.off).length;
    const what = [n.back && `Вернётся: ${opsN(n.back)}`, n.gone && `Исчезнет: ${opsN(n.gone)}`, n.changed && `Изменится: ${opsN(n.changed)}`, n.other && `Изменится в счетах, категориях и платежах: ${some(n.other, 'запись', 'записи', 'записей')}`].filter(Boolean);
    return `<h2>${file.undo ? 'Вернуть прежние данные' : 'Восстановить из копии'}</h2>
    <p>${file.undo ? 'Данные, которые были до восстановления' : 'Копия'}: ${esc(stamp(file.at))}${file.by ? ', ' + esc(file.by) : ''}.${days.length ? ` Операции с ${esc(dayOf(days[0]))} по ${esc(dayOf(days.at(-1)))}.` : ''}</p>
    <table class="cmp"><thead><tr><td></td><th>Сейчас</th><th>${file.undo ? 'Было' : 'В копии'}</th></tr></thead><tbody>${row('Операции', L.copyOps(now).length, file.n)}${row('Счета', cnt(now, 'accounts'), live('accounts'))}${row('Платежи', cnt(now, 'pays'), live('pays'))}</tbody></table>
    ${diff.items.length ? `<div class="paid"><b>Что изменится</b>${what.map(x => `<span>${x}</span>`).join('')}<span>Данные заменятся на обоих телефонах. Всё, что записано после ${file.undo ? 'этого' : 'копии'}, исчезнет.</span></div><p class="soft">Нынешние данные сохраню на этом телефоне, их можно будет вернуть.</p>` + foot(null, 'Заменить данные')
    : `<div class="paid"><b>Менять нечего</b><span>${file.undo ? 'Прежние данные такие же, как сейчас.' : 'В копии то же самое, что сейчас в приложении.'}</span></div><div class="foot one"><button type="button" class="main" data-act="close">Закрыть</button></div>`}`;
  },
});
async function prepare() {
  ready = null;
  try {
    const data = await read();
    ready = { filename: `${NAME}-${today()}.json`, data: JSON.stringify(pack(data)), type: 'application/json' };
    if ($('bkSave')) { $('bkSave').disabled = false; $('bkSave').textContent = 'Сохранить копию в файл'; }
  } catch (e) { if ($('bkSave')) { $('bkSave').textContent = 'Файл не готов'; $('bkLast').textContent = oops(e); } }
}
async function show(file) {
  const now = await read();
  picked = { file, now, diff: L.copyDiff(now, file.data) };
  openSheet('restore');
}
async function apply(file) { // возвращает, как закончилась запись
  const now = await read(), { items } = L.copyDiff(now, file.data);
  await keepOld({ ...pack(now), undo: true });
  const how = await bulk([], [], items);
  for (const [k, v] of Object.entries(file.choices || {})) if (/^(noPair|noKin:.+)$/.test(k)) local.set(k, String(v));
  return how;
}
submit.restore = async () => {
  const { file } = picked;
  let how;
  try { how = await apply(file); } catch (e) { return e?.code ? (e.code === 'partial' ? oops(e) : why(e)) : 'Не получилось сохранить нынешние данные на телефоне, поэтому ничего не заменено. Освободите место и попробуйте ещё раз.'; }
  const say = (file.undo ? 'Прежние данные возвращены.' : 'Данные восстановлены из копии.') + (how === 'late' ? ' На второй телефон уйдут, когда появится связь.' : '');
  return () => toast(say, 'Вернуть', () => old && apply(old).then(() => toast('Всё как было.'), e => toast(why(e))), 20000);
};
Object.assign(act, {
  async backup() {
    openSheet('backup');
    const last = local.get('copyAt');
    $('bkLast').textContent = last ? `Последняя копия с этого телефона: ${stamp(last)}.` : 'С этого телефона копию ещё не сохраняли.';
    prepare();
    old = await loadOld();
    if (old && $('bkOld')) { $('bkOld').hidden = false; $('bkOld').innerHTML = `<h3>Вернуть прежние данные</h3><p class="soft">Перед восстановлением ${esc(stamp(old.at))} приложение сохранило то, что было: ${opsN(old.n)}.</p><button type="button" data-act="backupOld">Вернуть</button>`; }
  },
  async backupSave() { // файл готов заранее: iPhone открывает «Поделиться» только сразу после нажатия
    if (!ready) return;
    try {
      const how = await A.downloads.save(ready);
      if (how === 'cancel') return toast('Файл не сохранён.');
      local.set('copyAt', new Date().toISOString());
      if ($('bkLast')) $('bkLast').textContent = `Последняя копия с этого телефона: ${stamp(new Date())}.`;
      toast(how === 'shared' ? 'Готово. Если выбрали «Сохранить в Файлы», копия лежит в той папке.' : `Файл ${ready.filename} скачан, он в папке «Загрузки».`, null, null, 8000);
    } catch { toast('Не получилось сохранить файл. Попробуйте ещё раз.'); }
  },
  backupOld: () => show(old).catch(e => toast(oops(e))),
});
$('form').addEventListener('change', async e => {
  if (e.target.id !== 'bkFile' || !e.target.files[0]) return;
  const f = e.target.files[0], bad = t => { if ($('bkErr')) { $('bkErr').textContent = t; $('bkErr').hidden = false; } };
  e.target.value = ''; $('bkErr').hidden = true;
  let x = null;
  try { x = f.size < 5e7 ? JSON.parse(await f.text()) : null; } catch { /* не JSON */ }
  const err = L.copyBad(x);
  if (err) return bad(err);
  delete x.undo;
  try { await show(x); } catch (e2) { bad(oops(e2)); }
});
}
