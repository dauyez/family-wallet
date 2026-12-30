// Даёт экранам приложения вход, общие данные, скачивание и диктовку вне Claude.
// Интерфейс тот же, что у window.claude, поэтому app.js и import.js не меняются.
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import { CACHE_SIZE_UNLIMITED, collection, connectFirestoreEmulator, deleteDoc, doc, getDocs, getDocsFromCache, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { cancel, find, marks, monthOf, move, stamp } from './wallet.js';

window.STANDALONE = true;
window.VERSION = document.querySelector('#gate small')?.textContent.replace('Версия ', '');
const $ = id => document.getElementById(id);
const gate = (text, button, more) => { $('gateMore').hidden = !more; $('gateMore').textContent = more || ''; $('gate').hidden = text === null; $('gateText').textContent = text || ''; $('gateBtn').hidden = !button; $('gateBtn').textContent = button || ''; };
const CODES = { 'permission-denied': 'invalid_argument', 'invalid-argument': 'invalid_argument', 'resource-exhausted': 'resource_exhausted', unavailable: 'unavailable' };
const fail = e => ({ code: CODES[e?.code] || 'upstream', message: String(e?.message || e) });
// код и ответ сервера показываем на экране: иначе причину с телефона не узнать
const reason = e => [e?.code, e?.customData?._tokenResponse?.error?.message || (e?.code ? '' : e?.message)].filter(Boolean).join(' ').slice(0, 200) || 'неизвестен';
const cfg = window.CONFIG;
let user = null, signing = false, enter, press = null, root = '', revs = null; // press: что делает кнопка на экране входа; root: где лежит открытый кошелёк, пусто у прежних общих данных
const entered = new Promise(r => { enter = r; });

let auth, fire;
if (!cfg) gate('Приложение ещё не подключено к хранилищу.');
else {
  const app = initializeApp(cfg.firebase);
  auth = getAuth(app); auth.languageCode = 'ru';
  fire = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager(), cacheSizeBytes: CACHE_SIZE_UNLIMITED }) });
  if (cfg.emulator) { // только для проверок на компьютере разработчика
    connectAuthEmulator(auth, cfg.emulator.auth, { disableWarnings: true });
    connectFirestoreEmulator(fire, ...cfg.emulator.firestore);
    window.testLogin = email => signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })));
  }
  onAuthStateChanged(auth, u => {
    if (user && u?.uid !== user.uid) return location.reload();
    user = u;
    if (!u) return gate('Войдите, чтобы открыть общие счета.', 'Войти через Google');
    open();
  });
  $('gateBtn').onclick = async () => {
    if (press) return press();
    if (user) return leave();
    signing = true; // пока открыто окно Google, страницу не перезагружаем
    try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return signInWithRedirect(auth, new GoogleAuthProvider());
      if (!/popup-closed|cancelled-popup/.test(e.code)) gate(navigator.onLine ? `Не получилось войти. Попробуйте ещё раз. Код ошибки: ${reason(e)}` : 'Нет интернета. Он нужен только для первого входа.', 'Войти через Google');
    } finally { signing = false; }
  };
}
// ---------- какой кошелёк открыть ----------
const local = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* память браузера недоступна */ } } };
const place = () => 'wallet:' + user.uid;
const soon = p => Promise.race([p, new Promise((_, no) => setTimeout(no, 12000, { code: 'unavailable' }))]);
function use(id) {
  root = id ? `wallets/${id}/` : ''; revs = id ? marks(id) : null; press = null;
  local.set(place(), id || 'old'); gate(null); enter();
}
const ask = (text, button, go, more, back) => { press = go; gate(text, button, more); $('gateMore').onclick = back || null; };
async function open() {
  const known = local.get(place());
  if (known && (known !== 'old' || !navigator.onLine)) return use(known === 'old' ? '' : known);
  gate('Открываю кошелёк');
  let r;
  try { r = await soon(find(fire, user.uid)); } catch (e) {
    if (known) return use('');
    return ask(e?.code === 'unavailable' ? 'Нужен интернет, чтобы открыть кошелёк в первый раз.' : `Не получилось открыть кошелёк. Код ошибки: ${reason(e)}`, 'Повторить', open);
  }
  if (r.id || r.old) return use(r.id || '');
  if (r.wait) return ask('Данные переносятся в новый кошелёк. Дождитесь окончания на другом телефоне.', 'Проверить снова', open);
  const later = r.begun ? ['Отменить перенос', async () => { gate('Отменяю'); try { await soon(cancel(fire)); open(); } catch (e) { failed(e); } }] : ['Позже', () => use('')];
  const failed = e => ask(e?.code === 'resource-exhausted' ? 'Бесплатный объём на сегодня закончился. Продолжите завтра или отмените перенос, данные целы.' : `Перенос не закончен, прежние данные целы. Код ошибки: ${reason(e)}`, 'Повторить', () => { r.begun = true; start(); }, 'Отменить перенос', async () => { gate('Отменяю'); try { await soon(cancel(fire)); open(); } catch (x) { failed(x); } });
  const start = async () => {
    let saved = false;
    press = null; gate('Начинаю');
    try {
      const done = await move(fire, user.uid, { begun: r.begun, step: t => gate(t + '. Не закрывайте приложение.'),
        save: async file => { const d = new Date(); 
          await caches.open('before-move').then(c => c.put('./copy', new Response(JSON.stringify(file)))).catch(() => {});
          saved = await downloads.save({ filename: `koshelek-kopiya-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, data: JSON.stringify(file), type: 'application/json' }).then(x => x !== 'cancel', () => false); } });
      ask(`Готово. Перенесено операций: ${done.n}. Все данные сверены${saved ? ', копия скачана на это устройство' : ''}.`, 'Открыть', () => use(done.id));
    } catch (e) { failed(e); }
  };
  ask(r.begun ? 'Перенос данных не был закончен.' : 'Приложение готовится к отдельным кошелькам. Ваши данные нужно один раз перенести в общий кошелёк. Перед этим скачается резервная копия. Все операции и остатки останутся прежними.', r.begun ? 'Продолжить' : 'Перенести', start, ...later);
}
// пока работаем с прежними данными, при возвращении проверяем, не перенесли ли их на другом телефоне
let checked = Date.now();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !user || local.get(place()) !== 'old' || !$('gate').hidden || !navigator.onLine || Date.now() - checked < 60000) return;
  checked = Date.now();
  const r = await soon(find(fire, user.uid)).catch(() => null);
  if (r && (r.id || r.wait) && window.App?.idle()) location.reload();
});

const leave = async () => { await signOut(auth); location.reload(); };

// Без сети запись ложится в очередь на телефоне и уходит сама, поэтому долго её не ждём.
function write(p) {
  let late = false;
  p.catch(e => { if (!root && e?.code === 'permission-denied') setTimeout(() => location.reload(), 2500); if (late) window.App?.toast(window.App.why(fail(e))); });
  return new Promise((ok, no) => {
    p.then(() => ok(), e => no(fail(e)));
    setTimeout(() => { late = true; ok(); }, navigator.onLine ? 5000 : 0);
  });
}
const wrapDoc = d => ({ id: d.id, exists: d.exists(), data: () => d.data(), metadata: d.metadata });
const wrap = (s, fromCache) => ({ docs: s.docs.map(wrapDoc), size: s.size, empty: s.empty, metadata: { fromCache, hasPendingWrites: s.metadata.hasPendingWrites } });
function listen(ref, next, error, synced) {
  let last = null, settled = false;
  // если сервер не отвечает, через несколько секунд работаем с тем, что сохранено на телефоне
  const timer = setTimeout(() => { settled = true; if (last) next(wrap(last, false)); }, navigator.onLine ? 6000 : 300);
  return onSnapshot(ref, { includeMetadataChanges: true }, s => {
    if (!s.metadata.fromCache && !s.metadata.hasPendingWrites) { synced?.(s.size); synced = null; }
    const same = last && settled && !s.docChanges().length;
    last = s;
    if (!s.metadata.fromCache) { clearTimeout(timer); if (same) return; settled = true; }
    next(wrap(s, s.metadata.fromCache && !settled));
  }, e => {
    clearTimeout(timer);
    if (e.code === 'permission-denied') local.set(place(), '');
    if (e.code === 'permission-denied') gate(`Аккаунту ${user?.email || ''} доступ не открыт.`, 'Выбрать другой аккаунт');
    error?.(fail(e));
  });
}
// ---------- месяцы: читаем с сервера только те, что изменились ----------
const at = p => doc(fire, root + p);
let months = null, watchers = new Set(), asked = null, sure = false; // метки месяцев; sure: сервер ответил или уже не ждём
function watch(f) {
  watchers.add(f);
  if (months) f();
  else if (!asked) asked = listen(collection(fire, root + 'months'), s => {
    months = new Map(s.docs.map(d => [d.id, { rev: d.data().rev, mine: d.metadata.hasPendingWrites }]));
    if (!s.metadata.fromCache) sure = true;
    for (const g of [...watchers]) g();
  });
  return () => watchers.delete(f);
}
function listenMonth(m, ref, next, error) {
  let stop = null, unwatch = () => {}, off = false;
  const live = () => {
    const x = months.get(m), rev = x && !x.mine ? x.rev : null;
    unwatch();
    stop = listen(ref, next, error, n => { if (rev) revs.keep(m, rev, n); });
  };
  getDocsFromCache(ref).catch(() => null).then(s => {
    if (off) return;
    if (s?.size) next(wrap(s, true));
    let given = false;
    unwatch = watch(() => {
      if (stop || !sure) return;
      if (!s || !revs.same(m, months.get(m)?.rev, s.size)) return live();
      if (!given) { given = true; next(wrap(s, false)); }
    });
    if (stop) unwatch();
  });
  return () => { off = true; unwatch(); stop?.(); };
}
// Операция и метка её месяца пишутся вместе. В прежних общих данных меток нет.
const sign = (b, m) => b.set(at('months/' + m), { ym: m, rev: stamp() }, { merge: true });
const setMonth = (p, x) => root && /^months\/[^/]+$/.test(p) ? [{ ...x, rev: stamp() }, { merge: true }] : [x];
function docRef(p) {
  const d = at(p), m = root && monthOf(p);
  const one = f => { if (!m) return null; const b = writeBatch(fire); f(b); sign(b, m); return write(b.commit()); };
  return { id: d.id, path: p, set: x => one(b => b.set(d, x)) || write(setDoc(d, ...setMonth(p, x))), update: x => one(b => b.update(d, x)) || write(updateDoc(d, x)), delete: () => one(b => b.delete(d)) || write(deleteDoc(d)) };
}
const db = {
  // Много записей сразу. Сначала весь список кладём в память телефона: если приложение закроют на середине, при следующем открытии он запишется целиком.
  async bulk(items, step) {
    const box = 'caches' in window ? await caches.open('jobs').catch(() => null) : null;
    await box?.put('./job', new Response(JSON.stringify(items))).catch(() => {});
    const all = [], clear = () => box?.delete('./job').catch(() => {});
    for (let i = 0; i < items.length; i += 400) {
      const b = writeBatch(fire), part = items.slice(i, i + 400);
      for (const [how, path, x] of part) how === 'set' ? b.set(at(path), ...setMonth(path, x)) : how === 'update' ? b.update(at(path), x) : b.delete(at(path));
      if (root) for (const m of new Set(part.map(x => monthOf(x[1])).filter(Boolean))) sign(b, m);
      all.push(b.commit().then(() => step?.(part.length)));
    }
    const whole = Promise.all(all).then(() => clear(), async e => { await clear(); throw e; });
    let timer;
    const late = new Promise(ok => { timer = setTimeout(ok, navigator.onLine ? 60000 : 1500, 'late'); });
    try { return await Promise.race([whole.then(() => 'done'), late]); }
    catch (e) { throw fail(e); }
    finally { clearTimeout(timer); whole.catch(() => {}); all.forEach(p => p.catch(() => {})); }
  },
  async unfinished() {
    if (!('caches' in window)) return null;
    const r = await (await caches.open('jobs')).match('./job');
    return r ? r.json() : null;
  },
  doc: docRef,
  collection(p) {
    const c = collection(fire, root + p), m = root && monthOf(p + '/');
    return { path: p, doc: id => docRef(`${p}/${id || doc(c).id}`), onSnapshot: (n, e) => m ? listenMonth(m, c, n, e) : listen(c, n, e), get: async () => (m && sure && await getDocsFromCache(c).then(s => revs.same(m, months.get(m)?.rev, s.size) ? wrap(s, false) : null, () => null)) || getDocs(c).then(s => wrap(s, false), e => Promise.reject(fail(e))) };
  },
};

function dictation() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) return null;
  let rec = null, onFinal = () => {}, onState = () => {};
  return {
    active: () => !!rec, stop: async () => rec?.stop(), onFinal: f => { onFinal = f; }, onState: f => { onState = f; }, onPartial() {},
    start: () => new Promise((ok, no) => {
      const r = rec = new R(); r.lang = 'ru-RU'; r.interimResults = false;
      r.onstart = () => { onState({ state: 'listening' }); ok(); };
      r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onFinal({ text: ' ' + e.results[i][0].transcript }); };
      r.onerror = e => no({ code: e.error === 'not-allowed' ? 'not_granted' : e.error === 'aborted' || e.error === 'no-speech' ? 'stopped' : 'upstream_error' });
      r.onend = () => { rec = null; onState({ state: 'idle' }); };
      r.start();
    }),
  };
}
// В приложении с экрана «Домой» на iPhone обычное скачивание открывает файл поверх приложения, и вернуться назад нельзя. Там отдаём файл в меню «Поделиться», где есть «Сохранить в Файлы».
const downloads = { async save({ filename, data, type = 'text/plain' }) {
  if (navigator.standalone) for (const [n, t] of [[filename, type], [filename.replace(/\.\w+$/, '.txt'), 'text/plain']]) {
    const files = [new File([data], n, { type: t })];
    if (!navigator.canShare?.({ files })) continue;
    try { await navigator.share({ files }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; throw e; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type })); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'saved';
} };

window.claude = {
  signOut: leave,
  use: async name => {
    if (!cfg) return null;
    await entered;
    return { db, downloads, dictation: dictation(), user: { id: async () => user.uid, can: async () => true } }[name] ?? null;
  },
};

if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  let touched = false;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { touched = true; }, true);
  navigator.serviceWorker.register('sw.js').then(r => {
    // установленное приложение может неделями висеть в памяти, поэтому спрашиваем о новой версии при каждом возвращении
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }, () => {});
  // новую версию включаем сразу, если на экране вход или человек ещё ничего не нажал; иначе показываем кнопку и обновляем при возвращении, когда ничего не начато
  let waiting = false;
  document.addEventListener('visibilitychange', () => { if (!document.hidden && waiting && !signing && window.App?.idle()) location.reload(); });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) return;
    if (!signing && (!touched || !$('gate').hidden)) return location.reload();
    waiting = true; window.App?.newVersion();
  });
}
// файлы, которыми поделились из приложения банка
entered.then(async () => {
  if (!('caches' in window)) return;
  const c = await caches.open('shared-files'), keys = await c.keys();
  if (!keys.length) return;
  const files = [];
  for (const k of keys) { const r = await c.match(k); files.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-name')))); }
  const wait = setInterval(async () => {
    if (!window.App?.importFiles || !window.App.ready()) return;
    clearInterval(wait); for (const k of keys) await c.delete(k); window.App.importFiles(files);
  }, 200);
});
