'use strict'; // без этого функции из блока попадают в window и подменяют, например, window.open
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const M = L.money, today = () => L.iso(new Date()), thisMonth = () => today().slice(0, 7);
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const MONTHS_OF = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const BANKS = ['Kaspi', 'Halyk', 'Freedom', 'ForteBank', 'BCC', 'Jusan', 'Наличные', 'Другой счёт'];
const PAYS = { loan: 'Кредит', inst: 'Рассрочка', sub: 'Подписка' }, isYm = s => /^\d{4}-\d\d$/.test(s), isDay = s => /^\d{4}-\d\d-\d\d$/.test(s);
const KINDS = { card: 'Карта', cash: 'Наличные', save: 'Накопления', pens: 'Пенсионные' };
const ICONS = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', plus: '<path d="M12 5v14M5 12h14"/>', pie: '<path d="M11 4a8.500 8.500 0 109 9h-9z"/><path d="M15 3.500A8.500 8.500 0 0120.500 9H15z"/>', card: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>', file: '<path d="M6 3h8l4 4v14H6zM9 12h6M9 16h6"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  food: '<path d="M3 4h3l2 11h10l2-8H7"/><circle cx="9" cy="19" r="1.500"/><circle cx="17" cy="19" r="1.500"/>', cafe: '<path d="M5 8h11v6a5 5 0 01-5 5h-1a5 5 0 01-5-5zM16 10h2a2 2 0 010 5h-2M8 3v2M12 3v2"/>', ride: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2"/>',
  car: '<path d="M5 20V5h8v15M3 20h12M7 9h4M13 11h3v6a2 2 0 004 0V9l-3-3"/>', house: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', net: '<path d="M3 9a13 13 0 0118 0M6 13a8.500 8.500 0 0112 0M9 16.500a4 4 0 016 0M12 20h.01"/>', health: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 018-2 4.500 4.500 0 018 2c0 6-8 11-8 11z"/>',
  wear: '<path d="M8 4l-5 4 3 4 2-1v9h8v-9l2 1 3-4-5-4a4 4 0 01-8 0z"/>', kids: '<circle cx="12" cy="12" r="8.500"/><path d="M9 10h.01M15 10h.01M8.500 14.500a4.500 4.500 0 007 0"/>', beauty: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.500 7.500L20 18M8.500 16.500L20 6"/>',
  fun: '<path d="M3 8a2 2 0 002-2h14a2 2 0 002 2v8a2 2 0 00-2 2H5a2 2 0 00-2-2zM14 6v12"/>', study: '<path d="M2 9l10-5 10 5-10 5zM6 11.500V17c3 2.500 9 2.500 12 0v-5.500"/>', gift: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7 5.500 8 4s4 0 4 3c0-3 3-4.500 4-3s-1 3-4 3"/>', trip: '<path d="M3 13l18-8-6 15-3-7z"/>',
  grip: '<path d="M5 9h14M5 15h14"/>', calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  loan: '<path d="M4 10h16L12 4zM6 10v8M10 10v8M14 10v8M18 10v8M3 20h18"/>', person: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>', cash: '<rect x="2.500" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.500"/>', percent: '<path d="M18 6L6 18"/><circle cx="7.500" cy="7.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/>', back: '<path d="M9 7H16a5 5 0 010 10H6M9 7l3-3M9 7l3 3"/>', dots: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8zM8 8h.01"/>',
};
const CAT_ICON = { home: 'house', people: 'person', peoplein: 'person', cashout: 'cash', fees: 'percent', cashback: 'percent', refund: 'back', salary: 'down', bonus: 'down', other: 'dots', otherin: 'dots' };
const icon = (n, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const catIcon = id => { const n = CAT_ICON[id] || id; return Object.hasOwn(ICONS, n) ? n : 'tag'; };
document.querySelectorAll('[data-icon]').forEach(b => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon, 23)));
// телефон может увеличивать шрифт в настройках: тогда раскладываем экраны в меньшее число колонок
const textScale = () => document.documentElement.classList.toggle('bigtext', parseFloat(getComputedStyle(document.querySelector('h1')).fontSize) > 18 * 1.2);
textScale(); addEventListener('load', textScale); addEventListener('resize', textScale);
// Chrome на Android растягивает страницу под нижнюю полосу жестов, но не сообщает её высоту: измеряем сами
const gap = () => {
  const vv = window.visualViewport;
  if (!vv || Math.abs(vv.scale - 1) > .01) return;
  const p = document.body.appendChild(document.createElement('i'));
  p.style.cssText = 'position:fixed;bottom:0;height:0;visibility:hidden';
  const h = Math.round(p.getBoundingClientRect().bottom - vv.height);
  p.remove();
  if (h >= 0 && h <= 64) document.documentElement.style.setProperty('--gap', h + 'px'); // больше — это клавиатура
};
gap(); addEventListener('load', gap); addEventListener('resize', gap); window.visualViewport?.addEventListener('resize', gap);

// суммы делятся на тысячи прямо при вводе
const longSum = el => el.classList.toggle('long', el.value.length > 10);
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.matches?.('.amount,.amt')) return;
  let s = el.value, at = el.selectionStart ?? s.length;
  const paste = /paste|drop|replacement/i.test(e.inputType || '') ? L.parseAmount(s) : null;
  if (paste !== null) { s = plain(paste); at = s.length; }
  else if (/^deleteContent/.test(e.inputType || '') && el._was && el._was.length === s.length + 1 && el._was[at] === '\u00a0') { // стёрли пробел: стираем соседнюю цифру
    if (e.inputType === 'deleteContentForward') s = s.slice(0, at) + s.slice(at + 1); else { s = s.slice(0, at - 1) + s.slice(at); at--; }
  }
  const r = L.typeAmount(s, at, el.id === 'bal');
  if (el.value !== r.v) { el.value = r.v; el.setSelectionRange(r.at, r.at); }
  el._was = r.v; longSum(el);
}, true);
document.addEventListener('focusin', e => { if (e.target.matches?.('.amount,.amt')) e.target._was = e.target.value; });
const LIVE_MONTHS = 48; // больше 64 подписок хранилище не разрешает

let db = null, uid = null, downloads = null, dict = null, readOnly = false, dead = false;
let tab = 'home', ym = thisMonth(), sheet = null, draft = [];
const S = { accs: new Map(), cats: new Map(), mem: new Map(), pays: new Map(), months: new Map() };
const got = new Set(), subs = new Map();
const local = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* память браузера недоступна */ } } };

// ---------- данные ----------
const accs = all => [...S.accs.values()].filter(a => all || !a.off).sort((a, b) => a.c - b.c);
// Встроенную категорию меняет запись с тем же id: новое название или пометка «удалена» и куда попадает то, что было в ней.
const BUILT = new Set(L.CATS.map(c => c.id)), KEEP = { refund: 'возвраты вычитаются из расходов' };
const allCats = () => { const l = [...L.CATS.map(c => { const x = S.cats.get(c.id); return x ? { ...c, name: x.name, off: x.off, n: x.n } : c; }), ...[...S.cats.values()].filter(c => !BUILT.has(c.id)).sort((a, b) => a.c - b.c)]; return [...l.filter(c => !c.off), ...l.filter(c => c.off)]; }; // с удалёнными: по их словам и названиям покупки по-прежнему узнаются
const NEW = 1e6, cats = () => allCats().filter(c => !c.off).map((c, i) => [c, c.n ?? NEW + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]); // n: место, выбранное руками; новые категории в конце
const place = x => x?.n === undefined ? {} : { n: x.n };
const real = id => { for (let n = 0, x; n < 30 && (x = S.cats.get(id))?.off; n++) id = x.to; return id; }; // куда ведёт удалённая категория
const catchAll = id => ['other', 'otherin'].find(x => real(x) === id); // сюда попадает то, для чего категория не нашлась
const cat = id => cats().find(c => c.id === id) || { id, name: 'Без категории', t: 'out' };
const accName = id => { // у мужа и жены счета могут называться одинаково
  const a = S.accs.get(id);
  if (id === 'ext') return 'свой счёт вне приложения';
  if (id === 'pass') return 'чужие деньги';
  if (id === L.FIX) return 'поправка';
  return !a ? 'Удалённый счёт' : a.who && [...S.accs.values()].some(x => x.id !== id && !x.off && x.name === a.name) ? `${a.name} (${a.who})` : a.name;
};
const ready = () => ['accs', 'cats', 'mem', 'months'].every(k => got.has(k)) && [...S.months.keys()].every(m => got.has('m:' + m));
let cache = null;
const memo = new WeakMap();
const moved = o => { const c = o.cat && real(o.cat); if (c === o.cat) return o; let x = memo.get(o); if (x?.cat !== c) memo.set(o, x = { ...o, cat: c }); return x; };
function ops() { // одна запись на id: при переносе между месяцами побеждает более новая
  if (cache) return cache;
  const by = new Map();
  for (const m of S.months.values()) for (const o of m.values()) if (!(by.get(o.id)?.u >= o.u)) by.set(o.id, o);
  return cache = [...by.values()].map(moved).sort((a, b) => b.d.localeCompare(a.d) || b.c - a.c);
}
// Пенсионные накопления нельзя потратить: они не входят ни в остатки, ни в накопления, а взносы и инвестиционный доход не считаются доходом.
const isPens = id => S.accs.get(id)?.kind === 'pens', usual = () => accs().filter(a => a.kind !== 'pens');
const flow = () => [...S.accs.values()].some(a => a.kind === 'pens') ? ops().filter(o => o.t === 'tr' || !isPens(o.acc)) : ops();
const history = () => { const h = {}; for (const o of flow()) { const n = L.norm(o.note); if (n && o.cat && !['other', 'otherin', 'people', 'peoplein'].includes(o.cat) && !(n in h)) h[n] = o.cat; } return h; };
const int = v => Number.isSafeInteger(v) ? v : 0;
const clean = {
  accs: (id, x) => ({ id, name: String(x.name || 'Счёт'), who: String(x.who || ''), kind: Object.hasOwn(KINDS, x.kind) ? x.kind : 'card', open: int(x.open), off: !!x.off, c: int(x.c), num: x.num ? String(x.num) : '', chk: /^\d{4}-\d\d-\d\d$/.test(x.chk) ? x.chk : '', pens: x.pens && Number.isSafeInteger(x.pens.own) ? { own: x.pens.own, emp: int(x.pens.emp), inc: int(x.pens.inc), d: String(x.pens.d) } : null, alias: x.alias ? String(x.alias) : '', st: x.st === undefined ? null : String(x.st), at: /^\d{4}-\d\d-\d\d$/.test(x.at) ? x.at : L.iso(new Date(int(x.c))) }),
  cats: (id, x) => ({ id, name: String(x.name || 'Категория'), t: x.t === 'in' ? 'in' : 'out', c: int(x.c), custom: true, ...(Number.isSafeInteger(x.n) ? { n: x.n } : {}), ...(x.off ? { off: true, to: String(x.to) } : {}) }),
  mem: (id, x) => ({ id, name: String(x.name || '') }),
  pays: (id, x) => ({ id, name: String(x.name || 'Платёж'), kind: Object.hasOwn(PAYS, x.kind) ? x.kind : 'sub', a: int(x.a), day: Math.min(31, Math.max(1, int(x.day))), acc: String(x.acc), cat: String(x.cat || 'other'), from: isYm(x.from) ? x.from : L.iso(new Date(int(x.c))).slice(0, 7), end: isYm(x.end) ? x.end : null, marks: x.marks || {}, no: x.no || {}, c: int(x.c) }),
  op: (id, x) => /^\d{4}-\d\d-\d\d$/.test(x.d) && int(x.a) > 0 && ['out', 'in', 'tr'].includes(x.t)
    ? { id, t: x.t, a: x.a, acc: String(x.acc), to: x.to ? String(x.to) : null, cat: x.cat ? String(x.cat) : null, note: String(x.note || ''), d: x.d, by: x.by ? String(x.by) : null, c: int(x.c), u: int(x.u),
      ...(x.refs && typeof x.refs === 'object' ? { refs: x.refs } : {}), ...(x.k ? { k: String(x.k) } : {}), ...(x.src ? { src: String(x.src) } : {}), ...(x.v ? { v: int(x.v) } : {}), ...(x.pay ? { pay: String(x.pay) } : {}) } : null,
};
const opRef = (m, id) => db.doc(`months/${m}/ops/${id}`);
const body = ({ id, custom, ...x }) => x;

