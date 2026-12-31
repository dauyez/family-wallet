// Кошельки: какой открыть, приглашения, участники и экономное чтение месяцев.
import { arrayRemove, arrayUnion, collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

const denied = e => { if (e?.code !== 'permission-denied' && e?.code !== 'not-found') throw e; return null; };
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // без похожих друг на друга знаков
export const mine = (fire, uid) => query(collection(fire, 'wallets'), where('uids', 'array-contains', uid));
export const wallets = async (fire, uid) => (await getDocsFromServer(mine(fire, uid))).docs.sort((a, b) => a.data().c - b.data().c);
export const LIVES = 48 * 3600e3;

export const isAdmin = fire => getDocFromServer(doc(fire, 'admin', 'me')).then(() => true, denied);
export const allowed = async (fire, uid) => await isAdmin(fire) || !!(await getDocFromServer(doc(fire, 'people', uid)).catch(denied))?.exists();
// Ответ: { id } открыть кошелёк; { can } кошелька нет, can: можно ли завести свой.
export async function find(fire, uid) {
  let l = await wallets(fire, uid);
  if (!l.length && await updateDoc(doc(fire, 'wallets', 'first'), { uids: arrayUnion(uid) }).then(() => true, denied)) l = await wallets(fire, uid); // вход второго человека по правилам версии 2.0
  return l.length ? { id: l[0].id } : { can: await allowed(fire, uid) };
}

export const tidy = s => { s = String(s); return (/[?&]i=([^&\s]+)/.exec(s)?.[1] || s).toUpperCase().replace(/[^0-9A-Z]/g, ''); };
export async function invite(fire, uid, { kind, w = null, wname = '', name }) {
  const code = Array.from(crypto.getRandomValues(new Uint32Array(10)), n => LETTERS[n % LETTERS.length]).join('');
  await setDoc(doc(fire, 'invites', code), { kind, w, wname, name, by: uid, until: Date.now() + LIVES, used: null });
  return code;
}
export async function look(fire, code) {
  if (!/^[0-9A-Z]{10}$/.test(code)) return null;
  const d = await getDocFromServer(doc(fire, 'invites', code)).catch(denied);
  return d?.exists() ? { code, ...d.data() } : null;
}
const fresh = (uid, name) => ({ name, owner: uid, uids: [uid], state: 'ready', c: Date.now() });
// Код гасится той же записью, что даёт доступ, поэтому сработает один раз.
export async function accept(fire, uid, inv, name) {
  const b = writeBatch(fire), id = inv.kind === 'app' ? uid : inv.w;
  b.update(doc(fire, 'invites', inv.code), { used: uid });
  if (inv.kind === 'app') { b.set(doc(fire, 'people', uid), { via: inv.code, name, c: Date.now() }); b.set(doc(fire, 'wallets', id), fresh(uid, 'Мой кошелёк')); }
  else b.update(doc(fire, 'wallets', id), { uids: arrayUnion(uid), via: inv.code });
  await b.commit();
  if (name) await setDoc(doc(fire, `wallets/${id}/members/${uid}`), { name }).catch(() => {}); // имя можно задать и позже
  return id;
}
export const slots = uid => [uid, uid + '_2', uid + '_3'];
export async function create(fire, uid, id, title, name) {
  await setDoc(doc(fire, 'wallets', id), fresh(uid, title));
  if (name) await setDoc(doc(fire, `wallets/${id}/members/${uid}`), { name }).catch(() => {});
  return id;
}
export const rename = (fire, id, name) => updateDoc(doc(fire, 'wallets', id), { name });
export const drop = (fire, id, who) => updateDoc(doc(fire, 'wallets', id), { uids: arrayRemove(who) });
// Сначала записи, последним сам кошелёк: без него к записям уже нет доступа.
export async function destroy(fire, id) {
  const refs = [], take = async p => { const s = await getDocsFromServer(collection(fire, `wallets/${id}/${p}`)); refs.push(...s.docs.map(d => d.ref)); return s.docs.map(d => d.id); };
  const lists = await Promise.all(['months', 'accounts', 'cats', 'pays', 'members'].map(take));
  await Promise.all(lists[0].map(m => take(`months/${m}/ops`)));
  refs.reverse(); // операции раньше месяцев: если связь оборвётся, повторное удаление их найдёт
  for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(fire); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); }
  await deleteDoc(doc(fire, 'wallets', id));
  try { localStorage.removeItem('revs:' + id); } catch { /* память браузера недоступна */ }
}
export const forget = (fire, uid) => deleteDoc(doc(fire, 'people', uid));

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
