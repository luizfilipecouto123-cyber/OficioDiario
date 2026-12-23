/* Export of an Office exactly as the reader has set it: the alternatives chosen, the optional parts opened or left shut.
   One reading of the page serves two outputs, a PDF (pdfmake, with the site's own Alegreya) and plain text.
   The reading goes by the computed style of each element, so what the CSS shows (red rubrics, italics, small capitals,
   hanging indents, ℣ and ℟ drawn by ::before) is what the PDF prints, in either theme. */
(function (G) {
'use strict';
let PT = 10.5;                                              // body size of the PDF, in points (A5 page); the booklet asks for its own, by em()
const em = (pt, f) => { const o = PT; PT = pt; try { return f(); } finally { PT = o; } };
const COL = { red: '#a54546', ink: '#241f1d', soft: '#615955', faint: '#958b85', redb: '#dcb4b4' };
const SYM = /([\u2123\u211F\u2720\u271D\u2666\u2192\u21BA])/; // signs Alegreya lacks: printed from a DejaVu subset
const SKIP = '.pills,.ioh,button,.thumb,.lnk,script,style,svg,.dnav,.xskip';
// the PDF library (pdfmake 0.3.15, MIT: vendor/LICENSE-pdfmake.txt) is the site's own copy, fetched only when a PDF is asked for
const LIBURL = 'vendor/pdfmake.min.js';
const FONTS = ['Alegreya-Regular', 'Alegreya-Bold', 'Alegreya-Italic', 'Alegreya-BoldItalic', 'AlegreyaSC-Regular', 'AlegreyaSC-Bold', 'DWSymbols'];

// ---------- reading the page ----------
function rgba(s) { const m = (String(s).match(/[\d.]+/g) || ['0', '0', '0']).map(Number); if (m.length < 4) m[3] = 1; return m; }
function palette(root) {
  const P = {};
  [['red', '--red'], ['ink', '--ink'], ['soft', '--soft'], ['faint', '--faint'], ['redb', '--red-b']].forEach(([k, v]) => {
    const s = document.createElement('span'); s.style.color = `var(${v})`; root.appendChild(s); P[k] = rgba(getComputedStyle(s).color); s.remove();
  });
  return P;
}
function nearest(P, c) {
  const x = rgba(c); if (x[3] === 0) return null;
  let best = 'ink', bd = Infinity;
  for (const k in P) { const p = P[k], d = (p[0] - x[0]) ** 2 + (p[1] - x[1]) ** 2 + (p[2] - x[2]) ** 2 + ((p[3] - x[3]) * 255) ** 2; if (d < bd) { bd = d; best = k; } }
  return best;
}
function pseudo(el, which) {
  const c = getComputedStyle(el, which).content;
  if (!c || c === 'none' || c === 'normal') return '';
  const m = c.match(/^"([\s\S]*)"$/);
  return m ? m[1].replace(/\\([0-9a-f]{1,6})\s?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/\\(.)/g, '$1') : '';
}

function read(root, povo) {   // povo: what the People answer (data-dono, grupo.js) in bold, where the page does not print it so
  const base = parseFloat(getComputedStyle(root).fontSize) || 18, k = PT / base, P = palette(root), SC = new WeakMap();
  const pt = px => Math.round((parseFloat(px) || 0) * k * 10) / 10;
  const cs = el => { let s = SC.get(el); if (!s) { s = getComputedStyle(el); SC.set(el, s); } return s; };
  const hidden = el => el.matches(SKIP) || cs(el).display === 'none' || cs(el).visibility === 'hidden';
  const inline = el => /^inline/.test(cs(el).display) || el.classList.contains('dc') || el.tagName === 'BR';
  function style(el) {
    const s = cs(el), d = povo && el.closest('[data-dono]');
    const st = {
      b: parseInt(s.fontWeight, 10) >= 600, i: s.fontStyle === 'italic', c: nearest(P, s.color) || 'ink',
      s: Math.round(parseFloat(s.fontSize) * k * 10) / 10,
      sc: /Alegreya SC|Cinzel/.test(s.fontFamily) || /small-caps/.test(s.fontVariantCaps || s.fontVariant || ''),
      up: s.textTransform === 'uppercase', sup: s.verticalAlign === 'super' || el.tagName === 'SUP',
      ls: s.letterSpacing === 'normal' ? 0 : pt(s.letterSpacing)
    };
    if (d && d.dataset.dono === 'povo' && st.c === 'ink') { st.b = true; st.i = false; }
    return st;
  }
  function push(out, t, st) {
    if (!t) return;
    String(t).split(SYM).forEach((p, i) => { if (p) out.push(Object.assign({ t: p, y: i % 2 === 1 }, st)); });
  }
  function runs(nodes, out) {
    for (const n of nodes) {
      if (n.nodeType === 3) { push(out, n.nodeValue.replace(/[\t\n\r ]+/g, ' '), style(n.parentElement)); continue; }
      if (n.nodeType !== 1 || hidden(n)) continue;
      if (n.tagName === 'BR') { out.push({ t: '\n', br: 1 }); continue; }
      push(out, pseudo(n, '::before'), style(n));
      if (n.classList.contains('dc')) {                  // the drop capital: printed as a large red initial in the line
        const st = style(n.querySelector('span') || n); st.s = Math.min(st.s, PT * 1.7); st.b = true; push(out, n.textContent.trim(), st);
      } else runs(n.childNodes, out);
      push(out, pseudo(n, '::after'), style(n));
      if (n.classList.contains('vm')) push(out, '\u00A0 ', style(n)); // ℣ and ℟ stand apart from the words
      else if (n.classList.contains('pil') || n.tagName === 'SUP') push(out, ' ', style(n));
    }
  }
  function para(el, anon) {
    const s = cs(el), a = s.textAlign;
    return { runs: [], align: a === 'center' ? 'center' : a === 'right' || a === 'end' ? 'right' : a === 'justify' ? 'justify' : 'left', ind: anon ? 0 : pt(s.textIndent), mt: 0, mb: 0, ml: 0, mr: 0 };
  }
  function blocks(el, out) {
    let p = null;
    const flush = () => { if (p && tidy(p.runs)) out.push(p); p = null; };
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { if (n.nodeValue.trim()) { p = p || para(el, true); runs([n], p.runs); } continue; }
      if (n.nodeType !== 1 || hidden(n)) continue;
      if (inline(n)) { p = p || para(el, true); runs([n], p.runs); continue; }
      flush(); block(n, out);
    }
    flush();
  }
  function block(el, out) {
    const s = cs(el);
    const side = w => parseFloat(s['border' + w + 'Width']) > .5 && s['border' + w + 'Style'] !== 'none' ? nearest(P, s['border' + w + 'Color']) : null;
    const bl = side('Left'), br = side('Right');
    const deep = [...el.children].some(c => !hidden(c) && !inline(c));
    const inner = [];
    if (deep) blocks(el, inner);
    else { const p = para(el); push(p.runs, pseudo(el, '::before'), style(el)); runs(el.childNodes, p.runs); if (tidy(p.runs)) inner.push(p); }
    if (!inner.length) return;
    // headings, and the lines that head a Psalm or a Canticle, are kept with what follows them
    const h = el.matches('.pslist li, .pslist .c, .ctitle') ? 3 : !deep && /^H[1-4]$/.test(el.tagName) ? +el.tagName[1] : 0;
    if (h) inner[0].h = h;
    if (el.matches('.bles')) inner[inner.length - 1].k = 1;   // the words that announce a Lesson: the booklet keeps them with it
    if (bl || br) {
      out.push({ box: 1, blocks: inner, l: bl, r: br, lw: pt(s.borderLeftWidth), rw: pt(s.borderRightWidth), mt: pt(s.marginTop), mb: pt(s.marginBottom), ml: pt(s.marginLeft), mr: pt(s.marginRight), pl: pt(s.paddingLeft), pr: pt(s.paddingRight), pt: pt(s.paddingTop), pb: pt(s.paddingBottom) });
      return;
    }
    const ml = pt(s.marginLeft) + pt(s.paddingLeft), mr = pt(s.marginRight) + pt(s.paddingRight);
    inner.forEach(b => { b.ml += ml; b.mr += mr; });
    inner[0].mt = Math.max(inner[0].mt, pt(s.marginTop) + pt(s.paddingTop));
    const z = inner[inner.length - 1]; z.mb = Math.max(z.mb, pt(s.marginBottom) + pt(s.paddingBottom));
    out.push(...inner);
  }
  const out = [];
  blocks(root, out);
  collapse(out);
  return out;
}
// white space as the browser lays it out: none at the start or end of a line, never two together; same styles merged
function tidy(R) {
  let prev = '\n';
  for (const r of R) {
    if (r.br) { prev = '\n'; continue; }
    if (/[ \n]$/.test(prev)) r.t = r.t.replace(/^ +/, '');
    if (r.t) prev = r.t;
  }
  for (let i = R.length - 1, next = '\n'; i >= 0; i--) { const r = R[i]; if (r.br) { next = '\n'; continue; } if (next === '\n') r.t = r.t.replace(/ +$/, ''); if (r.t) next = r.t; }
  for (let i = R.length - 1; i >= 0; i--) if (!R[i].br && !R[i].t) R.splice(i, 1);
  while (R.length && R[R.length - 1].br) R.pop();
  for (let i = R.length - 1; i > 0; i--) {
    const a = R[i - 1], b = R[i];
    if (!a.br && !b.br && a.y === b.y && a.b === b.b && a.i === b.i && a.c === b.c && a.s === b.s && a.sc === b.sc && a.up === b.up && a.sup === b.sup && a.ls === b.ls) { a.t += b.t; R.splice(i, 1); }
  }
  return R.some(r => r.t && r.t.trim());
}
// adjoining vertical margins collapse, as in CSS
function collapse(B) {
  for (let i = 1; i < B.length; i++) { const g = Math.max(B[i - 1].mb, B[i].mt); B[i - 1].mb = 0; B[i].mt = g; }
  B.forEach(b => { if (b.box) collapse(b.blocks); });
}

// ---------- PDF ----------
function runPdf(r) {
  if (r.br) return { text: '\n' };
  const o = { text: r.up ? r.t.toUpperCase() : r.t };
  if (r.b) o.bold = true; if (r.i) o.italics = true; if (r.c !== 'ink') o.color = COL[r.c] || COL.ink;
  if (Math.abs(r.s - PT) > .05) o.fontSize = r.s;
  if (r.y) o.font = 'Sym'; else if (r.sc) o.font = 'SC';
  if (r.sup) o.fontSize = Math.max(6.5, PT * .72);      // verse numbers: small and red, on the line rather than raised
  if (r.ls) o.characterSpacing = r.ls;
  return o;
}
// a block with a rule at its side: its content in a table of one cell
const boxPdf = (b, stack) => ({
  table: { widths: ['*'], body: [[{ stack, border: [!!b.l, false, !!b.r, false], borderColor: [COL[b.l] || COL.redb, COL.redb, COL[b.r] || COL.redb, COL.redb] }]] },
  layout: { hLineWidth: () => 0, vLineWidth: i => Math.max(.5, i === 0 ? b.lw : b.rw), vLineColor: i => COL[i === 0 ? b.l : b.r] || COL.redb, paddingLeft: () => Math.max(4, b.pl), paddingRight: () => Math.max(b.r ? 4 : 0, b.pr), paddingTop: () => b.pt, paddingBottom: () => b.pb },
  margin: [b.ml, b.mt, b.mr, b.mb]
});
function nodePdf(b) {
  if (b.box) return boxPdf(b, b.blocks.map(nodePdf));
  const o = { text: b.runs.map(runPdf), alignment: b.align, margin: [b.ml, b.mt, b.mr, b.mb] };
  if (b.ind) o.leadingIndent = b.ind;
  if (b.h) { o.headlineLevel = b.h; if (b.h <= 2) { o.outline = true; o.outlineText = b.runs.map(r => r.t).join('').replace(/\s+/g, ' ').trim(); } }
  return o;
}
let LIB = null;
function b64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function lib(base) {
  if (LIB) return LIB;
  LIB = new Promise((res, rej) => {
    if (G.pdfMake) return res();
    const s = document.createElement('script'); s.src = base + LIBURL; s.onload = res; s.onerror = () => rej(new Error('lib'));
    document.head.appendChild(s);
  }).then(() => Promise.all(FONTS.map(f => fetch(base + 'fonts/pdf/' + f + '.ttf').then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }))))
    .then(bufs => {
      const vfs = {}; FONTS.forEach((f, i) => { vfs[f + '.ttf'] = b64(bufs[i]); });
      G.pdfMake.addVirtualFileSystem(vfs);
      const F = (n, b, i, bi) => ({ normal: n + '.ttf', bold: b + '.ttf', italics: i + '.ttf', bolditalics: bi + '.ttf' });
      G.pdfMake.setFonts({
        Alegreya: F('Alegreya-Regular', 'Alegreya-Bold', 'Alegreya-Italic', 'Alegreya-BoldItalic'),
        SC: F('AlegreyaSC-Regular', 'AlegreyaSC-Bold', 'AlegreyaSC-Regular', 'AlegreyaSC-Bold'),
        Sym: F('DWSymbols', 'DWSymbols', 'DWSymbols', 'DWSymbols')
      });
    })
    .catch(e => { LIB = null; throw e; });
  return LIB;
}
// meta: {of, name, rank, date, short, colophon}
const title = m => /\s(de|do|da|of)$/i.test(m.of || '') ? m.of + ' ' + m.name : [m.of, m.name].filter(Boolean).join(' · ');
async function pdf(root, meta, opts) {
  opts = opts || {};
  await lib(opts.base || '');
  const B = read(root);
  const W = 419.53 - 88;
  const head = [];
  if (meta.of) head.push({ text: meta.of, font: 'SC', color: COL.red, fontSize: 10, characterSpacing: .8, alignment: 'center' });
  if (meta.name) head.push({ text: meta.name, fontSize: 17, alignment: 'center', margin: [0, 3, 0, 0], lineHeight: 1.05 });
  if (meta.rank) head.push({ text: meta.rank, italics: true, color: COL.soft, fontSize: 9.5, alignment: 'center', margin: [0, 2, 0, 0] });
  if (meta.date) head.push({ text: meta.date, font: 'SC', color: COL.faint, fontSize: 8.5, characterSpacing: .5, alignment: 'center', margin: [0, 3, 0, 0] });
  head.push({ canvas: [{ type: 'line', x1: W / 2 - 22, y1: 0, x2: W / 2 + 22, y2: 0, lineWidth: .8, lineColor: COL.red }], margin: [0, 9, 0, 6] });
  const dd = {
    pageSize: 'A5', pageMargins: [44, 50, 44, 48],
    info: { title: [title(meta), meta.date].filter(Boolean).join(' · '), author: meta.colophon || '', creator: meta.colophon || '' },
    defaultStyle: { font: 'Alegreya', fontSize: PT, lineHeight: 1.08, color: COL.ink },
    header: p => p === 1 ? null : { columns: [{ text: meta.short || meta.of || '', font: 'SC' }, { text: meta.date || '', alignment: 'right', font: 'SC' }], margin: [44, 24, 44, 0], fontSize: 7.5, characterSpacing: .4, color: COL.faint },
    footer: p => ({ text: String(p), alignment: 'center', font: 'SC', fontSize: 8, color: COL.faint, margin: [0, 16, 0, 0] }),
    content: head.concat(B.map(nodePdf), meta.colophon ? [{ text: meta.colophon, fontSize: 7.5, italics: true, color: COL.faint, alignment: 'center', margin: [0, 18, 0, 0] }] : []),
    pageBreakBefore: (n, x) => !!n.headlineLevel && x.getFollowingNodesOnPage().length === 0
  };
  return G.pdfMake.createPdf(dd).getBlob();
}

// ---------- plain text ----------
function textOf(B, ind) {
  let o = '', prevMb = 99;
  B.forEach((b, i) => {
    const gap = Math.max(prevMb, b.mt);
    if (i) o += gap > 3.5 ? '\n\n' : '\n';
    if (b.box) { o += textOf(b.blocks, ind + (b.l ? '  ' : '')); prevMb = b.mb; return; }
    let s = b.runs.map(r => r.br ? '\n' : r.up ? r.t.toUpperCase() : r.t).join('').replace(/\u00A0 ?/g, ' ');
    s = s.split('\n').map(l => ind + l.trim()).join('\n');
    o += s; prevMb = b.mb;
  });
  return o;
}
function text(root, meta) {
  const B = read(root);
  const top = [title(meta), meta.rank, meta.date].filter(Boolean).join('\n');
  return (top ? top + '\n\n' : '') + textOf(B, '') + (meta.colophon ? '\n\n' + meta.colophon : '') + '\n';
}

G.DWExport = { pdf, text, read, title, pecas: { lib, em, nodePdf, boxPdf, COL } };   // pecas: for the booklet (livreto.js)
})(window);
