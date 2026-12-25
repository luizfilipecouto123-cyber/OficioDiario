/* The booklet to fold: the text of the page as the reader has set it, on A5 pages (or half Letter), two on each side of a sheet, in the order of the fold.
   DWLivreto.pdf(root, meta, {papel: 'a4' | 'letter', arte, lit, dc, cor}) → {blob, paginas, folhas, cadernos}
   DWLivreto.ordem(n) → {b, N, cad, lados}: where the blank pages stand, the signatures, and the two pages of each side of paper.
   export.js reads the page and gives the paragraphs; pdfmake makes the pages; pdf-lib (vendor/, MIT) lays them two by two, asked for only here.
   The pages are laid out twice: the first time only to learn where each line of each paragraph ends. The second time no title is left at the foot of a page,
   and no verse or paragraph leaves one line alone on either side of the turning. */
(function (G) {
'use strict';
const PT = 11, ENTRE = 1.08, CAD = 40;         // the body, in points; the most pages in one signature (ten sheets: what folds flat, and what a common stapler takes)
const PAPEL = { a4: { w: 841.89, h: 595.28, pw: 419.53, ph: 595.28, pm: 'A5' }, letter: { w: 792, h: 612, pw: 396, ph: 612, pm: { width: 396, height: 612 } } };
const X = () => G.DWExport.pecas, R1 = n => Math.round(n * 10) / 10;

// ---------- the order of the pages ----------
// n pages of text, the cover among them. The back of the cover stays blank when that costs no sheet; the other blanks go to the end, up to a multiple of four
function ordem(n) {
  const b = n > 1 && n % 4 ? 1 : 0, N = Math.ceil((n + b) / 4) * 4, S = Math.ceil(N / CAD), f = N / 4, cad = [], lados = [];
  for (let i = 0; i < S; i++) cad.push((Math.floor(f / S) + (i < f % S ? 1 : 0)) * 4);   // several signatures: as even as may be
  const real = p => b ? (p === 1 ? 1 : p === 2 ? 0 : p - 1 <= n ? p - 1 : 0) : p <= n ? p : 0;   // the page of the text that stands at place p; 0 is blank
  let a = 1;
  for (const m of cad) { const z = a + m - 1; for (let i = 0; i < m / 2; i++) lados.push((i % 2 ? [a + i, z - i] : [z - i, a + i]).map(real)); a = z + 1; }
  return { b, N, cad, lados };
}

// ---------- the paragraphs, cut where their lines end ----------
const chars = r => r.br ? 0 : r.t.length;
function corta(runs, from, to) {
  const o = []; let n = 0;
  for (const r of runs) {
    if (r.br) { if (n > from && n < to) o.push(r); continue; }
    const a = Math.max(0, from - n), z = Math.min(r.t.length, to - n); if (z > a) o.push(Object.assign({}, r, { t: r.t.slice(a, z) })); n += r.t.length;
  }
  return o;
}
// the lines of a paragraph already laid out: where each begins. Within a line each word begins where the one before it ended
function linhas(b, I) {
  const L = [0], T = [], total = b.runs.reduce((s, r) => s + chars(r), 0); let n = 0, p = null;
  for (const i of I) { if (p && (p.lineEnd || Math.abs(i.x - p.x - p.width) > .02) && n > L[L.length - 1]) { if (p.lineEnd) T.push(L.length); L.push(n); } n += i.text.length; p = i; }
  return n === total ? { L, T: T.length ? T : null } : null;   // T: the lines that begin a line of verse
}
const diz = b => b.runs.map(r => r.t || '').join(''), todo = (b, f) => b.runs.every(r => r.br || !r.t.trim() || f(r));
// what goes with the words that follow it: a title, a rubric, a reference, the name of who speaks, the announcement of a Lesson, a versicle with its response
const segue = (b, n) => !!b.h || !!b.k || n <= 4 && todo(b, r => r.c === 'red') || n < 2 && todo(b, r => r.b && r.c === 'ink') && /[^.,;:!?…)”"’\s]\s*$/.test(diz(b)) ||
  n <= 2 && (/^\s*℣(?![\s\S]*℟)|^\s*(Oremos|Let us pray)\b/.test(diz(b)) || /:\s*$/.test(diz(b)) && n < 2 || b.align === 'center' || todo(b, r => r.i));
// the page as a row of pieces that are not to be broken (or, the middle of a long paragraph, that may be): {b, wraps, keep, livre, n}
function pedacos(B, wraps, out, M) {
  for (const b of B) {
    if (b.box) { pedacos(b.blocks, wraps.concat(b), out, M); continue; }
    if (!M) {
      b.nota = !b.h && todo(b, r => r.c === 'faint');            // a note to what stands above it: the metre, the source, the meaning of a stanza
      const i = b.runs.findIndex(r => r.br); if (i > 0 && /^[\s℣℟]+$/.test(diz({ runs: b.runs.slice(0, i) }))) b.runs.splice(i, 1);   // the sign and its words on one line
    }
    b.runs.forEach(r => { if (r.br) return; if (r.c === 'faint') r.c = 'soft'; if (!r.sup) r.s = Math.max(r.s, 8.5); if (r.up) { r.t = r.t.toUpperCase(); r.up = false; } });
    if (b.align === 'justify') b.align = 'left';
    const m = M && M.get(b), L = m && m.L, n = L ? L.length : 1, fim = 1e9, u = out[out.length - 1], keep = b.nota ? !!u && u.keep : segue(b, n);
    if (b.nota && u) u.keep = true;
    if (b.align === 'right' && n > 1) b.align = 'left';
    if (!L || n < 6 || m.T && n < 9) { out.push({ b, wraps, keep, livre: !!M && !L, n }); continue; }
    const p = (i, j, o) => out.push(Object.assign({ b: Object.assign({}, b, { runs: corta(b.runs, L[i], j < n ? L[j] : fim), mt: i ? 0 : b.mt, mb: j < n ? 0 : b.mb, ind: i ? 0 : b.ind }), wraps, n: j - i }, o));
    if (!m.T) { p(0, 2, {}); if (n > 4) p(2, n - 2, { livre: true }); p(n - 2, n, {}); continue; }
    const gr = i => { let c = 0; for (const r of b.runs) { c += chars(r); if (c > L[i] && r.t && r.t.trim()) return !!r.b; } return false; };
    const C = m.T.filter((x, k) => x > 1 && x < n - 1 && !(gr(x) && !gr(k ? m.T[k - 1] : 0)));   // verse: only between its lines, and never between what one says and what all answer
    [0, ...C].forEach((i, k) => p(i, k < C.length ? C[k] : n, (k < C.length ? C[k] : n) - i > 12 ? { livre: true } : {}));
  }
  return out;
}
// the first and the last piece of each box carry its margins; the pieces of one box that go together share one table
function limites(P) { const V = new Map(); P.forEach((p, i) => p.wraps.forEach(w => { const v = V.get(w); if (v) v[1] = i; else V.set(w, [i, i]); })); P.forEach((p, i) => { p.i = i; }); return V; }
// a line with a large initial keeps the same distance to the next as all the others (Alegreya: 1.016 above the line, .345 below)
function regra(nd) { if (nd.text.length > 1) nd.text.forEach(t => { const s = t.fontSize; if (s > PT * 1.3) t.lineHeight = (ENTRE * PT * 1.361 + (s - PT) * 1.016) / (s * 1.361); }); return nd; }
function desenha(P, V, d, cap) {
  const o = [];
  for (let i = 0; i < P.length;) {
    const w = P[i].wraps[d]; let j = i + 1;
    if (!w) { const nd = regra(X().nodePdf(P[i].b)); if (cap) cap(P[i].b, nd); o.push(nd); i = j; continue; }
    while (j < P.length && P[j].wraps[d] === w) j++;
    const [a, z] = V.get(w), q = P.slice(i, j), ini = q[0].i === a, fim = q[q.length - 1].i === z;
    o.push(X().boxPdf(Object.assign({}, w, { mt: ini ? w.mt : 0, pt: ini ? w.pt : 0, mb: fim ? w.mb : 0, pb: fim ? w.pb : 0 }), desenha(q, V, d + 1, cap))); i = j;
  }
  return o;
}
function corpo(P) {
  const V = limites(P), o = []; let g = [], n = 0;
  const fecha = () => { if (g.length) o.push(g.length === 1 && g[0].livre ? { stack: desenha(g, V, 0) } : { stack: desenha(g, V, 0), unbreakable: true }); g = []; n = 0; };
  for (const p of P) { if (p.livre) fecha(); g.push(p); n += p.n; if (!(p.keep && n < 16)) fecha(); }
  fecha(); return o;
}

// ---------- the cover ----------
// the cloth of the day, or of the subject: [cloth, drawing, gold of the drawing, colour of the lines on the paper]
const PANO = { green: ['#1f4a2c', '#efe6c6', '#e0bd6c'], violet: ['#3a1c57', '#f3e6c4', '#e0bd6c'], red: ['#7a1012', '#f6e6c8', '#e0bd6c'], rose: ['#8f3f5c', '#fdeedd', '#f3d38a'], black: ['#1f1c1b', '#d9d2c4', '#c9b27a'], blue: ['#173f70', '#efe6c6', '#e0bd6c'],
  gold: ['#fffdf6', '#7a4f0c', '#b5801a', '#b5801a'], white: ['#f9f5ea', '#6b4413', '#a06a14', '#a06a14'], silver: ['#e9e9e6', '#4a4f57', '#6f7682', '#6f7682'], whitem: ['#fdfdfb', '#1d4a8c', '#2f66ad', '#1d4a8c'] };
const COR = { carmim: '#a54546', vinho: '#7d1f2d', azul: '#2f5d9e', noite: '#2e3a63', ouro: '#94691a', verde: '#3c6b48', roxo: '#5f3488', petroleo: '#2c6870', rosa: '#a34a6d', cinza: '#5b5652', terra: '#7a4f26' };
const pano = o => { const p = PANO[o.lit] || [COR[o.dc] || COR.vinho, '#f6ecd6', '#f0d28e']; return { pano: p[0], fio: p[1], ouro: p[2], linha: p[3] || p[0] }; };
// the drawings of arte.js take their colours from the page: here from the cloth
function tinge(svg, C) {
  const V = { '--art-gold': C.ouro, '--gold': C.ouro, '--art-bg': C.pano, '--card': C.pano, '--art-flame': C.ouro, '--art-rose': C.ouro };
  for (let i; (i = svg.indexOf('var(')) >= 0;) {
    let j = i + 4, n = 1; for (; j < svg.length && n; j++) n += svg[j] === '(' ? 1 : svg[j] === ')' ? -1 : 0;
    const x = svg.slice(i + 4, j - 1), k = x.indexOf(','), nm = (k < 0 ? x : x.slice(0, k)).trim();
    svg = svg.slice(0, i) + (V[nm] || (k < 0 ? 'none' : x.slice(k + 1).trim())) + svg.slice(j);
  }
  return svg.replace(/currentColor/g, C.fio).replace(/--i:[^;"]*;?/g, '').replace(/ (class|pathLength|aria-[a-z]+|focusable|role)="[^"]*"/g, '').replace(/ style=""/g, '');
}
function capa(m, o, P, mx) {
  const C = pano(o), W = P.pw, H = P.ph, cx = W / 2, aw = 104, y0 = 54, y1 = 326, r = 190;
  const arco = (a, t, b) => { const s = y0 + 171 + t, h = R1(Math.sqrt(r * r - (r - a) * (r - a))); return `M${R1(cx - a)} ${b}V${s}A${r} ${r} 0 0 1 ${cx} ${R1(s - h)}A${r} ${r} 0 0 1 ${R1(cx + a)} ${s}V${b}Z`; };
  let art = '';
  const x = /<svg[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/.exec(o.arte || '');
  if (x) {
    const [vx, vy, vw, vh] = x[1].split(/[\s,]+/).map(Number), ic = vw <= 48, k = Math.min((ic ? 96 : 170) / vw, (ic ? 110 : 176) / vh), sw = /stroke-width="([\d.]+)"/.exec(o.arte);   // a sign is drawn smaller than a drawing
    art = `<g transform="translate(${R1(cx - k * (vx + vw / 2))} ${R1(222 - k * (vy + vh / 2))}) scale(${Math.round(k * 1000) / 1000})" fill="none" stroke="${C.fio}" stroke-width="${sw ? sw[1] : 1.6}" stroke-linecap="round" stroke-linejoin="round">${tinge(x[2], C)}</g>`;
  }
  const f = i => `M${i} ${i}H${R1(W - i)}V${R1(H - i)}H${i}Z`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${f(26)}" fill="none" stroke="${C.linha}" stroke-width="1.6"/><path d="${f(31)}" fill="none" stroke="${C.linha}" stroke-width=".5"/>` +
    `<path d="${arco(aw, 0, y1)}" fill="${C.pano}" stroke="${C.linha}" stroke-width="1"/><path d="${arco(aw - 6, 3, y1 - 6)}" fill="none" stroke="${C.ouro}" stroke-width=".8"/>${art}</svg>`;
  const fio = { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="8" viewBox="0 0 120 8"><path d="M0 4H50M70 4H120" stroke="${C.linha}" stroke-width=".7"/><path d="M56 4L60 0L64 4L60 8Z" fill="${C.linha}"/></svg>`, alignment: 'center', margin: [0, 9, 0, 9] };
  // the Hour, the devotion or the text is the title; beneath it the day, or the part of the devotion
  const t = m.hora || m.name || m.of || '', sub = m.hora ? m.name : m.parte && m.parte !== t ? m.parte : '', cima = !m.hora && m.of && m.of !== t ? m.of : '', tm = t.length > 44 ? 17 : t.length > 22 ? 22 : 29, F = [], S = X().COL.soft;
  if (cima) F.push({ text: cima, font: 'SC', fontSize: 9.5, characterSpacing: .6, color: S, margin: [0, 0, 0, 4] });
  F.push({ text: t, font: 'SC', fontSize: tm, color: X().COL.ink, characterSpacing: .5, lineHeight: 1 });
  if (m.forma) F.push({ text: m.forma, italics: true, fontSize: 12, color: S });
  F.push(fio);
  if (sub) F.push({ text: sub, fontSize: sub.length > 60 ? 13 : 16, lineHeight: 1.05 });
  if (m.rank && m.rank.length <= 90) F.push({ text: m.rank, italics: true, fontSize: 10.5, color: S, margin: [0, 3, 0, 0] });
  if (m.date) F.push({ text: m.date, font: 'SC', fontSize: 9.5, characterSpacing: .4, color: S, margin: [0, 8, 0, 0] });
  if (o.cor) F.push({ text: o.cor, italics: true, fontSize: 9.5, color: S, margin: [0, 2, 0, 0] });
  const D = [{ svg, width: W, absolutePosition: { x: 0, y: 0 } }];
  if (m.colophon) D.push({ text: m.colophon.split(' · ')[0], font: 'SC', fontSize: 9, characterSpacing: .6, color: C.linha, alignment: 'center', absolutePosition: { x: mx, y: H - 64 } });
  D.push({ stack: F, alignment: 'center', margin: [12, y1 + 20 - 46, 12, 0] });
  return D;
}

// ---------- the PDF ----------
let LIB = null;
function pdflib(base) {
  return LIB || (LIB = new Promise((ok, no) => {
    if (G.PDFLib) return ok(G.PDFLib);
    const s = document.createElement('script'); s.src = base + 'vendor/pdf-lib.min.js'; s.onload = () => ok(G.PDFLib); s.onerror = () => no(new Error('pdf-lib')); document.head.appendChild(s);
  }).catch(e => { LIB = null; throw e; }));
}
// the page as it stands. Where grupo.js tells who says each line, the answers of the People come in bold: it writes on the text, so it is given a copy, in the page only while it is read
function le(root) {
  const f = G.DWGrupo && G.DWGrupo.donos; if (!f) return G.DWExport.read(root);
  const c = root.cloneNode(true); root.after(c);
  try { f(c); return G.DWExport.read(c, true); } catch (e) { console.warn(e); return G.DWExport.read(root); } finally { c.remove(); }
}
async function pdf(root, meta, o) {
  o = o || {}; const P = PAPEL[o.papel] || PAPEL.a4, base = o.base || '', E = X(), mx = P === PAPEL.a4 ? 44 : 38;
  const [L] = await Promise.all([pdflib(base), E.lib(base)]);
  const nome = G.DWExport.title(meta), doc = (content, header, footer) => ({
    pageSize: P.pm, pageMargins: [mx, 46, mx, 44], info: { title: [nome, meta.date].filter(Boolean).join(' · ') },
    defaultStyle: { font: 'Alegreya', fontSize: PT, lineHeight: ENTRE, color: E.COL.ink }, header, footer, content
  });
  const B = E.em(PT, () => le(root));
  // first: only the lines. Once they are laid out the making of the file is given up, at the foot of the first page
  const M = new Map(), I = new Map(), PARA = {};
  const P0 = pedacos(B, [], []), V0 = limites(P0);
  const cap = (b, nd) => { let v; Object.defineProperty(nd, '_inlines', { configurable: true, enumerable: true, get: () => v, set: a => { v = a; if (a && a.length) I.set(b, a.slice()); } }); };
  const c0 = E.em(PT, () => desenha(P0, V0, 0, cap));
  try { await G.pdfMake.createPdf(doc(c0, null, () => { throw PARA; })).getBlob(); } catch (e) { if (e !== PARA) throw e; }
  I.forEach((a, b) => { const l = linhas(b, a); if (l) M.set(b, l); });
  // then the pages. Their number is known only when header and foot are written: with it, the place of each in the booklet
  const c = E.em(PT, () => corpo(pedacos(B, [], [], M))); c[0].pageBreak = 'before';
  let n = 0; const place = (p, q) => { n = q; return p === 1 ? 1 : p + ordem(q).b; };
  const head = (p, q) => { const k = place(p, q); return p === 1 ? null : { text: k % 2 ? meta.date || meta.parte || meta.short || nome : meta.short || nome, alignment: k % 2 ? 'right' : 'left', font: 'SC', fontSize: 7.5, characterSpacing: .4, color: E.COL.soft, margin: [mx, 24, mx, 0] }; };
  const foot = (p, q) => { const k = place(p, q); return p === 1 ? null : { text: String(k), alignment: 'center', font: 'SC', fontSize: 9, color: E.COL.soft, margin: [0, 13, 0, 0] }; };
  if (meta.colophon) c.push({ text: meta.colophon, fontSize: 8, italics: true, color: E.COL.soft, alignment: 'center', margin: [0, 18, 0, 0] });
  const pag = await G.pdfMake.createPdf(doc(capa(meta, o, P, mx).concat(c), head, foot)).getBlob();
  // two by two on the sheet
  const D = await L.PDFDocument.create(), S = await D.embedPdf(await pag.arrayBuffer(), Array.from({ length: n }, (_, i) => i)), Q = ordem(n), half = P.w / 2;
  D.setTitle([nome, meta.date].filter(Boolean).join(' · ')); D.setAuthor(meta.colophon || ''); D.setCreator(meta.colophon || ''); D.setLanguage(document.documentElement.lang || 'pt-BR');
  const vp = D.catalog.getOrCreateViewerPreferences(); vp.setDuplex(L.Duplex.DuplexFlipShortEdge); vp.setPrintScaling(L.PrintScaling.None); vp.setDisplayDocTitle(true);
  for (const lado of Q.lados) { const g = D.addPage([P.w, P.h]); lado.forEach((k, i) => { if (k) g.drawPage(S[k - 1], { x: i * half + (half - P.pw) / 2, y: 0, width: P.pw, height: P.ph }); }); }
  return { blob: new Blob([await D.save()], { type: 'application/pdf' }), paginas: Q.N, folhas: Q.N / 4, cadernos: Q.cad, texto: n };
}
G.DWLivreto = { pdf, ordem, CAD, PT };
})(window);
