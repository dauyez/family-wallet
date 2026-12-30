// Расчёты и разбор фраз. Деньги везде хранятся целым числом в тиынах.
(function (root) {
  const CATS = [
    ['food', 'out', 'Продукты', 'продукт магазин супермаркет магнум magnum small смолл хлеб молок мяс овощ фрукт базар рынок галмарт анвар galmart skif toimart тоймарт metro метромаркет рамстор ramstore carefood arbuz арбуз airba supermarket market маркет минимаркет азық'],
    ['cafe', 'out', 'Кафе и рестораны', 'кафе ресторан обед ужин завтрак кофе бургер пицц доставк донер суши столов wolt глово glovo starbucks чай coffee cafe burger kfc mcdonald pizza doner restaurant bahandi баханд чайхана пекарн bakery'],
    ['ride', 'out', 'Такси и транспорт', 'такси индрайв indrive яндекс автобус метро онай проезд самокат yandex uber bolt avtobys taxi'],
    ['car', 'out', 'Авто', 'бензин азс заправк мойк шин парковк авто штраф запчаст техосмотр qazaqoil helios gas petrol sinooil parking'],
    ['home', 'out', 'Дом и ЖКХ', 'коммунал жкх кск осн свет газ вод аренд квартир ремонт мебел хозтовар отоплен алсеко alseco энергосбыт водоканал ерц leroy ikea'],
    ['net', 'out', 'Связь и подписки', 'интернет связь телефон подписк beeline билайн tele2 теле2 activ актив kcell алтел netflix spotify google apple itunes telecom казахтелеком izi altel'],
    ['health', 'out', 'Здоровье', 'аптек лекарств врач анализ стоматолог больниц клиник витамин спортзал фитнес apteka pharmacy europharma биосфер biosfera садыхан sadykhan invivo olymp dental'],
    ['wear', 'out', 'Одежда', 'одежд обув куртк кроссовк джинс футболк плать zara lcwaikiki waikiki flo defacto adidas nike sulpak'],
    ['kids', 'out', 'Дети', 'дет садик подгузник игрушк школ няня кружок'],
    ['beauty', 'out', 'Красота', 'салон парикмахер стрижк маникюр космет барбер'],
    ['fun', 'out', 'Развлечения', 'кино концерт игр боулинг театр бар steam playstation chaplin kinopark ticketon'],
    ['study', 'out', 'Образование', 'курс книг учеб репетитор универ udemy coursera'],
    ['gift', 'out', 'Подарки', 'подар цвет букет той'],
    ['trip', 'out', 'Путешествия', 'билет отел гостиниц самолет самолёт поезд отпуск aviata airastana scat flyarystan booking airbnb ktzh ктж hotel'],
    ['loan', 'out', 'Кредиты и рассрочки', 'кредит рассрочк ипотек займ'],
    ['people', 'out', 'Переводы людям', ''],
    ['cashout', 'out', 'Снятие наличных', ''],
    ['fees', 'out', 'Комиссии банков', 'комисси'],
    ['other', 'out', 'Другое', ''],
    ['salary', 'in', 'Зарплата', 'зарплат зп аванс оклад'],
    ['bonus', 'in', 'Премии и подработка', 'преми бонус подработк гонорар'],
    ['cashback', 'in', 'Кешбэк и проценты', 'вознагражден кешбэк кэшбэк кешбек кэшбек'],
    ['peoplein', 'in', 'От людей', ''],
    ['refund', 'in', 'Возвраты покупок', ''],
    ['otherin', 'in', 'Другой доход', 'доход вернул возврат пособи получил'],
  ].map(([id, t, name, w]) => ({ id, t, name, words: w ? w.split(' ') : [] }));

  const BANKS = [
    ['kaspi', 'каспи'], ['halyk', 'халык', 'халик', 'народн'], ['freedom', 'фридом', 'фридум'], ['forte', 'форте'],
    ['jusan', 'жусан', 'джусан', 'alatau', 'алатау'], ['bcc', 'бцк', 'центркредит'], ['home credit', 'хоум'], ['eurasian', 'евразийск'],
    ['bereke', 'береке'], ['нал', 'наличн', 'cash', 'кэш'],
  ];

  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const shiftDay = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
  const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); return iso(new Date(y, m - 1 + n, 1)).slice(0, 7); };
  const monthDays = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };

  // «12 500,50» -> 1250050 тиынов; null, если это не сумма
  function parseAmount(s) {
    s = String(s ?? '').replace(/[\s\u00a0\u202f₸]/g, '').replace(/^\+/, '');
    if (/^-?\d{1,3}([,.]\d{3})+$/.test(s)) s = s.replace(/[,.]/g, '');
    s = s.replace(',', '.');
    const m = /^(-?)(\d{1,12})(?:\.(\d{1,2}))?$/.exec(s);
    if (!m) return null;
    const v = Number(m[2]) * 100 + Number((m[3] || '').padEnd(2, '0'));
    return m[1] ? -v || 0 : v;
  }
  // то, что набирают в поле суммы: «100000,5» -> «100 000,5»; at — место курсора
  function typeAmount(s, at = s.length, neg = false) {
    const clean = x => {
      const [w, ...f] = x.replace(/\./g, ',').replace(/[^\d,]/g, '').split(',');
      return [w.replace(/^0+(?=\d)/, '').slice(0, 12), f.length ? f.join('').slice(0, 2) : null];
    };
    const minus = neg && /^\s*[-−]/.test(s) ? '-' : '', [w, f] = clean(s), [lw, lf] = clean(s.slice(0, at));
    const v = minus + w.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (f === null ? '' : ',' + f);
    let left = (at ? minus.length : 0) + (lf === null ? lw.length : w.length + 1 + lf.length), i = 0;
    while (left > 0 && i < v.length) if (v[i++] !== '\u00a0') left--;
    return { v, at: i };
  }
  function money(v, sign) {
    const a = Math.abs(v), t = a % 100;
    const s = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (t ? ',' + pad(t) : '');
    return (v < 0 ? '−' : sign && v > 0 ? '+' : '') + s + '\u00a0₸';
  }

  const NUM = { один: 1, одна: 1, одну: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10, одиннадцать: 11, двенадцать: 12, тринадцать: 13, четырнадцать: 14, пятнадцать: 15, шестнадцать: 16, семнадцать: 17, восемнадцать: 18, девятнадцать: 19, двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, шестьдесят: 60, семьдесят: 70, восемьдесят: 80, девяносто: 90, сто: 100, двести: 200, триста: 300, четыреста: 400, пятьсот: 500, шестьсот: 600, семьсот: 700, восемьсот: 800, девятьсот: 900, полторы: 1.5, полтора: 1.5 };
  const mult = w => /^тыс(яч[аиу]?)?$/.test(w) ? 1000 : /^(млн|миллион(а|ов)?)$/.test(w) ? 1e6 : 0;

  // Список слов и сумм: ['такси', {n:1500}, 'обед', {n:3200}]
  function tokens(chunk) {
    const out = [];
    let sum = 0, cur = null, last = Infinity, afterMult = false;
    const flush = () => { if (cur !== null || afterMult) out.push({ n: Math.round((sum + (cur || 0)) * 100) }); sum = 0; cur = null; last = Infinity; afterMult = false; };
    for (const w of chunk.split(/\s+/).filter(Boolean)) {
      const lw = w.toLowerCase().replace(/ё/g, 'е');
      const digit = /^\d+([.,]\d{1,2})?$/.test(w) ? Number(w.replace(',', '.')) : null;
      const word = Object.hasOwn(NUM, lw) ? NUM[lw] : null;
      const k = mult(lw);
      if (digit !== null) {
        if (cur !== null || (afterMult && digit >= 1000)) flush();
        cur = digit; last = 0;
      } else if (word !== null) {
        const size = word >= 100 ? 100 : word >= 20 ? 10 : 1;
        if (cur !== null && size >= last) flush();
        cur = (cur || 0) + word; last = word >= 10 && word < 20 ? 0 : size;
      } else if (k && (cur !== null || !afterMult)) {
        sum += (cur ?? 1) * k; cur = null; last = Infinity; afterMult = true;
      } else {
        flush();
        if (!/^(тг|тенге|теңге|kzt|₸)$/.test(lw)) out.push(w);
      }
    }
    flush();
    return out;
  }

  const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  function accountWords(name) {
    const n = norm(name), words = n.split(/[^a-zа-яәғқңөұүһі0-9]+/).filter(w => w.length > 2 && !/^(карта|банк|bank|gold|счет|card)$/.test(w));
    const bank = BANKS.find(b => b.some(x => n.includes(x)));
    return [...new Set([...words, ...(bank || [])])];
  }
  function matchAccount(word, accounts) {
    const w = norm(word).replace(/[^a-zа-яәғқңөұүһі0-9]/g, '');
    if (w.length < 3) return null;
    return accounts.find(a => accountWords(a.name).some(k => w === k || (k.length > 3 && w.startsWith(k)))) || null;
  }
  function guessCategory(note, cats, history) {
    const n = norm(note);
    if (!n) return null;
    const past = history && history[n];
    if (past && cats.some(c => c.id === past)) return cats.find(c => c.id === past);
    const ws = n.split(/[^a-zа-яәғқңөұүһі0-9]+/).filter(Boolean);
    const own = cats.find(c => c.custom && ws.some(w => norm(c.name).split(' ').some(k => k.length > 3 && w.startsWith(k.slice(0, -1)))));
    // длинные основы проверяем раньше коротких, чтобы «авто» не забирало «автобус»
    let best = null, len = 0;
    for (const c of cats) for (const k of c.words || []) if (k.length > len && ws.some(w => k.length < 4 && !['газ', 'вод', 'дет', 'шин', 'игр', 'мяс'].includes(k) ? w === k : w.startsWith(k))) { best = c; len = k.length; }
    return own || best;
  }

  // «такси 1500, обед 3200 каспи» -> [{t,a,acc,to,cat,note,d}]
  function parsePhrase(text, { accounts = [], cats = CATS, today, defaultAcc = null, history = {} }) {
    const s = String(text)
      .replace(/(тыс|тг|руб)\./gi, '$1 ')
      .replace(/(\d)[\u00a0 ](?=\d{3}(?!\d))/g, '$1')
      .replace(/(\d)[кk](?![а-яёa-z])/gi, '$1 тыс')
      .replace(/(\d)(?=[^\d\s.,])/g, '$1 ')
      .replace(/(\d),(\d{3})(?!\d)/g, '$1$2');
    const chunks = s.split(/[;\n]+|,(?!\d)|(?<!\d),|\.(?=\s|$)|[!?]/).map(x => x.trim()).filter(Boolean);
    const res = [];
    let day = today;
    for (const chunk of chunks) {
      const toks = tokens(chunk.replace(/(^|\s)\+\s*(?=\d)/g, '$1 доход+ '));
      const amounts = toks.filter(x => x.n !== undefined).length;
      if (!amounts) continue;
      let parts = [];
      if (amounts === 1) parts = [{ n: toks.find(x => x.n !== undefined).n, w: toks.filter(x => typeof x === 'string') }];
      else {
        const numFirst = toks[0].n !== undefined, numLast = toks[toks.length - 1].n !== undefined;
        if (numFirst && numLast && amounts === 2) parts = [{ n: toks[toks.length - 1].n, w: toks.slice(0, -1).map(x => typeof x === 'string' ? x : String(x.n / 100)) }];
        else if (numFirst) for (const x of toks) typeof x === 'string' ? parts[parts.length - 1].w.push(x) : parts.push({ n: x.n, w: [] });
        else {
          let w = [];
          for (const x of toks) if (typeof x === 'string') w.push(x); else { parts.push({ n: x.n, w }); w = []; }
          parts[parts.length - 1].w.push(...w);
        }
      }
      for (const { n, w } of parts) {
        if (!(n > 0) || n > 1e14) continue;
        const accs = [], note = [];
        let plus = false;
        for (const x of w) {
          const l = norm(x), a = matchAccount(x, accounts);
          if (l === 'доход+') plus = true;
          else if (/^(вчера|позавчера|сегодня)$/.test(l)) day = shiftDay(today, l === 'вчера' ? -1 : l === 'позавчера' ? -2 : 0);
          else if (a) { if (!accs.includes(a.id)) accs.push(a.id); if (/^(с|со|на|из|в|по)$/.test(norm(note[note.length - 1]))) note.pop(); }
          else note.push(x);
        }
        while (note.length && /^(и|а|потом|еще|плюс|на|за|тг)$/.test(norm(note[0]))) note.shift();
        while (note.length && /^(и|а|на|за|с|в)$/.test(norm(note[note.length - 1]))) note.pop();
        const txt = note.join(' ').slice(0, 120), nt = norm(txt);
        if (/(^| )(перев(ел|ела|од|ести)|перекину)/.test(nt) && accs.length === 2) { res.push({ t: 'tr', a: n, acc: accs[0], to: accs[1], cat: null, note: '', d: day }); continue; }
        let c = guessCategory(txt, plus ? cats.filter(c => c.t === 'in') : cats, history);
        if (!c) c = cats.find(x => x.id === (plus ? 'otherin' : 'other'));
        res.push({ t: c.t, a: n, acc: accs[0] || null, to: null, cat: c.id, note: txt, d: day });
      }
    }
    // названный счёт действует на свою трату и на следующие за ней
    let current = defaultAcc;
    for (const r of res) if (r.t !== 'tr') { if (r.acc) current = r.acc; else r.acc = current; }
    return res;
  }

  function balances(accounts, ops) {
    const b = {};
    for (const a of accounts) b[a.id] = a.open || 0;
    const add = (id, v) => { if (id in b) b[id] += v; };
    for (const o of ops) {
      if (o.t === 'in') add(o.acc, o.a);
      else add(o.acc, -o.a);
      if (o.t === 'tr') add(o.to, o.a);
    }
    return b;
  }
  // Итоги месяца; upToDay ограничивает числом месяца для честного сравнения
  function totals(ops, ym, upToDay = 31) {
    const r = { out: 0, in: 0, back: 0, cat: {}, inc: {}, day: {} };
    for (const o of ops) {
      if (o.t === 'tr' || o.d.slice(0, 7) !== ym) continue;
      const n = Number(o.d.slice(8));
      if (n > upToDay) continue;
      if (o.t === 'in' && o.cat === 'refund') { r.out -= o.a; r.back += o.a; continue; } // возврат уменьшает расход, а не добавляет доход
      r[o.t] += o.a;
      if (o.t === 'in') r.inc[o.cat] = (r.inc[o.cat] || 0) + o.a;
      if (o.t === 'out') { r.cat[o.cat] = (r.cat[o.cat] || 0) + o.a; r.day[n] = (r.day[n] || 0) + o.a; }
    }
    return r;
  }
  // ---------- поиск ----------
  const LAT = { а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', і: 'i', й: 'i', к: 'k', қ: 'k', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  // «магнум» и MAGNUM, «яндекс» и YANDEX должны находить друг друга
  const fold = s => norm(s).replace(/ə/g, 'ә').replace(/[а-яәғқңөұүһі]/g, c => LAT[c] ?? c).replace(/ks/g, 'x').replace(/ck/g, 'k').replace(/j/g, 'zh').replace(/([a-z])\1/g, '$1');
  const MONTH = ['январ', 'феврал', 'март', 'апрел', 'ма[йя]', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'].map(m => new RegExp('^' + m + '[ьяеа]?$'));
  const END = /(ами|ями|ыми|ими|ых|их|ым|им|ые|ый|ая|ую|ах|ях|ов|ом|ем|ой|ей|ам|ям|[аеиоуыяюь])$/; // «в банкомате» находит «банкомат»
  // Все слова запроса в любом порядке; число ищем и как сумму, «от 10 000 до 50 000» задаёт границы
  function finder(query) {
    const w = norm(query).replace(/(\d)[\s\u00a0](?=\d{3}(?!\d))/g, '$1').replace(/(?<!\d)(\d{1,3}|\d{4,}) (?=\d{1,2}$)/, '$1') // «450 0»: сумму ещё набирают
      .replace(/(?<![\d.,])\d{1,3}(?:,\d{3})+(?:\.\d\d)?(?![\d,])/g, x => x.replace(/,/g, '')) // 450,000.00, как в выписке
      .split(' ').map(x => x.replace(/^[+\-−–](?=\d)/, '')).filter(x => x && !/^(₸|тг|тенге|в|во|на|с|со|из|и|через|к|по|за|для|у|о)$/.test(x)), tests = [], sums = [];
    for (let i = 0; i < w.length; i++) {
      const lim = /^(от|до)$/.test(w[i]) ? parseAmount(w[i + 1]) : null;
      if (lim !== null) { const from = w[i++] === 'от'; tests.push(o => from ? o.a >= lim : o.a <= lim); continue; }
      const day = /^(\d\d?)\.(\d\d)(?:\.(\d{4}))?$/.exec(w[i]), mon = x => MONTH.findIndex(m => m.test(x || '')) + 1;
      let on = day && +day[2] <= 12 ? o => +o.d.slice(8) === +day[1] && +o.d.slice(5, 7) === +day[2] && (!day[3] || o.d.slice(0, 4) === day[3]) : null;
      if (/^\d\d?$/.test(w[i]) && mon(w[i + 1])) { const n = +w[i], m = mon(w[++i]); tests.push(o => +o.d.slice(8) === n && +o.d.slice(5, 7) === m); continue; }
      if (mon(w[i])) { const m = mon(w[i]); on = o => +o.d.slice(5, 7) === m; }
      const v = parseAmount(w[i]), t = fold(w[i].length > 5 ? w[i].replace(END, '') : w[i]);
      const same = o => o.a === v || (v % 100 === 0 && Math.floor(o.a / 100) === v / 100), typed = v !== null && (v % 100 ? (v / 100).toFixed(2).replace(/0$/, '') : String(v / 100)); // начало суммы
      if (v !== null) sums.push(same);
      tests.push((o, text) => on?.(o) || (v !== null && (same(o) || (o.a / 100).toFixed(2).startsWith(typed))) || (t && text().includes(t)));
    }
    const hit = (o, words) => { let t; const text = () => t ??= fold(words()); return tests.every(f => f(o, text)); };
    hit.exact = sums.length ? o => sums.every(f => f(o)) : null;
    return hit;
  }

  // ---------- обязательные платежи ----------
  const DULL = /^(кредит|рассрочк|подписк|банк|bank|kaspi|каспи|gold|halyk|халык|freedom|фридом|bcc|бцк|платеж|оплат|карт|ежемесяч|для|мой|моя)/;
  const payDate = (p, ym) => ym + '-' + pad(Math.min(p.day, monthDays(ym)));
  const payOn = (p, ym) => ym >= p.from && (!p.end || ym <= p.end);
  const daysApart = (a, b) => (Date.parse(a) - Date.parse(b)) / 864e5;
  // Какие платежи приходятся на месяц и чем они оплачены. Оплату ищем среди записанных операций, поэтому второй раз она не считается.
  function payMonth(pays, ops, ym, real = id => id) {
    const vague = ['loan', 'other', 'people'].map(real); // удалённую категорию заменяет та, что вместо неё
    const slots = [], fit = [];
    for (const m of [shiftMonth(ym, -1), ym, shiftMonth(ym, 1)]) for (const p of pays) if (!p.end || m <= p.end) slots.push({ p, m, d: payDate(p, m), op: null, mark: !!(p.marks || {})[m] });
    const lo = shiftDay(ym + '-01', -45), hi = shiftDay(ym + '-28', 60), words = new Map(pays.map(p => [p.id, norm(p.name).split(/[^a-zа-яәғқңөұүһі0-9]+/).filter(w => w.length > 2 && !DULL.test(w))]));
    for (const o of ops) {
      if (o.d < lo || o.d > hi || !(o.t === 'out' || (o.t === 'tr' && o.to === 'ext'))) continue;
      const text = ' ' + norm(o.note + ' ' + (o.src || '')).replace(/[^a-zа-яәғқңөұүһі0-9]+/g, ' ');
      for (const s of slots) {
        if (o.pay) { if (o.pay === s.p.id + '|' + s.m) fit.push({ s, o, n: 1e6 }); continue; }
        if (s.mark || (s.p.no || {})[o.id]) continue;
        const gap = daysApart(o.d, s.d);
        if (gap < -12 || gap > 17) continue;
        const named = words.get(s.p.id).some(w => text.includes(' ' + w)), exact = o.a === s.p.a, same = o.acc === s.p.acc;
        if (named ? Math.abs(o.a - s.p.a) > s.p.a * .2 : !(exact && same && (o.t === 'tr' || o.cat === s.p.cat || vague.includes(o.cat)))) continue;
        fit.push({ s, o, n: (named ? 40 : 0) + (exact ? 30 : 0) + (same ? 20 : 0) - Math.abs(gap) });
      }
    }
    const used = new Set();
    for (const { s, o } of fit.sort((a, b) => b.n - a.n)) if (!s.op && !used.has(o.id)) { s.op = o; used.add(o.id); }
    return slots.filter(s => s.m === ym && payOn(s.p, ym)).sort((a, b) => a.d.localeCompare(b.d) || a.p.name.localeCompare(b.p.name)).map(s => ({ ...s, paid: !!s.op || s.mark }));
  }
  // сколько платежей ещё не внесено, начиная с месяца from
  const payLeft = (p, from) => { if (!p.end) return null; const [a, b] = [from > p.from ? from : p.from, p.end].map(x => x.split('-').map(Number)); return Math.max(0, (b[0] - a[0]) * 12 + b[1] - a[1] + 1); };

  // ---------- сверка с банком ----------
  // Чем объяснить разницу diff (в банке минус в приложении) на счёте acc. Возвращает [{ why, o | s }], самое вероятное первым.
  // at: на эту дату остаток был известен, поэтому операции из выписок до неё ничего не объясняют
  // extra: лишняя запись, twice: повтор, sign: доход записан расходом или наоборот, guess: перевод сюда предположило приложение, move: есть на другом счёте, pay: не отмеченный платёж
  const FIX = 'fix'; // второй «счёт» поправки остатка
  function explain(acc, diff, ops, slots = [], since = '', at = '') {
    if (!diff) return [];
    const effect = o => (o.t === 'in' && o.acc === acc ? o.a : 0) - (o.t !== 'in' && o.acc === acc ? o.a : 0) + (o.t === 'tr' && o.to === acc ? o.a : 0);
    const list = ops.filter(o => o.d >= since), mine = list.filter(effect), found = [];
    for (const o of mine) {
      const e = effect(o), sure = !!(o.refs || {})[acc], fix = o.acc === FIX || o.to === FIX; // sure: строка есть в выписке этого счёта, лишней она быть не может
      if (e === -diff && !sure && !(o.refs && o.d <= at)) {
        const same = mine.some(x => x !== o && effect(x) === e && Math.abs(daysApart(x.d, o.d)) <= 3);
        found.push({ o, why: fix ? 'fix' : same ? 'twice' : o.refs ? 'guess' : 'extra', n: fix ? 5 : same ? 4 : o.refs ? 3 : 1 });
      }
      if (-2 * e === diff && o.t !== 'tr' && !sure) found.push({ o, why: 'sign', n: 2 });
    }
    for (const s of slots) if (!s.paid && s.p.acc === acc && s.p.a === -diff) found.push({ s, why: 'pay', n: 4 });
    for (const o of list) {
      if (o.a !== Math.abs(diff) || o.acc === acc || o.to === acc || (o.refs && o.d <= at) || ['buy', 'salary', 'interest', 'fee', 'refund'].includes(o.k)) continue;
      if (diff > 0 ? o.t === 'out' || (o.t === 'tr' && o.to === 'ext') : o.t === 'in' || (o.t === 'tr' && o.acc === 'ext')) found.push({ o, why: 'move', n: 3 });
    }
    return found.sort((a, b) => b.n - a.n || (b.o ? b.o.d : '').localeCompare(a.o ? a.o.d : '')).slice(0, 5);
  }

  // ---------- резервная копия ----------
  const LISTS = ['accounts', 'cats', 'pays', 'members'], plainObj = x => !!x && typeof x === 'object' && !Array.isArray(x), okId = s => !!s && !/^\.{1,2}$|\/|^__.*__$/.test(s);
  // Возвращает текст ошибки либо null. Чужой или испорченный файл не должен заменить данные.
  function copyBad(x) {
    if (!plainObj(x) || x.app !== 'family-wallet' || !plainObj(x.data)) return 'Это не копия Общего кошелька. Выберите файл, имя которого начинается с koshelek-kopiya.';
    if (x.v !== 1) return 'Эта копия сделана более новой версией приложения. Обновите приложение и попробуйте снова.';
    const broken = 'Файл повреждён: в нём не хватает данных. Ничего не изменено.', d = x.data;
    if (!LISTS.every(k => plainObj(d[k]) && Object.entries(d[k]).every(([id, v]) => okId(id) && plainObj(v))) || !plainObj(d.months)) return broken;
    let n = 0;
    for (const [m, list] of Object.entries(d.months)) {
      if (!/^\d{4}-\d\d$/.test(m) || !plainObj(list)) return broken;
      for (const [id, o] of Object.entries(list)) if (!okId(id) || !plainObj(o) || !['out', 'in', 'tr'].includes(o.t) || !(Number.isSafeInteger(o.a) && o.a > 0) || String(o.d).slice(0, 7) !== m) return broken; else n++;
    }
    return n !== x.n || !Object.keys(d.accounts).length ? broken : null;
  }
  const copyOps = d => Object.values(d.months).flatMap(Object.entries);
  const text = x => JSON.stringify(x, (k, v) => plainObj(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
  // Что записать, чтобы из данных now получились данные want. Совпадающее не трогаем.
  function copyDiff(now, want) {
    const items = [], n = { back: 0, gone: 0, changed: 0, other: 0 };
    const flat = d => { const m = new Map(); for (const k of LISTS) for (const [id, v] of Object.entries(d[k])) m.set(k + '/' + id, v); for (const [ym, l] of Object.entries(d.months)) for (const [id, v] of Object.entries(l)) m.set(`months/${ym}/ops/${id}`, v); return m; };
    const a = flat(now), b = flat(want), ids = new Set(copyOps(now).map(x => x[0])), keep = new Set(copyOps(want).map(x => x[0]));
    for (const m of Object.keys(want.months)) if (!now.months[m]) items.push(['set', 'months/' + m, { ym: m }]);
    for (const [p, v] of b) if (!a.has(p) || text(a.get(p)) !== text(v)) { items.push(['set', p, v]); const id = p.split('/ops/')[1]; if (!id) n.other++; else ids.has(id) ? n.changed++ : n.back++; }
    for (const p of a.keys()) if (!b.has(p) && !p.startsWith('members/')) { items.push(['delete', p]); const id = p.split('/ops/')[1]; if (!id) n.other++; else if (!keep.has(id)) n.gone++; }
    return { items, n };
  }

  function csv(rows) {
    const cell = v => { v = String(v ?? ''); if (/^[=+@\t\r]/.test(v) || /^-(?!\d+([.,]\d+)?$)/.test(v)) v = "'" + v; return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n');
  }

  const api = { CATS, BANKS, matchAccount, guessCategory, iso, shiftDay, shiftMonth, monthDays, parseAmount, typeAmount, money, parsePhrase, balances, totals, csv, norm, payMonth, payDate, payLeft, finder, FIX, explain, copyBad, copyOps, copyDiff };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.L = api;
})(typeof self !== 'undefined' ? self : this);
