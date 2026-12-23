// Full text of the Psalms and Lessons: references parsed and filled in after a page renders.
// English: Coverdale Psalter (1662) and Douay-Rheims (Challoner). Portuguese: Figueiredo (Psalms, Proverbs 1-19). Files: data/bible/<lang>/<book>.js
(function (G) {
  const BK = { Gen: 1, Ex: 2, Exod: 2, Lev: 3, Num: 4, Deut: 5, Josh: 6, Judg: 7, Ruth: 8, '1 Sam': 9, '2 Sam': 10, '1 Kings': 11, '2 Kings': 12, '1 Chron': 13, '2 Chron': 14, Ezra: 15, Neh: 16, Tob: 17, Jdt: 18, Esth: 19, Job: 20, Ps: 21, Prov: 22, Eccles: 23, Eccl: 23, Song: 24, Wis: 25, Sir: 26, Ecclus: 26, Is: 27, Isa: 27, Jer: 28, Lam: 29, Bar: 30, Ezek: 31, Dan: 32, Hos: 33, Joel: 34, Amos: 35, Obad: 36, Jon: 37, Jonah: 37, Mic: 38, Nah: 39, Hab: 40, Zeph: 41, Hag: 42, Zech: 43, Mal: 44, '1 Mac': 45, '2 Mac': 46, '1 Macc': 45, '2 Macc': 46, Mt: 47, Matt: 47, Mk: 48, Mark: 48, Lk: 49, Luke: 49, Jn: 50, John: 50, Acts: 51, Rom: 52, '1 Cor': 53, '2 Cor': 54, Gal: 55, Eph: 56, Phil: 57, Col: 58, '1 Thes': 59, '2 Thes': 60, '1 Thess': 59, '2 Thess': 60, '1 Tim': 61, '2 Tim': 62, Tit: 63, Titus: 63, Philem: 64, Phlm: 64, Philm: 64, Heb: 65, Jas: 66, '1 Pet': 67, '2 Pet': 68, '1 Jn': 69, '2 Jn': 70, '3 Jn': 71, Jude: 72, Rev: 73 };
  const END = 1e9;
  // "Gen 31:1–9, 14–21", "1 Cor 10–11:1", "Bar 4:36–5:end", "Jon 3 & 4", "Acts 3:1–16 (17–end)" -> {book, spans:[[c1,v1,c2,v2]]}
  function parse(ref, book, strict) { // strict: null unless the whole reference was understood (QA)
    // "94–(95)": the Psalm in brackets is optional; it is printed, and the reader may omit it
    let r = String(ref || '').replace(/([–-])\s*\((\d+)\)/g, '$1$2').replace(/[()]/g, ' ').replace(/[–—]/g, '-').replace(/\s*&\s*/g, ', ').replace(/\s+/g, ' ').trim();
    if (!book) { const m = r.match(/^((?:[1-3] )?[A-Z][a-z]+)\.?\s+(.*)$/); if (!m) { const b = BK[r.replace(/\.$/, '')]; return b ? parse('', b) : null; } if (!BK[m[1]]) return null; book = BK[m[1]]; r = m[2]; }
    const spans = []; let cur = null, vctx = false;
    if (!r && [36, 64, 70, 71, 72].includes(book)) return { book, spans: [[1, 1, 1, END]] }; // "Obad", "Jude": the whole book
    if ([36, 64, 70, 71, 72].includes(book) && !/:/.test(r)) { cur = 1; vctx = true; }
    for (let s of r.split(/\s*[,;]\s*|\s+(?=\d)/)) {
      s = s.replace(/(\d)[a-d]\b/g, '$1').trim(); if (!s) continue; let m;
      const V = x => x === 'end' ? END : +x;
      if ((m = s.match(/^(\d+):(\d+|end)(?:-(?:(\d+):)?(\d+|end))?$/))) {
        const c = +m[1], v1 = m[2] === 'end' ? 1 : +m[2], c2 = m[3] ? +m[3] : c, v2 = m[4] ? V(m[4]) : (m[2] === 'end' ? END : v1);
        spans.push([c, v1, c2, v2]); cur = c2; vctx = true;
      } else if ((m = s.match(/^(\d+)(?:-(\d+|end)(?::(\d+|end))?)?$/))) {
        if (vctx && cur != null) spans.push([cur, +m[1], cur, m[2] ? V(m[2]) : +m[1]]);
        else { const c = +m[1], c2 = m[2] && m[2] !== 'end' ? +m[2] : c; spans.push([c, 1, c2, m[3] ? V(m[3]) : END]); cur = c2; }
      } else return spans.length && !strict ? { book, spans } : null;
    }
    return spans.length ? { book, spans } : null;
  }
  const CACHE = { en: {}, pt: {} }, WAIT = {};
  G.__BIBCB = (lang, n, data) => { CACHE[lang][n] = data; (WAIT[lang + n] || []).forEach(f => f()); delete WAIT[lang + n]; };
  function load(lang, n) {
    if (CACHE[lang][n]) return Promise.resolve(CACHE[lang][n]);
    return new Promise(res => {
      const k = lang + n; if (WAIT[k]) { WAIT[k].push(() => res(CACHE[lang][n])); return; }
      WAIT[k] = [() => res(CACHE[lang][n])];
      const s = document.createElement('script'); s.src = `data/bible/${lang}/${n}.js`; s.async = true;
      s.onerror = () => { (WAIT[k] || []).forEach(f => f()); delete WAIT[k]; };
      document.head.appendChild(s);
    });
  }
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function verses(data, spans) {
    const out = [];
    for (const [c1, v1, c2, v2] of spans) for (let c = c1; c <= c2; c++) {
      const ch = data.ch[c]; if (!ch) continue;
      // a reference that starts past the end of a chapter (another versification) starts at its last verse
      const a = c === c1 ? Math.min(v1, ch.length) : 1, b = Math.min(c === c2 ? v2 : END, ch.length);
      for (let v = a; v <= b; v++) if (ch[v - 1]) out.push([c, v, ch[v - 1]]);
    }
    return out;
  }
  function psalmHTML(data, ref) {
    const p = parse(ref, 21); if (!p) return '';
    const vs = verses(data, p.spans);
    const tt = data.tt ? p.spans.filter(([c1, v1]) => v1 === 1 && data.tt[c1]).map(([c1]) => data.tt[c1]) : [];
    if (!vs.length) return '';
    return '<div class="bibtx bps">' + tt.map(t => `<p class="psv pst">${esc(t)}</p>`).join('') + vs.map(([c, v, t]) => `<p class="psv"><sup>${v}</sup>${esc(t).replace(/ \* /, ' <span class="r">*</span> ')}</p>`).join('') + '</div>';
  }
  function lessonHTML(data, p) {
    const vs = verses(data, p.spans); if (!vs.length) return '';
    let o = '', lastC = null;
    for (const [c, v, t] of vs) {
      if (c !== lastC) { if (lastC !== null) o += '</p>'; o += '<p class="lv">'; if (lastC !== null || p.spans.length > 1 && c !== p.spans[0][0]) o += `<span class="chn">${c}</span> `; lastC = c; }
      o += `<sup>${v}</sup>${esc(t)} `;
    }
    return '<div class="bibtx bles">' + o + '</p>' + '</div>';
  }
  // Fill every placeholder <div class="bib" data-k="ps|les" data-r="ref"> under root
  async function fill(root, lang) {
    if (!root) return;
    const L = lang === 'pt' ? 'pt' : 'en';
    for (const el of root.querySelectorAll('.bib:not([data-done])')) {
      el.dataset.done = 1;
      const k = el.dataset.k, r = el.dataset.r, OR = `<p class="rub">${L === 'pt' ? 'ou' : 'or'}</p>`;
      // "113–114 or 118", "Ex 18:13–26 or Is 49:14–25": every alternative is printed, divided by a rubric
      const parts = []; let falta = false;
      for (const x of r.split(/\s+or\s+/)) {
        const p = k === 'ps' ? { book: 21 } : parse(x); if (!p) continue;
        const data = await load(L, p.book); if (!data) { falta = true; continue; }
        parts.push(k === 'ps' ? psalmHTML(data, x) : lessonHTML(data, p));
      }
      el.innerHTML = parts.filter(Boolean).join(OR);
      if (el.innerHTML) el.classList.add('on');
      if (falta) { delete el.dataset.done; document.dispatchEvent(new Event('bibfalta')); }   // the book did not come: it may be filled again (guardar.js says so to the reader)
    }
  }
  G.DWBible = { parse, fill, load };
})(typeof window !== 'undefined' ? window : globalThis);