let timer = 0;
function waitData() { clearTimeout(timer); timer = setTimeout(() => { if (!ready()) notice('Не удаётся получить данные. Проверьте интернет: приложение продолжает попытки само.'); }, 10000); }
function arrived(key, snap) {
  if (!snap.metadata.fromCache) got.add(key);
  if (ready()) { clearTimeout(timer); if (!readOnly && !dead) notice(''); }
  cache = null; schedule();
}
function lost() { dead = true; clearTimeout(timer); notice('Связь с данными прервалась. Закройте и снова откройте страницу.'); schedule(); }
function subMonth(m) {
  if (S.months.has(m)) return;
  S.months.set(m, new Map());
  const take = snap => { S.months.set(m, new Map(snap.docs.map(d => [d.id, clean.op(d.id, d.data())]).filter(x => x[1]))); arrived('m:' + m, snap); };
  const col = db.collection(`months/${m}/ops`);
  if (subs.size < LIVE_MONTHS) subs.set(m, col.onSnapshot(take, lost));
  else col.get().then(take, lost);
}
function start() {
  waitData(); resume();
  for (const [k, path] of [['accs', 'accounts'], ['cats', 'cats'], ['mem', 'members']])
    db.collection(path).onSnapshot(s => { S[k] = new Map(s.docs.map(d => [d.id, clean[k](d.id, d.data())])); arrived(k, s); }, lost);
  db.collection('pays').onSnapshot(s => { S.pays = new Map(s.docs.map(d => [d.id, clean.pays(d.id, d.data())])); schedule(); }, () => {});
  db.collection('months').onSnapshot(s => {
    // сначала свежие месяцы: им достаются живые подписки
    s.docs.map(d => d.id).filter(m => /^\d{4}-\d\d$/.test(m)).sort().reverse().forEach(subMonth);
    arrived('months', s);
  }, lost);
}
async function putOp(o) {
  const m = o.d.slice(0, 7);
  o = { ...o, u: Date.now() };
  if (!S.months.has(m)) await db.doc('months/' + m).set({ ym: m });
  await opRef(m, o.id).set(body(o));
  await dropOp(o.id, m);
  if (S.months.has(m) && !subs.has(m)) { S.months.get(m).set(o.id, o); cache = null; schedule(); }
}
async function dropOp(id, except) {
  for (const [m, list] of S.months) if (m !== except && list.has(id)) {
    await opRef(m, id).delete();
    if (!subs.has(m)) { list.delete(id); cache = null; schedule(); }
  }
}
// Записывает и удаляет много операций разом, затем остатки счетов. Так загрузка не обрывается на середине.
async function bulk(puts, dels, rest = [], step) {
  const items = [], u = Date.now(), keep = new Set(puts.map(o => o.id));
  for (const m of new Set(puts.map(o => o.d.slice(0, 7)))) if (!S.months.has(m)) items.push(['set', 'months/' + m, { ym: m }]);
  puts = puts.map(o => ({ ...o, u }));
  for (const o of puts) items.push(['set', `months/${o.d.slice(0, 7)}/ops/${o.id}`, body(o)]);
  const at = new Map(puts.map(o => [o.id, o.d.slice(0, 7)])), gone = new Set(dels.map(o => o.id).filter(id => !keep.has(id)));
  const drop = [];
  for (const [m, list] of S.months) for (const id of list.keys()) if (gone.has(id) || (at.has(id) && at.get(id) !== m)) { items.push(['delete', `months/${m}/ops/${id}`]); drop.push([m, id]); }
  items.push(...rest);
  let r = 'done';
  if (db.bulk) r = await db.bulk(items, step);
  else for (const [how, path, x] of items) { const d = db.doc(path); await (how === 'delete' ? d.delete() : d[how](x)); step?.(1); }
  for (const o of puts) { const m = o.d.slice(0, 7); if (S.months.has(m) && !subs.has(m)) S.months.get(m).set(o.id, o); }
  for (const [m, id] of drop) if (!subs.has(m)) S.months.get(m).delete(id);
  cache = null; schedule();
  return r;
}
let resuming = false;
async function resume() { // дописываем загрузку, которую прервали
  const items = await db.unfinished?.().catch(() => null);
  if (!items) { if (local.get('importing')) { local.set('importing', ''); } return; }
  resuming = true; schedule();
  try { await db.bulk(items); local.set('importing', ''); toast('Прерванная запись закончена.'); } catch (e) { toast(why(e)); }
  resuming = false; schedule();
}
const newId = () => db.collection('accounts').doc().id;
const newOp = r => ({ id: newId(), t: r.t, a: r.a, acc: r.acc, to: r.t === 'tr' ? r.to : null, cat: r.t === 'tr' ? null : r.cat, note: r.note || '', d: r.d, by: uid, c: Date.now(), u: 0 });
function why(e) {
  if (e?.code === 'quota_exceeded') return 'Место в хранилище закончилось. Выгрузите CSV и удалите старые операции.';
  if (e?.code === 'invalid_argument') return 'Нет права менять данные. Попросите владельца дать вам роль редактора.';
  return 'Не сохранилось. Проверьте интернет и попробуйте ещё раз.';
}

// ---------- мелочи интерфейса ----------
function notice(t) { $('notice').textContent = t; $('notice').hidden = !t; }
let toastTimer = 0;
function toast(text, label, fn, ms) {
  const [s, b] = $('toast').children;
  s.textContent = text; b.hidden = !label; b.textContent = label || '';
  b.onclick = () => { $('toast').hidden = true; fn(); };
  // открытое окно лежит поверх страницы, поэтому сообщение переносим внутрь него
  ($('sheet').open ? $('sheet') : document.body).append($('toast'));
  $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, ms || (label ? 8000 : 4500));
}
const dayName = d => {
  if (d === today()) return 'Сегодня';
  if (d === L.shiftDay(today(), -1)) return 'Вчера';
  const [y, m, n] = d.split('-').map(Number);
  return n + ' ' + MONTHS_OF[m - 1] + (d.slice(0, 4) === today().slice(0, 4) ? '' : ' ' + y);
};
const options = (list, sel) => list.map(x => `<option value="${esc(x.id)}"${x.id === sel ? ' selected' : ''}>${esc(x.name)}${x.who ? ' · ' + esc(x.who) : ''}</option>`).join('');
const OUTER = ['ext', 'pass', L.FIX], isFix = o => o.acc === L.FIX || o.to === L.FIX; // не настоящие счета, а вторая сторона операции
const accList = (sel, all) => [...accs(true).filter(a => (!a.off && (all || a.kind !== 'pens')) || a.id === sel), ...(OUTER.includes(sel) ? [{ id: sel, name: accName(sel) }] : [])];
const defAcc = () => { const l = usual(), v = local.get('lastAcc'); return (l.find(a => a.id === v) || l[0])?.id || null; };

let queued = false;
function schedule() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } }

