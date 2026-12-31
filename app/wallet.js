'use strict';
// Кошелёк, его участники и приглашения.
{
const A = window.App, { $, esc, S, forms, submit, act, openSheet, foot, toast, schedule } = A;
let w = null, admin = false, can = false, code = '';
const now = () => w?.all.find(x => x.id === w.id) || null;
const own = () => now()?.owner === A.uid;
const who = id => S.mem.get(id)?.name || 'Без имени';
const oops = e => e?.code === 'unavailable' ? 'Нет связи. Проверьте интернет и попробуйте ещё раз.' : 'Не получилось. Попробуйте ещё раз.';
const run = async (f, b) => { if (b) b.disabled = true; try { return await f(); } catch (e) { toast(oops(e)); } finally { if (b) b.disabled = false; } };
const pretty = c => c.slice(0, 5) + '-' + c.slice(5);
const button = (name, id, attrs = '', cls = '') => `<button type="button" data-act="${id}"${attrs}${cls && ` class="${cls}"`}>${name}</button>`;

Object.assign(A, {
  setWallet(x) { w = x; w.watch(() => { schedule(); if ($('people')) $('people').innerHTML = people(); }); },
  walletName: () => now()?.name, manyWallets: () => (w?.all.length || 0) > 1,
  walletView() {
    const x = now();
    return x ? `<section><h2>Кошелёк «${esc(x.name)}»</h2><p class="soft">${x.uids.length > 1 ? 'Участники: ' + x.uids.map(u => esc(who(u))).join(', ') : 'Видите только вы.'}</p><div class="tools" style="margin-top:12px">${button('Участники и приглашения', 'wallet', '', 'main')}</div></section>` : '';
  },
});
const people = () => now().uids.map(u => `<li class="person"><span><b>${esc(who(u))}</b><small>${[u === A.uid && 'это вы', u === now().owner && 'владелец'].filter(Boolean).join(', ') || 'участник'}</small></span>${own() && u !== A.uid ? button('Убрать', 'walletSure', ` data-k="remove" data-id="${esc(u)}"`, 'link bad') : ''}</li>`).join('');
const SURE = {
  remove: id => [`Убрать участника «${who(id)}»?`, 'Он больше не увидит этот кошелёк. Записанные им операции останутся.', 'Убрать', async () => { await w.remove(id); openSheet('wallet'); toast('Участник убран.'); }],
  leave: () => [`Выйти из кошелька «${now().name}»?`, 'Вы перестанете его видеть. Ваши операции останутся у других участников. Вернуться можно по новому приглашению.', 'Выйти', () => w.leave()],
  destroy: () => [`Удалить кошелёк «${now().name}»?`, `Все его счета, операции, категории и платежи удалятся${now().uids.length > 1 ? ' у всех участников' : ''}. Вернуть их можно будет только из файла резервной копии.`, 'Удалить навсегда', () => w.destroy(), true],
  account: () => ['Удалить аккаунт?', 'Удалятся все ваши кошельки со всеми записями, в том числе у приглашённых в них людей. Из чужих кошельков вы выйдете. Google попросит подтвердить вход.', 'Удалить навсегда', () => w.deleteAccount(), true],
};
Object.assign(forms, {
  wallet() {
    const x = now(), all = w.all;
    return `<h2 tabindex="-1" autofocus>Кошелёк</h2>
    ${own() ? `<div><label for="wname">Название</label><input id="wname" name="name" maxlength="40" value="${esc(x.name)}" autocomplete="off" required></div>` : `<p><b>${esc(x.name)}</b></p>`}
    <div><h3>Участники</h3><ul class="list" id="people">${people()}</ul>${own() ? `<div class="tools" style="margin-top:12px">${button('Пригласить в этот кошелёк', 'walletInvite', ' data-k="wallet"', 'main')}</div>` : ''}</div>
    <div><h3>Мои кошельки</h3>${all.length > 1 ? `<div class="chips">${all.map(y => button(esc(y.name), 'walletGo', ` data-id="${esc(y.id)}"${y.id === w.id ? ' aria-pressed="true"' : ''}`)).join('')}</div>` : ''}
    <div class="tools" style="margin-top:12px"><span id="wNew" hidden>${button('Создать ещё кошелёк', 'walletNew')}</span>${button('Ввести код приглашения', 'walletCode')}</div></div>
    <div id="wAdmin" hidden><h3>Новые люди</h3><p class="soft">Человек получит свой отдельный кошелёк. Ваш он не увидит.</p><div class="tools" style="margin-top:12px">${button('Пустить нового человека', 'walletInvite', ' data-k="app"')}</div></div>
    ${own() ? foot() : '<div class="foot one"><button type="button" data-act="close">Закрыть</button></div>'}
    <div class="tools">${own() ? button('Удалить кошелёк', 'walletSure', ' data-k="destroy"', 'link bad') : button('Выйти из кошелька', 'walletSure', ' data-k="leave"', 'link bad')}<span id="wDel" hidden>${button('Удалить аккаунт', 'walletSure', ' data-k="account"', 'link bad')}</span></div>`;
  },
  walletInvite: kind => `<h2>${kind === 'app' ? 'Новый человек' : 'Приглашение в кошелёк'}</h2><p>Отправьте ссылку. Она сработает один раз и действует двое суток.</p>
    <p class="big code">${pretty(code)}</p><p class="soft">Если приложение уже установлено на iPhone, пусть человек введёт в нём этот код.</p>
    <div class="tools">${navigator.share ? button('Отправить', 'walletShare', ` data-k="${kind}"`, 'main') : ''}${button('Скопировать', 'walletCopy', ` data-k="${kind}"`, navigator.share ? '' : 'main')}</div>
    <div class="foot one"><button type="button" data-act="close">Готово</button></div>`,
  walletNew: () => `<h2>Новый кошелёк</h2><div><label for="wname">Название</label><input id="wname" name="name" maxlength="40" placeholder="Личный" autocomplete="off" required autofocus></div>${foot(null, 'Создать')}`,
  walletCode: () => `<h2>Код приглашения</h2><div><label for="wcode">Код или ссылка из сообщения</label><input id="wcode" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required autofocus></div>${foot(null, 'Продолжить')}`,
  walletSure(k, v) {
    const [title, text, yes, , hard] = SURE[k](v.who);
    return `<h2>${esc(title)}</h2><p>${esc(text)}</p>${hard ? '<div><label for="sureWord">Чтобы подтвердить, напишите слово «удалить»</label><input id="sureWord" name="word" autocomplete="off"></div>' : ''}${foot(null, yes)}`;
  },
});
let sure = null;
Object.assign(submit, {
  async wallet(f) { const n = String(f.get('name')).trim(); if (!n) return 'Введите название.'; if (n !== now().name) try { await w.rename(n); } catch (e) { return oops(e); } },
  async walletNew(f) { const n = String(f.get('name')).trim(); if (!n) return 'Введите название.'; try { await w.create(n, S.mem.get(A.uid)?.name || ''); } catch (e) { return oops(e); } },
  async walletCode(f) { const c = String(f.get('code')).trim(); if (!c) return 'Введите код.'; if (!navigator.onLine) return oops({ code: 'unavailable' }); w.enter(c); },
  async walletSure(f) {
    if (SURE[sure.k](sure.who)[4] && String(f.get('word')).trim().toLowerCase() !== 'удалить') return 'Напишите слово «удалить».';
    try { await SURE[sure.k](sure.who)[3](); } catch (e) { return oops(e); }
    return () => {};
  },
});
const message = kind => (kind === 'app' ? 'Приглашаю вести учёт денег в приложении «Кошелёк». Откройте ссылку и войдите через Google' : `Приглашаю в наш кошелёк «${now().name}». Откройте ссылку и войдите через Google`) + `:\n${w.link(code)}\n\nКод: ${pretty(code)}`;
Object.assign(act, {
  async wallet() {
    if (!now()) return;
    openSheet('wallet');
    const show = () => { if (!$('wAdmin')) return; $('wAdmin').hidden = !admin; $('wNew').hidden = !(can && w.room); $('wDel').hidden = admin; };
    try { [admin, can] = await Promise.all([w.admin(), w.can()]); show(); } catch { /* без связи этих действий нет */ }
  },
  walletGo: b => { if (b.dataset.id !== w.id) w.go(b.dataset.id); },
  walletNew: () => openSheet('walletNew'),
  walletCode: () => openSheet('walletCode'),
  walletInvite: b => run(async () => { code = await w.invite(b.dataset.k, S.mem.get(A.uid)?.name || ''); openSheet('walletInvite', b.dataset.k); }, b),
  walletShare: b => navigator.share({ text: message(b.dataset.k) }).catch(e => { if (e.name !== 'AbortError') act.walletCopy(b); }),
  walletCopy: b => navigator.clipboard.writeText(message(b.dataset.k)).then(() => toast('Приглашение скопировано.'), () => toast('Не скопировалось. Перепишите код с экрана.')),
  walletSure: b => { sure = { k: b.dataset.k, who: b.dataset.id }; openSheet('walletSure', sure.k, { who: sure.who }); },
});
}
