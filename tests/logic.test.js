const test = require('node:test'), assert = require('node:assert'), eq = assert.deepStrictEqual, L = require('../app/logic.js');
const accounts = [{ id: 'k', name: 'Kaspi Gold', open: 10000000 }, { id: 'h', name: 'Halyk', open: 0 }, { id: 'n', name: 'Наличные', open: 500 }];
const p = (s, o) => L.parsePhrase(s, { accounts, today: '2026-01-01', defaultAcc: 'k', ...o }).map(r => [r.t, r.a / 100, r.acc, r.cat, r.note, r.d.slice(5)].join('|'));
const cases = {
  'такси 1500, обед 3200': ['out|1500|k|ride|такси|01-01', 'out|3200|k|cafe|обед|01-01'],
  'халык такси 1500 и обед 3200': ['out|1500|h|ride|такси|01-01', 'out|3200|h|cafe|обед|01-01'],
  'такси 1500, обед 3200 халык': ['out|1500|k|ride|такси|01-01', 'out|3200|h|cafe|обед|01-01'],
  'Такси 1500. Обед 3200.': ['out|1500|k|ride|Такси|01-01', 'out|3200|k|cafe|Обед|01-01'],
  'продукты 12 500 с каспи': ['out|12500|k|food|продукты|01-01'],
  '2 кофе 1400': ['out|1400|k|cafe|2 кофе|01-01'],
  '1500 такси 3200 обед': ['out|1500|k|ride|такси|01-01', 'out|3200|k|cafe|обед|01-01'],
  'бензин 15к': ['out|15000|k|car|бензин|01-01'],
  'хлеб 250,50': ['out|250.5|k|food|хлеб|01-01'],
  'автобус 120тг': ['out|120|k|ride|автобус|01-01'],
  'вчера аптека 4 тыс. наличные': ['out|4000|n|health|аптека|12-31'],
  'зарплата 450 000 на Halyk': ['in|450000|h|salary|зарплата|01-01'],
  '+5000 от мамы': ['in|5000|k|otherin|от мамы|01-01'],
  'такси полторы тысячи обед три тысячи двести': ['out|1500|k|ride|такси|01-01', 'out|3200|k|cafe|обед|01-01'],
  'ужин 3 тысячи 200': ['out|3200|k|cafe|ужин|01-01'],
  'перевёл с каспи на халык 20000': ['tr|20000|k|||01-01'],
  'что-то 700': ['out|700|k|other|что-то|01-01'],
  'привет': [],
};
for (const [s, want] of Object.entries(cases)) test('фраза: ' + s, () => eq(p(s), want));
test('перевод: куда', () => eq(L.parsePhrase('перевод каспи халык 5000', { accounts, today: '2026-01-01' })[0].to, 'h'));
test('категория берётся из прошлых записей', () => eq(p('рахмет 900', { history: { рахмет: 'cafe' } }), ['out|900|k|cafe|рахмет|01-01']));
test('суммы', () => {
  eq(['1500', '12 500,5', '1,500', '0.29', '-300', 'абв', ''].map(L.parseAmount), [150000, 1250050, 150000, 29, -30000, null, null]);
  eq([L.money(1250050), L.money(-100), L.money(0)], ['12\u00a0500,50\u00a0₸', '−1\u00a0₸', '0\u00a0₸']);
});
const ops = [
  { t: 'out', a: 150000, acc: 'k', cat: 'ride', d: '2026-01-31' }, { t: 'in', a: 1000000, acc: 'h', cat: 'salary', d: '2026-01-05' },
  { t: 'tr', a: 200000, acc: 'k', to: 'n', d: '2026-01-06' }, { t: 'out', a: 30, acc: 'k', cat: 'food', d: '2026-02-01' }];
test('балансы трёх счетов', () => eq(L.balances(accounts, ops), { k: 9649970, h: 1000000, n: 200500 }));
test('перевод не расход и не доход', () => { const t = L.totals(ops, '2026-01'); eq([t.out, t.in, t.cat], [150000, 1000000, { ride: 150000 }]); eq(L.totals(ops, '2026-01', 23).out, 0); });
test('месяцы и дни', () => eq([L.shiftMonth('2026-01', -1), L.shiftDay('2026-03-01', -1), L.monthDays('2028-02')], ['2025-12', '2026-02-28', 29]));
test('csv', () => eq(L.csv([['=1', 'a;b', '-5,5']]), "\ufeff'=1;\"a;b\";-5,5"));
test('сумма при вводе', () => {
  const N = s => s.replace(/ /g, '\u00a0'), T = (...a) => { const r = L.typeAmount(...a); return [r.v, r.at]; };
  eq(['1000', '100000', '1234567,891', '12.', '007', 'абв', ''].map(s => L.typeAmount(s).v), [N('1 000'), N('100 000'), N('1 234 567,89'), '12,', '7', '', '']);
  eq(T('-5000', 5, true), [N('-5 000'), 6]); eq(T('-5000').at(0), N('5 000'));
  eq(T(N('91 000'), 1), [N('91 000'), 1]); eq(T(N('10000 000'), 3), [N('10 000 000'), 4]);
  for (const s of ['1000', '1234567,5', '10000,05']) eq(L.parseAmount(L.typeAmount(s).v), L.parseAmount(s));
});

