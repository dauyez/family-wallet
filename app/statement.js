// Разбор банковских выписок и поиск дублей. Без сети и без интерфейса.
// На входе строки таблицы: { page, y, h, cells: [{ x, x2, s }] }.
(function (root) {
  const L = root.L || require('./logic.js');
  const DATE = /^(\d{2})[.\/-](\d{2})[.\/-](\d{4}|\d{2})(?!\d)|^(\d{4})-(\d{2})-(\d{2})/;
  const MONEY = /^([+-]?)\s*(\d[\d\s.,]*)\s*(₸|тг\.?|тенге|[A-Z]{3}|\$|€|₽)?$/;
  const CUR = { '$': 'USD', '€': 'EUR', '₽': 'RUB', '₸': 'KZT', 'ТГ': 'KZT', 'ТГ.': 'KZT', 'ТЕНГЕ': 'KZT' };
  const BANK_NAMES = [
    ['Kaspi', /kaspi|caspkzka/i], ['Halyk', /halyk|народн\S* банк|hsbkkzkx/i], ['Freedom', /freedom|фридом|ksnvkzka/i], ['ForteBank', /forte|irtykzka/i],
    ['BCC', /центркредит|centercredit|kcjbkzkx|\bbcc\b/i], ['Jusan', /jusan|alatau|tseskzka/i], ['Home Credit', /home credit|хоум кредит/i],
    ['Евразийский', /евразийск|eurasian/i], ['Bereke', /bereke/i], ['RBK', /\brbk\b/i], ['Отбасы', /отбасы|otbasy/i],
  ];
  const ROLES = [
    ['fee', /комисс|fee|commission/i], ['bal', /остат|баланс|balance|қалдық/i], ['out', /расход|дебет|списан|debit|withdraw|шығыс/i],
    ['in', /приход|кредит|зачисл|поступл|credit|кіріс/i], ['amt', /сумма|amount|сома/i], ['date', /дата|date|күні/i], ['cur', /валюта|currency/i],
    ['desc', /описан|детал|назначен|операци|description|details|получател|контрагент|мәлімет/i],
  ];
  const clean = s => String(s ?? '').replace(/[−–—]/g, '-').replace(/[\s\u00a0\u202f]+/g, ' ').trim();

  function date(s) {
    const m = DATE.exec(s);
    if (!m) return null;
    const [y, mo, d] = m[4] ? [m[4], m[5], m[6]] : [m[3].length === 2 ? '20' + m[3] : m[3], m[2], m[1]];
    const t = new Date(+y, mo - 1, +d);
    return t.getMonth() === mo - 1 && t.getDate() === +d && +y > 1999 && +y < 2100 ? `${y}-${mo}-${d}` : null;
  }
  // «- 5 000,00 ₸» -> { v: -500000, signed, cur, exact }
  function money(s) {
    const m = MONEY.exec(clean(s));
    if (!m) return null;
    let n = m[2].replace(/\s/g, '');
    const dec = /[.,](\d{1,2})$/.exec(n), frac = dec ? dec[1].padEnd(2, '0') : '00';
    n = (dec ? n.slice(0, dec.index) : n).replace(/[.,]/g, '');
    if (!/^\d{1,12}$/.test(n)) return null;
    const c = m[3] && m[3].toUpperCase();
    return { v: (m[1] === '-' ? -1 : 1) * (Number(n) * 100 + Number(frac)), signed: !!m[1], cur: c ? CUR[c] || c : null, exact: !!dec };
  }
  const isMoney = (s, hinted) => { const m = money(s); return m && (hinted || m.exact || m.cur || m.signed) ? m : null; };

  const kz = s => String(s || '').replace(/[Əə]/g, c => c === 'Ə' ? 'Ә' : 'ә'); // Kaspi печатает латинскую «ə»
  function kindOf(text) {
    const t = L.norm(text).replace(/комиссия:?\s*0([.,]0+)?(?!\d)\s*(тг|₸|kzt)?\.?/g, ' ').trim();
    for (const [k, re] of [
      ['buy', /^покупка (?!возврат).+ перевод вклада/], ['interest', /выплата процент|процентов по вкладу/], ['tr', /(прием|выплата|перевод|возврат) вклада/], ['buy', /(оплата|погашен).*кредита/],
      ['cashin', /(пополнение|взнос|внесение) (в|через) \S*\s?(банкомат|терминал)/],
      ['salary', /зарплат|заработн|salary|жалақы|аванс/], ['refund', /возврат|отмена|refund|reversal|қайтар/], ['fee', /комисси|^плата за/],
      ['interest', /вознагражд|кешб|кэшб|cashback|проценты|interest/], ['cashin', /взнос налич|внесение налич|пополнение налич|через терминал|через банкомат|cash.?in/],
      ['cash', /снятие|банкомат|\batm\b|выдача налич|cash withdraw/], ['tr', /^(перевод|пополнение)(?=\s|$)/], ['buy', /покупк|оплат|платеж|purchase|payment|retail|погашен|сатып алу/],
      ['tr', /перевод|перечислен|transfer|p2p|между счет|на карт|с карты|пополнен|поступлен|депозит|deposit|вклад|аудар|толықтыру|top.?up/],
    ]) if (re.test(t)) return k;
    return 'other';
  }
  function noteOf(desc) {
    const who = /ФИО:\s*(.{2,40}?)\.(\.|\s|$)/.exec(desc);
    if (who) return clean(who[1]);
    desc = desc.replace(/^(Покупка .+) Перевод вклада.*$/i, '$1').replace(/(Плательщик|Вкладчик):.*$/i, ' ').replace(/Комиссия: 0 тг\.?|COMTYPE: \w+\.?|Безвозмездный перевод/gi, ' ');
    const s = clean(desc.replace(/\d{2}:\d{2}(:\d{2})?/g, ' ').replace(/[\d*xX•]{4,}\*+\d{2,4}|\*+\d{4}/g, ' ').replace(/\d{7,}/g, ' '));
    const cut = clean(s.replace(/^((покупка|перевод|пополнение|снятие|разное|оплата( услуг)?|операция|purchase|transfer|top-up|others?|withdrawals?|replenishment)[\s:.,-]*)+/i, ''));
    return (cut.replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '') || s).slice(0, 120);
  }

  // БЦК печатает две суммы вплотную и переносит их на следующую строку. Собираем такую выписку в обычную таблицу.
  function bcc(rows) {
    const cell = (r, a, b) => r.cells.filter(c => c.x >= a && c.x < b);
    const isOp = r => r.cells.length > 2 && r.cells[0].x < 40 && r.cells[1].x < 110 && date(r.cells[0].s) && date(r.cells[1].s);
    const txt = r => r.cells.map(c => c.s).join(' '), at = rows.findIndex(isOp);
    if (at < 0 || !rows.slice(0, at).some(r => r.cells.length > 5 && /Комиссия.*Кешб[эе]к/.test(txt(r)))) return rows;
    const top = rows.slice(0, at), out = [], list = [];
    const i = top.findIndex(r => /^Остаток на дату/.test(txt(r)));
    out.push(...top.filter((r, k) => k < i || i < 0).map(txt));
    if (i >= 0) {
      const n = top.slice(i + 1).map(txt).join(' ').replace(/\d{2}\.\d{2}\.\d{4}/g, ' ').match(/-?\d[\d ]*\.\d\d/g) || [];
      if (n.length >= 4) out.push('Входящий остаток: ' + n[0], 'Исходящий остаток: ' + n[3]);
    }
    for (const r of rows.slice(at)) {
      if (isOp(r)) list.push({ d: r.cells[0].s, desc: '', a: '', fee: '' });
      const o = list[list.length - 1];
      if (r.cells.some(c => c.x < 40 && !date(c.s))) { if (/Вице-президент/.test(txt(r))) break; continue; }
      o.desc += ' ' + cell(r, 150, 250).map(c => c.s).join(' ');
      for (const c of cell(r, 250, 370)) {
        const two = /^\d[\d ]*[.,]\d\d(?: [A-Z]{3})? (-?\d.*)$/.exec(c.s);
        if (c.x >= 310 || two) o.a += (two ? two[1] : c.s).replace(/[A-Z]{3}|\s/g, '');
      }
      o.fee += cell(r, 370, 435).map(c => c.s.replace(/[A-Z]{3}|\s/g, '')).join('');
    }
    return grid([...out.map(s => [s]), ['Дата', 'Описание', 'Сумма'], ...list.flatMap(o => [[o.d, clean(o.desc), o.a], ...(parseFloat(o.fee) ? [[o.d, 'Комиссия: ' + clean(o.desc), '-' + o.fee.replace('-', '')]] : [])])]);
  }

  // Выписка ЕНПФ: взносы платит работодатель мимо карт, а доход начисляют переоценкой, поэтому берём только суммы. У каждого раздела сверяем: взносы + доход = итог.
  function pension(lines) {
    if (!lines.slice(0, 60).some(l => /Пенсионные накопления за счет|Условный пенсионный счет|пенсионного счета/i.test(l)) || !lines.some(l => /ЕНПФ/.test(l))) return null;
    const sums = l => (l || '').match(/\d[\d ]*\.\d\d(?!\d)/g)?.map(x => money(x).v) || [], parts = [], nums = [];
    let s = null;
    for (const [i, l] of lines.entries()) {
      const near = () => [sums(lines[i - 1]), sums(l.replace(/\d\d\.\d\d\.\d{4}/g, ' ')), sums(lines[i + 1])].find(x => x.length) || []; // число напечатано между казахской и русской подписью
      if (/^Выписка с (условного|индивидуального) пенсионного счета/i.test(l)) parts.push(s = { emp: /^Выписка с условного/i.test(l), start: null, paid: null, inc: null, sum: null, d: null });
      if (!s) continue;
      const n = /^\D*(\d{18,24})\D/.exec(l + ' ');
      if (n && s.start === null && !s.num) nums.push(s.num = n[1].slice(-4));
      if (/^Сумма .*по состоянию на/i.test(l)) s.start ??= near()[0];
      else if (/^ВСЕГО/.test(l)) { const [a, b] = near(); if (b !== undefined) s.paid = a - b; }
      else if (/^Инвестиционный доход за период/i.test(l)) s.inc = near()[0];
      else if (/^Итого .*по состоянию на/i.test(l)) { s.sum = near()[0]; s.d = date(/\d\d\.\d\d\.\d{4}/.exec(l)?.[0] || ''); }
    }
    const ok = parts.length > 0 && parts.every(p => p.d && [p.start, p.paid, p.inc, p.sum].every(Number.isSafeInteger) && Math.abs(p.start + p.paid + p.inc - p.sum) <= 100);
    const add = (k, ok) => parts.filter(ok).reduce((n, p) => n + p[k], 0), d = parts.map(p => p.d).sort().pop();
    return { ok, d, nums, own: add('sum', p => !p.emp), emp: add('sum', p => p.emp), inc: add('inc', () => true) };
  }

  function parse(rows) {
    rows = rows.map(r => ({ ...r, cells: r.cells.map(c => ({ ...c, s: clean(c.s) })).filter(c => c.s) })).filter(r => r.cells.length);
    if (rows.slice(0, 30).some(r => /KCJBKZKX/.test(r.cells.map(c => c.s).join(' ')))) rows = bcc(rows);
    const line = r => r.cells.map(c => c.s).join(' ');
    const pens = pension(rows.map(line));
    if (pens) return { bank: 'ЕНПФ', num: pens.nums[0] || null, nums: pens.nums, owner: null, deposit: false, from: pens.d, to: pens.d, open: null, close: pens.ok ? pens.own + pens.emp : null, currency: 'KZT', ops: [], check: pens.ok ? 'ok' : 'none', pens };
    const roleOf = s => (ROLES.find(([, re]) => re.test(s)) || [])[0];
    let cols = [];
    const colOf = c => {
      let best = null, score = -Infinity;
      for (const h of cols) {
        const over = Math.min(c.x2, h.x2) - Math.max(c.x, h.x);
        const v = over > 0 ? over : -Math.abs((c.x + c.x2) / 2 - (h.x + h.x2) / 2);
        if (v > score) { score = v; best = h; }
      }
      return best && best.role;
    };
    const ops = [], rest = [];
    let head = [];
    const heads = new Set();
    for (const r of rows) {
      // дата в Excel может прийти числом дней
      const c0 = r.cells[0];
      if (r.grid && cols.length) for (const c of r.cells) if (/^\d{5}(\.\d+)?$/.test(c.s) && colOf(c) === 'date') c.s = L.iso(new Date(1899, 11, 30 + Math.floor(Number(c.s))));
      const di = r.cells.slice(0, 3).findIndex(c => date(c.s)), d = di >= 0 && (di === 0 || /^\d{1,5}$/.test(c0.s) || r.grid) ? date(r.cells[di].s) : null;
      if (!d) {
        const named = r.cells.filter(c => c.s.length < 60 && roleOf(c.s));
        if (named.length >= 2 || (named.length && head.length && !(ops.length && ops[ops.length - 1].r.page === r.page) && head[0].page === r.page && Math.abs(head[0].y - r.y) < 45 && !r.grid)) {
          if (!head.length || r.grid || head[0].page !== r.page || Math.abs(head[0].y - r.y) >= 45) head = [];
          head.push(r); heads.add(r);
          const list = [];
          for (const h of head) for (const c of h.cells) {
            const same = list.find(x => Math.min(x.x2, c.x2) - Math.max(x.x, c.x) > 0);
            if (same) { same.x = Math.min(same.x, c.x); same.x2 = Math.max(same.x2, c.x2); same.role ||= roleOf(c.s); } else list.push({ x: c.x, x2: c.x2, role: roleOf(c.s) });
          }
          cols = list; // роль колонки задаёт верхняя строка заголовка
        }
        rest.push(r);
        continue;
      }
      const got = {}, words = [], texts = [];
      let first = null, stray = null;
      r.cells.forEach((c, i) => {
        if (i < di && /^\d{1,5}$/.test(c.s)) return;
        let s = c.s;
        if (date(s)) { s = clean(s.replace(DATE, '').replace(/^\s*\d{2}:\d{2}(:\d{2})?/, '')); if (!s) return; }
        const role = colOf(c), hinted = ['in', 'out', 'amt', 'fee', 'bal'].includes(role), m = isMoney(s, hinted);
        if (m) { if (hinted && !(role in got)) got[role] = m; else if (role !== 'bal' && role !== 'fee' && !first) first = m; }
        else if (/^(KZT|USD|EUR|RUB|₸)$/.test(s)) stray = CUR[s] || s;
        else if (!/^[\dxX*•]*[*•]+\s?\d{4}$/.test(s)) words.push(s), texts.push({ x: c.x, y: r.y, s }); // номер карты к описанию не относится
      });
      let m = null, viaCols = false;
      if (got.in && got.in.v) { m = { ...got.in, v: Math.abs(got.in.v), signed: true }; viaCols = true; }
      else if (got.out && got.out.v) { m = { ...got.out, v: -Math.abs(got.out.v), signed: true }; viaCols = true; }
      else m = got.amt || first;
      if (!m) { // сумма могла склеиться с текстом
        const t = words.join(' '), x = /(?:^|\s)([+-]\s?\d[\d ]*[.,]\d{2}(?:\s?(?:₸|KZT|тг))?|\d[\d ]*[.,]\d{2}\s?(?:₸|KZT|тг))(?=\s|$)/.exec(t);
        if (x) { m = money(x[1]); words.splice(0, words.length, clean(t.replace(x[1], ' '))); texts.length = 0; texts.push({ x: 0, y: r.y, s: words[0] }); }
      }
      if (!m || !m.v) { rest.push(r); continue; }
      const fee = got.fee && viaCols ? Math.abs(got.fee.v) : 0;
      ops.push({ r, d, a: m.v, signed: m.signed, cur: viaCols ? null : m.cur || stray, fee, bal: got.bal ? got.bal.v : null, texts });
    }
    // перенесённые строки описания относим к ближайшей операции на странице
    // строки, стоящие вплотную, это один блок: если операция в нём одна, весь текст её
    const only = new Map(), opOf = new Map(ops.map(o => [o.r, o]));
    let run = [];
    const flush = () => { const own = run.filter(r => opOf.has(r)); if (own.length === 1) for (const r of run) only.set(r, opOf.get(own[0])); run = []; };
    for (const r of rows) { const p = run[run.length - 1]; if (p && (r.grid || p.page !== r.page || r.y - p.y > 14)) flush(); run.push(r); }
    flush();
    for (const r of rest) {
      if (r.grid || (heads.has(r) && !(r.cells.length === 1 && ops.some(o => o.r.page === r.page && Math.abs(o.r.y - r.y) < (r.h || 8) * 1.3))) || /^(итого|всего|стр\b|страниц|page|ао |доступно на|остаток|входящ|исходящ|краткое|дата )/i.test(line(r))) continue;
      let best = only.get(r) || null, gap = 26;
      if (!best) for (const o of ops) if (o.r.page === r.page && Math.abs(o.r.y - r.y) < gap) { best = o; gap = Math.abs(o.r.y - r.y); }
      if (best) for (const c of r.cells) if (!(money(c.s) && !/^\d{10}\.?$/.test(c.s)) && !(date(c.s) && c.s.length < 11) && !/^\d{2}:\d{2}/.test(c.s)) best.texts.push({ x: c.x, y: r.y, s: c.s });
    }
    // вид операции и подробности бывают в соседних колонках с разными переносами: собираем каждую колонку отдельно
    const freq = {}, two = ops.filter(o => o.texts.filter(t => t.y === o.r.y).length > 1).length > ops.length * 0.3;
    if (two) for (const o of ops) if (!o.r.grid) for (const t of o.texts) freq[Math.round(t.x)] = (freq[Math.round(t.x)] || 0) + 1;
    const left = two ? Number(Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0]) - 6 : -Infinity;
    const words = o => o.r.grid ? o.texts.map(t => t.s) : [...o.texts].sort((a, b) => (a.x >= left) - (b.x >= left) || a.y - b.y || a.x - b.x).map(t => t.s);
    const anyMinus = ops.some(o => o.a < 0), list = [];
    for (const o of ops) {
      const desc = clean(words(o).join(' ')).replace(/-?\s*сумма (заблокирована|в обработке)\.?( банк ожидает подтверждения( от платежной системы)?\.?)?/gi, ' ').trim();
      let kind = kindOf(desc), a = o.a, unsure = false;
      if (!o.signed && !anyMinus) { if (['buy', 'cash', 'fee'].includes(kind)) a = -a; else if (!['salary', 'interest', 'refund', 'cashin'].includes(kind) && !/пополнен|поступл|зачисл/i.test(desc)) unsure = true; }
      if (kind === 'refund' && a < 0) kind = 'tr'; // вернули чужой перевод
      list.push({ d: o.d, a, desc: desc || 'Без описания', kind, unsure, foreign: o.cur && o.cur !== 'KZT' ? o.cur : null });
      if (o.fee) list.push({ d: o.d, a: -o.fee, desc: 'Комиссия: ' + desc, kind: 'fee', unsure: false, foreign: null });
    }
    const lines = rest.map(line), all = lines.join('\n'), top = lines.slice(0, 15).join('\n');
    const ds = list.map(o => o.d).sort();
    const per = /период\D{0,12}(\d{2}[.\/]\d{2}[.\/]\d{2,4})\D{1,8}(\d{2}[.\/]\d{2}[.\/]\d{2,4})/i.exec(all);
    const from = per && date(per[1]) || ds[0] || null, to = per && date(per[2]) || ds[ds.length - 1] || null;
    let open = null, close = null;
    const sumIn = l => /[+-]?\s?\d[\d ]*(?:[.,]\d{3})*[.,]\d{2}(?!\d)|[+-]?\s?\d[\d ]*(?=\s?(?:₸|KZT|тг|тенге))/i.exec(l.replace(/\d{2}[.\/]\d{2}[.\/]\d{2,4}(\s?г\.?)?/g, ' | '));
    for (const [i, l] of lines.entries()) {
      const k = /(входящ\S* (остаток|баланс|сальдо)|(остаток|баланс|сальдо) на начало|opening balance|исходящ\S* (остаток|баланс|сальдо)|(остаток|баланс|сальдо) на конец|closing balance|доступно на|(остаток|баланс|сальдо) на)/i.exec(l);
      if (!k) continue;
      // сумма бывает строкой ниже подписи, если в самой подписи её нет
      const next = lines[i + 1] || '', dm = /\d{2}[.\/]\d{2}[.\/]\d{2,4}/.exec(l), x = sumIn(l) || (/^[+-]?\s?\d[\d .,]*(₸|KZT|тг|тенге)?$/i.test(next) ? sumIn(next) : null);
      if (!x) continue;
      const v = money(x[0]).v, on = dm && date(dm[0]);
      if (/входящ|начало|opening/i.test(k[0])) open ??= v;
      else if (/исходящ|конец|closing/i.test(k[0])) close = v;
      else if (on && on === from && open === null) open = v;
      else close = v;
    }
    // справка по карте с несколькими валютами: «номер счёта, KZT, остаток»
    if (close === null) for (const l of lines.slice(0, 40)) { const k = /^(?:ИИН: \d+ )?KZ[0-9A-Z]{18} KZT (-?\d[\d ,]*\.\d\d) ?₸?$/.exec(l); if (k) { close = money(k[1]).v; break; } }
    // остаток после каждой операции берём, только если вся цепочка сходится
    if (close === null && ops.length && ops.every(o => o.bal !== null && !o.cur?.match(/USD|EUR|RUB/))) {
      const net = o => o.a - o.fee, chain = q => q.every((o, i) => !i || q[i - 1].bal + net(o) === o.bal);
      const q = [ops, [...ops].reverse()].find(q => q[0].d <= q[q.length - 1].d && chain(q));
      if (q) { close = q[q.length - 1].bal; open ??= q[0].bal - net(q[0]); }
    }
    const cur = /валюта( счета| счёта)?\s*:?\s*(USD|EUR|RUB|CNY|GBP|доллар|евро)/i.exec(all) || /account currency\s*:?\s*(USD|EUR|RUB)/i.exec(all);
    const num = /KZ[0-9A-Z]{14}([0-9A-Z]{4})/.exec(all.replace(/(KZ[0-9A-Z]{2}) ?([0-9A-Z]{4}) ?([0-9A-Z]{4}) ?([0-9A-Z]{4}) ?([0-9A-Z]{4})/g, '$1$2$3$4$5')) || /(?:\*{1,}|•+)\s?(\d{4})(?!\d)/.exec(all);
    const bank = (BANK_NAMES.find(([, re]) => re.test(top)) || BANK_NAMES.find(([, re]) => re.test(all)) || [null])[0];
    const sum = list.reduce((s, o) => s + o.a, 0);
    const at = rows.findIndex(r => opOf.has(r)), intro = rows.slice(0, at < 0 ? 40 : Math.min(at, 60)), htext = intro.map(line).join('\n') + '\n' + intro.map(r => r.cells[0].s).join(' ');
    const fio = /([А-ЯЁӘҒҚҢӨҰҮҺІ]\p{L}+) (\p{L}+) \p{L}+(ұлы|улы|қызы|кызы|вич|вна)(?!\p{L})/iu.exec(kz(htext));
    const nums = [...new Set([...(htext.replace(/(KZ\w{2}) (\w{4}) (\w{4}) (\w{4}) (\w{4})/g, '$1$2$3$4$5').match(/KZ[0-9A-Z]{18}/g) || []).map(s => s.slice(-4)), ...[...htext.matchAll(/(?:карты|карточки)\D{0,20}(?:\d{4,6})?\*+\s?(\d{4})(?!\d)/gi)].map(m => m[1]), ...(num ? [num[1]] : [])])];
    return { bank, num: num ? num[1] : null, nums, owner: fio ? { sur: fio[1].toLowerCase(), first: fio[2].toLowerCase() } : null, deposit: /выписка по (депозит|вклад)/i.test(top), from, to, open, close, currency: cur ? 'other' : 'KZT', ops: list,
      check: open !== null && close !== null && !list.some(o => o.unsure || o.foreign) ? (open + sum === close ? 'ok' : 'bad') : 'none' };
  }

  function hash(s) { // два независимых 32-битных прохода: хватает, чтобы ключи не совпадали случайно
    let a = 0x811c9dc5, b = 0x1505;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b, 33) ^ c; b ^= b >>> 15; }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }
  const days = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;
  const NEAR = 3;

  // Списание и приход на ту же сумму. Крупная «покупка» рядом с таким же пополнением это тоже перевод: так банки называют пополнение другого банка с карты.
  const BIG = 5000000;
  // «Прием вклада» и «Выплата вклада» это движение между депозитом и картой того же банка, и вторая сторона тоже говорит о вкладе
  const depo = (x, y) => /(прием|выплата) вклада/i.test(x.desc) && !/вклад/i.test(y.desc);
  const fits = (o, i) => !depo(o, i) && !depo(i, o) && fit(o, i);
  const fit = (o, i) => (o.kind === 'cash' || i.kind === 'cashin') ? o.kind === 'cash' && i.kind === 'cashin'
    : ['tr', 'other'].includes(i.kind) && (['tr', 'other'].includes(o.kind) && (o.kind === 'tr' || i.kind === 'tr') || o.kind === 'buy' && -o.a >= BIG);
  function match(pool, ok) {
    const cand = [], ins = new Map(), taken = new Set(), res = [];
    for (const i of pool) if (i.a > 0) ins.has(i.a) ? ins.get(i.a).push(i) : ins.set(i.a, [i]);
    for (const o of pool) if (o.a < 0) for (const i of ins.get(-o.a) || [])
      if (o.acc !== i.acc && days(o.d, i.d) <= NEAR && ok(o, i)) cand.push({ o, i, g: days(o.d, i.d) + (i.d < o.d ? 0.5 : 0) + (o.kind === 'buy' ? 10 : 0) });
    cand.sort((x, y) => x.g - y.g);
    for (const c of cand) if (!taken.has(c.o) && !taken.has(c.i)) { taken.add(c.o); taken.add(c.i); res.push(c); }
    return res;
  }
  // «Имя Ф.» из текста перевода: так банки подписывают людей
  const people = t => [...new Set([...kz(t).matchAll(/(?<!\p{L})(\p{L}{2,}) (\p{L})(?!\p{L})/gu)].map(m => (m[1] + ' ' + m[2]).toLowerCase()))];
  // счёт близкого человека, которому или от которого этот перевод
  const kin = (text, accounts, own) => { const w = people(text); return w.length ? accounts.find(a => a.id !== own && a.alias && a.alias.split(',').some(x => w.includes(x)))?.id || null : null; };
  // В описании назван другой человек, а не владелец выписки: такой перевод не может быть переводом самому себе
  function stranger(text, owners) {
    if (!owners.length) return false;
    const t = kz(text).replace(/Плательщик:.*?Получатель:/i, ' ').replace(/Вкладчик:.*$/i, ' '), i = x => x.toLowerCase();
    const full = /^(?:Пополнение|Перевод) (\p{Lu}\p{L}+) (\p{Lu}\p{L}+) \p{Lu}\p{L}+(?:ұлы|улы|қызы|кызы|вич|вна)(?!\p{L})/u.exec(t);
    const who = [...t.matchAll(/(?<!\p{L})(\p{Lu}\p{L}+) (\p{Lu})(?!\p{L})/gu)].map(m => [i(m[1]), i(m[2])]).filter(([a]) => !/^(пополнение|перевод|поступление|счет|счёт|оплата|другое)$/.test(a)); // «Пополнение С карты» это не имя
    if (full) who.push([i(full[2]), i(full[1][0])]);
    return who.some(([a, b]) => !owners.some(o => (a === o.first && b === o.sur[0]) || (a === o.sur && b === o.first[0])));
  }
  const EXT = 'ext'; // свой счёт, которого нет в приложении
  // у перевода известна та сторона, чья выписка загружена; вторую приложение предположило
  const known1 = o => o.acc === EXT || (o.to !== EXT && !(o.refs || {})[o.acc] && !!(o.refs || {})[o.to]);
  const side = o => ({ saved: o, acc: o.t === 'tr' && known1(o) ? o.to : o.acc, d: o.d, a: o.t === 'in' || (o.t === 'tr' && known1(o)) ? o.a : -o.a, kind: o.k || 'other', desc: o.src || o.note });
  // уже записанные операции, которые на деле одна пара «списание и зачисление»; no: пары, которые человек отклонил
  const pairsIn = (saved, no = new Set()) => match(saved.filter(o => o.t !== 'tr' && o.refs).map(side), (o, i) => fits(o, i) && !no.has(o.saved.id + '|' + i.saved.id)).map(c => ({ out: c.o.saved, in: c.i.saved }));
  const join = (o, i) => ({ ...o, t: 'tr', cat: null, to: i.acc, refs: { ...i.refs, ...o.refs }, k: 'tr' });

  // files: [{ acc, from, to, ops }], ops: сохранённые операции, accounts: свои счета
  // Возвращает строки со статусом new | dup | pair | ask
  function plan(files, saved, accounts, { cats = L.CATS, history = {}, names = [] } = {}) {
    const rows = [], sides = [], known = new Set();
    saved = saved.filter(o => o.acc !== L.FIX && o.to !== L.FIX); // поправка остатка это не операция банка, строку выписки к ней не привязываем
    for (const o of saved) {
      known.add(o.id);
      for (const f of Object.values(o.refs || {})) known.add(f);
      sides.push({ o, acc: o.acc, a: o.t === 'in' ? o.a : -o.a });
      if (o.t === 'tr') sides.push({ o, acc: o.to, a: o.a });
    }
    const fidOf = s => (s.o.refs || {})[s.acc] || null;
    files.forEach((f, fi) => {
      const seen = {}, mine = [];
      for (const x of f.ops) {
        const base = [f.acc, x.d, x.a, L.norm(x.desc).replace(/[^\p{L}\p{N}]/gu, '')].join('|'), n = seen[base] = (seen[base] || 0) + 1;
        const r = { ...x, acc: f.acc, file: fi, fid: 's' + hash(base + '|' + n), status: 'new', note: noteOf(x.desc) };
        if (r.foreign) { r.status = 'skip'; r.why = 'Сумма в ' + r.foreign; }
        else if (known.has(r.fid)) { r.status = 'dup'; r.why = 'Уже загружена из выписки'; }
        mine.push(r); rows.push(r);
      }
      const here = new Set(mine.map(r => r.fid));
      for (const r of mine) {
        if (r.status !== 'new') continue;
        let best = null, gap = Infinity;
        for (const s of sides) {
          if (s.used || s.acc !== r.acc || (s.a !== r.a && !(r.unsure && Math.abs(s.a) === Math.abs(r.a)))) continue;
          const id = fidOf(s), g = days(s.o.d, r.d);
          // запись из прежней выписки считаем той же, только если нынешняя выписка её дату покрывает, но ключа в ней нет
          if (id && (here.has(id) || s.o.d < f.from || s.o.d > f.to || (s.o.file === fi))) continue;
          // обязательный платёж могли отметить позже, чем банк его списал
          if (g < gap && g <= (s.o.pay ? 20 : NEAR)) { gap = g; best = s; }
        }
        if (best) { best.used = true; r.status = 'dup'; r.a = best.a; r.unsure = false; r.why = best.o.row ? 'Есть в другой загруженной выписке' : fidOf(best) ? 'Уже загружена из выписки' : 'Уже записана вручную'; if (!best.o.row && !fidOf(best)) r.link = best.o; }
      }
      for (const r of mine) if (r.status === 'new') { known.add(r.fid); sides.push({ o: { row: r, id: r.fid, d: r.d, refs: { [r.acc]: r.fid }, file: fi }, acc: r.acc, a: r.a }); }
    });

    // переводы между своими счетами: списание на одном и такое же зачисление на другом
    const info = new Map(accounts.map(a => {
      const f = files.filter(f => f.acc === a.id), nm = a.name || '';
      return [a.id, { id: a.id, who: a.who || '', off: a.off, kind: a.kind, bank: f.find(x => x.bank)?.bank || (BANK_NAMES.find(([b, re]) => re.test(nm) || L.matchAccount(b, [a])) || [null])[0],
        nums: new Set([...(a.num || '').split(',').filter(Boolean), ...f.flatMap(x => x.nums || [])]), save: a.kind === 'save' || f.some(x => x.deposit) || /депозит|deposit|вклад/i.test(nm) }];
    }));
    const one = l => l.length === 1 ? l[0].id : null;
    const same = (r, ok) => { const me = info.get(r.acc), l = [...info.values()].filter(a => a.id !== r.acc && !a.off && ok(a)); return one(l) || one(l.filter(a => me && a.who === me.who)); };
    // чей это счёт на другой стороне; null, если это не точно свой
    function ownSide(r) {
      if (!['tr', 'other'].includes(r.kind)) return null;
      const t = kz(r.desc), me = info.get(r.acc), own = files[r.file].owner;
      const refs = [...t.matchAll(/KZ[0-9A-Z]{14}([0-9A-Z]{4})(?![0-9A-Z])|\*(\d{4})(?!\d)/g)].map(m => m[1] || m[2]);
      const known = [...info.values()].find(a => a.id !== r.acc && refs.some(n => a.nums.has(n)));
      if (known) return known.id;
      if (/вклад/i.test(t)) return me?.save ? same(r, a => a.bank === me.bank && !a.save && a.kind !== 'cash') || EXT : refs.length ? EXT : same(r, a => a.bank === me?.bank && a.save) || EXT;
      if (/между своими счетами|(свой|своего) сч[её]т|перевод валюты/i.test(t)) return EXT;
      if (!own) return null;
      const cp = (/ФИО:\s*(.*)$/i.exec(t)?.[1] || t.replace(/Плательщик:.*$/i, '')).toLowerCase();
      if (!cp.includes(own.first + ' ' + own.sur[0] + '.') && !cp.includes(own.sur + ' ' + own.first)) return null;
      const b = BANK_NAMES.find(([, re]) => re.test(cp));
      return b && b[0] !== me?.bank ? same(r, a => a.bank === b[0] && !a.save) : null;
    }
    const owners = files.map(f => f.owner).filter(Boolean), cash = accounts.filter(a => a.kind === 'cash' && !a.off);
    const cashOf = r => (cash.find(a => a.who && a.who === info.get(r.acc)?.who) || cash[0])?.id;
    // перевод с «какого-то счёта этого банка», а теперь загрузили выписку другого его счёта: уточняем
    const guessed = o => { const id = known1(o) ? o.acc : o.to, a = info.get(id); return Object.keys(o.refs || {}).length === 1 && !o.refs[id] && ['tr', 'other'].includes(o.k) && a && a.kind !== 'cash' && !a.save && files.some(f => f.acc !== id && f.bank && f.bank === a.bank && !o.refs[f.acc]); };
    const loose = saved.filter(o => o.t === 'tr' ? o.acc === EXT || o.to === EXT || guessed(o) : (o.k ? ['tr', 'other', 'cash', 'cashin', 'buy'].includes(o.k) : ['other', 'otherin', 'people', 'peoplein'].includes(o.cat)))
      .map(side);
    for (const r of rows) {
      if (r.status !== 'new' || r.unsure || !['tr', 'other'].includes(r.kind)) continue;
      const to = kin(r.desc, accounts, r.acc);
      if (!to) continue;
      const back = rows.find(x => x.status === 'new' && x.acc === to && x.a === -r.a && days(x.d, r.d) <= NEAR); // выписка второго человека загружена тут же
      r.status = 'pair'; r.from = r.a < 0 ? r.acc : to; r.to = r.a < 0 ? to : r.acc;
      if (back) { back.status = 'paired'; r.other = back; }
    }
    const pool = [...rows.filter(r => r.status === 'new' && !r.unsure), ...loose.filter(l => !rows.some(r => r.link === l.saved))];
    for (const { o, i } of match(pool, (o, i) => !(o.saved && i.saved) && fits(o, i) && !stranger(o.desc, owners) && !stranger(i.desc, owners))) {
      const main = o.saved ? i : o, other = o.saved ? o : i;
      main.status = 'pair'; main.other = other; main.from = o.acc; main.to = i.acc;
      if (!other.saved) other.status = 'paired';
    }

    for (const r of rows) {
      if (r.status !== 'new') continue;
      const others = accounts.filter(a => a.id !== r.acc && !a.off), out = r.a < 0;
      const said = /Мобильный:/.test(r.desc) || (/акционерное общество|(^|\s)(ТОО|АО)\s/i.test(r.desc) && !/ФИО:/.test(r.desc)) ? '' : r.desc; // перевод по номеру телефона: дальше имя человека и реквизиты банка, а не счёт
      const hint = said.split(/\s+/).map(w => L.matchAccount(w, others)).find(Boolean) || (/депозит|deposit|вклад/i.test(said) ? others.find(a => a.kind === 'save' || /депозит|deposit|вклад/i.test(a.name)) : null);
      const own = names.some(n => n.length > 2 && L.norm(r.desc).split(/[^\p{L}]+/u).includes(L.norm(n)));
      if (r.unsure) { r.status = 'ask'; r.why = 'В выписке не видно, это приход или расход'; }
      else {
        const to = ['cash', 'cashin'].includes(r.kind) ? cashOf(r) : ownSide(r);
        if (to && to !== r.acc) { r.status = 'pair'; r.from = out ? r.acc : to; r.to = out ? to : r.acc; continue; }
      }
      if (r.status !== 'new') { r.cat = guess(r, cats, history); continue; }
      const mine = files[r.file].owner, full = mine && kz(r.desc).replace(/Плательщик:.*$/i, '').toLowerCase().includes(mine.first + ' ' + mine.sur[0] + '.');
      if (['tr', 'other', 'cashin'].includes(r.kind) && (own || full || hint || /свои|собствен|own account|друго(го|й) банк|депозит|deposit|вклад/i.test(said) || /^(пополнение |перевод )*с карты на карту\.?$/i.test(r.desc.replace(/Комиссия: 0 тг\.?/i, '').trim()))) {
        r.status = 'ask'; r.guess = hint ? hint.id : null; r.why = /с карты на карту/i.test(r.desc) ? 'В выписке не видно, чья это карта' : 'Похоже на перевод между своими счетами';
      }
      r.cat = guess(r, cats, history);
    }
    return rows;
  }
  function guess(r, cats, history) {
    const t = r.a < 0 ? 'out' : 'in', mine = cats.filter(c => c.t === t), past = history[L.norm(r.note)];
    if (past && mine.some(c => c.id === past)) return past;
    if (r.kind === 'salary' && t === 'in') return 'salary';
    if (r.kind === 'refund' && t === 'in') return 'refund';
    if (r.kind === 'interest' && t === 'in') return 'cashback';
    if (r.kind === 'fee' && t === 'out') return 'fees';
    if (r.kind === 'cash' && t === 'out') return 'cashout';
    if (r.kind === 'tr' && t === 'in' && /акционерное общество|(^|\s)(ТОО|АО)\s/i.test(r.desc) && !/ФИО:/.test(r.desc)) return 'otherin';
    if (r.kind === 'tr') return t === 'out' ? 'people' : 'peoplein';
    return L.guessCategory(r.note, mine, {})?.id || (t === 'out' ? 'other' : 'otherin');
  }

  function csvRows(text) {
    const first = text.split(/\r?\n/).slice(0, 20).join('\n');
    const sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
    const rows = [[]];
    let cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && !cell) q = true;
      else if (c === sep) { rows[rows.length - 1].push(cell); cell = ''; }
      else if (c === '\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
      else if (c !== '\r') cell += c;
    }
    rows[rows.length - 1].push(cell);
    return grid(rows);
  }
  const grid = rows => rows.map((r, y) => ({ page: 0, y: y * 1000, grid: true, cells: r.map((s, x) => ({ x: x * 100, x2: x * 100 + 90, s: String(s ?? '') })) }));

  // Уже записанные переводы, которые прежняя версия поняла неверно: вторая сторона это другой человек, либо это покупка.
  // rows: строки нынешних выписок. То, что человек менял сам, не трогаем.
  function wrong(rows, files, saved, accounts) {
    const by = new Map(rows.map(r => [r.fid, r])), owners = files.map(f => f.owner).filter(Boolean), list = [], half = [];
    for (const o of saved) {
      if (o.t !== 'tr' || !o.refs || !['tr', 'other', 'buy'].includes(o.k)) continue;
      const keys = Object.keys(o.refs), mine = keys.map(k => by.get(o.refs[k])).filter(Boolean);
      if (!mine.length || !mine.every(r => Math.abs(r.a) === o.a && (r.a < 0 ? o.acc : o.to) === r.acc)) continue;
      if (keys.length === 1) { if (o.k === 'tr' && mine[0].kind === 'buy' && mine[0].d === o.d) list.push({ o, rows: mine }); continue; }
      const no = mine.length > 1 && !fits(mine.find(r => r.a < 0), mine.find(r => r.a > 0));
      if (!no && !mine.some(r => stranger(r.desc, owners) && kin(r.desc, accounts, r.acc) !== (r.a < 0 ? o.to : o.acc))) continue;
      if (mine.length < 2) half.push(o);
      else if (mine.some(r => r.note === o.note) && mine.some(r => r.d === o.d)) list.push({ o, rows: mine });
    }
    return { list, half };
  }

  const api = { EXT, wrong, stranger, people, kin, parse, plan, pairsIn, join, guess, csvRows, grid, money, date, kindOf, noteOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.St = api;
})(typeof self !== 'undefined' ? self : globalThis);