// ---------- экраны ----------
// Приложение неделями висит в памяти телефона, поэтому смену числа замечаем сами. Другой месяц, открытый человеком, не трогаем.
let day = today();
function newDay() {
  if (day === today()) return false;
  if (ym === day.slice(0, 7)) ym = thisMonth();
  day = today();
  if (draft.length) drawDraft(); // «сегодня» в черновике стало «вчера»
  return true;
}
const wake = () => { if (newDay()) schedule(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
for (const t of ['focus', 'pageshow']) addEventListener(t, wake);
setInterval(wake, 20000);
function render() {
  newDay();
  const [y, mo] = ym.split('-').map(Number), name = MONTHS[mo - 1];
  $('monthName').textContent = name[0].toUpperCase() + name.slice(1) + ' ' + y;
  document.querySelectorAll('[data-tab]').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  document.querySelector('h1').textContent = { ops: 'Операции', pays: 'Платежи', accs: 'Счета' }[tab] || 'Общий кошелёк';
  document.body.dataset.tabNow = tab;
  const ok = ready(), has = accs().length > 0;
  $('nameForm').hidden = !(ok && uid && !S.mem.has(uid) && tab === 'accs' && !readOnly);
  $('opsView').hidden = !(ok && tab === 'ops');
  $('importView').hidden = !(ok && tab === 'import');
  $('view').hidden = tab === 'ops' || tab === 'import';
  document.querySelector('nav .add').disabled = !ok || readOnly;
  if (!ok) { $('hero').innerHTML = `<p class="big">${dead ? 'Нет данных' : 'Загрузка'}</p>`; $('view').innerHTML = ''; return; }
  hero(); alerts();
  if (sheet?.kind === 'check') checkDraw(); // записали операцию или данные пришли со второго телефона
  if (tab === 'home') $('view').innerHTML = has ? home() : welcome();
  if (tab === 'pays') $('view').innerHTML = payList();
  if (tab === 'accs') $('view').innerHTML = accountsView();
  if (tab === 'ops') opsView();
}
function hero() {
  const t = L.totals(flow(), ym);
  let big, sub;
  if (!accs().length && readOnly) { big = 'Нужен доступ'; sub = 'Владелец может дать вам право редактора в настройках доступа.'; }
  else if (!accs().length) { big = 'Начнём со счетов'; sub = 'Добавьте карты и наличные, и здесь появится остаток на месяц.'; }
  $('hero').innerHTML = (big ? `<p class="big">${big}</p>` : `<div class="flow"><p><small>Расходы</small><b>${M(t.out)}</b></p><p><small>Доходы</small><b>${M(t.in)}</b></p></div>`) + (sub ? `<p>${sub}</p>` : '') + (tab === 'home' && accs().length ? accTiles() : '');
}
const welcome = () => readOnly ? '' : `<section><h2>Есть выписка из банка?</h2><p class="soft">Загрузите одну или несколько: счета, операции и остатки заполнятся сами.</p><button type="button" class="main" data-act="openImport" style="margin-top:12px">Загрузить выписки</button></section><section><h2>Или добавьте счета вручную</h2><p class="soft">Добавьте каждую карту отдельно. Номер карты и пароли не нужны, только название и сколько на ней сейчас.</p><div class="chips" style="margin-top:14px">${BANKS.map(b => `<button type="button" data-act="acc" data-name="${esc(b)}">${esc(b)}</button>`).join('')}</div></section>`;

function opRow(o) {
  const by = S.mem.get(o.by)?.name, fix = isFix(o), sum = fix ? M(o.to === L.FIX ? -o.a : o.a, true) : o.t === 'out' ? M(-o.a) : o.t === 'in' ? M(o.a, true) : M(o.a);
  const title = fix ? o.note || 'Поправка остатка' : o.t === 'tr' ? accName(o.acc) + ' → ' + accName(o.to) : o.note || cat(o.cat).name;
  const meta = fix ? [accName(o.acc === L.FIX ? o.to : o.acc), 'не доход и не расход', by].filter(Boolean).join(' · ') : [o.t === 'tr' ? [o.acc, o.to].includes('pass') ? 'Прошли через вас, не считаются' : 'Свой перевод, не расход' : isPens(o.acc) ? 'Пенсионные, не доход' : (o.note ? cat(o.cat).name + ', ' : '') + accName(o.acc), o.t === 'tr' && o.note, by].filter(Boolean).join(' · ');
  const on = sel?.has(o.id), how = sel ? `data-act="pickOp" role="checkbox" aria-checked="${!!on}"${o.t === 'tr' ? ' class="off"' : ''}` : 'data-act="edit"';
  return `<li><button type="button" ${how} data-id="${esc(o.id)}"><i class="ic${sel && o.t !== 'tr' ? ' box' : ''}${on ? ' done' : ''}">${sel && o.t !== 'tr' ? icon('check') : icon(fix ? 'check' : o.t === 'tr' ? 'swap' : catIcon(o.cat))}</i><b>${esc(title)}</b><span class="sum ${o.t}">${sum}</span><small>${esc(meta)}</small></button></li>`;
}
const inOrder = () => [...usual(), ...accs().filter(a => a.kind === 'pens')];
const parts = (a, v) => a.kind === 'pens' && a.pens && a.pens.own + a.pens.emp === v ? a.pens : null; // состав из выписки верен, пока сумму не поменяли
function accRows() {
  const b = L.balances(accs(true), ops());
  return inOrder().map(a => `<li><button type="button" data-act="acc" data-id="${esc(a.id)}"><i class="logo">${logo(a)}</i><b>${esc(a.name)}</b><span class="sum${b[a.id] < 0 ? ' bad' : ''}">${M(b[a.id])}</span><small>${esc([KINDS[a.kind], a.who, a.chk && a.chk >= (a.st || '') ? 'сверено ' + dayOf(a.chk) : a.st && 'по выписке на ' + dayName(a.st).toLowerCase()].filter(Boolean).join(' · '))}</small></button></li>`).join('');
}
const logo = a => a.kind === 'cash' ? icon('cash', 20) : esc((a.name.match(/[\p{L}\d]/u) || ['?'])[0].toUpperCase());
const tileIn = (a, b) => `<i class="logo">${OUTER.includes(a.id) ? icon('swap', 18) : logo(a)}</i><span>${esc(a.name)}${[a.who || KINDS[a.kind]].filter(x => x && x !== a.name).map(x => `<small>${esc(x)}</small>`).join('')}</span>${b === undefined ? '' : `<b class="${b < 0 ? 'bad' : ''}" style="--n:${M(b).length}">${M(b)}</b>`}`;
function accTiles() {
  const b = L.balances(accs(true), ops()), m = sums();
  return `<div class="total"><span>На счетах <b>${M(m.free)}</b></span>${m.save ? `<span>В накоплениях <b>${M(m.save)}</b></span>` : ''}${m.pens ? `<span>Пенсионные <b>${M(m.pens)}</b></span>` : ''}</div><div class="tiles">${inOrder().map(a => `<button type="button" data-act="showAcc" data-id="${esc(a.id)}">${tileIn(a, b[a.id])}</button>`).join('')}</div>`;
}
// ---------- переводы близкому человеку, который тоже ведёт здесь счёт ----------
const kinText = o => o.note + ' ' + (o.src || '');
let kinMemo = [];
function kinPeople() { // кто встречается в переводах и сколько раз
  if (kinMemo[0] === ops()) return kinMemo[1];
  const by = new Map();
  for (const o of ops()) if (o.src && (o.t !== 'tr' || [o.acc, o.to].includes('ext')) && ['tr', 'other'].includes(o.k)) for (const k of window.St.people(o.note)) {
    const x = by.get(k) || { k, n: 0, out: 0, in: 0 }; x.n++;
    if (o.t === 'in' || o.acc === 'ext') x.in += o.a; else x.out += o.a;
    by.set(k, x);
  }
  kinMemo = [ops(), [...by.values()].sort((a, b) => b.n - a.n)];
  return kinMemo[1];
}
const personName = k => k.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ') + '.';
function kinAsk() { // счёт другого человека, чьи переводы ещё не узнаём
  const list = usual(), mine = new Set(ops().filter(o => o.refs).flatMap(o => Object.keys(o.refs))), who = new Set(list.filter(a => mine.has(a.id)).map(a => a.who));
  return list.find(a => a.kind !== 'cash' && a.who && a.who !== 'Общий' && !a.alias && !mine.has(a.id) && !who.has(a.who) && !local.get('noKin:' + a.id)) || null;
}
let fresher = false;
function alerts() {
  const redo = !resuming && ready() && !readOnly && tab !== 'import' && (ops().some(o => window.App.oldRead?.(o)) || (ops().some(o => o.v) && accs(true).every(a => a.st === null)));
  let html = (resuming ? '<section class="notice"><b>Дописываю прошлую загрузку выписок</b><p>Она прервалась, когда приложение закрыли. Остатки сойдутся через минуту.</p></section>' : '') + (fresher ? '<section class="notice"><b>Вышла новая версия приложения</b><button type="button" data-act="reload">Обновить</button></section>' : '') +
    (redo ? '<section class="notice"><b>Загрузите выписки ещё раз</b><p>Остатки и суммы ниже неточные: прошлая загрузка записалась не полностью или прочитана старой версией. Выберите те же выписки все сразу: прежние операции заменятся, записанное вручную останется.</p><button type="button" data-act="openImport">Выбрать выписки</button></section>' : '');
  const fix = !redo && !resuming && ready() && !readOnly && tab !== 'import' && ops().some(o => window.App.misread?.(o));
  if (fix) html += '<section class="notice"><b>Прошлая загрузка прочитана с ошибками</b><p>Часть переводов другим людям и покупок записана как переводы между своими счетами. Загрузите те же выписки все сразу: приложение покажет, что исправит. Дублей не будет.</p><button type="button" data-act="openImport">Выбрать выписки</button></section>';
  const k = !fix && !redo && !resuming && ready() && !readOnly && ['home', 'accs'].includes(tab) && kinPeople().length ? kinAsk() : null;
  if (k) html += `<section class="notice"><b>Переводы на счёт «${esc(accName(k.id))}» считаются расходом и доходом</b><p>Отметьте, как этот человек подписан в ваших выписках, и они станут переводами внутри семьи.</p><div class="tools"><button type="button" data-act="kin" data-id="${esc(k.id)}">Отметить</button><button type="button" class="link" data-act="noKin" data-id="${esc(k.id)}">Не нужно</button></div></section>`;
  if ($('alerts').innerHTML !== html) $('alerts').innerHTML = html;
  $('alerts').hidden = !html;
}
let pairMemo = [null, 0];
function pairHint() {
  const list = ops();
  if (pairMemo[0] !== list) pairMemo = [list, window.App.ownPairs?.().length || 0];
  return pairMemo[1] && !readOnly ? `<section><h2>Похоже на переводы между своими счетами: ${pairMemo[1]}</h2><p class="soft">Сейчас они посчитаны и расходом, и доходом.</p><button type="button" class="main" data-act="openPairs" style="margin-top:12px">Проверить</button></section>` : '';
}
function sums() {
  const b = L.balances(accs(), ops());
  let free = 0, save = 0, pens = 0;
  for (const a of accs()) if (a.kind === 'pens') pens += b[a.id]; else a.kind === 'save' ? save += b[a.id] : free += b[a.id];
  return { free, save, pens };
}
function home() {
  const cur = ym === thisMonth(), upTo = cur ? Number(today().slice(8)) : 31;
  const t = L.totals(flow(), ym), prev = L.totals(flow(), L.shiftMonth(ym, -1), upTo);
  const bars = (now, was) => {
    const ids = Object.keys(now).sort((a, b) => now[b] - now[a]), max = Math.max(1, ...ids.map(i => Math.max(now[i], was[i] || 0)));
    return ids.length && `<div class="bars">${ids.map(i => `<button type="button" data-act="showCat" data-id="${esc(i)}"><i class="ic">${icon(catIcon(i))}</i><b>${esc(cat(i).name)}</b><span class="sum">${M(now[i])}</span><span class="track"><i style="width:${now[i] / max * 100}%"></i>${was[i] ? `<u style="left:calc(${was[i] / max * 100}% - 3px)" title="Прошлый месяц: ${M(was[i])}"></u>` : ''}</span></button>`).join('')}</div>`;
  }, inc = bars(t.inc, prev.inc);
  return payHome() +
  `<section><div class="head"><h2>Траты по категориям</h2></div>${bars(t.cat, prev.cat) || '<p class="soft">Расходов за этот месяц ещё нет.</p>'}</section>` +
  (inc ? `<section><div class="head"><h2>Доходы по категориям</h2></div>${inc}</section>` : '');
}

// ---------- обязательные платежи ----------
const pays = () => [...S.pays.values()].filter(p => p.a > 0).map(p => ({ ...p, cat: real(p.cat) }));
const payOf = id => pays().find(p => p.id === id);
const due = m => L.payMonth(pays(), ops(), m, real);
const some = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c);
const opsN = n => some(n, 'операция', 'операции', 'операций');
const platN = n => some(n, 'платёж', 'платежа', 'платежей');
// Неоплаченное за прошлые месяцы не пропадает с наступлением нового
const overdue = () => [-3, -2, -1].flatMap(n => due(L.shiftMonth(thisMonth(), n))).filter(s => !s.paid);
const nextYm = p => { const old = overdue().find(x => x.p.id === p.id); if (old) return old.m; const s = due(thisMonth()).find(x => x.p.id === p.id); return s?.paid ? L.shiftMonth(thisMonth(), 1) : thisMonth(); }; // первый неоплаченный месяц
const left = p => L.payLeft(p, nextYm(p));
const dayOf = d => { const s = dayName(d); return ['Сегодня', 'Вчера'].includes(s) ? s.toLowerCase() : s; };
const tick = (s, name) => readOnly ? '' : `<button type="button" class="tick" role="checkbox" aria-checked="${s.paid}" aria-label="Оплачено: ${esc(name)}" data-act="payTick" data-id="${esc(s.p.id)}" data-ym="${s.m}">${icon('check')}</button>`;
function payRow(s) {
  const { p } = s, late = s.d < today(), n = left(p);
  const meta = (late ? `Срок был ${dayOf(s.d)}, оплаты не видно` : s.d === today() ? 'Оплатить сегодня' : 'Оплатить до ' + dayOf(s.d)) + ' · ' + accName(p.acc) + (n && s.m === thisMonth() ? ' · осталось ' + platN(n) : '');
  return `<li class="pay">${tick(s, p.name)}<button type="button" class="line" data-act="pay" data-id="${esc(p.id)}" data-ym="${s.m}"><b>${esc(p.name)}</b><span class="sum">${M(p.a)}</span><small${late ? ' class="bad"' : ''}>${esc(meta)}</small></button></li>`;
}
function payHome() {
  const list = due(ym), cur = ym === thisMonth(), soon = cur ? due(L.shiftMonth(ym, 1)).filter(s => !s.paid && s.d <= L.shiftDay(today(), 7)) : []; // в конце месяца видно и первые платежи следующего
  const debts = cur ? overdue() : [];
  if (!list.length && !soon.length && !debts.length) return '';
  const open = [...debts, ...list.filter(s => !s.paid), ...soon], sum = open.reduce((n, s) => n + s.p.a, 0), rest = sums().free - sum, paid = list.filter(s => s.paid).length;
  return `<section><div class="head"><h2>Обязательные платежи</h2><button type="button" class="link" data-tab="pays">Все</button></div><p class="soft" style="margin-bottom:6px">${open.length ? `Осталось оплатить <b>${M(sum)}</b>.` + (cur ? rest < 0 ? ` <span class="bad">На счетах не хватает ${M(-rest)}.</span>` : ` После этого на счетах будет ${M(rest)}.` : '') : ''}${paid ? ` ${paid === list.length ? 'За этот месяц всё оплачено.' : `Уже оплачено: ${paid} из ${list.length}.`}` : ''}</p><ul class="list">${open.map(payRow).join('')}</ul></section>`;
}
function payList() {
  const now = thisMonth(), all = pays().sort((a, b) => a.day - b.day || a.name.localeCompare(b.name)), debts = overdue(), live = all.filter(p => !p.end || (p.end >= now && left(p) > 0)), over = all.filter(p => !live.includes(p) && !debts.some(s => s.p.id === p.id));
  const cur = new Map(due(now).map(s => [s.p.id, s]));
  const nextPay = p => { for (let m = now, i = 0; i < 24 && (!p.end || m <= p.end); m = L.shiftMonth(m, 1), i++) { const x = m === now ? cur.get(p.id) : due(m).find(q => q.p.id === p.id); if (x && !x.paid) return x; } return null; };
  const name = m => MONTHS[Number(m.slice(5)) - 1];
  const line = (p, s, when, state, how) => `<li class="pay${how === 'ok' ? ' paid-ok' : ''}">${s ? tick(s, p.name) : `<i class="ic">${icon(catIcon(p.cat))}</i>`}<button type="button" class="line" data-act="pay" data-id="${esc(p.id)}" data-ym="${s ? s.m : now}"><b>${esc(p.name)}</b><span class="sum">${M(p.a)}</span>${when ? `<small>${when}</small>` : ''}${state ? `<small class="${how}">${state}</small>` : ''}</button></li>`;
  const short = d => dayOf(d).replace(/ \d{4}$/, ''); // срок всегда рядом, год не нужен
  const when = s => s.op ? s.op.d : isDay((s.p.marks || {})[s.m]) ? s.p.marks[s.m] : null; // у старых отметок даты нет
  const row = p => {
    const s = cur.get(p.id), x = nextPay(p), late = x && x.d < today();
    return line(p, s, !x ? 'Все платежи внесены' : late ? 'Срок был ' + short(x.d) : 'Следующая оплата ' + short(x.d), !s ? '' : s.paid && when(s) ? 'Оплачено ' + Number(when(s).slice(8)) + ' ' + MONTHS_OF[Number(when(s).slice(5, 7)) - 1] : (s.paid ? 'Оплачено за ' : 'Не оплачено за ') + name(now), s?.paid ? 'ok' : late ? 'bad' : '');
  };
  return `${debts.length ? `<section><h2>Не оплачено за прошлые месяцы</h2><ul class="list">${debts.map(s => line(s.p, s, 'Срок был ' + short(s.d), 'Не оплачено за ' + name(s.m), 'bad')).join('')}</ul></section>` : ''}<section><p class="soft" style="margin:0 0 6px">${live.length ? `В месяц ${M(live.reduce((n, p) => n + p.a, 0))}.` : 'Кредиты, рассрочки и подписки с одинаковой суммой каждый месяц. На обзоре будет видно, сколько ещё нужно оплатить.'}</p>${live.length ? `<ul class="list">${live.map(row).join('')}</ul>` : ''}
  ${readOnly || !accs().length ? '' : '<div class="tools" style="margin-top:14px"><button type="button" class="main" data-act="pay">Добавить платёж</button></div>'}
  ${over.length ? `<p class="soft" style="margin-top:12px">Закончились: ${over.map(p => `<button type="button" class="link" data-act="pay" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join(' ')}</p>` : ''}</section>`;
}
function accountsView() {
  const s = sums(), off = accs(true).filter(a => a.off);
  const list = t => `<div class="tools">${cats().filter(c => c.t === t).map(c => `<button type="button" class="tag" data-act="cat" data-id="${esc(c.id)}">${icon(catIcon(c.id), 18)}<span>${esc(c.name)}</span></button>`).join('')}</div>`;
  return pairHint() + `<div class="two"><section><div class="head"><h2>На счетах ${M(s.free)}</h2></div>${s.save ? `<p class="soft">И ещё ${M(s.save)} в накоплениях</p>` : ''}${s.pens ? `<p class="soft">Отдельно ${M(s.pens)} пенсионных накоплений</p>` : ''}<ul class="list">${accRows()}</ul>
  <div class="tools" style="margin-top:14px"><button type="button" class="main" data-act="acc">Добавить счёт</button>${usual().length > 1 ? '<button type="button" data-act="new" data-t="tr">Перевести между счетами</button>' : ''}<button type="button" data-act="openImport">Загрузить выписки</button>${readOnly || !accs().length ? '' : '<button type="button" data-act="check">Сверить с банком</button>'}</div>
  ${off.length ? `<p class="soft" style="margin-top:16px">В архиве: ${off.map(a => `<button type="button" class="link" data-act="acc" data-id="${esc(a.id)}">${esc(a.name)}</button>`).join(' ')}</p>` : ''}</section>
  <section class="cats"><h2>Категории</h2><p class="soft">Нажмите на категорию, чтобы переименовать или удалить её.</p><h3>Расходы</h3>${list('out')}<h3>Доходы</h3>${list('in')}
  ${readOnly ? '' : '<div class="tools"><button type="button" class="main" data-act="cat">Добавить категорию</button><button type="button" data-act="order">Изменить порядок</button></div>'}</section></div>
  ${window.STANDALONE && !readOnly ? '<section><h2>Резервная копия</h2><p class="soft">Все операции, счета, категории и платежи в одном файле. Из него всё можно вернуть.</p><div class="tools" style="margin-top:12px"><button type="button" class="main" data-act="backup">Сохранить или восстановить</button></div></section>' : ''}
  <div class="tools">${uid ? '<button type="button" data-act="me">Изменить моё имя</button>' : ''}${ops().length ? `<button type="button" data-act="csv">${downloads ? 'Скачать операции в CSV' : 'Скопировать операции'}</button>` : ''}${window.STANDALONE ? '<button type="button" data-act="signOut">Выйти</button>' : ''}</div>${window.VERSION ? `<p class="soft" style="margin-top:14px">Версия ${esc(window.VERSION)}</p>` : ''}`;
}
let fa = '', fc = '', ft = '';
// ---------- выбор нескольких операций ----------
let sel = null, shown = []; // sel: отмеченные id, пока идёт выбор; shown: всё, что нашлось, а не только показанное
const canMove = () => shown.filter(o => o.t !== 'tr');
function startSel(id) {
  if (readOnly || sel) return;
  sel = new Set(id ? [id] : []); trail.push({ sel: true }); sync(); document.activeElement?.blur?.(); opsView();
}
function endSel() {
  if (!sel) return;
  sel = null;
  const n = trail.findIndex(x => x.sel);
  if (n > 0) { trail.splice(n, 1); sync(); }
  opsView(); track();
}
function selBar() {
  const bar = $('selBar');
  bar.hidden = !sel;
  document.body.classList.toggle('picking', !!sel);
  if (!sel) return;
  const mine = ops().filter(o => sel.has(o.id)), can = canMove(), all = can.length > 0 && can.every(o => sel.has(o.id));
  bar.innerHTML = `<p><b>${mine.length ? 'Выбрано ' + mine.length : 'Отметьте операции'}</b>${mine.length ? ' на ' + M(mine.reduce((n, o) => n + o.a, 0)) : ''}</p><button type="button" class="link" data-act="selAll"${can.length ? '' : ' disabled'}>${all ? 'Снять все' : `Выбрать все: ${can.length}`}</button>
  <button type="button" class="main" data-act="moveSel"${mine.length ? '' : ' disabled'}>Перенести в категорию</button><button type="button" data-act="endSel">Отмена</button>`;
}
function opsView() {
  if (document.activeElement !== $('fAcc')) $('fAcc').innerHTML = '<option value="">Все счета</option>' + options(accs(true), fa);
  if (document.activeElement !== $('fCat')) $('fCat').innerHTML = `<option value="">Все категории</option><option value="tr"${fc === 'tr' ? ' selected' : ''}>Переводы</option>` + options(cats(), fc);
  const q = L.norm($('search').value), hit = L.finder(q);
  $('quick').hidden = !!q || readOnly || !accs().length; // при поиске результаты должны быть сразу под полем
  const all = ops().filter(o => (q || o.d.slice(0, 7) === ym) && (q || fa || o.t === 'tr' || !isPens(o.acc)) && (!ft || o.t === ft) && (!fa || o.acc === fa || o.to === fa) && (!fc || (fc === 'tr' ? o.t === 'tr' : o.cat === fc)) &&
    (!q || hit(o, () => [o.note, o.src, o.t === 'tr' ? 'перевод' : cat(o.cat).name, accName(o.acc), o.to && accName(o.to), S.mem.get(o.by)?.name].join(' '))));
  document.querySelectorAll('[data-act=type]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === ft));
  shown = all;
  const top = q && hit.exact ? all.filter(hit.exact) : [], rest = top.length ? all.filter(o => !hit.exact(o)) : []; // точная сумма выше похожих
  const list = (top.length ? [...top, ...rest] : all).slice(0, 300), out = new Map();
  for (const o of all) if (o.t === 'out') out.set(o.d, (out.get(o.d) || 0) + o.a);
  const total = t => all.reduce((n, o) => o.t === t ? n + o.a : n, 0), sum = [['out', 'расходы'], ['in', 'доходы'], ['tr', 'переводы']].filter(([t]) => total(t)).map(([t, n]) => `${n} ${M(total(t))}`);
  const head = all.length ? `<div class="found"><p>${q ? `${esc(opsN(all.length))} за всё время: ${sum.join(', ')}` : esc(opsN(all.length))}</p>${sel || readOnly || !canMove().length ? '' : '<button type="button" class="link" data-act="startSel">Выбрать</button>'}</div>` : '';
  selBar();
  let html = '', d = '';
  for (const o of list) {
    if (rest.length && (o === top[0] || o === rest[0])) { html += (d ? '</ul>' : '') + `<h3 class="split">${o === top[0] ? 'Точно эта сумма' : 'Похожие'}</h3>`; d = ''; }
    if (o.d !== d) { html += (d ? '</ul>' : '') + `<div class="day"><span>${dayName(o.d)}</span><span class="soft">${out.has(o.d) ? M(-out.get(o.d)) : ''}</span></div><ul class="list">`; d = o.d; }
    html += opRow(o);
  }
  $('opsList').innerHTML = head + (html ? html + '</ul>' + (all.length > 300 ? `<p class="soft">Показаны первые 300 из ${all.length}. Уточните поиск.</p>` : '') : `<p class="soft" style="padding-top:20px">${q || fa || fc ? 'Ничего не нашлось. Измените поиск или фильтры.' : 'В этом месяце операций нет.'}</p>`);
}

// ---------- ввод фразой ----------
function parse() {
  // Safari до версии 26 не растягивает поле сам
  $('phrase').style.height = 'auto'; $('phrase').style.height = $('phrase').scrollHeight + 2 + 'px';
  draft = $('phrase').value.trim() ? L.parsePhrase($('phrase').value, { accounts: usual(), cats: allCats(), today: today(), defaultAcc: defAcc(), history: history() }).map(r => r.cat ? { ...r, cat: real(r.cat) } : r) : [];
  drawDraft();
}
function drawDraft() {
  if (!$('phrase').value.trim()) { $('preview').innerHTML = ''; return; }
  if (!draft.length) { $('preview').innerHTML = '<p class="soft">Добавьте сумму, например «кофе 900». Можно указать счёт и день: «вчера аптека 4000 каспи».</p>'; return; }
  $('preview').innerHTML = draft.map((r, i) => `<div class="pre" data-i="${i}"><span class="cap">${esc(r.t === 'tr' ? 'Перевод' : r.note || cat(r.cat).name)} <span class="soft">${r.d === today() ? '' : dayName(r.d)}</span></span>
    <input class="amt" data-k="a" inputmode="decimal" aria-label="Сумма" value="${esc(M(r.a).replace(/\s?₸/, ''))}">
    ${r.t === 'tr' ? `<span class="wide soft">${esc(accName(r.acc) + ' на ' + accName(r.to))}</span>` : `<select data-k="cat" aria-label="Категория"><optgroup label="Расход">${options(cats().filter(c => c.t === 'out'), r.cat)}</optgroup><optgroup label="Доход">${options(cats().filter(c => c.t === 'in'), r.cat)}</optgroup></select>
    <select data-k="acc" aria-label="Счёт">${options(usual(), r.acc)}</select>`}
    <button type="button" data-act="dropDraft" data-i="${i}" aria-label="Убрать">×</button></div>`).join('') +
    `<button type="button" id="saveDraft" class="main" data-act="saveDraft" style="margin-top:12px;width:100%">Сохранить${draft.length > 1 ? ' все: ' + draft.length : ''}</button>`;
}
$('phrase').addEventListener('input', parse);
$('phrase').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (draft.length) act.saveDraft($('saveDraft')); } });
$('preview').addEventListener('input', e => {
  const r = draft[e.target.closest('.pre')?.dataset.i], k = e.target.dataset.k;
  if (!r || !k) return;
  if (k === 'a') r.a = L.parseAmount(e.target.value);
  else { r[k] = e.target.value; if (k === 'cat') r.t = cat(r.cat).t; }
});

// ---------- окна ----------
function openSheet(kind, id, vals = {}) {
  if ($('form').contains(document.activeElement)) document.activeElement.blur(); // иначе поле сообщит об изменении уже новому окну
  sheet = { kind, id, ym: vals.ym };
  $('form').innerHTML = forms[kind](id, vals);
  $('form').querySelectorAll('.amount').forEach(longSum);
  if (!$('sheet').open) $('sheet').showModal();
  if (!trail.at(-1).sheet) { trail.push({ sheet: true }); sync(); }
  opType();
  $('form').querySelector('[autofocus]')?.focus();
}
const close = () => { sheet = null; $('sheet').close(); };
$('sheet').addEventListener('close', () => { // sheet ещё не пуст, если окно закрыл не человек кнопкой, а жест «Назад» или касание мимо окна
  if ($('sheet').open) return;
  const lost = sheet?.touched && submit[sheet.kind] ? { ...sheet, vals: [...new FormData($('form'))] } : null;
  sheet = null; document.body.append($('toast'));
  const n = trail.findIndex(x => x.sheet);
  if (n > 0) { trail.splice(n, 1); sync(); }
  if (lost) toast('Окно закрыто, введённое не сохранено.', 'Продолжить', () => reopen(lost), 20000);
});
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close(); });
for (const t of ['input', 'change']) $('form').addEventListener(t, e => { if (sheet && e.target.id !== 'pm') sheet.touched = true; });
function reopen(s) {
  openSheet(s.kind, s.id, { ym: s.ym });
  sheet.dated = s.dated; sheet.touched = true;
  for (const [k, v] of s.vals) {
    const el = $('form').elements[k];
    if (s.kind === 'kin') $('form').querySelectorAll('[name=who]').forEach(x => { if (x.value === v) x.checked = true; });
    else if (el) el.value = v;
  }
  opType(); $('form').querySelectorAll('.amount').forEach(longSum);
}
const foot = (del, label = 'Сохранить') => `<p id="err" class="bad" role="alert" hidden></p><div class="foot"><button class="main">${label}</button><button type="button" data-act="close">Отмена</button></div>${del ? `<button type="button" class="link bad" data-act="${del[0]}">${del[1]}</button>` : ''}`;
const radios = (name, list, sel) => list.map(([v, n], i) => `<label><input type="radio" id="${name}-${i}" name="${name}" value="${esc(v)}"${v === sel ? ' checked' : ''}>${esc(n)}</label>`).join('');
const tiles = (name, list, sel) => list.map((c, i) => `<label><input type="radio" id="${name}-${i}" name="${name}" value="${esc(c.id)}"${c.id === sel ? ' checked' : ''}>${icon(catIcon(c.id), 24)}<span>${esc(c.name)}</span></label>`).join('');
const accPick = (name, list, sel) => { const b = L.balances(accs(true), ops()); return `<div class="tiles pick">${list.map((a, i) => `<label><input type="radio" id="${name}-${i}" name="${name}" value="${esc(a.id)}"${a.id === sel ? ' checked' : ''}>${tileIn(a, b[a.id])}</label>`).join('')}</div>`; };
const plain = v => M(v).replace(/\s?₸/, '').replace('−', '-');
const forms = {
  op(id, v) {
    const o = id ? ops().find(x => x.id === id) : { t: v.t || 'out', acc: v.acc || defAcc(), a: v.a, d: today(), note: '' };
    return `<h2>${id ? 'Изменить операцию' : 'Новая операция'}</h2>
    <fieldset><legend hidden>Тип</legend><div class="chips seg">${radios('t', [['out', 'Расход'], ['in', 'Доход'], ...(accs().length > 1 || o.t === 'tr' ? [['tr', 'Перевод']] : [])], o.t)}</div>${isFix(o) ? '<p class="soft" style="margin-top:8px">Это поправка после сверки с банком: остаток она меняет, а в доходы и расходы не входит. Если вспомнили, что это было, выберите «Расход» или «Доход».</p>' : o.t === 'tr' && o.refs ? `<p class="soft" style="margin-top:8px">Сейчас это перевод между своими счетами, он не входит ни в доходы, ни в расходы. Если это не так, выберите «Доход» или «Расход».</p>` : ''}</fieldset>
    <div class="f"><label for="a">Сумма, ₸</label><input id="a" name="a" class="amount" inputmode="decimal" autocomplete="off" value="${o.a ? esc(plain(o.a)) : ''}"${id || v.a ? '' : ' autofocus'}></div>
    <fieldset><legend id="accL">Счёт</legend>${accPick('acc', accList(o.acc), o.acc)}</fieldset>
    <fieldset data-for="tr"><legend>На счёт</legend>${accPick('to', accList(o.to, true), o.to || usual().find(a => a.id !== o.acc)?.id)}</fieldset>
    <fieldset data-for="out"><legend>Категория</legend><div class="grid4">${tiles('catout', cats().filter(c => c.t === 'out'), o.t === 'out' ? o.cat : null)}</div></fieldset>
    <fieldset data-for="in"><legend>Категория</legend><div class="grid4">${tiles('catin', cats().filter(c => c.t === 'in'), o.t === 'in' ? o.cat : null)}</div></fieldset>
    <div class="f"><label for="note">Комментарий</label><input id="note" name="note" maxlength="120" value="${esc(o.note)}"></div>
    <fieldset><legend>Дата</legend><div class="chips">${radios('dq', [['0', 'Сегодня'], ['1', 'Вчера'], ['x', 'Другой день']], o.d === today() ? '0' : o.d === L.shiftDay(today(), -1) ? '1' : 'x')}</div><input id="d" name="d" type="date" aria-label="Дата" value="${esc(o.d)}" style="margin-top:8px"></fieldset>` + (id && !isFix(o) && ![o.acc, o.to].includes('pass') ? '<button type="button" data-act="passOp">Не считать: деньги прошли через меня</button>' : '') + foot(id && ['delOp', 'Удалить операцию']);
  },
  acc(id, v) {
    const a = id ? S.accs.get(id) : { name: v.name === 'Другой счёт' ? '' : v.name || '', kind: v.name === 'Наличные' ? 'cash' : 'card', who: S.mem.get(uid)?.name || '' };
    const bal = id ? L.balances([a], ops())[id] : null, names = [...new Set([...[...S.mem.values()].map(m => m.name), ...accs().map(x => x.who), 'Общий'].filter(Boolean))];
    return `<h2>${id ? 'Изменить счёт' : 'Новый счёт'}</h2>
    <div class="f"><label for="an">Название</label><input id="an" name="name" maxlength="40" value="${esc(a.name)}" placeholder="Например, Kaspi Gold"></div>
    <fieldset><legend>Вид</legend><div class="chips">${radios('kind', Object.entries(KINDS), a.kind)}</div></fieldset>
    ${id ? `<div class="paid"><b>Сейчас на счёте ${M(bal)}</b><span>${a.kind === 'pens' ? 'Не входит в остатки, доходы и расходы.' + (parts(a, bal) ? `</span><span>Ваши взносы: ${M(a.pens.own)}</span><span>Взносы работодателя: ${M(a.pens.emp)}</span><span>Из них инвестиционный доход: ${M(a.pens.inc)}</span><span>По выписке на ${dayOf(a.pens.d)}.` : '') : a.chk ? 'Сверено ' + dayOf(a.chk) + '.' : 'Если в банке другая сумма, сверьте остаток.'}</span><div class="tools"><button type="button" data-act="check" data-id="${esc(id)}">${a.kind === 'pens' ? 'Изменить сумму' : a.kind === 'cash' ? 'Сверить остаток' : 'Сверить с банком'}</button></div></div>` : '<div class="f"><label for="bal">Сейчас на счёте, ₸</label><input id="bal" name="bal" class="amount" inputmode="text" autocomplete="off" placeholder="0"><small class="soft">Посмотрите в приложении банка. Для долга поставьте минус.</small></div>'}
    <div class="f"><label for="who">Чей</label><input id="who" name="who" maxlength="30" list="whos" value="${esc(a.who)}" placeholder="Имя или «Общий»"><datalist id="whos">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>${id && !['cash', 'pens'].includes(a.kind) && (a.alias || kinPeople().length) && !ops().some(o => o.refs?.[id]) ? `<button type="button" data-act="kin" data-id="${esc(id)}">${a.alias ? 'Переводы: ' + esc(a.alias.split(',').map(personName).join(', ')) : 'Счёт другого человека: узнавать переводы'}</button>` : ''}` + foot(id && (a.off ? ['backAcc', 'Вернуть из архива'] : ops().some(o => o.acc === id || o.to === id) ? ['offAcc', 'Убрать в архив'] : ['delAcc', 'Удалить счёт']));
  },
  pay(id, v) {
    const p = id ? payOf(id) : { name: '', kind: 'loan', a: 0, day: Number(today().slice(8)), acc: defAcc(), cat: real('loan') };
    const s = id && v.ym ? due(v.ym).find(x => x.p.id === id) : null, n = id ? left(p) : null, mon = s && MONTHS[Number(v.ym.slice(5)) - 1];
    const state = !s ? '' : `<div class="paid"><b>${s.paid ? `За ${mon} оплачено` : `За ${mon} не оплачено`}</b>${s.op ? `<span>${esc([dayName(s.op.d), M(s.op.a), s.op.note || cat(s.op.cat).name, accName(s.op.acc)].join(' · '))}</span>` : s.mark ? `<label for="pm">Когда оплатили</label><input type="date" id="pm" max="${today()}" value="${isDay(p.marks[v.ym]) ? p.marks[v.ym] : ''}"><span>Расход не записан, это только отметка.</span>` : '<span>«Записать оплату» добавит расход сегодняшним днём. «Уже оплачено» только поставит отметку.</span>'}
      <div class="tools">${s.op ? (s.op.pay ? `<button type="button" data-act="edit" data-id="${esc(s.op.id)}">Открыть операцию</button>` : '<button type="button" data-act="payNot">Это другая операция</button>') : s.mark ? '<button type="button" data-act="payMark">Снять отметку</button>' : '<button type="button" class="main" data-act="payNow">Записать оплату</button><button type="button" data-act="payMark">Уже оплачено</button>'}</div></div>`;
    return `<h2>${id ? esc(p.name) : 'Новый платёж'}</h2>${state}
    <fieldset><legend hidden>Вид</legend><div class="chips seg">${radios('kind', Object.entries(PAYS), p.kind)}</div></fieldset>
    <div class="f"><label for="pn">Название</label><input id="pn" name="name" maxlength="40" value="${esc(p.name)}" autocomplete="off"></div>
    <div class="f"><label for="pa">Сумма в месяц, ₸</label><input id="pa" name="pa" class="amount" inputmode="decimal" autocomplete="off" value="${p.a ? esc(plain(p.a)) : ''}"></div>
    <div class="f"><label for="pd">Какого числа платить</label><select id="pd" name="day">${Array.from({ length: 31 }, (_, i) => `<option${i + 1 === p.day ? ' selected' : ''}>${i + 1}</option>`).join('')}</select><small class="soft">Если в месяце меньше дней, срок будет в последний день.</small></div>
    <div class="f" data-term><label for="pl">Сколько платежей осталось</label><input id="pl" name="n" inputmode="numeric" maxlength="3" autocomplete="off" value="${n || ''}"><small class="soft">Только неоплаченные. Если не знаете, оставьте пустым.</small></div>
    <fieldset><legend>С какого счёта</legend>${accPick('acc', accList(p.acc), p.acc)}</fieldset>
    <div class="f"><label for="pc">Категория</label><select id="pc" name="cat">${options(cats().filter(c => c.t === 'out'), p.cat)}</select></div>` + foot(id && ['delPay', 'Удалить платёж']);
  },
  kin(id) {
    const a = S.accs.get(id), on = a.alias.split(',').filter(Boolean), all = kinPeople(), list = [...on.map(k => all.find(p => p.k === k) || { k, n: 0 }), ...all.filter(p => !on.includes(p.k))].slice(0, 60);
    const row = p => `<label class="check"><input type="checkbox" name="who" value="${esc(p.k)}"${on.includes(p.k) ? ' checked' : ''}><span><b>${esc(personName(p.k))}</b><br><small class="soft">${p.n ? esc([some(p.n, 'перевод', 'перевода', 'переводов'), p.out && 'отправлено ' + M(p.out), p.in && 'получено ' + M(p.in)].filter(Boolean).join(' · ')) : 'Переводы уже учтены'}</small></span></label>`;
    return `<h2>Чей это счёт в выписках</h2><p>${esc(accName(id))}. Отметьте этого человека в списке, можно несколько вариантов имени. Переводы с ним перестанут быть расходом и доходом.</p>
    <p class="soft">Остаток ${M(L.balances([a], ops())[id])} не изменится: прошлые переводы его не тронут, а начиная с завтрашнего дня новые будут его менять.</p>
    <div>${list.slice(0, 8).map(row).join('')}${list.length > 8 ? `<details><summary>Ещё ${list.length - 8}</summary>${list.slice(8).map(row).join('')}</details>` : ''}</div>` + foot();
  },
  cat(id) {
    const c = id ? cat(id) : { name: '', t: 'out' }, mine = ops().filter(o => id && o.cat === id);
    return `<h2>${id ? 'Изменить категорию' : 'Новая категория'}</h2><div class="f"><label for="cn">Название</label><input id="cn" name="name" maxlength="30" value="${esc(c.name)}" autocomplete="off"${id ? '' : ' autofocus'}></div>
    ${id ? `<p class="soft">${mine.length ? `В категории ${opsN(mine.length)} на ${M(mine.reduce((n, o) => n + o.a, 0))}. При переименовании они останутся в ней.` : 'Операций в этой категории нет.'}${KEEP[id] ? ` Удалить её нельзя: ${KEEP[id]}.` : ''}</p>` : `<fieldset><legend>Для чего</legend><div class="chips">${radios('t', [['out', 'Расходы'], ['in', 'Доходы']], c.t)}</div></fieldset>`}` + foot(id && !KEEP[id] && ['delCat', 'Удалить категорию']);
  },
  move() {
    const mine = ops().filter(o => sel.has(o.id)), of = t => mine.filter(o => o.t === t), out = of('out'), inn = of('in'), both = out.length && inn.length;
    const part = (t, l, name) => l.length ? `<fieldset><legend>${both ? `${name}: ${opsN(l.length)} на ${M(l.reduce((n, o) => n + o.a, 0))}` : 'Категория'}</legend><div class="grid4">${tiles('cat' + t, cats().filter(c => c.t === t), null)}</div></fieldset>` : '';
    return `<h2>Перенести ${esc(some(mine.length, 'операцию', 'операции', 'операций'))}</h2><p class="soft">${both ? 'У расходов и доходов категории разные. Если выбрать только одну, остальные операции не изменятся. ' : ''}Новые операции с тем же названием тоже попадут в эту категорию.</p>${part('out', out, 'Расходы')}${part('in', inn, 'Доходы')}` + foot(null, 'Перенести');
  },
  catDel(id) {
    const c = cat(id), mine = ops().filter(o => o.cat === id), by = new Map(), rest = cats().filter(x => x.t === c.t && x.id !== id && x.id !== 'refund');
    for (const o of mine) { const k = L.norm(o.note); by.has(k) ? by.get(k).push(o) : by.set(k, [o]); }
    const sum = l => l.reduce((n, o) => n + o.a, 0), groups = [...by.values()].sort((a, b) => sum(b) - sum(a));
    sheet.groups = groups.slice(0, 200).map(g => g.map(o => o.id));
    const days = g => [...new Set(g.map(o => dayName(o.d)))], when = g => days(g).slice(0, 3).join(', ') + (days(g).length > 3 ? ` и ещё ${days(g).length - 3}` : '');
    const also = pays().some(p => p.cat === id);
    return `<h2>Удалить «${esc(c.name)}»</h2>
    <p>${mine.length ? `В ней ${opsN(mine.length)} на ${M(sum(mine))}. Выберите, куда ${mine.length === 1 ? 'её' : 'их'} перенести.` : 'Операций в ней нет. Выберите, что будет вместо неё.'}${also ? ` Туда же перейдут обязательные платежи.` : ''} Новые похожие операции тоже будут попадать туда${catchAll(id) ? `, и все ${c.t === 'in' ? 'доходы' : 'траты'}, для которых категория не нашлась` : ''}.</p>
    <div class="f"><label for="cto">Перенести в категорию</label><select id="cto" name="to"><option value="">Выберите категорию</option><option value="new">Создать новую</option>${options(rest)}</select></div>
    <div class="f" id="cnewBox" hidden><label for="cnew">Название новой категории</label><input id="cnew" name="name" maxlength="30" autocomplete="off"></div>
    ${groups.length ? `<div><h3>Операции</h3><p class="soft">Если какую-то нужно отнести в другое место, выберите для неё свою категорию.</p>${groups.slice(0, 200).map((g, i) => `<div class="item one"><b>${esc(g[0].note || 'Без комментария')}</b><span class="sum">${M(sum(g))}</span><small>${esc((g.length > 1 ? opsN(g.length) + ' · ' : '') + when(g) + ' · ' + [...new Set(g.map(o => accName(o.acc)))].join(', '))}</small><select name="g${i}" aria-label="Категория: ${esc(g[0].note)}"><option value="">Как выбрано выше</option>${options(rest)}</select></div>`).join('')}${groups.length > 200 ? `<p class="soft" style="margin-top:10px">Показаны 200 самых крупных. Остальные ${groups.length - 200} перейдут в категорию, выбранную выше.</p>` : ''}</div>` : ''}` + foot(null, mine.length ? 'Перенести и удалить' : 'Удалить');
  },
  order() {
    const part = (t, name) => `<div><h3>${name}</h3><ul class="order">${cats().filter(c => c.t === t).map(c => `<li data-id="${esc(c.id)}"><i class="ic">${icon(catIcon(c.id))}</i><b>${esc(c.name)}</b><button type="button" class="grip" aria-label="Передвинуть: ${esc(c.name)}">${icon('grip')}</button></li>`).join('')}</ul></div>`;
    return `<h2>Порядок категорий</h2><p class="soft">Потяните за полоски справа вверх или вниз. Такой порядок будет на обоих телефонах везде, где выбирают категорию.</p>${part('out', 'Расходы')}${part('in', 'Доходы')}` + foot();
  },
  check(id, v) {
    const acc = accs().some(a => a.id === id) ? id : accs().find(a => a.kind === 'cash')?.id || defAcc();
    return `<h2>Сверить остаток</h2>
    <div class="f"><label for="chkAcc">Счёт</label><select id="chkAcc" name="acc">${options(accs(), acc)}</select></div>
    <div class="f"><label for="bal" id="balL"></label><input id="bal" name="bal" class="amount" inputmode="text" autocomplete="off" value="${esc(v.bal || '')}"><small class="soft" id="balS">Если это долг, поставьте минус.</small></div>
    <div id="chk" class="chk" aria-live="polite"></div>` + foot(null, 'Сверить') + '<button type="button" class="link" id="plainFix" data-act="plainFix" hidden>Исправить остаток без записи в операциях</button>';
  },
  me: () => `<h2>Ваше имя в операциях</h2><div class="f"><label for="mn">Имя</label><input id="mn" name="name" maxlength="30" value="${esc(S.mem.get(uid)?.name)}" autofocus></div>` + foot(),
  copy: () => `<h2>Операции в CSV</h2><p class="soft">Скопируйте текст и вставьте его в таблицу.</p><textarea id="csvText" rows="8" readonly>${esc(csvText())}</textarea><div class="foot"><button type="button" class="main" data-act="copy">Скопировать</button><button type="button" data-act="close">Закрыть</button></div>`,
};
// ---------- сверка с банком ----------
const WHY = {
  fix: () => 'Прошлая поправка больше не нужна: её можно удалить.',
  twice: () => 'Похоже на повтор: такая же операция рядом уже есть.',
  guess: () => 'Приложение предположило, что перевод пришёл с этого счёта или на него. Проверьте, так ли это.',
  extra: () => 'Записана вручную. Проверьте, была ли она на самом деле.',
  sign: o => `Записана как ${o.t === 'in' ? 'доход' : 'расход'}. Возможно, это был ${o.t === 'in' ? 'расход' : 'доход'}.`,
  move: () => 'Есть на другом счёте. Возможно, это перевод между вашими счетами.',
  pay: () => 'Обязательный платёж, оплата ещё не записана.',
};
function checkState() {
  const f = new FormData($('form')), a = S.accs.get(f.get('acc')), text = String(f.get('bal')).trim(), v = text ? L.parseAmount(text.replace('−', '-')) : null;
  if (!a) return null;
  const now = L.balances([a], ops())[a.id];
  return { a, text, v, now, diff: v === null ? null : v - now };
}
function checkDraw() {
  const s = checkState();
  if (!s) return;
  const { a, now, diff } = s, b = $('form').querySelector('.foot .main'), cash = a.kind === 'cash', size = diff && M(Math.abs(diff));
  $('balL').textContent = cash ? 'Сколько наличных на самом деле, ₸' : 'Остаток в приложении банка, ₸';
  if (a.kind === 'pens') { // переоценка идёт каждый день, объяснять разницу операциями незачем
    $('balL').textContent = 'Сумма накоплений, ₸'; $('balS').hidden = $('plainFix').hidden = true; b.textContent = 'Сохранить';
    $('chk').innerHTML = `<p class="soft">Сейчас ${M(now)}. Сумму с составом можно взять и из выписки ЕНПФ: загрузите её как обычную выписку.</p>`;
    return;
  }
  $('balS').hidden = cash; $('plainFix').hidden = !diff;
  b.textContent = diff ? 'Записать поправку ' + M(diff, true) : 'Готово';
  if (diff === null) { $('chk').innerHTML = `<p class="soft">В приложении сейчас ${M(now)}.</p>`; return; }
  if (!diff) { $('chk').innerHTML = `<div class="paid"><b>Всё сходится</b><span>И там, и здесь ${M(now)}.</span></div>`; return; }
  const from = a.chk && a.chk < today() ? L.shiftDay(a.chk, -3) : L.shiftDay(today(), -92), slots = [L.shiftMonth(thisMonth(), -1), thisMonth()].flatMap(m => due(m).filter(x => x.d <= today()));
  const found = L.explain(a.id, diff, flow(), slots, from, a.at), bank = !cash && ops().some(o => o.refs?.[a.id]);
  const row = x => x.s
    ? `<li><button type="button" data-act="pay" data-id="${esc(x.s.p.id)}" data-ym="${x.s.m}"><i class="ic">${icon('calendar')}</i><b>${esc(x.s.p.name)}</b><span class="sum">${M(x.s.p.a)}</span><small>${WHY.pay()}</small></button></li>`
    : `<li><button type="button" data-act="chkOpen" data-id="${esc(x.o.id)}"><i class="ic">${icon(isFix(x.o) ? 'check' : x.o.t === 'tr' ? 'swap' : catIcon(x.o.cat))}</i><b>${esc(isFix(x.o) ? 'Поправка остатка' : x.o.note || (x.o.t === 'tr' ? 'Перевод' : cat(x.o.cat).name))}</b><span class="sum">${M(x.o.a)}</span><small>${esc(dayName(x.o.d) + ' · ' + accName(x.o.acc) + (x.o.t === 'tr' ? ' → ' + accName(x.o.to) : ''))}<br>${WHY[x.why](x.o)}</small></button></li>`;
  $('chk').innerHTML = `<div class="paid"><b>${cash ? 'На самом деле' : 'В банке'} на ${size} ${diff > 0 ? 'больше' : 'меньше'}</b><span>В приложении ${M(now)}. ${diff > 0 ? 'Значит, не записан доход или перевод сюда, либо записан лишний расход.' : 'Значит, не записан расход или перевод отсюда, либо записан лишний доход.'}</span></div>
  ${found.length ? `<div><h3>Возможно, дело в этом</h3><ul class="list">${found.map(row).join('')}</ul></div>` : '<p class="soft">Одной операции, которая объясняет всю разницу, не нашлось. Могло набраться из нескольких.</p>'}
  <div class="tools">${bank ? '<button type="button" data-act="chkImport">Загрузить свежую выписку</button>' : ''}<button type="button" data-act="chkNew">Записать забытую операцию</button><button type="button" data-act="chkOps">Посмотреть операции счёта</button></div>
  <p class="soft">Если причину не нашли, запишите поправку. Она появится в операциях, остаток станет верным, а доходы и расходы не изменятся.</p>`;
}
const checkBack = () => { const s = checkState(); return { acc: s.a.id, bal: s.text }; }; // после найденной операции возвращаемся к сверке с той же суммой
const again = b => { if (b && accs().some(a => a.id === b.acc)) openSheet('check', b.acc, { bal: b.bal }); };
function opType(e) {
  if (sheet?.kind === 'check') { if (e?.target.name === 'acc') $('bal').value = ''; return checkDraw(); } // сумма была для другого счёта
  if (sheet?.kind === 'catDel') { $('cnewBox').hidden = $('cto').value !== 'new'; if (e?.target.id === 'cto' && e.target.value === 'new') $('cnew').focus(); return; }
  if (sheet?.kind === 'pay') {
    const f = $('form'), k = new FormData(f).get('kind');
    f.querySelector('[data-term]').hidden = k === 'sub';
    $('pn').placeholder = { loan: 'Например, автокредит', inst: 'Например, рассрочка за телефон', sub: 'Например, Netflix' }[k];
    if (e?.target.name === 'kind' && [real('loan'), real('net')].includes($('pc').value)) $('pc').value = real(k === 'sub' ? 'net' : 'loan');
    return;
  }
  if (sheet?.kind !== 'op') return;
  const t = new FormData($('form')).get('t');
  $('form').querySelectorAll('[data-for]').forEach(x => x.hidden = x.dataset.for !== t);
  $('accL').textContent = t === 'tr' ? 'Со счёта' : t === 'in' ? 'На какой счёт' : 'С какого счёта';
  const was = e?.target.name === 't' && sheet.id && ops().find(o => o.id === sheet.id);
  let mine = was?.t === 'tr' ? (t === 'in' ? was.to : was.acc) : was?.t === 'in' && (t === 'tr' ? accs().find(a => a.kind === 'cash' && a.id !== was.acc)?.id : was.acc);
  if (was?.t === 'in' && t === 'tr') { const b = [...$('form').elements.to].find(x => x.value === was.acc); if (b) b.checked = true; }
  if (t !== 'tr' && OUTER.includes(mine)) mine = [was.acc, was.to].find(x => !OUTER.includes(x)); // деньги были на настоящем счёте
  if (mine) { const b = [...$('form').elements.acc].find(x => x.value === mine); if (b) b.checked = true; } // доход пришёл на второй счёт перевода, а не на первый
  $('d').hidden = new FormData($('form')).get('dq') !== 'x';
}
$('form').addEventListener('change', e => { if (e.target.name === 'dq' && e.target.value !== 'x') { $('d').value = L.shiftDay(today(), -e.target.value); sheet.dated = e.target.value === '1'; } opType(e); });
$('form').addEventListener('change', async e => { // дата оплаты сохраняется сразу
  const v = e.target.value;
  if (e.target.id !== 'pm' || !isDay(v) || v > today()) return;
  const p = payOf(sheet.id);
  try { await db.doc('pays/' + p.id).update({ marks: { ...p.marks, [sheet.ym]: v } }); toast(`Дата оплаты: ${dayOf(v)}.`); } catch (x) { toast(why(x)); }
});
$('form').addEventListener('input', e => { if (e.target.id === 'd') sheet.dated = true; if (e.target.id === 'bal' && sheet?.kind === 'check') checkDraw(); });

// Операция из выписки оказалась не переводом (или наоборот). Остаток, который человек вписал позже неё, уже верный, и меняться не должен.
// k становится 'in' или 'out', чтобы следующие выписки не превратили её обратно в перевод.
async function turn(old, o) {
  const fix = [], back = [];
  if (old.refs) for (const a of accs(true)) {
    const upTo = x => x.d <= a.at ? L.balances([{ ...a, open: 0 }], [x])[a.id] : 0, d = upTo(o) - upTo(old);
    if (d) { fix.push(['update', 'accounts/' + a.id, { open: a.open - d }]); back.push([a.id, d]); }
  }
  await bulk([o], [], fix);
  return say => toast(say || { in: 'Теперь это доход.', out: 'Теперь это расход.', tr: 'Теперь это перевод.' }[o.t], 'Вернуть', () => bulk([old], [], back.map(([id, d]) => ['update', 'accounts/' + id, { open: S.accs.get(id).open + d }])).then(() => toast('Всё как было.'), x => toast(why(x))), 10000);
}
const FIXED = 'Поправка остатка';
const submit = { // возвращает текст ошибки либо ничего
  async op(f, id) {
    const old = id && ops().find(o => o.id === id), t = f.get('t'), a = L.parseAmount(f.get('a'));
    if (!(a > 0)) return 'Введите сумму больше нуля.';
    if (!f.get('d')) return 'Выберите дату.';
    if (t === 'tr' && f.get('acc') === f.get('to')) return 'Выберите два разных счёта.';
    if (OUTER.includes(f.get('acc')) && (t !== 'tr' || OUTER.includes(f.get('to')))) return 'Выберите счёт, на котором были деньги.';
    // форма могла простоять открытой за полночь
    const d = id || sheet.dated || f.get('dq') === 'x' ? f.get('d') : today();
    const o = newOp({ t, a, acc: f.get('acc'), to: f.get('to'), cat: f.get('cat' + t) || (t === 'in' ? 'otherin' : 'other'), note: f.get('note').trim(), d });
    if (old?.refs && old.t !== t && (old.t === 'tr' || t === 'tr')) return turn(old, { ...old, ...o, id, by: old.by, c: old.c, k: t === 'tr' ? old.k : t });
    const n = old ? { ...old, ...o, id, by: old.by, c: old.c } : o;
    if (old && isFix(old) && !isFix(n) && n.note === FIXED) n.note = '';
    await putOp(n);
    if (!OUTER.includes(o.acc)) local.set('lastAcc', o.acc);
    return () => toast('Сохранено.');
  },
  async acc(f, id) {
    const name = f.get('name').trim(), v = !id && f.get('bal').trim() ? L.parseAmount(f.get('bal').replace('−', '-')) : 0;
    if (!name) return 'Введите название счёта.';
    if (v === null) return 'Не получилось прочитать сумму. Пример: 125 000.';
    const x = { name, kind: f.get('kind'), who: f.get('who').trim() };
    if (id) await db.doc('accounts/' + id).update(x);
    else await db.doc('accounts/' + newId()).set({ ...x, open: v, off: false, c: Date.now(), at: today() });
  },
  async pay(f, id) {
    const name = f.get('name').trim(), a = L.parseAmount(f.get('pa')), kind = f.get('kind'), t = f.get('n').trim(), n = kind === 'sub' || !t ? null : Number(t), now = thisMonth();
    if (!name) return 'Введите название.';
    if (!(a > 0)) return 'Введите сумму больше нуля.';
    if (n !== null && !(Number.isInteger(n) && n > 0 && n <= 600)) return 'Сколько платежей осталось? Введите целое число или оставьте поле пустым.';
    const old = id && payOf(id), x = { name, kind, a, day: Number(f.get('day')), acc: f.get('acc'), cat: f.get('cat') };
    let first = id ? nextYm(old) : now, from = old?.from || now;
    if (!id) { // срок в этом месяце уже прошёл: либо оплата уже записана, либо начинаем со следующего
      const s = L.payMonth([{ ...x, id: 'new', from: now, end: null }], ops(), now, real)[0];
      if (s.paid || s.d < today()) first = L.shiftMonth(now, 1);
      if (!s.paid && s.d < today()) from = first;
    }
    if (first < from) first = from;
    x.end = n === null ? null : L.shiftMonth(first, n - 1);
    x.from = from;
    await (id ? db.doc('pays/' + id).update(x) : db.doc('pays/' + newId()).set({ ...x, marks: {}, no: {}, c: Date.now() }));
  },
  async kin(f, id) {
    const a = S.accs.get(id), keys = f.getAll('who');
    if (!keys.length && !a.alias) return 'Отметьте хотя бы одного человека.';
    const next = { ...a, alias: keys.join(',') }, old = ops(), before = [], puts = [];
    for (const o of old) {
      const ext = o.t === 'tr' && (o.acc === 'ext' ? 'acc' : o.to === 'ext' ? 'to' : null);
      if ((o.t === 'tr' && !ext) || !o.refs || !['tr', 'other'].includes(o.k)) continue;
      const mine = o.t === 'tr' ? (ext === 'acc' ? o.to : o.acc) : o.acc;
      if (window.St.kin(kinText(o), [next], mine) !== id) continue;
      before.push(o);
      puts.push(ext ? { ...o, [ext]: id } : { ...o, t: 'tr', cat: null, acc: o.t === 'in' ? id : mine, to: o.t === 'in' ? mine : id });
    }
    // остаток человека остаётся таким, какой сейчас: прошлые переводы в нём уже учтены
    const now = L.balances([a], old)[id], map = new Map(puts.map(o => [o.id, o])), then = L.balances([a], old.map(o => map.get(o.id) || o))[id];
    await bulk(puts, [], [['update', 'accounts/' + id, { alias: next.alias, open: a.open + now - then, ...(a.alias ? {} : { at: today() }) }]]);
    return () => toast(puts.length ? `Стали переводами внутри семьи: ${opsN(puts.length)}.` : 'Сохранено.', 'Вернуть', () => bulk(before, [], [['update', 'accounts/' + id, { alias: a.alias, open: a.open, at: a.at }]]).then(() => toast('Всё как было.'), x => toast(why(x))));
  },
  async cat(f, id) {
    const name = f.get('name').trim();
    if (!name) return 'Введите название.';
    if (cats().some(c => c.id !== id && L.norm(c.name) === L.norm(name))) return 'Такая категория уже есть.';
    await (id ? db.doc('cats/' + id).set({ name, t: cat(id).t, c: S.cats.get(id)?.c || 0, ...place(S.cats.get(id)) }) : db.doc('cats/' + newId()).set({ name, t: f.get('t'), c: Date.now() }));
  },
  async move(f) {
    const to = { out: f.get('catout'), in: f.get('catin') };
    if (!to.out && !to.in) return 'Выберите категорию.';
    const before = ops().filter(o => sel?.has(o.id) && to[o.t] && o.cat !== to[o.t]);
    await bulk(before.map(o => ({ ...o, cat: to[o.t] })), []);
    return () => {
      endSel();
      if (!before.length) return toast('Эти операции уже в выбранной категории.');
      toast(`Перенесено: ${opsN(before.length)} в «${[...new Set(before.map(o => cat(to[o.t]).name))].join('» и «')}».`, 'Вернуть', () => bulk(before, []).then(() => toast('Категории возвращены.'), x => toast(why(x))), 15000);
    };
  },
  async catDel(f, id) {
    const c = cat(id), rest = [], back = [], was = S.cats.get(id), name = f.get('name').trim();
    let to = f.get('to');
    if (!to) return 'Выберите категорию, куда всё перенести.';
    if (to === 'new') {
      if (!name) return 'Введите название новой категории.';
      if (cats().some(x => x.id !== id && L.norm(x.name) === L.norm(name))) return 'Такая категория уже есть, выберите её в списке.';
      to = newId();
      rest.push(['set', 'cats/' + to, { name, t: c.t, c: Date.now() }]); back.push(['delete', 'cats/' + to]);
    }
    rest.push(['set', 'cats/' + id, { name: c.name, t: c.t, c: was?.c || 0, off: true, to, ...place(was) }]);
    back.push(was ? ['set', 'cats/' + id, { name: was.name, t: was.t, c: was.c, ...place(was) }] : ['delete', 'cats/' + id]);
    // Сами операции переписываем, только если им выбрали отдельную категорию: остальные ведёт за собой пометка об удалении
    const own = new Map(), before = [];
    (sheet.groups || []).forEach((g, i) => { const v = f.get('g' + i); if (v && v !== to) g.forEach(x => own.set(x, v)); });
    const puts = ops().filter(o => own.has(o.id)).map(o => { before.push(o); return { ...o, cat: own.get(o.id) }; });
    await bulk(puts, [], rest);
    if (fc === id) fc = '';
    return () => toast(`Категория «${c.name}» удалена.`, 'Вернуть', () => bulk(before, [], back).then(() => toast('Категория возвращена.'), x => toast(why(x))));
  },
  async order() {
    const now = [], back = [];
    [...$('form').querySelectorAll('.order li')].forEach((li, n) => {
      const id = li.dataset.id, was = S.cats.get(id), c = cat(id);
      if (was?.n === n || !cats().some(x => x.id === id)) return;
      now.push(['set', 'cats/' + id, { name: c.name, t: c.t, c: was?.c || 0, n }]);
      back.push(was ? ['set', 'cats/' + id, { name: was.name, t: was.t, c: was.c, ...place(was) }] : ['delete', 'cats/' + id]);
    });
    if (now.length) await bulk([], [], now);
    return () => toast('Порядок сохранён.', now.length && 'Вернуть', () => bulk([], [], back).then(() => toast('Прежний порядок возвращён.'), x => toast(why(x))));
  },
  async check() {
    const s = checkState();
    if (!s?.text) return 'Введите остаток, который видите в банке. Если там ноль, введите 0.';
    if (s.v === null) return 'Не получилось прочитать сумму. Пример: 125 000.';
    const { a, diff } = s, day = today(), was = { at: a.at, chk: a.chk }, acc = 'accounts/' + a.id;
    if (a.kind === 'pens') { await db.doc(acc).update({ open: a.open + diff, at: day, chk: day }); return () => toast('Сумма накоплений сохранена.'); }
    if (!diff) { await db.doc(acc).update({ at: day, chk: day }); return () => toast(`${a.name}: всё сходится, сверено сегодня.`); }
    const o = newOp({ t: 'tr', a: Math.abs(diff), acc: diff < 0 ? a.id : L.FIX, to: diff < 0 ? L.FIX : a.id, note: FIXED, d: day });
    await bulk([o], [], [['update', acc, { at: day, chk: day }]]);
    return () => toast(`Поправка ${M(diff, true)} записана, остаток верный.`, 'Отменить', () => bulk([], [o], [['update', acc, was]]).then(() => toast('Поправка отменена.'), x => toast(why(x))), 10000);
  },
  async me(f) {
    const name = f.get('name').trim();
    if (!name) return 'Введите имя.';
    await db.doc('members/' + uid).set({ name });
  },
};
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  if (!sheet || !submit[sheet.kind]) return;
  const mine = sheet, b = $('form').querySelector('.foot .main');
  if (b.disabled) return;
  b.disabled = true; $('err').hidden = true;
  let r;
  try { r = await submit[mine.kind](new FormData($('form')), mine.id); } catch (x) { r = why(x); }
  b.disabled = false;
  if (typeof r === 'string') { if (sheet === mine) { $('err').textContent = r; $('err').hidden = false; $('err').scrollIntoView({ block: 'nearest' }); } else toast(r); return; }
  if (sheet === mine) close();
  if (r) r(); else toast('Сохранено.');
  again(mine.back);
});
{ // порядок категорий: строку тянут за полоски, остальная часть окна прокручивается как обычно
  let d = null;
  const box = $('sheet'), step = () => {
    if (!d) return;
    const v = box.getBoundingClientRect(), low = $('form').querySelector('.foot').getBoundingClientRect().top, { li } = d;
    if (d.y < v.top + 60) box.scrollTop -= 9; else if (d.y > low - 40) box.scrollTop += 9;
    li.style.transform = '';
    const h = li.offsetHeight, want = d.y - d.off; // верх строки под пальцем
    for (let p; (p = li.previousElementSibling) && want < p.getBoundingClientRect().top + h / 2;) li.after(p);
    for (let n; (n = li.nextElementSibling) && want + h > n.getBoundingClientRect().bottom - h / 2;) li.before(n);
    li.style.transform = `translateY(${want - li.getBoundingClientRect().top}px)`;
    requestAnimationFrame(step);
  }, end = () => { if (d) { d.li.style.transform = ''; d.li.classList.remove('drag'); d = null; } };
  $('form').addEventListener('pointerdown', e => {
    const g = e.target.closest('.grip');
    if (!g || d || e.button) return;
    const li = g.closest('li');
    g.setPointerCapture(e.pointerId);
    d = { li, id: e.pointerId, y: e.clientY, off: e.clientY - li.getBoundingClientRect().top };
    li.classList.add('drag'); step();
  });
  $('form').addEventListener('pointermove', e => { if (d?.id === e.pointerId) d.y = e.clientY; });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('form').addEventListener(t, e => { if (d?.id === e.pointerId) end(); });
  box.addEventListener('close', end);
  $('form').addEventListener('touchmove', e => { if (d) e.preventDefault(); }, { passive: false });
  $('form').addEventListener('keydown', e => {
    const li = e.target.closest('.grip')?.closest('li'), up = e.key === 'ArrowUp';
    if (!li || !(up || e.key === 'ArrowDown')) return;
    e.preventDefault();
    const o = up ? li.previousElementSibling : li.nextElementSibling;
    if (o) { up ? li.after(o) : li.before(o); li.scrollIntoView({ block: 'nearest' }); }
  });
}
$('nameForm').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('nick').value.trim();
  if (name) try { await db.doc('members/' + uid).set({ name }); } catch (x) { toast(why(x)); }
});
const csvText = () => L.csv([['Дата', 'Тип', 'Сумма', 'Счёт', 'На счёт', 'Категория', 'Комментарий', 'Кто'], ...ops().map(o => [o.d, o.t !== 'tr' && isPens(o.acc) ? 'Пенсионные' : { out: 'Расход', in: 'Доход', tr: 'Перевод' }[o.t], ((o.t === 'out' ? -1 : 1) * o.a / 100).toFixed(2).replace('.', ','), accName(o.acc), o.to ? accName(o.to) : '', o.cat ? cat(o.cat).name : '', o.note, S.mem.get(o.by)?.name])]);

const safe = async (fn, msg) => { try { await fn(); close(); if (msg) toast(msg); } catch (x) { toast(why(x)); } };
const act = {
  month: b => { ym = L.shiftMonth(ym, Number(b.dataset.n)); render(); },
  new: b => b.dataset.t === 'tr' && accs().length === 1 ? toast('Для перевода нужен второй счёт. Добавьте его в разделе «Счета».') : accs().length ? openSheet('op', null, { t: b.dataset.t }) : openSheet('acc'),
  startSel: () => startSel(), endSel: () => endSel(),
  pickOp: b => {
    const id = b.dataset.id;
    if (b.classList.contains('off')) return toast('У перевода между своими счетами нет категории.');
    sel.has(id) ? sel.delete(id) : sel.add(id);
    opsView(); $('opsList').querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  },
  selAll: () => { const can = canMove(), all = can.every(o => sel.has(o.id)); for (const o of can) all ? sel.delete(o.id) : sel.add(o.id); opsView(); },
  moveSel: () => openSheet('move'),
  edit: b => readOnly || openSheet('op', b.dataset.id),
  acc: b => readOnly || openSheet('acc', b.dataset.id, { name: b.dataset.name }),
  kin: b => openSheet('kin', b.dataset.id),
  noKin: b => { local.set('noKin:' + b.dataset.id, '1'); schedule(); },
  pay: b => readOnly || (accs().length ? openSheet('pay', b.dataset.id, { ym: b.dataset.ym }) : openSheet('acc')),
  payNow: async b => {
    const p = payOf(sheet.id), m = sheet.ym;
    b.disabled = true;
    const o = { ...newOp({ t: 'out', a: p.a, acc: p.acc, cat: p.cat, note: p.name, d: today() }), pay: p.id + '|' + m };
    try { await putOp(o); close(); toast('Расход записан, платёж закрыт.', 'Отменить', () => dropOp(o.id).catch(x => toast(why(x)))); } catch (x) { b.disabled = false; toast(why(x)); }
  },
  payTick: async b => {
    const p = payOf(b.dataset.id), m = b.dataset.ym, s = due(m).find(x => x.p.id === p?.id);
    if (!s) return;
    if (s.op) return openSheet('pay', p.id, { ym: m }); // оплату нашли по операции: показываем её
    const marks = { ...p.marks }, set = x => db.doc('pays/' + p.id).update({ marks: x });
    s.mark ? delete marks[m] : marks[m] = today();
    try { await set(marks); toast(s.mark ? `Отметка снята: ${p.name}.` : `Оплачено сегодня: ${p.name}.`, 'Отменить', () => set(p.marks).catch(e => toast(why(e)))); } catch (e) { toast(why(e)); }
  },
  async payMark() {
    const p = payOf(sheet.id), m = sheet.ym, marks = { ...p.marks }, off = !!marks[m];
    off ? delete marks[m] : marks[m] = today();
    try { await db.doc('pays/' + p.id).update({ marks }); close(); off ? toast('Отметка снята.') : toast('Отмечено сегодняшним числом.', 'Другая дата', () => openSheet('pay', p.id, { ym: m })); } catch (e) { toast(why(e)); }
  },
  payNot: () => safe(() => { const p = payOf(sheet.id), op = due(sheet.ym).find(s => s.p.id === p.id).op; return db.doc('pays/' + p.id).update({ no: { ...p.no, [op.id]: 1 } }); }, 'Эта операция больше не считается оплатой.'),
  async delPay() {
    const { id, ...x } = payOf(sheet.id);
    try { await db.doc('pays/' + id).delete(); close(); toast('Платёж удалён, операции остались.', 'Вернуть', () => db.doc('pays/' + id).set(x).catch(e => toast(why(e)))); } catch (e) { toast(why(e)); }
  },
  cat: b => readOnly || openSheet('cat', b.dataset.id),
  order: () => openSheet('order'),
  me: () => openSheet('me'),
  check: b => openSheet('check', b.dataset.id),
  chkNew: () => { const s = checkState(), back = checkBack(); openSheet('op', null, { t: s.diff > 0 ? 'in' : 'out', a: Math.abs(s.diff), acc: s.a.id }); sheet.back = back; },
  chkOpen: b => { const back = checkBack(); openSheet('op', b.dataset.id); sheet.back = back; },
  chkOps: () => { const id = checkState().a.id; close(); unfilter(); fa = id; go('ops'); },
  chkImport: () => { close(); act.openImport(); },
  async plainFix() { // начальный остаток был неверным: исправляем его, операцию не добавляем
    const s = checkState(), { a, diff } = s || {};
    if (!diff) return;
    const acc = 'accounts/' + a.id, was = { open: a.open, at: a.at, chk: a.chk };
    try { await db.doc(acc).update({ open: a.open + diff, at: today(), chk: today() }); close(); toast('Остаток исправлен, операции не изменились.', 'Отменить', () => db.doc(acc).update(was).then(() => toast('Прежний остаток возвращён.'), x => toast(why(x))), 10000); } catch (x) { toast(why(x)); }
  },
  reload: () => location.reload(),
  signOut: () => window.claude.signOut(),
  close: () => { const b = sheet?.back; close(); again(b); },
  type: b => { ft = b.dataset.t; if ((ft === 'tr' && fc && fc !== 'tr') || (ft && ft !== 'tr' && fc && (fc === 'tr' || cat(fc).t !== ft))) fc = ''; opsView(); track(); },
  find: () => { unfilter(); go('ops'); $('search').focus(); },
  showAcc: b => { unfilter(); fa = b.dataset.id; go('ops'); },
  showCat: b => { unfilter(); fc = b.dataset.id; go('ops'); },
  dropDraft: b => { draft.splice(b.dataset.i, 1); if (!draft.length) $('phrase').value = ''; drawDraft(); },
  async saveDraft(b) {
    if (b.disabled) return;
    if (draft.some(r => !(r.a > 0))) return toast('Проверьте суммы: одна из них не читается.');
    if (dict?.active()) dict.stop();
    b.disabled = true; b.textContent = 'Сохраняю';
    const rows = draft, saved = [], text = $('phrase').value;
    let err = null;
    for (const r of rows) { const o = newOp(r); try { await putOp(o); saved.push(o); } catch (x) { err = x; break; } }
    if (saved.length) local.set('lastAcc', saved[saved.length - 1].acc);
    if (err) { draft = rows.slice(saved.length); drawDraft(); return toast(why(err)); }
    if ($('phrase').value === text) { $('phrase').value = ''; draft = []; }
    drawDraft();
    toast((saved.length > 1 ? `Записано операций: ${saved.length}.` : 'Записано.'), 'Отменить', async () => {
      try { for (const o of saved) await dropOp(o.id); toast('Запись отменена.'); } catch (x) { toast(why(x)); }
    });
  },
  async passOp() { // чужие деньги пришли и ушли: не доход и не расход, но остаток счёта они меняют
    const o = ops().find(x => x.id === sheet.id), cash = S.accs.get(o.acc)?.kind === 'cash', x = o.t === 'out' ? { acc: o.acc, to: 'pass' } : o.t === 'in' ? { acc: 'pass', to: o.acc } : cash ? { acc: 'pass', to: o.to } : { acc: o.acc, to: 'pass' };
    const { back } = sheet;
    try { const say = await turn(o, { ...o, ...x, t: 'tr', cat: null }); close(); again(back); say('Больше не считается ни доходом, ни расходом.'); } catch (e) { toast(why(e)); }
  },
  async delOp() {
    const o = ops().find(x => x.id === sheet.id);
    const { back } = sheet;
    try { await dropOp(o.id); close(); toast('Операция удалена.', 'Вернуть', () => putOp(o).catch(x => toast(why(x)))); again(back); } catch (x) { toast(why(x)); }
  },
  delAcc: () => safe(() => db.doc('accounts/' + sheet.id).delete(), 'Счёт удалён.'),
  offAcc: () => safe(() => db.doc('accounts/' + sheet.id).update({ off: true }), 'Счёт в архиве, его операции сохранены.'),
  backAcc: () => safe(() => db.doc('accounts/' + sheet.id).update({ off: false }), 'Счёт снова в списке.'),
  delCat: () => openSheet('catDel', sheet.id),
  async csv() {
    if (!downloads) return openSheet('copy');
    try { await downloads.save({ filename: `koshelek-${today()}.csv`, data: csvText(), type: 'text/csv' }); } catch { openSheet('copy'); }
  },
  async copy() { try { await navigator.clipboard.writeText($('csvText').value); toast('Скопировано.'); } catch { $('csvText').select(); toast('Текст выделен, скопируйте его вручную.'); } },
  mic() {
    if (dict.active()) return void dict.stop();
    dict.start({ language: 'ru' }).catch(e => {
      if (e.code === 'stopped' || e.code === 'dismissed') return;
      if (e.code === 'unavailable') $('mic').hidden = true;
      toast(e.code === 'not_granted' ? 'Микрофон запрещён. Можно диктовать кнопкой микрофона на клавиатуре.' : 'Не получилось включить микрофон. Попробуйте диктовку на клавиатуре.');
    });
  },
};
// ---------- назад и вперёд ----------
// Каждому открытому поверх главного экрана (вкладка, поиск, окно) соответствует одна запись в истории браузера, и жест «Назад» снимает верхнюю.
const trail = [{ tab: 'home' }], TABS = ['home', 'ops', 'pays', 'accs'];
let at = window.history.state?.i || 0, moving = false;
window.history.scrollRestoration = 'manual';
function sync() { // приводит историю браузера к trail
  const top = trail.length - 1;
  if (moving) return;
  while (at < top) window.history.pushState({ i: ++at }, '');
  if (at > top) { moving = true; window.history.go(top - at); }
}
addEventListener('popstate', e => {
  at = e.state?.i || 0;
  if (moving) { moving = false; return sync(); }
  if (at < trail.length - 1) unwind(at);
  sync();
});
const filtered = () => !!(fa || fc || ft || $('search').value.trim());
const unfilter = () => { fa = fc = ft = ''; $('search').value = ''; };
function unwind(n) { // оставляет в trail записи до n включительно
  const gone = trail.splice(n + 1), was = tab;
  if (gone.some(x => x.sel)) { sel = null; selBar(); }
  if (gone.some(x => x.sheet) && $('sheet').open) $('sheet').close();
  if (gone.some(x => x.search || x.tab === 'ops')) unfilter();
  show(trail.findLast(x => x.tab).tab, trail.at(-1).y);
  if (was === 'import' && tab !== 'import' && window.App.importHeld?.()) toast('Загрузка выписок не закончена, выбранное сохранено.', 'Продолжить', () => act.openImport(), 20000);
}
function show(t, y = 0) {
  const a = TABS.indexOf(tab), b = TABS.indexOf(t), m = document.querySelector('main');
  if (t !== tab) { m.classList.remove('next', 'prev'); void m.offsetWidth; if (a >= 0 && b >= 0) m.classList.add(b > a ? 'next' : 'prev'); document.activeElement?.blur?.(); }
  tab = t; document.body.classList.toggle('importing', t === 'import'); render(); scrollTo(0, y);
}
function go(t) {
  if (t !== tab) endSel();
  const n = trail.findIndex(x => x.tab === t);
  if (t === tab) { trail.at(-1).y = 0; show(t); }
  else if (n >= 0) { const keep = [fa, fc, ft, $('search').value]; unwind(n); if (t === 'ops') { [fa, fc, ft] = keep; $('search').value = keep[3]; opsView(); } scrollTo(0, 0); }
  else { trail.at(-1).y = scrollY; trail.push({ tab: t, drill: t === 'ops' && filtered() }); show(t); }
  sync(); track();
}
function track() { // поиск и фильтры внутри «Операций» это отдельный шаг, который можно отменить
  if (tab !== 'ops' || sel) return;
  const n = trail.findIndex(x => x.search);
  if (filtered() && n < 0 && !trail.some(x => x.drill)) { trail.push({ search: true }); sync(); }
  else if (!filtered() && n > 0) { trail.splice(n, 1); sync(); }
}
function leave() { if (trail.at(-1).tab === tab && trail.length > 1) { unwind(trail.length - 2); sync(); } else go('home'); }
{ // свайп по экрану влево или вправо открывает соседнюю вкладку
  let s = null, hold = 0, held = false;
  // долгое нажатие на операцию начинает выбор
  document.addEventListener('touchstart', e => {
    clearTimeout(hold); held = false;
    const b = e.touches.length === 1 && !sel && !readOnly && e.target.closest('#opsList [data-act=edit]');
    if (!b) return;
    const { clientX: x, clientY: y } = e.touches[0], id = b.dataset.id;
    hold = setTimeout(() => { if (ops().find(o => o.id === id)?.t === 'tr') return; held = true; s = null; navigator.vibrate?.(15); startSel(id); }, 480);
    const stop = m => { if (m.type !== 'touchmove' || Math.hypot(m.touches[0].clientX - x, m.touches[0].clientY - y) > 10) { clearTimeout(hold); for (const t of ['touchmove', 'touchend', 'touchcancel']) document.removeEventListener(t, stop); } };
    for (const t of ['touchmove', 'touchend', 'touchcancel']) document.addEventListener(t, stop, { passive: true });
  }, { passive: true });
  document.addEventListener('click', e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);
  $('opsList').addEventListener('contextmenu', e => { if (e.pointerType !== 'mouse') e.preventDefault(); });
  document.addEventListener('touchstart', e => {
    const p = e.touches[0];
    s = e.touches.length === 1 && !sel && !$('sheet').open && TABS.includes(tab) && p.clientX > 24 && p.clientX < innerWidth - 24 && Math.abs((visualViewport?.scale || 1) - 1) < .01 && !e.target.closest('input,select,textarea,#toast') ? { x: p.clientX, y: p.clientY, t: e.timeStamp } : null;
  }, { passive: true });
  document.addEventListener('touchcancel', () => { s = null; });
  document.addEventListener('touchend', e => {
    if (!s) return;
    const p = e.changedTouches[0], dx = p.clientX - s.x, dy = p.clientY - s.y, quick = e.timeStamp - s.t < 700;
    s = null;
    if (!quick || Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy) || String(getSelection())) return;
    const t = TABS[TABS.indexOf(tab) + (dx < 0 ? 1 : -1)];
    if (t) go(t);
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-tab]');
  if (!b || b.disabled) return;
  if (b.dataset.tab) return go(b.dataset.tab);
  act[b.dataset.act](b);
});
$('search').addEventListener('input', () => { opsView(); track(); });
$('fAcc').addEventListener('change', e => { fa = e.target.value; opsView(); track(); });
$('fCat').addEventListener('change', e => { fc = e.target.value; opsView(); track(); });

// ---------- запуск ----------
async function boot(state) {
  sync(); // после перезагрузки страницы от прошлого раза могли остаться записи в истории
  if (state?.tab) { tab = state.tab === 'import' ? 'home' : state.tab; ym = state.ym === state.now ? thisMonth() : state.ym; $('phrase').value = state.phrase; $('nick').value = state.nick || ''; }
  render();
  const claude = window.claude, use = n => claude ? claude.use(n).catch(() => null) : Promise.resolve(null);
  db = await use('db');
  if (!db) { if (window.STANDALONE) return; dead = true; notice('Данные недоступны. Войдите в Claude и откройте страницу по ссылке из приглашения.'); render(); return; }
  start();
  use('user').then(async u => {
    if (!u) return;
    uid = await u.id();
    if (await u.can('data.write') === false) { readOnly = true; notice('У вас доступ только на просмотр. Попросите владельца дать вам право редактора.'); }
    schedule();
  });
  use('downloads').then(d => { downloads = d; schedule(); });
  use('dictation').then(d => {
    if (!d) return;
    dict = d; $('mic').hidden = false;
    d.onFinal(({ text }) => { const p = $('phrase'); p.value = (p.value + text).trimStart(); parse(); });
    d.onState(({ state: s }) => { const on = s !== 'idle'; $('mic').setAttribute('aria-pressed', on); });
  });
  // после обновления страницы возвращаем незаконченный ввод
  const wait = setInterval(() => {
    if (!ready()) return;
    clearInterval(wait);
    if ($('phrase').value) parse();
    const s = state?.sheet;
    if (s && !$('sheet').open && (!s.id || s.kind !== 'op' || ops().some(o => o.id === s.id))) {
      openSheet(s.kind, s.id);
      sheet.dated = s.dated;
      for (const [k, v] of s.vals) { const el = $('form').elements[k]; if (el) el.value = v; }
      opType();
    }
  }, 200);
}
window.App = { isPens, usual, flow, ready, local, $, esc, M, S, L, accs, cats, allCats, real, cat, accName, ops, history, options, putOp, dropOp, bulk, forms, submit, openSheet, foot, dayOf, opsN, some, newId, today, dayName, toast, why, go, leave, act, opRef, body, KINDS,
  get db() { return db; }, get downloads() { return downloads; }, get uid() { return uid; }, get resuming() { return resuming; }, setMonth(m) { ym = m; },
  idle: () => !sheet && !$('phrase').value.trim() && tab !== 'import', newVersion() { fresher = true; alerts(); } };
const hot = window.claude?.hot;
hot?.snapshot(() => ({ tab, ym, now: thisMonth(), phrase: $('phrase').value, nick: $('nick').value, sheet: sheet && submit[sheet.kind] ? { ...sheet, vals: [...new FormData($('form'))] } : null }));
window.addEventListener('DOMContentLoaded', () => hot?.ready ? hot.ready(boot) : boot(hot?.data));
}
