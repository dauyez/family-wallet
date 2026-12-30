// Кошельки: какой открыть, перенос прежних общих данных в отдельный кошелёк и экономное чтение месяцев.
import { arrayUnion, collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

export const FIRST = 'first'; // сюда переезжают данные, которые лежали без кошелька
const LISTS = ['accounts', 'cats', 'pays', 'members'];
const denied = e => { if (e?.code !== 'permission-denied' && e?.code !== 'not-found') throw e; return null; };
const text = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);

// Ответ: { id } открыть кошелёк; { old } работать с прежними данными; { move } предложить перенос; { wait } перенос идёт на другом телефоне.
export async function find(fire, uid) {
  const mine = async () => (await getDocsFromServer(query(collection(fire, 'wallets'), where('uids', 'array-contains', uid)))).docs;
  let list = await mine();
  if (!list.length && await updateDoc(doc(fire, 'wallets', FIRST), { uids: arrayUnion(uid) }).then(() => true, denied)) list = await mine();
  if (list.length) {
    const ok = list.find(d => d.data().state === 'ready');
    return ok ? { id: ok.id } : list.some(d => d.data().owner === uid) ? { move: true, begun: true } : { wait: true };
  }
  // прежние правила открывают любой адрес, новые этот закрывают: так узнаём, что правила ещё не обновлены
  if (await getDocFromServer(doc(fire, 'locked', 'x')).catch(denied)) return { old: true };
  return await getDocFromServer(doc(fire, 'admin', 'me')).catch(denied) ? { move: true } : { old: true };
}

export async function readAll(fire, root = '') {
  const all = new Map(), take = async p => { const s = await getDocsFromServer(collection(fire, root + p)); s.docs.forEach(d => all.set(`${p}/${d.id}`, d.data())); return s.docs.map(d => d.id); };
  const lists = await Promise.all([...LISTS, 'months'].map(take));
  await Promise.all(lists[4].map(m => take(`months/${m}/ops`)));
  return all;
}
// Тот же вид, что у файла из раздела «Резервная копия».
export function pack(all, uid) {
  const data = { accounts: {}, cats: {}, pays: {}, members: {}, months: {} };
  for (const [p, x] of all) {
    const [k, id, , op] = p.split('/');
    if (k !== 'months') data[k][id] = x;
    else if (/^\d{4}-\d\d$/.test(id)) {
      data.months[id] ??= {};
      if (op && ['out', 'in', 'tr'].includes(x.t) && Number.isSafeInteger(x.a) && x.a > 0 && String(x.d).slice(0, 7) === id) data.months[id][op] = x;
    }
  }
  return { app: 'family-wallet', v: 1, at: new Date().toISOString(), by: data.members[uid]?.name || '', n: Object.values(data.months).flatMap(Object.keys).length, data, choices: {} };
}
const plain = (p, x) => { if (!/^months\/[^/]+$/.test(p)) return text(x); const { rev, ...y } = x; return text(y); };

// Запись кошелька закрывает прежние данные для изменений, поэтому между чтением и сверкой ничего не поменяется.
export async function move(fire, uid, { begun, save, step }) {
  const w = doc(fire, 'wallets', FIRST), root = `wallets/${FIRST}/`;
  if (!begun) await setDoc(w, { name: 'Общий кошелёк', owner: uid, uids: [uid], state: 'copy', c: Date.now() });
  step('Читаю данные');
  const was = await readAll(fire), has = await readAll(fire, root);
  await save(pack(was, uid));
  const items = [], rev = stamp();
  for (const [p, x] of was) if (!has.has(p) || plain(p, has.get(p)) !== plain(p, x)) items.push([p, /^months\/[^/]+$/.test(p) ? { ...x, rev } : x]);
  for (const p of has.keys()) if (!was.has(p)) items.push([p, null]);
  for (let i = 0; i < items.length; i += 400) {
    step(`Копирую: ${i} из ${items.length}`);
    const b = writeBatch(fire);
    for (const [p, x] of items.slice(i, i + 400)) x ? b.set(doc(fire, root + p), x) : b.delete(doc(fire, root + p));
    await b.commit();
  }
  step('Сверяю');
  const now = await readAll(fire, root);
  if (now.size !== was.size || [...was].some(([p, x]) => !now.has(p) || plain(p, now.get(p)) !== plain(p, x))) throw new Error('Копия не совпала с данными');
  await updateDoc(w, { state: 'ready' });
  return { id: FIRST, n: [...was.keys()].filter(p => p.includes('/ops/')).length };
}
export const cancel = fire => deleteDoc(doc(fire, 'wallets', FIRST));

// Метка месяца меняется вместе с каждой операцией в нём. Если на телефоне та же метка, месяц берём из памяти телефона и не читаем заново.
export const stamp = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
export const monthOf = p => /^months\/([^/]+)\/ops\//.exec(p)?.[1];
export function marks(id) {
  const key = 'revs:' + id;
  let all = {};
  try { all = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* память браузера недоступна */ }
  return {
    same: (m, rev, n) => !!rev && all[m]?.[0] === rev && all[m][1] === n,
    keep(m, rev, n) { all[m] = [rev, n]; try { localStorage.setItem(key, JSON.stringify(all)); } catch { /* в следующий раз прочитаем месяц заново */ } },
  };
}