test('обязательные платежи', () => {
  const P = (id, x) => ({ id, name: id, a: 5000000, day: 5, acc: 'k', cat: 'loan', from: '2026-01', end: null, marks: {}, no: {}, ...x });
  const O = (id, d, x) => ({ id, d, t: 'out', a: 5000000, acc: 'k', cat: 'other', note: '', ...x });
  const st = (p, o, m = '2026-03') => L.payMonth([].concat(p), o, m).map(s => s.op?.id || s.paid);
  eq(st(P('Ипотека'), [O('o1', '2026-03-04')]), ['o1']);
  eq(st(P('Ипотека'), [O('o1', '2026-03-04', { cat: 'food' })]), [false]); // такая же сумма в магазине
  eq(st(P('Ипотека'), [O('o1', '2026-03-04', { acc: 'h' })]), [false]);
  eq(st(P('Ипотека'), [O('o1', '2026-03-04')], '2026-04'), [false]); // одна оплата закрывает один месяц
  eq(st(P('Кредит', { day: 1 }), [O('o1', '2026-02-27')]), ['o1']); // заплатили заранее, в прошлом месяце
  eq(st(P('Netflix', { a: 500000, cat: 'net' }), [O('o1', '2026-03-05', { a: 520000, acc: 'h', cat: 'net', note: 'NETFLIX.COM' })]), ['o1']);
  eq(st([P('А1'), P('Б1')], [O('o1', '2026-03-05')]), ['o1', false]); // одна операция не закрывает два платежа
  eq(st(P('Ипотека', { no: { o1: 1 } }), [O('o1', '2026-03-04')]), [false]);
  eq(st(P('Ипотека', { marks: { '2026-03': 1 } }), []), [true]);
  eq(st(P('x'), [O('o1', '2026-03-25', { a: 100, pay: 'x|2026-03' })]), ['o1']);
  eq([st(P('x', { end: '2026-02' }), []), st(P('x', { from: '2026-04' }), [])], [[], []]);
  eq([L.payDate({ day: 31 }, '2026-02'), L.payLeft({ from: '2026-01', end: '2027-02' }, '2026-12'), L.payLeft({ from: '2026-01', end: '2026-02' }, '2026-03')], ['2026-02-28', 3, 0]);
});

test('поиск', () => {
  const O = { a: 1250000, note: 'MAGNUM CASH&CARRY', src: 'Покупка MAGNUM' }, f = q => L.finder(q)(O, () => O.note + ' ' + O.src + ' Продукты Kaspi Gold');
  eq(['магнум', 'продукты magnum', '12500', '12 500', 'магнум 12 500 тг', 'от 10 000', 'от 10 000 до 12 000', 'магнум 900', 'small', ''].map(f), [true, true, true, true, true, true, false, false, false, true]);
  eq(L.finder('яндекс')({ a: 1 }, () => 'YANDEX.GO'), true);
});

test('доход из любой своей категории входит в итог, возврат нет', () => {
  const o = (id, cat, a) => ({ id, t: 'in', a, acc: 'a', cat, d: '2026-01-05', note: '' });
  const t = L.totals([o('1', 'mine', 100), o('2', 'salary', 500), o('3', 'refund', 40)], '2026-01');
  eq([t.in, t.inc, t.out], [600, { mine: 100, salary: 500 }, -40]);
});

