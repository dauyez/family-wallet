// Даёт экранам приложения вход, общие данные, скачивание и диктовку вне Claude.
// Интерфейс тот же, что у window.claude, поэтому app.js и import.js не меняются.
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, deleteUser, GoogleAuthProvider, onAuthStateChanged, reauthenticateWithPopup, signInWithCredential, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import { CACHE_SIZE_UNLIMITED, collection, connectFirestoreEmulator, deleteDoc, doc, getDocs, getDocsFromCache, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import * as W from './wallet.js';

window.STANDALONE = true;
window.VERSION = document.querySelector('#gate small')?.textContent.replace('Версия ', '');
// Закрытие окна возвращает историю на шаг назад и может отменить обновление страницы, поэтому повторяем, пока оно не случится.
const reload = () => { location.reload(); setInterval(() => location.reload(), 3000); };
const $ = id => document.getElementById(id);
const gate = (text, button, more) => { $('gateCode').hidden = true; $('gateMore').hidden = !more; $('gateMore').textContent = more || ''; $('gate').hidden = text === null; $('gateText').textContent = text || ''; $('gateBtn').hidden = !button; $('gateBtn').textContent = button || ''; };
const CODES = { 'permission-denied': 'invalid_argument', 'invalid-argument': 'invalid_argument', 'resource-exhausted': 'resource_exhausted', unavailable: 'unavailable' };
const fail = e => ({ code: CODES[e?.code] || 'upstream', message: String(e?.message || e) });
// код и ответ сервера показываем на экране: иначе причину с телефона не узнать
const reason = e => [e?.code, e?.customData?._tokenResponse?.error?.message || (e?.code ? '' : e?.message)].filter(Boolean).join(' ').slice(0, 200) || 'неизвестен';
const cfg = window.CONFIG;
let user = null, signing = false, enter, press = null, root = '', revs = null; // press: что делает кнопка на экране входа; root: где лежит открытый кошелёк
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
    if (user && u?.uid !== user.uid) return reload();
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
const HONEST = 'Записи хранятся в Firebase. Владелец приложения технически может их открыть.';
const myName = () => (user.displayName || '').trim().split(/\s+/)[0].slice(0, 30);
{ // код из ссылки-приглашения запоминаем: он нужен уже после входа
  const i = new URLSearchParams(location.search).get('i');
  if (i) { local.set('invite', W.tidy(i)); history.replaceState(null, '', location.pathname); }
}
let parting = false; // человек сам выходит из кошелька или удаляет его: страницу обновим, когда всё закончится
const part = async f => { parting = true; try { return await f(); } catch (e) { parting = false; throw e; } };
let id = null, list = new Map(), seen = () => {};
function openWallet(x) {
  id = x; root = `wallets/${id}/`; revs = W.marks(id); press = null; window.WALLET = id;
  local.set(place(), id); gate(null); enter();
  onSnapshot(W.mine(fire, user.uid), { includeMetadataChanges: true }, s => { // ответ «ничего не изменилось» тоже важен: он подтверждает, что кошелька больше нет
    list = new Map(s.docs.map(d => [d.id, d.data()]));
    if (!s.metadata.fromCache && !list.has(id)) return again();
    seen();
  }, () => {});
}
// Кошелёк закрыли или удалили: открываем другой. Если это повторяется сразу, останавливаемся.
function again() {
  if (parting) return;
  local.set(place(), '');
  const last = +sessionStorage.getItem('again') || 0;
  if (Date.now() - last < 15000) return ask('Кошелёк не открывается. Попробуйте позже.', 'Повторить', () => reload(), 'Выбрать другой аккаунт', leave);
  sessionStorage.setItem('again', Date.now()); reload();
}
const ask = (text, button, go, more, back) => { press = go; gate(text, button, more); $('gateMore').onclick = back || null; };
const trouble = (e, go) => ask(e?.code === 'unavailable' ? 'Нет связи. Проверьте интернет и попробуйте ещё раз.' : `Не получилось. Код ошибки: ${reason(e)}`, 'Повторить', go, 'Выбрать другой аккаунт', leave);
async function open() {
  if (local.get('invite')) return offer();
  const known = local.get(place());
  if (known && known !== 'old') return openWallet(known);
  gate('Открываю кошелёк');
  let r;
  try { r = await soon(W.find(fire, user.uid)); } catch (e) { return trouble(e, open); }
  if (r.id) return openWallet(r.id);
  if (r.can) return ask(`У вас ещё нет кошелька. ${HONEST}`, 'Создать свой кошелёк', async () => {
    press = null; gate('Создаю');
    try { openWallet(await soon(W.create(fire, user.uid, user.uid, 'Мой кошелёк', myName()))); } catch (e) { trouble(e, open); }
  });
  ask('Чтобы начать, нужно приглашение. Введите код из сообщения.', 'Продолжить', () => {
    const c = W.tidy($('gateCode').value);
    if (!c) return $('gateCode').focus();
    local.set('invite', c); offer();
  }, 'Выбрать другой аккаунт', leave);
  $('gateCode').hidden = false; $('gateCode').value = '';
}
async function offer() {
  const skip = () => { local.set('invite', ''); open(); };
  gate('Проверяю приглашение');
  let v, can, mine;
  try { [v, can, mine] = await soon(Promise.all([W.look(fire, local.get('invite')), W.allowed(fire, user.uid), W.wallets(fire, user.uid)])); } catch (e) { return ask(e?.code === 'unavailable' ? 'Нет связи. Проверьте интернет и попробуйте ещё раз.' : `Не получилось. Код ошибки: ${reason(e)}`, 'Повторить', offer, 'Не сейчас', skip); }
  if (!v) return ask('Приглашение не найдено. Проверьте код или попросите новое.', 'Понятно', skip);
  if (v.by === user.uid) return ask('Это ваше приглашение. Отправьте его другому человеку: оно сработает после его входа.', 'Понятно', skip);
  if (v.kind === 'wallet' && mine.some(d => d.id === v.w)) { local.set(place(), v.w); return skip(); }
  if (v.used || v.until < Date.now()) return ask(v.used ? 'Это приглашение уже использовали. Попросите новое.' : 'Срок приглашения истёк. Попросите новое.', 'Понятно', skip);
  if (v.kind === 'app' && can) return skip();
  ask(v.kind === 'app' ? `${v.name ? v.name + ' приглашает вас' : 'Вас приглашают'} вести свой учёт денег. У вас будет отдельный кошелёк, другие пользователи его не увидят. ${HONEST}`
    : `${v.name ? v.name + ' зовёт вас' : 'Вас зовут'} в кошелёк «${v.wname}». Счета, операции и платежи в нём общие для всех участников. ${HONEST}`,
  v.kind === 'app' ? 'Создать кошелёк' : 'Войти в кошелёк', async () => {
    press = null; gate('Открываю');
    try { const x = await soon(W.accept(fire, user.uid, v, myName())); local.set('invite', ''); openWallet(x); } catch (e) { trouble(e, offer); }
  }, 'Не сейчас', skip);
}
const online = () => { if (!navigator.onLine) throw { code: 'unavailable' }; };
const net = f => async (...a) => { online(); try { return await soon(f(...a)); } catch (e) { throw fail(e); } };
const slow = f => async (...a) => { online(); try { return await f(...a); } catch (e) { throw fail(e); } };
const go = x => { local.set(place(), x); reload(); };
const wallet = {
  get id() { return id; }, get all() { return [...list].map(([k, x]) => ({ id: k, ...x })).sort((a, b) => a.c - b.c); },
  watch(f) { seen = f; f(); },
  admin: net(() => W.isAdmin(fire)), can: net(() => W.allowed(fire, user.uid)),
  invite: net((kind, name) => W.invite(fire, user.uid, kind === 'app' ? { kind, name } : { kind, name, w: id, wname: list.get(id).name })),
  link: c => `${location.origin}${location.pathname}?i=${c}`,
  enter: c => { local.set('invite', W.tidy(c)); reload(); }, go,
  create: net(async (title, name) => go(await W.create(fire, user.uid, W.slots(user.uid).find(x => !list.has(x)), title, name))),
  get room() { return W.slots(user.uid).some(x => !list.has(x)); },
  rename: net(name => W.rename(fire, id, name)), remove: net(who => W.drop(fire, id, who)),
  leave: net(() => part(async () => { await W.drop(fire, id, user.uid); go(''); })),
  destroy: slow(() => part(async () => { await W.destroy(fire, id); go(''); })),
  // Google просит подтвердить вход перед удалением, поэтому окно открываем сразу после нажатия
  deleteAccount: slow(() => part(async () => {
    signing = true;
    try {
      if (!cfg.emulator) await reauthenticateWithPopup(user, new GoogleAuthProvider());
      const key = place(), me = user.uid;
      for (const d of await W.wallets(fire, me)) await (d.data().owner === me ? W.destroy(fire, d.id) : W.drop(fire, d.id, me));
      await W.forget(fire, me); local.set(key, ''); 
      // записей уже нет; если Google не ответил на удаление входа, просто выходим
      const wait = ms => new Promise(r => setTimeout(r, ms));
      await Promise.race([deleteUser(user), wait(6000).then(() => Promise.race([signOut(auth), wait(2000)]))]);
    } finally { signing = false; }
    reload();
  })),
};

const leave = async () => { await signOut(auth); reload(); };

// Без сети запись ложится в очередь на телефоне и уходит сама, поэтому долго её не ждём.
function write(p) {
  let late = false;
  p.catch(e => { if (late) window.App?.toast(window.App.why(fail(e))); });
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
    if (e.code === 'permission-denied') return again();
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
// Операция и метка её месяца пишутся вместе.
const sign = (b, m) => b.set(at('months/' + m), { ym: m, rev: W.stamp() }, { merge: true });
const setMonth = (p, x) => /^months\/[^/]+$/.test(p) ? [{ ...x, rev: W.stamp() }, { merge: true }] : [x];
function docRef(p) {
  const d = at(p), m = W.monthOf(p);
  const one = f => { if (!m) return null; const b = writeBatch(fire); f(b); sign(b, m); return write(b.commit()); };
  return { id: d.id, path: p, set: x => one(b => b.set(d, x)) || write(setDoc(d, ...setMonth(p, x))), update: x => one(b => b.update(d, x)) || write(updateDoc(d, x)), delete: () => one(b => b.delete(d)) || write(deleteDoc(d)) };
}
const db = {
  // Много записей сразу. Сначала весь список кладём в память телефона: если приложение закроют на середине, при следующем открытии он запишется целиком.
  async bulk(items, step) {
    const box = 'caches' in window ? await caches.open('jobs').catch(() => null) : null;
    await box?.put('./job', new Response(JSON.stringify({ root, items }))).catch(() => {});
    const all = [], clear = () => box?.delete('./job').catch(() => {});
    for (let i = 0; i < items.length; i += 400) {
      const b = writeBatch(fire), part = items.slice(i, i + 400);
      for (const [how, path, x] of part) how === 'set' ? b.set(at(path), ...setMonth(path, x)) : how === 'update' ? b.update(at(path), x) : b.delete(at(path));
      for (const m of new Set(part.map(x => W.monthOf(x[1])).filter(Boolean))) sign(b, m);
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
    const x = r ? await r.json() : null;
    return Array.isArray(x) ? x : x?.root === root ? x.items : null; // загрузку другого кошелька закончим, когда его откроют
  },
  doc: docRef,
  collection(p) {
    const c = collection(fire, root + p), m = W.monthOf(p + '/');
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
    return { db, downloads, wallet, dictation: dictation(), user: { id: async () => user.uid, can: async () => true } }[name] ?? null;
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
  document.addEventListener('visibilitychange', () => { if (!document.hidden && waiting && !signing && window.App?.idle()) reload(); });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) return;
    if (!signing && (!touched || !$('gate').hidden)) return reload();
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
