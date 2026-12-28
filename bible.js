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
        if (vctx && cur != null && m[3]) { spans.push([cur, +m[1], +m[2], V(m[3])]); cur = +m[2]; }   // “2 Chron 5:6–10, 13–6:2”
        else if (vctx && cur != null) spans.push([cur, +m[1], cur, m[2] ? V(m[2]) : +m[1]]);
        else { const c = +m[1], c2 = m[2] && m[2] !== 'end' ? +m[2] : c; spans.push([c, 1, c2, m[3] ? V(m[3]) : END]); cur = c2; }
      } else return spans.length && !strict ? { book, spans } : null;
    }
    return spans.length ? { book, spans } : null;
  }
  // Where the numbering of the Table of Lessons (that of the English Bibles) parts from that of the Vulgate, which both our texts keep: {book: {chapter: [[from verse, chapter there, difference]…]}}.
  // Made by comparing the Authorized Version, verse by verse, with the Douay, and read through at both ends of every Lesson (tools/numeracao.md). `no`: the present Lectionary, whose Old Testament mostly has the Hebrew numbers already
  const NUM = {1:{49:[[1,49,0],[32,49,-1]]},2:{40:[[1,40,0],[13,40,-1],[14,40,-2]]},4:{12:[[1,12,0],[16,13,-15]],13:[[1,13,1]]},6:{21:[[1,21,0],[14,21,-1],[15,21,0],[36,21,-1],[39,21,-2]]},9:{4:[[1,3,20],[2,4,0]],23:[[1,23,0],[29,24,-28]],24:[[1,24,1]]},20:{40:[[1,39,30],[6,40,-5]],41:[[1,40,19],[10,41,-9]]},23:{5:[[1,4,16],[2,5,-1]],6:[[1,6,0],[12,7,-11]],7:[[1,7,1]]},25:{5:[[1,5,0],[14,5,1]],6:[[1,6,1],[22,6,2]],11:[[1,11,0],[5,11,1]]},26:{1:[[1,1,0],[14,1,2],[15,1,4],[19,1,5],[21,1,6],[25,1,7],[27,1,8],[30,1,9]],2:[[1,2,0],[10,2,2],[15,2,3],[18,2,4]],3:[[1,3,0],[2,3,1],[8,3,2],[19,3,1],[24,3,2],[25,3,1],[27,3,2],[30,3,3]],4:[[1,4,0],[10,4,1],[17,4,2],[19,4,3],[20,4,4],[23,4,5]],5:[[1,5,0],[7,5,2],[14,5,3]],6:[[1,6,0],[20,6,1],[35,6,0]],7:[[1,7,0],[9,7,2],[10,7,1],[16,7,2],[31,7,4]],10:[[1,10,0],[12,10,2],[13,10,3],[18,10,4],[21,10,3]],11:[[1,11,0],[19,11,1],[21,11,2]],14:[[1,14,0],[17,14,1],[19,14,2],[22,14,1],[25,14,0]],15:[[1,15,0],[8,15,-1],[9,15,0],[15,15,1]],17:[[1,17,0],[5,17,-1],[10,17,-2],[16,17,-3],[21,17,-4],[25,17,-4],[27,17,-2],[29,17,-1]],18:[[1,18,0],[2,18,-1],[10,18,-2],[13,18,-1],[14,18,0]],19:[[1,19,0],[5,19,-1],[7,19,0],[18,19,-1],[19,19,-2],[21,19,-3]],21:[[1,21,0],[3,21,1],[11,21,2],[13,21,3]],22:[[1,22,0],[8,22,1],[13,22,2],[14,22,3],[19,22,5],[24,22,6]],23:[[1,23,0],[4,23,1],[5,23,0],[10,23,1],[12,23,4],[14,23,5],[17,23,6],[18,23,8],[19,23,9],[22,23,10]],24:[[1,24,0],[3,24,2],[4,24,3],[7,24,4],[9,24,5],[11,24,4],[15,24,5],[16,24,6],[19,24,7],[21,24,8],[23,24,9],[24,24,10],[30,24,11],[32,24,12],[33,24,13]],27:[[1,27,0],[3,27,1],[17,27,2],[21,27,3]],28:[[1,28,0],[7,28,2],[14,28,3],[15,28,4]],34:[[1,34,0],[11,34,1],[13,34,2],[15,34,3],[19,34,4],[22,34,5]],37:[[1,37,0],[7,37,1],[9,37,2],[10,37,1],[12,37,3],[13,37,4],[17,37,3],[19,37,2],[20,37,3]],38:[[1,38,0],[18,38,1],[29,38,3],[31,38,4],[33,38,5]],39:[[1,39,0],[5,39,1],[6,39,2],[7,39,3],[9,39,4],[14,39,5],[28,39,6]],43:[[1,43,0],[8,43,1],[18,43,2],[30,43,4]],44:[[1,44,0],[12,44,1],[13,44,0],[17,44,1],[21,44,2],[22,44,4]],48:[[1,48,0],[12,48,1],[16,48,2],[21,48,3]],50:[[1,50,0],[9,50,1],[15,50,2]],51:[[1,51,0],[2,51,1],[4,51,2],[6,51,3],[8,51,4],[12,51,5],[17,51,6],[19,51,7],[20,51,8]],16:[[1,16,0],[17,16,-1],[18,16,0]]},32:{4:[[1,3,97],[4,4,-3]]},33:{13:[[1,13,0],[16,14,-15]],14:[[1,14,1]]},37:{1:[[1,1,0],[17,2,-16]],2:[[1,2,1]]},42:{1:[[1,1,0],[15,2,-14]],2:[[1,2,1]]},45:{1:[[1,1,0],[4,1,1],[21,1,2],[22,1,1],[30,1,2],[42,1,1],[43,1,2],[46,1,3],[49,1,2],[52,1,3],[63,1,2],[64,1,3]]},47:{17:[[1,17,0],[15,17,-1]]},48:{9:[[1,8,38],[2,9,-1]]},50:{6:[[1,6,0],[51,6,1]]},51:{7:[[1,7,0],[56,7,-1]],14:[[1,14,0],[7,14,-1]]},59:{4:[[1,4,0],[12,4,-1]]},54:{13:[[1,13,0],[13,13,-1]]},17:{4:[[1,4,0],[5,4,1]]}}, NO = b => b >= 47 && b !== 54 || [25, 26, 42, 45].includes(b);
  function comum(p, no) {
    const B = p && NUM[p.book]; if (!B || no && !NO(p.book)) return p;
    const at = (c, v) => { const x = (B[c] || []).filter(y => y[0] <= v).pop(); return x ? [x[1], x[2] + v] : [c, v]; }, antes = ([c, v]) => v > 1 ? [c, v - 1] : [c - 1, END];
    return { book: p.book, spans: p.spans.map(([c1, v1, c2, v2]) => { const a = at(c1, v1), f = v2 === END ? (p.book === 4 && c2 === 12 ? [12, END] : B[c2 + 1] ? antes(at(c2 + 1, 1)) : [B[c2] ? B[c2][B[c2].length - 1][1] : c2, END]) : [at(c2, v2), antes(at(c2, v2 + 1))].sort((x, y) => x[0] - y[0] || x[1] - y[1])[1]; return [...a, ...f]; }) };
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
  // Where the parts of the Psalms are cut: the numbers are those of Coverdale; in the Portuguese (the Vulgate) the same cut falls after another verse. {Psalm: {last verse of the part: last verse there}}
  const CORTE = { 31: { 6: 5, 20: 18 }, 69: { 22: 21 }, 78: { 8: 7, 18: 17, 30: 29, 40: 39, 73: END }, 89: { 19: 18, 50: END, 51: END }, 105: { 44: END }, 106: { 46: END }, 139: { 11: 12 } };
  function psalmHTML(data, ref, lang) {
    const p = parse(ref, 21); if (!p) return '';
    const cut = (n, v) => lang === 'pt' && CORTE[n] && CORTE[n][v] || v;
    const vs = verses(data, p.spans.map(([c1, v1, c2, v2]) => c1 !== c2 ? [c1, v1, c2, v2] : [c1, v1 > 1 ? cut(c1, v1 - 1) + 1 : 1, c2, cut(c2, v2)]));
    const tt = data.tt ? p.spans.filter(([c1, v1]) => v1 === 1 && data.tt[c1] && !/^Aleluia\.?$/.test(data.tt[c1])).map(([c1]) => data.tt[c1]) : [];
    if (!vs.length) return '';
    return '<div class="bibtx bps">' + tt.map(t => `<p class="psv pst">${esc(t)}</p>`).join('') + vs.map(([c, v, t]) => `<p class="psv"><sup>${v}</sup>${esc(t).replace(/ \* /, ' <span class="r">*</span> ')}</p>`).join('') + '</div>';
  }
  // a verse of the Vulgate that runs on past the end of the Lesson: what follows the last words of the Lesson is not read
  const RESTO = { '53:15:26': /\s*(?:And whereas he saith|E quando diz):\s*$/ };
  function lessonHTML(data, p) {
    const vs = verses(data, p.spans); if (!vs.length) return '';
    { const u = vs[vs.length - 1], x = RESTO[p.book + ':' + u[0] + ':' + u[1]]; if (x) u[2] = u[2].replace(x, ''); }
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
        const p = k === 'ps' ? { book: 21 } : el.dataset.c ? comum(parse(x), el.dataset.c === 'no') : parse(x); if (!p) continue;
        const data = await load(L, p.book); if (!data) { falta = true; continue; }
        const q = k === 'ps' ? null : el.dataset.c ? parse(x) : p, outra = q && JSON.stringify(q.spans) !== JSON.stringify(p.spans) && verses(data, p.spans);
        parts.push(k === 'ps' ? psalmHTML(data, x, L) : lessonHTML(data, p) + (outra && outra.length ? `<p class="note">${L === 'pt' ? 'Números dos versículos conforme a Vulgata.' : 'The verses are numbered as in the Vulgate.'}</p>` : ''));
      }
      el.innerHTML = parts.filter(Boolean).join(OR);
      if (el.innerHTML) el.classList.add('on');
      if (falta) { delete el.dataset.done; document.dispatchEvent(new Event('bibfalta')); }   // the book did not come: it may be filled again (guardar.js says so to the reader)
    }
  }
  G.DWBible = { parse, comum, fill, load };
})(typeof window !== 'undefined' ? window : globalThis);