test('поиск понимает сумму из выписки, падежи и даты', () => {
  const o = { a: 45000000, d: '2026-03-17' }, hit = q => L.finder(L.norm(q))(o, () => 'через банкомат Пополнение перевод Наличные Freedom');
  for (const q of ['450,000.00', '+450,000.00 ₸', '+450 000', '450000', '450.000', 'пополнение в банкомате', 'банкоматы', '17.03.2026', '17.03', '4', '45', '450', '4500', '45000', '450 0', '450 00', '17 марта', 'март банкомат', 'наличными']) eq([q, hit(q)], [q, true]);
  for (const q of ['4501', '70000', '18 марта', '17.04', 'ноябрь', '450,001.00', 'терминал']) eq([q, hit(q)], [q, false]);
});
test('сверка: чем объяснить разницу', () => {
  const o = (id, t, a, acc, x = {}) => ({ id, t, a: a * 100, acc, to: null, d: '2026-12-10', ...x }), why = (diff, ops, ...r) => L.explain('k', diff * 100, ops, ...r).map(x => [x.why, x.o ? x.o.id : x.s.p.id]);
  assert.deepStrictEqual(why(0, [o('a', 'out', 5, 'k')]), []);
  assert.deepStrictEqual(why(500, [o('a', 'out', 500, 'k'), o('b', 'out', 700, 'k')]), [['extra', 'a']]);
  assert.deepStrictEqual(why(500, [o('a', 'out', 500, 'k', { refs: { k: 'a' } })]), []); // операция из выписки точно была
  assert.deepStrictEqual(why(500, [o('a', 'out', 500, 'k'), o('b', 'out', 500, 'k', { d: '2026-12-11', refs: { k: 'b' } })]), [['twice', 'a']]);
  assert.deepStrictEqual(why(-1000, [o('a', 'in', 500, 'k')]), [['sign', 'a']]);
  assert.deepStrictEqual(why(300, [o('a', 'out', 300, 'h', { refs: { h: 'a' }, k: 'cash' }), o('b', 'out', 300, 'h', { refs: { h: 'b' }, k: 'buy' })]), [['move', 'a']]);
  assert.deepStrictEqual(why(300, [o('a', 'out', 300, 'h', { refs: { h: 'a' }, k: 'cash' })], [], '', '2026-12-10'), []); // остаток вписан позже этой операции
  assert.deepStrictEqual(why(-500, [o('f', 'tr', 500, L.FIX, { to: 'k' })]), [['fix', 'f']]);
  assert.deepStrictEqual(why(-90, [], [{ paid: false, p: { id: 'p', acc: 'k', a: 9000 } }, { paid: true, p: { id: 'q', acc: 'k', a: 9000 } }]), [['pay', 'p']]);
  assert.deepStrictEqual(why(500, [o('a', 'out', 500, 'k')], [], '2026-12-11'), []);
});
test('поправка меняет остаток, но не доходы и расходы', () => {
  const ops = [{ id: 'f', t: 'tr', a: 500, acc: 'k', to: L.FIX, cat: null, d: '2026-12-10' }], t = L.totals(ops, '2026-12');
  assert.deepStrictEqual([L.balances([{ id: 'k', open: 2000 }], ops).k, t.in, t.out], [1500, 0, 0]);
});
test('резервная копия: проверка файла и разница', () => {
  const op = (a, d) => ({ t: 'out', a, d, acc: 'k' }), data = months => ({ accounts: { k: { name: 'Карта', open: 1 } }, cats: {}, pays: {}, members: { u: { name: 'А' } }, months }), file = d => ({ app: 'family-wallet', v: 1, n: L.copyOps(d).length, data: d });
  const want = data({ '2026-11': { a: op(100, '2026-11-05') }, '2026-12': { b: op(200, '2026-12-05') } });
  assert.strictEqual(L.copyBad(file(want)), null);
  for (const x of [null, [], {}, { app: 'x', data: {} }, { ...file(want), v: 2 }, { ...file(want), n: 5 }, file(data({ '2026-11': { a: op(-1, '2026-11-05') } })), file(data({ '2026-11': { 'a/b': op(1, '2026-11-05') } })), file({ ...want, accounts: {} })]) assert.strictEqual(typeof L.copyBad(x), 'string');
  assert.deepStrictEqual(L.copyDiff({ ...want, accounts: { k: { open: 1, name: 'Карта' } } }, want).items, []); // порядок полей не важен
  const now = data({ '2026-12': { a: op(100, '2026-12-05'), c: op(300, '2026-12-06') } }), { items, n } = L.copyDiff(now, want);
  assert.deepStrictEqual(n, { back: 1, gone: 1, changed: 1, other: 0 }); // a перенесли в другой месяц, b удалили, c добавили после копии
  assert.deepStrictEqual(items.map(x => x.slice(0, 2).join(' ')), ['set months/2026-11', 'set months/2026-11/ops/a', 'set months/2026-12/ops/b', 'delete months/2026-12/ops/a', 'delete months/2026-12/ops/c']);
});
