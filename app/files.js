// Читает файл выписки в браузере и отдаёт строки таблицы. Файл никуда не отправляется.
(function () {
  let pdfjs = null;
  const base = new URL('.', document.currentScript.src).href;
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.append(s); });

  async function pdf(buf) {
    if (!pdfjs) { pdfjs = await import(base + 'vendor/pdf.min.js'); pdfjs.GlobalWorkerOptions.workerSrc = base + 'vendor/pdf.worker.min.js'; }
    const task = pdfjs.getDocument({ data: buf, isEvalSupported: false, useSystemFonts: true });
    const doc = await task.promise, rows = [];
    try {
      for (let p = 1; p <= doc.numPages; p++) {
        const { items } = await (await doc.getPage(p)).getTextContent(), top = [];
        for (const i of items) {
          if (!i.str.trim()) continue;
          const y = -i.transform[5], x = i.transform[4], h = i.height || Math.abs(i.transform[3]) || 8;
          let r = top.find(r => Math.abs(r.y - y) < h * 0.45);
          if (!r) top.push(r = { page: p, y, h, items: [] });
          r.items.push({ x, x2: x + i.width, s: i.str });
        }
        top.sort((a, b) => a.y - b.y);
        for (const r of top) {
          r.items.sort((a, b) => a.x - b.x);
          r.cells = [];
          for (const i of r.items) {
            const last = r.cells[r.cells.length - 1], gap = last ? i.x - last.x2 : 0;
            if (last && gap < r.h * 0.85) { last.s += (gap > r.h * 0.12 ? ' ' : '') + i.s; last.x2 = Math.max(last.x2, i.x2); } else r.cells.push({ ...i });
          }
          delete r.items; rows.push(r);
        }
      }
    } finally { task.destroy(); }
    return rows;
  }
  async function xlsx(buf) {
    if (!window.fflate) await load('vendor/fflate.js');
    const zip = window.fflate.unzipSync(new Uint8Array(buf), { filter: f => /^xl\/(sharedStrings|worksheets\/[^/]+)\.xml$/i.test(f.name) && f.originalSize < 6e7 });
    const xml = n => new DOMParser().parseFromString(new TextDecoder().decode(zip[n]), 'application/xml');
    const tags = (n, t) => [...n.getElementsByTagNameNS('*', t)], text = n => tags(n, 't').map(x => x.textContent).join('');
    const strings = zip['xl/sharedStrings.xml'] ? tags(xml('xl/sharedStrings.xml'), 'si').map(text) : [];
    let best = [];
    for (const n of Object.keys(zip).filter(n => /worksheets\//.test(n))) {
      const rows = tags(xml(n), 'row').map(r => {
        const out = [];
        tags(r, 'c').forEach((c, i) => {
          const ref = /^[A-Z]+/.exec(c.getAttribute('r') || ''), col = ref ? [...ref[0]].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : i;
          const v = tags(c, 'v')[0]?.textContent ?? '', t = c.getAttribute('t');
          out[col] = t === 's' ? strings[Number(v)] : t === 'inlineStr' ? text(c) : !t || t === 'n' ? number(v) : v;
        });
        return Array.from(out, x => x ?? '');
      });
      if (rows.length > best.length) best = rows;
    }
    return St.grid(best);
  }
  // 0.1+0.2 в Excel хранится как 0.30000000000000004
  const number = v => /[.e]/i.test(v) && isFinite(v) ? String(Math.round(Number(v) * 100) / 100) : v;
  function html(text) {
    const tables = [...new DOMParser().parseFromString(text, 'text/html').querySelectorAll('table')];
    return St.grid(tables.flatMap(t => [...t.rows].map(r => [...r.cells].map(c => c.textContent))));
  }
  function decode(buf) {
    const u = new Uint8Array(buf);
    if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder('windows-1251').decode(buf); }
  }
  async function read(file) {
    if (file.size > 25e6) throw new Error('Файл больше 25 МБ. Выгрузите выписку за меньший период.');
    const buf = await file.arrayBuffer(), u = new Uint8Array(buf), sig = String.fromCharCode(...u.slice(0, 5));
    if (sig === '%PDF-') {
      let rows;
      try { rows = await pdf(buf); } catch (e) { throw new Error(e?.name === 'PasswordException' ? 'Файл защищён паролем. Сохраните выписку без пароля.' : 'Не получилось открыть PDF. Попробуйте скачать выписку ещё раз.'); }
      if (!rows.length) throw new Error('В PDF нет текста, это скан или фото. Нужна выписка, скачанная из приложения банка.');
      return rows;
    }
    if (sig.startsWith('PK')) { try { return await xlsx(buf); } catch { throw new Error('Не получилось открыть Excel. Попробуйте выписку в PDF.'); } }
    if (u[0] === 0xd0 && u[1] === 0xcf) throw new Error('Это старый формат .xls. Скачайте выписку в PDF или сохраните как .xlsx.');
    const text = decode(buf);
    if (/<table|<html/i.test(text.slice(0, 5000))) return html(text);
    if (!/\d{2}[.\/-]\d{2}|\d{4}-\d{2}/.test(text)) throw new Error('Формат не подходит. Нужен PDF, Excel или CSV.');
    return St.csvRows(text);
  }
  window.Files = { read };
})();
