// Даёт экранам приложения вход, общие данные, скачивание и диктовку вне Claude.
// Интерфейс тот же, что у window.claude, поэтому app.js и import.js не меняются.
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDocs, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, setDoc, updateDoc, writeBatch } from 'firebase/firestore';

window.STANDALONE = true;
window.VERSION = document.querySelector('#gate small')?.textContent.replace('Версия ', '');
const $ = id => document.getElementById(id);
const gate = (text, button) => { $('gate').hidden = text === null; $('gateText').textContent = text || ''; $('gateBtn').hidden = !button; $('gateBtn').textContent = button || ''; };
const CODES = { 'permission-denied': 'invalid_argument', 'invalid-argument': 'invalid_argument', 'resource-exhausted': 'resource_exhausted', unavailable: 'unavailable' };
const fail = e => ({ code: CODES[e?.code] || 'upstream', message: String(e?.message || e) });
// код и ответ сервера показываем на экране: иначе причину с телефона не узнать
const reason = e => [e?.code, e?.customData?._tokenResponse?.error?.message || (e?.code ? '' : e?.message)].filter(Boolean).join(' ').slice(0, 200) || 'неизвестен';
const cfg = window.CONFIG;
let user = null, signing = false, enter;
const entered = new Promise(r => { enter = r; });

let auth, fire;
if (!cfg) gate('Приложение ещё не подключено к хранилищу.');
else {
  const app = initializeApp(cfg.firebase);
  auth = getAuth(app); auth.languageCode = 'ru';
  fire = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (cfg.emulator) { // только для проверок на компьютере разработчика
    connectAuthEmulator(auth, cfg.emulator.auth, { disableWarnings: true });
    connectFirestoreEmulator(fire, ...cfg.emulator.firestore);
    window.testLogin = email => signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })));
  }
  onAuthStateChanged(auth, u => {
    if (user && u?.uid !== user.uid) return location.reload();
    user = u;
    if (!u) return gate('Войдите, чтобы открыть общие счета.', 'Войти через Google');
    gate(null); enter();
  });
  $('gateBtn').onclick = async () => {
    if (user) return leave();
    signing = true; // пока открыто окно Google, страницу не перезагружаем
    try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return signInWithRedirect(auth, new GoogleAuthProvider());
      if (!/popup-closed|cancelled-popup/.test(e.code)) gate(navigator.onLine ? `Не получилось войти. Попробуйте ещё раз. Код ошибки: ${reason(e)}` : 'Нет интернета. Он нужен только для первого входа.', 'Войти через Google');
    } finally { signing = false; }
  };
}
const leave = async () => { await signOut(auth); location.reload(); };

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
function listen(ref, next, error) {
  let last = null, settled = false;
  // если сервер не отвечает, через несколько секунд работаем с тем, что сохранено на телефоне
  const timer = setTimeout(() => { settled = true; if (last) next(wrap(last, false)); }, navigator.onLine ? 6000 : 300);
  return onSnapshot(ref, { includeMetadataChanges: true }, s => {
    const same = last && settled && !s.docChanges().length;
    last = s;
    if (!s.metadata.fromCache) { clearTimeout(timer); if (same) return; settled = true; }
    next(wrap(s, s.metadata.fromCache && !settled));
  }, e => {
    clearTimeout(timer);
    if (e.code === 'permission-denied') gate(`Аккаунту ${user?.email || ''} доступ не открыт.`, 'Выбрать другой аккаунт');
    error?.(fail(e));
  });
}
const docRef = d => ({ id: d.id, path: d.path, set: x => write(setDoc(d, x)), update: x => write(updateDoc(d, x)), delete: () => write(deleteDoc(d)) });
const db = {
  // Много записей сразу. Сначала весь список кладём в память телефона: если приложение закроют на середине, при следующем открытии он запишется целиком.
  async bulk(items, step) {
    const box = 'caches' in window ? await caches.open('jobs').catch(() => null) : null;
    await box?.put('./job', new Response(JSON.stringify(items))).catch(() => {});
    const all = [], clear = () => box?.delete('./job').catch(() => {});
    for (let i = 0; i < items.length; i += 400) {
      const b = writeBatch(fire), part = items.slice(i, i + 400);
      for (const [how, path, x] of part) how === 'set' ? b.set(doc(fire, path), x) : how === 'update' ? b.update(doc(fire, path), x) : b.delete(doc(fire, path));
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
  doc: p => docRef(doc(fire, p)),
  collection(p) {
    const c = collection(fire, p);
    return { path: p, doc: id => docRef(id ? doc(c, id) : doc(c)), onSnapshot: (n, e) => listen(c, n, e), get: () => getDocs(c).then(s => wrap(s, false), e => Promise.reject(fail(e))) };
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
