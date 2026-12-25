// To pray the same text together: who says what (donos), the link with everything that changes the text, its QR code, and the page of who opens it.
// window.DWGrupo(X) is the page's part, called once by app.js; DWGrupo.donos, .qr, .ler and .abrir stand by themselves (the booklet uses donos).
// Nothing is kept in localStorage: the address (#/g/<code>) is the whole state. sessionStorage 'dwdo.parte' = {c: code, p: parts, i: bead}
// keeps the part chosen, and in the Rosary the place in the beads, while the page is open.
(function (G) {
'use strict';

// ---------- who says what ----------
// donos(root, {meio}) writes data-dono on the text of an Hour already drawn (after enhance(), and again when the Psalms and Lessons have come in: what is marked is left).
//   oficiante  the Officiant          leitor  the Lector          coro1, coro2  the two sides of the choir, by turns in the Psalms
//   povo       the answer of the People                            todos         Officiant and People together
//   ministro   the Gospel of the Mass when a lay Officiant leads: a priest or deacon reads it, and it is nobody's part in the group
// Rubrics, titles and references have none. A paragraph of more than one voice bears that of its first, and the parts of the others bear theirs inside it.
// The book prints in bold what all say, and names the speaker (℣ ℟, "People:"); where it is silent, the Officiant (Directory 6, 23, 24), the Lector in the Lessons and
// Chapters, all in hymns, Canticles, Antiphons and Anthems. By whole verses from side to side (meio: by half-verses, at the asterisk).
const SEM = '.rub,.srcp,.small,.ref,.ctitle,.occasion,.elos,.dirp,.meter,.hnote,.note,.pst,.c';
const NEUTRO = '.r,.vm,sup,.ref,.pil,.chn,.spk,.mtr,.src,.tobib,.small,button,svg';
const VOZ = /^(Officiant and People|Oficiante e povo|Lay Officiant|Oficiante leigo|Priest or Deacon|Sacerdote ou diácono|Officiant|Oficiante|People|Povo|All|Todos)\s*:?$/i, POVO = /\b(People|Povo)\s*:?\s*$/i;
const letra = s => /\p{L}/u.test(s);
function donos(root, o) {
  const meio = !!(o && o.meio), evang = G.DWEngine && G.DWEngine.OPT.lay ? 'ministro' : 'oficiante', marca = (e, d) => { if (!e.dataset.dono) e.dataset.dono = d; };
  const titulo = el => { for (let x = el; x && x !== root; x = x.parentElement) for (let y = x.previousElementSibling; y; y = y.previousElementSibling) { if (/^H[2-4]$/.test(y.tagName)) return y; } return null; };
  const secao = el => { for (let x = el; x && x !== root; x = x.parentElement) for (let y = x.previousElementSibling; y; y = y.previousElementSibling) { if (y.tagName === 'H2') return y.id || ''; } return ''; };
  const envolve = (nos, d) => { const L = nos.filter(n => n.nodeType !== 3 || n.nodeValue.trim()); if (!L.length) return; const s = document.createElement('span'); s.dataset.dono = d; L[0].before(s); nos.slice(nos.indexOf(L[0])).forEach(n => s.appendChild(n)); };
  // the Psalms: each begins again with the first side
  root.querySelectorAll('.bib[data-k="ps"] .bps').forEach(b => {
    const missa = b.closest('.massword'); let i = 0;
    b.querySelectorAll('.psv:not(.pst)').forEach(v => { if (v.dataset.dono || v.querySelector('[data-dono]')) { i++; return; } if (missa) return marca(v, 'leitor'); verso(v, [...v.childNodes], i++); });
  });
  function verso(v, nos, i) {
    if (!meio) { if (v) marca(v, i % 2 ? 'coro2' : 'coro1'); else envolve(nos, i % 2 ? 'coro2' : 'coro1'); return; }
    const a = nos.findIndex(n => n.nodeType === 1 && n.matches('.r') && n.textContent.trim() === '*');
    if (a < 0) { if (v) marca(v, 'todos'); else envolve(nos, 'todos'); return; }
    envolve(nos.slice(0, a), 'coro1'); envolve(nos.slice(a + 1), 'coro2');
  }
  root.querySelectorAll('.bib[data-k="les"] .lv').forEach(p => marca(p, /^(Gospel|Evangelho)/.test(((x => { while (x && x.closest('.bib')) x = titulo(x.closest('.bib')); const h = x || {}; let y = h; while (y && y.tagName && y.tagName !== 'H2') y = titulo(y); return y || h; })(titulo(p.closest('.bib')) || null) || {}).textContent || '') && p.closest('.massword') ? evang : 'leitor'));
  root.querySelectorAll('p').forEach(p => {
    if (p.dataset.dono || p.closest('.bib,.ints') || p.matches(SEM) && !(p.matches('.ref') && secao(p) === 'chapter') || p.querySelector('[data-dono]')) return;
    const N = [], w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), vm = p.querySelector('.vm');
    if (p.querySelector('.spk')) return marca(p, 'leitor');
    // the Psalms printed without the Bible's text (Family Prayer): the verses are lines
    const ant = p.previousElementSibling;
    if (!vm && ant && ant.matches('ul.pslist:not(.cant)') && !p.matches('.gpps') && p.querySelector('.r')) {
      let L = [], i = 0; const nos = [...p.childNodes]; nos.push(null);
      nos.forEach(n => { if (n && n.nodeName !== 'BR') return L.push(n); if (L.length) verso(null, L, i++); L = []; });
      return;
    }
    // of whom it is when nothing in it says so
    const vg = p.closest('.vg'), k = vg ? vg.dataset.k : '', sec = secao(p), missa = p.closest('.massword'), tx = p.textContent.replace(/^[\s✠]+/, '');
    const hino = x => { for (let y = p.previousElementSibling; y; y = y.previousElementSibling) { if (y.tagName === 'P' && !y.matches('.rub') && !y.querySelector('.vm')) continue; return /^H[34]$/.test(y.tagName) && (!!y.querySelector('.mtr') || /\(\d[\d.]*\)\s*$/.test(y.textContent)); } return false; };
    const antesDoV = () => { for (let y = p.previousElementSibling; y; y = y.previousElementSibling) if (y.querySelector('.vm')) return false; for (let y = p.nextElementSibling; y; y = y.nextElementSibling) if (y.querySelector('.vm')) return true; return false; };
    let base = 'oficiante';
    if (p.matches('.ant,.anthem,.gp,.gpps')) return marca(p, 'todos');
    if (!vm) {
      if (missa && /^(Epistle|Epístola|Gospel|Evangelho)/.test((titulo(p) || {}).textContent || '')) return marca(p, /^(G|Ev)/.test(titulo(p).textContent) ? evang : 'leitor');
      if (sec === 'invitatory' || p.closest('.hymn') || k === 'phos' || k === 'creed-trinity' || p.closest('.pdv,.iog[data-k="pre"],.iog[data-k="post"]') || (k === 'la-marian' && antesDoV()) || hino()) base = 'todos';
      // Family Prayer prints without bold the prayers all know, and the Act of Contrition, which each says for himself
      else if (/^(HAIL,? Mary|AVE,? Maria|OUR Father|PAI nosso|MEU Deus, arrependo-me|O?\s?MY God, I am)/i.test(tx) && !p.querySelector('b')) base = 'todos';
      else if (k === 'compline-lesson' || /^(fam-ls|diu-rd)-/.test(k) || sec === 'chapter') base = 'leitor';
    }
    const vozV = sec === 'lesson1' ? 'leitor' : 'oficiante';
    let cur = null, br = false, rot = false;   // rot: the name of the speaker stands alone on its line, and holds for the next
    while (w.nextNode()) {
      const n = w.currentNode;
      if (n.nodeType === 1) {
        if (n.nodeName === 'BR') { if (!rot) cur = null; br = N.length > 0; }
        else if (n.matches('.vm')) { cur = n.classList.contains('rr') ? 'povo' : vozV; n.dataset.dono = cur; rot = true; }
        else if (n.matches('.r') && POVO.test(n.textContent) || n.nodeName === 'I' && /^(People|Povo)\s*:?$/i.test(n.textContent.trim())) { cur = 'povo'; rot = true; }
        continue;
      }
      if (!letra(n.nodeValue)) continue;
      const e = n.parentElement, i = e.closest('i'), z = e.closest(NEUTRO); if (z && z !== p || i && p.contains(i) && VOZ.test(i.textContent.trim())) continue;
      const b = e.closest('b,strong,.gp'), x = { n, br, negro: !!(b && p.contains(b)), cur, amen: /^\s*(Amen|Amém)\.?\s*$/.test(n.nodeValue) }; br = rot = false; N.push(x);
    }
    if (!N.length) return;
    const misto = N.some(x => !x.negro && !x.amen) || N.every(x => x.amen), soPovo = !misto && N[0].cur === 'povo';
    // the title of a Collect or of a Canticle
    if (base !== 'todos' && !vm && !N.some(x => x.cur) && tx.trim().length < 90 && N[0].negro && !/[.!?:;,”"]$/.test(N.filter(x => x.negro).pop().n.nodeValue.trim()) && (N.every(x => x.negro) || p.querySelector('i')) && !/^\s*(Amen|Amém)/.test(N[N.length - 1].n.nodeValue)) return;
    { const L = N[N.length - 1], a = N[N.length - 2]; if (a && !vm && tx.length < 110 && L.n.parentElement.closest('i') && /\d+[:,.] ?\d/.test(L.n.nodeValue) && !/[.!?:;,”"]\s*$/.test(a.n.nodeValue)) return; }
    // a title in bold on its own line, and the prayer under it
    let t = 0; if (misto && !vm && N[0].negro && base !== 'todos') { let j = 0; while (j < N.length && N[j].negro && !(j && N[j].br)) j++; if (N[j] && N[j].br && !N[j].negro) t = j; }
    N.forEach((x, j) => { x.d = j < t ? '' : base === 'todos' && !x.cur ? 'todos' : x.cur === 'povo' ? 'povo' : x.negro ? (misto ? 'povo' : soPovo ? 'povo' : 'todos') : x.amen ? (misto || x.cur === 'povo' ? 'povo' : 'todos') : x.cur || base; });
    // the Amen printed like the rest, at the end of what one alone says
    const u = N[N.length - 1], m = u.d && u.d !== 'todos' && u.d !== 'povo' && u.n.nodeValue.match(/^([\s\S]*\S\s+)((?:Amen|Amém)\.?\s*)$/);
    if (m) { const r = u.n.splitText(m[1].length); N.push({ n: r, d: 'povo' }); }
    const P = N[t].d; marca(p, P);
    N.forEach((x, j) => { if (x.d === P) return; let e = x.n.parentElement; const so = e !== p && !e.dataset.dono && [...e.childNodes].filter(c => c.nodeType !== 3 || c.nodeValue.trim()).length === 1; if (!so) { const s = document.createElement('span'); x.n.before(s); s.appendChild(x.n); e = s; } e.dataset.dono = x.d || 'nenhum'; });
  });
  return root;
}

// the prayers of the beads (contas.js): x is the name of the text. Who leads ('oficiante') says the first half of the Our Father, the Hail Mary and the Glory be, and the others ('povo') the
// second; the other prayers all say, save the versicle and the Collect of the end. So the leaflet How to pray the Rosary of the Diocese of Westminster (rcdow.org.uk, read on 23 December 2026).
const METADE = /O pão nosso|Give us this day|Santa Maria, Mãe|Holy Mary, Mother/;
function donosConta(T, x) {
  const L = [...T.querySelectorAll('p:not(.rub)')];
  if (/^(pai|ave)(-|$)/.test(x)) L.forEach(p => {
    const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n, m = null; while (!m && (n = w.nextNode())) m = METADE.exec(n.nodeValue);
    if (!m || n.parentElement !== p) { p.dataset.dono = 'todos'; return; }
    const s = document.createElement('span'); s.dataset.dono = 'povo'; let y = m.index ? n.splitText(m.index) : n; y.before(s); while ((y = s.nextSibling)) s.appendChild(y); p.dataset.dono = 'oficiante';
  });
  else if (/^(sinal|credo|fatima)$/.test(x)) L.forEach(p => { p.dataset.dono = 'todos'; });
  else if (x === 'salve' && L[0]) L[0].dataset.dono = 'todos';
  return donos(T);
}

// ---------- the QR code ----------
// Byte mode, level M, versions 1 to 15 (up to 412 bytes), after ISO/IEC 18004. qr(text) gives the rows of the square, 1 = dark; null when the text does not fit.
const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24], BLOCOS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10];
const modulos = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = (v / 7 | 0) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
const gmul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; };
function qr(text) {
  const B = [...new TextEncoder().encode(text)];
  let v = 1; const cabe = v => (modulos(v) >> 3) - ECC[v] * BLOCOS[v];
  while (v <= 15 && 4 + (v < 10 ? 8 : 16) + B.length * 8 > cabe(v) * 8) v++;
  if (v > 15) return null;
  // the data: mode, length, bytes, end, padding
  const bits = [], poe = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); }, cap = cabe(v) * 8;
  poe(4, 4); poe(B.length, v < 10 ? 8 : 16); B.forEach(b => poe(b, 8)); poe(0, Math.min(4, cap - bits.length)); poe(0, (8 - bits.length % 8) % 8);
  for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) poe(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  // the correction (Reed-Solomon), block by block, and the blocks interleaved
  const ne = ECC[v], nb = BLOCOS[v], raw = modulos(v) >> 3, curtos = nb - raw % nb, tam = Math.floor(raw / nb), div = Array(ne).fill(0); div[ne - 1] = 1;
  for (let i = 0, r = 1; i < ne; i++) { for (let j = 0; j < ne; j++) { div[j] = gmul(div[j], r); if (j + 1 < ne) div[j] ^= div[j + 1]; } r = gmul(r, 2); }
  const bl = []; for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + tam - ne + (i < curtos ? 0 : 1)); k += d.length; const e = Array(ne).fill(0); d.forEach(b => { const f = b ^ e.shift(); e.push(0); div.forEach((c, j) => { e[j] ^= gmul(c, f); }); }); bl.push([d, e]); }
  const out = []; for (let i = 0; i <= tam - ne; i++) bl.forEach(([d]) => { if (i < d.length) out.push(d[i]); }); for (let i = 0; i < ne; i++) bl.forEach(([, e]) => out.push(e[i]));
  // the square
  const N = v * 4 + 17, M = Array.from({ length: N }, () => Array(N).fill(0)), F = Array.from({ length: N }, () => Array(N).fill(false));
  const f = (x, y, d) => { M[y][x] = d ? 1 : 0; F[y][x] = true; };
  for (let i = 0; i < N; i++) { f(6, i, i % 2 === 0); f(i, 6, i % 2 === 0); }
  [[3, 3], [N - 4, 3], [3, N - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, k = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < N && y >= 0 && y < N) f(x, y, k !== 2 && k !== 4); } });
  if (v > 1) { const n = (v / 7 | 0) + 2, st = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, P = [6]; for (let p = N - 7; P.length < n; p -= st) P.splice(1, 0, p);
    P.forEach((cx, i) => P.forEach((cy, j) => { if (i === 0 && j === 0 || i === 0 && j === n - 1 || i === n - 1 && j === 0) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) f(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
  const formato = m => { let r = m; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = (m << 10 | r) ^ 0x5412, g = i => (b >>> i) & 1;   // level M: 00
    for (let i = 0; i <= 5; i++) f(8, i, g(i)); f(8, 7, g(6)); f(8, 8, g(7)); f(7, 8, g(8)); for (let i = 9; i < 15; i++) f(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) f(N - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) f(8, N - 15 + i, g(i)); f(8, N - 8, 1); };
  formato(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = v << 12 | r; for (let i = 0; i < 18; i++) { const a = N - 11 + i % 3, c = i / 3 | 0; f(a, c, (b >>> i) & 1); f(c, a, (b >>> i) & 1); } }
  let k = 0; for (let d = N - 1; d >= 1; d -= 2) { if (d === 6) d = 5; for (let w = 0; w < N; w++) for (let j = 0; j < 2; j++) { const x = d - j, y = ((d + 1) & 2) === 0 ? N - 1 - w : w; if (!F[y][x]) { if (k < out.length * 8) M[y][x] = (out[k >> 3] >>> (7 - (k & 7))) & 1; k++; } } }
  const MASC = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const aplica = m => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!F[y][x] && MASC[m](x, y) === 0) M[y][x] ^= 1; };
  const pena = () => { let p = 0, esc = 0; for (let e = 0; e < 2; e++) for (let a = 0; a < N; a++) { let s = ''; for (let b = 0; b < N; b++) s += e ? M[b][a] : M[a][b]; (s.match(/0{5,}|1{5,}/g) || []).forEach(r => { p += r.length - 2; }); for (let i = 0; i + 11 <= N; i++) { const t = s.substr(i, 11); if (t === '10111010000' || t === '00001011101') p += 40; } if (!e) for (const c of s) esc += +c; }
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) if (M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) p += 3;
    return p + Math.max(0, Math.ceil(Math.abs(esc * 20 - N * N * 10) / (N * N)) - 1) * 10; };
  let mel = 0, min = Infinity; for (let m = 0; m < 8; m++) { aplica(m); formato(m); const p = pena(); if (p < min) { min = p; mel = m; } aplica(m); }
  aplica(mel); formato(mel);
  return M;
}
// always dark on white, with the white margin of four modules the readers ask for
function qrSVG(M, nome) {
  const N = M.length + 8; let d = ''; M.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x]) { let w = 1; while (r[x + w]) w++; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } });
  return `<svg class="qr" viewBox="0 0 ${N} ${N}" role="img" aria-label="${nome}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${N}v${N}H0z"/><path fill="#000" d="${d}"/></svg>`;
}

// ---------- the code of the link ----------
// <version 1><day 3><Hour and form 1><settings 4><print of the text 4>[.<key 4><value>]…-<check 4>, in base 36, small letters and figures (the values of the choices may have capitals).
// The first five and the check keep their place in every version, so that an older page can still open the day and the Hour of a newer link.
// The settings are all that changes the words of an Hour: OPT (without region, epiphany, ascension, corpus and optional, which app.js sets by the language), the Lectionary of the Mass,
// the silence, one Latin for all, and what is asked here (private devotions; the Psalms by half-verses). The choices made in the text (UI.v, TMP) are read from the page: those that differ from what the page gives by itself.
// The Rosary has a version of its own, the letter r: r<day 3>4<language 1><crown 1><mysteries 1><print of the text 4>-<check 4>. A page older than it says that the link is of a newer version.
const VERSAO = '1', TERCO = 'r', COROA = 'rosario', MISTERIOS = ['gozosos', 'dolorosos', 'gloriosos', 'luminosos'], LINGUAS = ['pt', 'en'], DIA0 = Date.UTC(2000, 0, 1);
const HORAS = [['morning', null], ['daytime', 'terce'], ['daytime', 'sext'], ['daytime', 'none'], ['evening', null], ['compline', null]], FORMAS = [null, 'familia', 'diurno', 'mem', 'mem2', 'mem3'], MEM = /^mem[23]?$/;
// a setting that comes later goes first in the list, its usual value first of all: the codes made before it read as they did
const AJUSTES = [['pais', ['US', 'CA']], ['spirit', ['ghost', 'spirit']], ['licoes', ['2', '1']], ['lang', ['pt', 'en']], ['psalter', ['lectionary', '30day']], ['lay', [true, false]], ['suffrages', ['A', 'B', 'C']], ['foreoffice', ['none', 'sentence', 'penitential', 'both']], ['compline', [true, false]],
  ['complinePs', ['weekly', 'fixed']], ['daytimeCollect', ['hour', 'day']], ['hymns', ['festal', 'always']], ['mass', ['no', '62']], ['sil', [0, 1, 3, 5]], ['latim', [false, true]], ['priv', [false, true]], ['meio', [false, true]]];
const DAUI = /^(pais|lang|mass|sil|latim|priv|meio)$/, MAXN = 60;
const b36 = (n, w) => n.toString(36).padStart(w, '0').slice(-w);
const soma = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) % 1679616; };   // 36^4
const h4 = s => b36(soma(s), 4);
const iso = t => new Date(t).toISOString().slice(0, 10);
// {d: 'YYYY-MM-DD', off, hr, form, a: settings, texto, esc: [[key, value]]} → the code
function escrever(x) {
  let n = 0; AJUSTES.forEach(([k, V]) => { n = n * V.length + Math.max(0, V.indexOf(x.a[k])); });
  const h = HORAS.findIndex(([o, r]) => o === x.off && r === (x.hr || null)) + 6 * FORMAS.indexOf(x.form || null);
  const c = VERSAO + b36((Date.parse(x.d) - DIA0) / 864e5, 3) + b36(h, 1) + b36(n, 4) + (x.texto || '0000') + x.esc.map(([k, v]) => '.' + k + v).join('');
  return c + '-' + h4(c);
}
// {d, lang, s: the mysteries, texto} → the code of the Rosary
function escreverTerco(x) { const c = TERCO + b36((Date.parse(x.d) - DIA0) / 864e5, 3) + '4' + LINGUAS.indexOf(x.lang) + '0' + MISTERIOS.indexOf(x.s) + (x.texto || '0000'); return c + '-' + h4(c); }
// the code → the same, or {erro: 'lido'} (cut, changed, of another shape), or {erro: 'versao', d, off, hr, form} (made by a newer page). Nothing of it is ever written into the page
function ler(c) {
  const nao = { erro: 'lido' };
  if (typeof c !== 'string' || c.length > 700 || !/^[0-9a-z][0-9a-z]{3}[0-9a-y][0-9A-Za-z.]*-[0-9a-z]{4}$/.test(c)) return nao;
  const corpo = c.slice(0, -5); if (h4(corpo) !== c.slice(-4)) return nao;
  const t = DIA0 + parseInt(c.slice(1, 4), 36) * 864e5, h = parseInt(c[4], 36), x = { d: iso(t), off: HORAS[h % 6][0], hr: HORAS[h % 6][1], form: FORMAS[h / 6 | 0] };
  if (x.d < '2010' || x.d >= '2100' || x.form === 'diurno' && x.off !== 'daytime' || MEM.test(x.form) && x.off === 'daytime') return nao;
  if (c[0] === TERCO) { const m = /^.{4}4([01])0([0-3])([0-9a-z]{4})$/.exec(corpo); return m ? { ct: 1, d: x.d, lang: LINGUAS[+m[1]], k: COROA, s: MISTERIOS[+m[2]], texto: m[3], esc: [], a: {} } : nao; }
  if (c[0] !== VERSAO) return c[0] > VERSAO ? { erro: 'versao', ...x } : nao;
  const m = /^.{5}([0-9a-z]{4})([0-9a-z]{4})((?:\.[0-9a-z]{4}[0-9A-Za-z]{1,10})*)$/.exec(corpo); if (!m) return nao;
  let n = parseInt(m[1], 36); x.a = {}; for (let i = AJUSTES.length - 1; i >= 0; i--) { const [k, V] = AJUSTES[i]; x.a[k] = V[n % V.length]; n = Math.floor(n / V.length); } if (n) return nao;
  x.texto = m[2]; x.esc = m[3].split('.').filter(Boolean).map(e => [e.slice(0, 4), e.slice(4)]);
  if (x.esc.length > MAXN || new Set(x.esc.map(e => e[0])).size !== x.esc.length) return nao;
  return x;
}

// ---------- the session ----------
// Called by app.js before anything is drawn: when the address is a link of a group, its settings take the place of the reader's in this page's memory, and only there. S.on: praying in a group.
const S = { on: false, code: null, x: null, M: null };
const codigo = h => { const m = /^#\/?g(?:\/([^/]*))?/.exec(h || ''); return m ? m[1] || '' : null; };
function abrir(hash, OPT, UI) {
  S.code = codigo(hash); if (S.code == null) return S;
  const x = S.x = ler(S.code); if (x.erro) return S;
  S.on = true; S.M = new Map(x.esc.map(([k, v]) => [k, { v }])); UI.v = {};
  if (x.ct) { UI.lang = x.lang; return S; }   // the Rosary: its language, and nothing else
  AJUSTES.forEach(([k]) => { if (!DAUI.test(k)) OPT[k] = x.a[k]; });
  UI.pais = x.a.pais; UI.lang = x.a.lang; UI.mass = x.a.mass; UI.sil = x.a.sil; if (x.a.latim) UI.v.lang = 'la';
  return S;
}
// the reader's own preferences while he is in a group: what is of the eye (letter, theme, screen) is kept as he changes it; what is of the text is not touched
const DOTEXTO = ['pais', 'lang', 'v', 'mass', 'sil', 'hour'];
function guardar(store, UI) { const o = store.get('ui', {}); Object.keys(UI).forEach(k => { if (!DOTEXTO.includes(k)) o[k] = UI[k]; }); store.set('ui', o); }
// the name of a choice: its key, with its number among those of the same key (the Lord's Prayer in Latin stands twice at Evensong with Compline)
function nome(g) {
  const io = g.classList.contains('iog'), W = g.closest('.massword'), R = W || g.closest('#officeText') || g.parentElement, k = g.dataset.k;
  const L = [...R.querySelectorAll(io ? '.iog' : '.vg')].filter(x => x.dataset.k === k && (W || !x.closest('.massword')));
  return h4((W ? 'm:' : '') + (io ? 'io:' : 'v:') + k + '#' + L.indexOf(g));
}
// the choice of the link for this group, or the one the page would take (cur)
function valor(g, has, cur) {
  if (!S.on || !g.closest('#officeText')) return cur; const e = S.M.get(nome(g)); if (!e) return cur;
  if (has ? !has(e.v) : !/^[01]$/.test(e.v)) return cur;
  e.usado = true; return has ? e.v : e.v === '1';
}
const oculto = (g, T) => { for (let x = g.parentElement; x && x !== T; x = x.parentElement) if (x.matches('.vo:not(.on),.iog:not(.in)')) return true; for (let x = g; x && x !== T; x = x.parentElement) if (getComputedStyle(x).display === 'none') return true; return false; };
// the choices of the page that differ from what it gives by itself
function colher(T, OPT, priv, latim) {
  const L = [];
  T.querySelectorAll('.vg').forEach(g => {
    const k = g.dataset.k, O = [...g.children].filter(x => x.classList.contains('vo')), on = O.find(o => o.classList.contains('on')); if (!on || O.length < 2) return;
    if (k in OPT && typeof OPT[k] !== 'boolean' || !priv && g.closest('.pdv') || oculto(g, T)) return;
    const has = v => O.some(o => o.dataset.v === v), def = latim && /^la-/.test(k) && has('la') ? 'la' : has(g.dataset.def) ? g.dataset.def : O[0].dataset.v;
    if (on.dataset.v !== def) L.push([nome(g), on.dataset.v]);
  });
  T.querySelectorAll('.iog:not(.ints)').forEach(g => {
    if (!priv && g.closest('.pdv') || /^pdv-/.test(g.dataset.k) || oculto(g, T)) return;
    const on = g.classList.contains('in'); if (on !== (g.dataset.def === '1')) L.push([nome(g), on ? '1' : '0']);
  });
  return L;
}
// the words of the Hour as they stand, without what is the page's own: the same in both phones, or they are not praying the same text
const FORA = '.pills,.ioh,.ints,.silen,.xskip,.seg,.gl,button,svg,script';
function palavras(T, priv) {
  let s = ''; const anda = e => { for (const n of e.childNodes) { if (n.nodeType === 3) s += n.nodeValue; else if (n.nodeType === 1 && !n.matches(FORA) && !(!priv && n.matches('.pdv')) && !n.matches('.iog:not(.in),.vo:not(.on)') && getComputedStyle(n).display !== 'none') anda(n); } };
  anda(T); return s.replace(/\s+/g, '');
}
// the Psalms, the Lessons and the readings of the Mass come in a moment after the page: wait for them, at most ms
const falta = T => [...T.querySelectorAll('.bib')].some(b => !b.classList.contains('on') && !oculto(b, T)) || [...T.querySelectorAll('.iog.in .massword')].some(m => !m.querySelector('.seg'));
async function pronto(T, ms) { const a = Date.now(); while (T.isConnected && falta(T)) { if (Date.now() - a > ms) return false; await new Promise(r => setTimeout(r, 80)); } return T.isConnected; }

// ---------- the page's part ----------
const Grupo = X => {
  const { E, $, esc, LX, SV, OPT, UI, state, OTITLE, FORMNM, openSheet, toast, fmtS, FRAMED } = X;
  const PARTES = () => [['oficiante', S.x.a.lay ? LX('Lay Officiant', 'Oficiante leigo') : LX('Priest or Deacon', 'Sacerdote ou diácono')], ['leitor', LX('Lector', 'Leitor')], ['coro1', LX('Choir 1', 'Coro 1')], ['coro2', LX('Choir 2', 'Coro 2')], ['povo', LX('People', 'Povo')]];
  const titulo = x => `${OTITLE[x.hr || x.off]}${x.form && !MEM.test(x.form) ? ' (' + FORMNM(x.form) + ')' : ''}, ${fmtS(E.parse(x.d))}`;
  const propria = x => x.ct ? `#/contas/${x.k}/${x.s}` : `#/${x.d}/${x.off}${x.hr ? '/' + x.hr : ''}${x.form ? '/' + x.form : ''}`;
  const raiz = () => FRAMED || !/^https?:$/.test(location.protocol) ? 'https://xn--ofciododia-l8a.com.br/' : location.origin + location.pathname.replace(/index\.html$/, '');
  document.body.classList.toggle('emgrupo', S.on);

  // ---------- the sheet: the code to be read, the link to be sent ----------
  let PRIV = false, MEIO = false;
  const deAgora = () => ({ d: E.iso(state().date), off: state().office, hr: state().office === 'daytime' ? state().curHour : null, form: MEM.test(state().hour) ? state().hour : state().form });
  async function codeDe(T) {
    if (S.on) return S.code;
    const V = [...T.querySelectorAll('.vg')].filter(g => /^la-/.test(g.dataset.k) && (PRIV || !g.closest('.pdv')) && !oculto(g, T)), latim = V.length > 0 && V.every(g => { const o = g.querySelector(':scope > .vo.on'); return o && o.dataset.v === 'la'; });
    const ok = await pronto(T, 6000), a = { lang: UI.lang, pais: UI.pais === 'CA' ? 'CA' : 'US', mass: UI.mass === '62' && T.querySelector('.iog.in > .iob .massword') ? '62' : 'no', sil: +UI.sil || 0, latim, priv: PRIV, meio: MEIO };
    AJUSTES.forEach(([k]) => { if (!(k in a)) a[k] = OPT[k]; });
    return escrever({ ...deAgora(), a, texto: ok ? h4(palavras(T, PRIV)) : '0000', esc: colher(T, OPT, PRIV, latim).slice(0, MAXN) });
  }
  function folha() {
    // the other Psalter chosen in the text: the page is composed anew in it, as it will be for the others
    if (!S.on && $('#officeText') && $('#officeText').dataset.saltf !== OPT.psalter) X.redesenha();
    const T = $('#officeText'); if (!T) return; const x = S.on ? S.x : deAgora();
    const temPriv = !S.on && !!T.querySelector('.pdv .iog.in:not([data-k^="pdv-"])'), temMeio = !S.on && [...T.querySelectorAll('.psv .r')].some(r => r.textContent === '*'); if (!temPriv) PRIV = false; if (!temMeio) MEIO = false;
    const tg = (k, on, a, b) => `<label class="tg"><span>${a}<small>${b}</small></span><span class="sw ${on ? 'on' : ''}" data-gtg="${k}"></span></label>`;
    cartaz({ nm: titulo(x), entra: !S.on, code: () => codeDe(T),
      fala: LX('Whoever reads this code opens the same text, with the choices made here:', 'Quem ler este código abre o mesmo texto, com as escolhas feitas aqui:'),
      nota: LX('The link carries only the day, the Hour and the choices of the text. Your intentions, your journal and your name are not in it.', 'O link leva só o dia, a Hora e as escolhas do texto. Não leva as suas intenções, o seu diário nem o seu nome.'),
      mais: `${temPriv ? tg('priv', PRIV, LX('With the private devotions chosen', 'Com as devoções privadas escolhidas'), LX('Otherwise they stay with you, outside the text of the group', 'Desligado, elas ficam fora do texto do grupo')) : ''}
      ${temMeio ? tg('meio', MEIO, LX('Psalms by half-verses', 'Salmos por meio verso'), LX('The choirs change at the asterisk; otherwise, at each verse', 'Os coros alternam no asterisco. Desligado, alternam a cada verso')) : ''}` });
  }
  // the sheet itself: {nm: what is prayed, fala: the line above the code, code: () => the code (or its promise), entra: offer to open it here too, mais: switches, nota: what the link carries}
  function cartaz(o) {
    openSheet(LX('Pray as a group', 'Rezar em grupo'), `<div class="gfolha"><p>${o.fala} <b>${esc(o.nm.replace(/\.$/, ''))}</b>.</p><div class="qrbox" aria-live="polite"></div>
      <div class="gacts">${!FRAMED && navigator.share ? `<button class="btn solid" data-env>${SV.share} ${LX('Send the link', 'Enviar o link')}</button>` : ''}<button class="btn" data-cop>${LX('Copy the link', 'Copiar o link')}</button></div>
      ${!o.entra || FRAMED ? '' : `<button class="btn solid gentra" data-entra>${LX('Open it here too, and choose my part', 'Abrir também aqui e escolher a minha parte')}</button>`}
      ${o.mais || ''}
      <p class="note">${o.nota}</p></div>`, b => {
      let url = ''; const cx = b.querySelector('.qrbox'), acts = b.querySelectorAll('[data-env],[data-cop],[data-entra]');
      const faz = async () => {
        acts.forEach(z => { z.disabled = true; }); if (!cx.firstChild) cx.innerHTML = `<p class="note">${LX('Preparing the code…', 'Preparando o código…')}</p>`;
        const c = await o.code(); if (!b.contains(cx)) return; url = raiz() + '#/g/' + c; const M = qr(url);
        cx.innerHTML = M ? qrSVG(M, esc(LX('QR code of the link', 'Código QR do link'))) : `<p class="note">${LX('This link is too long for a code: send it.', 'Este link é longo demais para um código. Envie o link.')}</p>`; cx.dataset.url = url;
        acts.forEach(z => { z.disabled = false; });
      };
      b.querySelectorAll('[data-gtg]').forEach(w => { w.parentElement.onclick = e => { e.preventDefault(); const on = w.classList.toggle('on'); if (w.dataset.gtg === 'priv') PRIV = on; else MEIO = on; faz(); }; });
      const q = s => b.querySelector(s), nm = o.nm;
      if (q('[data-env]')) q('[data-env]').onclick = async () => { try { await navigator.share({ title: nm, text: LX('Let us pray together: ', 'Rezemos juntos: ') + nm, url }); } catch (e) {} };
      q('[data-cop]').onclick = async () => {
        try { await navigator.clipboard.writeText(url); toast(LX('Link copied', 'Link copiado')); }
        catch (e) { if (!q('.xtxt')) q('.gacts').insertAdjacentHTML('afterend', '<textarea class="xtxt" readonly></textarea>'); const a = q('.xtxt'); a.value = url; a.focus(); a.select(); toast(LX('Select the link and copy it', 'Selecione o link e copie')); }
      };
      if (q('[data-entra]')) q('[data-entra]').onclick = () => { location.hash = url.slice(url.indexOf('#')); };
      faz();
    });
  }

  // ---------- the Hour in a group ----------
  const daSessao = () => { try { const p = JSON.parse(sessionStorage.getItem('dwdo.parte') || 'null'); return p && p.c === S.code ? p : null; } catch (e) { return null; } };
  const lePartes = () => { const p = daSessao(); return new Set(p && Array.isArray(p.p) ? p.p.filter(k => /^(oficiante|leitor|coro1|coro2|povo)$/.test(k)) : []); };
  const P = lePartes();
  // the Officiant does not answer himself; without a side chosen, the Psalms are of all
  const meu = d => d === 'todos' || (d === 'povo' ? !P.has('oficiante') : /^coro/.test(d) ? P.has(d) || !P.has('coro1') && !P.has('coro2') : P.has(d));
  function realca(T) { T.classList.toggle('comparte', P.size > 0); T.querySelectorAll('[data-dono]').forEach(e => e.classList.toggle('meu', P.size > 0 && meu(e.dataset.dono))); }
  function toca(k) {
    if (P.has(k)) P.delete(k); else { P.add(k); const par = { oficiante: 'povo', povo: 'oficiante', coro1: 'coro2', coro2: 'coro1' }[k]; if (par) P.delete(par); }
    const p = daSessao(); leva(S.code, p && p.i);
  }
  const sair = () => { location.hash = propria(S.x); };
  // ---------- together to the next Hour ----------
  // The code of the next Hour is worked out from the code of this one and from nothing else (not from the rule, the log or the choices of the device): whoever taps, on any telephone of the
  // group, comes to the same page. It keeps the settings of the group and no choice made in the text, for those are of each Hour; and it bears no print of the text, which is not yet drawn.
  // The order is that of the day; Family Prayer has one prayer at midday; nothing follows Compline, nor Evensong when Compline is said in it.
  function seguinte() {
    const x = S.x, fam = x.form === 'familia', L = fam ? [0, 2, 4, 5] : [0, 1, 2, 3, 4, 5], i = HORAS.findIndex(([o, r]) => o === x.off && r === (x.hr || null)), n = L.find(j => j > i);
    if (n == null || n === 5 && x.off === 'evening' && $('#officeText .iog.in[data-k="compline-follow"]')) return null;
    const y = { d: x.d, off: HORAS[n][0], hr: HORAS[n][1], form: fam || x.form === 'diurno' && HORAS[n][0] === 'daytime' ? x.form : null, a: x.a, esc: [] }; return { ...y, c: escrever(y) };
  }
  // the parts chosen go too: whoever led goes on leading, until he says otherwise
  const leva = (c, i) => { try { sessionStorage.setItem('dwdo.parte', JSON.stringify({ c, p: [...P], ...(i > 0 ? { i } : {}) })); } catch (e) {} };
  // what the end of the Hour offers (depois.js asks for it by this name)
  function segue() {
    const y = !S.x.ct && seguinte(); return y && { s: LX('Together: each taps on his own device', 'Juntos: cada um toca no seu aparelho'), t: LX('Go on with ', 'Seguir com ') + OTITLE[y.hr || y.off], vai: () => { leva(y.c); location.hash = '#/g/' + y.c; } };
  }
  function folhaSeguinte() {
    const y = seguinte(); if (y) cartaz({ nm: titulo(y), code: () => y.c, fala: LX('For whoever is not on this page. The code of the next Hour:', 'Para quem não está nesta página. O código da Hora seguinte:'),
      nota: LX('It carries the same settings as this one: the language, who presides, the Psalter.', 'Leva os mesmos ajustes deste: a língua, quem preside, o Saltério.') });
  }
  function barra() {
    return `<section class="grubar" aria-label="${esc(LX('Praying as a group', 'Rezando em grupo'))}"><div class="grutop"><b>${LX('Praying as a group', 'Rezando em grupo')}</b><button class="btn sm ghost" data-gsai>${LX('Leave', 'Sair')}</button></div>
      <p class="note">${LX('The text is that of whoever invited you. When you leave, your own settings are as you left them.', 'O texto é o de quem convidou. Quando você sair, os seus ajustes voltam como estavam.')}</p>
      <div role="group" aria-labelledby="grumT"><div class="fldl" id="grumT">${LX('My part', 'A minha parte')}</div><div class="gpartes">${PARTES().map(([k, l]) => `<button class="chip" data-parte="${k}" aria-pressed="${P.has(k)}">${esc(l)}</button>`).join('')}</div></div>
      <p class="note">${LX('You may take more than one. Two people: one takes the Officiant and Choir 1; the other the Lector, the People and Choir 2.', 'Você pode escolher mais de uma. Se forem dois, um fica com Oficiante e Coro 1; o outro, com Leitor, Povo e Coro 2.')}</p><div class="gavisos" role="status"></div></section>`;
  }
  function avisa(T, s) { const z = $('.gavisos'); if (z && T.isConnected) z.insertAdjacentHTML('beforeend', `<p class="gaviso">${s}</p>`); }
  // after the page of an Hour is drawn: outside a group, the button; in one, the line, the parts and the check of the text
  function hora(T) {
    T.dataset.saltf = OPT.psalter;
    const c = !S.on && $('#app .ohmb') || $('#app .ohctl'); if (c) { c.insertAdjacentHTML('beforeend', `<button class="btn sm" data-grupo>${S.on ? LX('Show the code', 'Mostrar o código') : LX('Pray as a group', 'Rezar em grupo')}</button>`); c.querySelector('[data-grupo]').onclick = folha; }
    if (!S.on) return;
    const x = S.x; T.classList.add('textogrupo'); T.classList.toggle('sempriv', !x.a.priv);
    if (c) c.insertAdjacentHTML('beforebegin', barra());
    const db = $('#donebar'); if (db) db.insertAdjacentHTML('afterend', `<div class="gfim">${seguinte() ? `<button class="btn sm" data-gseg>${LX('The code of the next Hour', 'Código da Hora seguinte')}</button> ` : ''}<button class="btn sm" data-gsai>${LX('Leave the group', 'Sair do grupo')}</button></div>`);
    const gs = $('#app [data-gseg]'); if (gs) gs.onclick = folhaSeguinte;
    document.querySelectorAll('#app [data-gsai]').forEach(b => { b.onclick = sair; });
    const B = document.querySelectorAll('#app [data-parte]');
    B.forEach(b => { b.onclick = () => { toca(b.dataset.parte); B.forEach(z => z.setAttribute('aria-pressed', P.has(z.dataset.parte))); realca(T); }; });
    const divide = () => { donos(T, { meio: x.a.meio }); realca(T); };
    divide(); const O = new MutationObserver(() => { O.disconnect(); divide(); if (T.isConnected) O.observe(T, { childList: true, subtree: true }); }); O.observe(T, { childList: true, subtree: true });
    pronto(T, 12000).then(ok => {
      if (!T.isConnected) return; const F = [...S.M.values()].filter(e => !e.usado).length;
      if (F) avisa(T, F === 1 ? LX('One choice of this link does not exist on this device. Everything else is as it was sent.', 'Uma escolha deste link não existe neste aparelho. O resto está como foi enviado.') : LX(`${F} choices of this link do not exist on this device. Everything else is as it was sent.`, `${F} escolhas deste link não existem neste aparelho. O resto está como foi enviado.`));
      if (ok && x.texto !== '0000' && h4(palavras(T, x.a.priv)) !== x.texto) { T.dataset.difere = '1'; avisa(T, LX('The text of this device is not the same as that of whoever invited you: one of the two has an older version of the site. Close it and open it again, on both, with a connection.', 'O texto deste aparelho não é igual ao de quem convidou: um dos dois está com uma versão mais antiga do site. Nos dois, feche o site e abra de novo, com internet.')); }
      T.dataset.pronto = '1';
    });
  }
  // ---------- the Rosary in a group (contas.js) ----------
  // who leads and who answers: each chooses his own, and may change it at any bead; each telephone goes on by its own taps
  const chipsT = () => `<div class="gpartes" role="group" aria-label="${esc(LX('My part', 'A minha parte'))}">${[['oficiante', LX('I lead', 'Eu conduzo')], ['povo', LX('I answer', 'Eu respondo')]].map(([k, l]) => `<button class="chip" data-parte="${k}" aria-pressed="${P.has(k)}">${l}</button>`).join('')}</div>`;
  const terco = {
    x: () => S.on && S.x.ct ? S.x : null, chips: chipsT,
    barra: difere => `<section class="grubar" aria-label="${esc(LX('Praying as a group', 'Rezando em grupo'))}"><div class="grutop"><b>${LX('Praying as a group', 'Rezando em grupo')}</b><button class="btn sm ghost" data-gsai>${LX('Leave', 'Sair')}</button></div>
      <p class="note">${LX('The mysteries are the same for all. Each advances his own beads.', 'Os mistérios são os mesmos para todos. Cada um avança as suas contas.')}</p><div class="fldl">${LX('My part', 'A minha parte')}</div>${chipsT()}
      <p class="note">${LX('Whoever leads announces the mystery and says the first half of the Our Father, the Hail Mary and the Glory be. The others answer with the second. If you wish, let another lead at each decade.', 'Quem conduz anuncia o mistério e diz a primeira metade do Pai-nosso, da Ave-Maria e do Glória. Os outros respondem com a segunda. Se quiserem, troquem quem conduz a cada dezena.')}</p><p class="note small">${LX('Division of the prayers: leaflet of the Diocese of Westminster.', 'Divisão das orações: folheto da Diocese de Westminster.')}</p>
      ${difere ? `<p class="gaviso">${LX('The text of this device is not the same as that of whoever invited you: one of the two has an older version of the site. Close it and open it again, on both, with a connection.', 'O texto deste aparelho não é igual ao de quem convidou: um dos dois está com uma versão mais antiga do site. Nos dois, feche o site e abra de novo, com internet.')}</p>` : ''}<button class="btn sm" data-gcod>${LX('Show the code', 'Mostrar o código')}</button></section>`,
    // binds the chips and the ways out inside A; T: the prayer on the screen, if there is one
    liga: (A, T, nm) => {
      const B = A.querySelectorAll('[data-parte]'); B.forEach(b => { b.onclick = () => { toca(b.dataset.parte); B.forEach(z => z.setAttribute('aria-pressed', P.has(z.dataset.parte))); if (T) realca(T); }; });
      A.querySelectorAll('[data-gsai]').forEach(b => { b.onclick = sair; }); const c = A.querySelector('[data-gcod]'); if (c) c.onclick = () => terco.folha(nm);
    },
    marca: (T, x) => { donosConta(T, x); realca(T); },
    guarda: i => leva(S.code, i), onde: () => { const p = daSessao(), i = p && p.i; return Number.isInteger(i) && i > 0 ? i : 0; },
    print: s => h4(s),
    // nm: how it is called; s: the mysteries; texto: the print of the prayers
    folha: (nm, s, texto) => cartaz({ nm, entra: !S.on, code: () => S.on ? S.code : escreverTerco({ d: E.iso(X.today()), lang: UI.lang, s, texto }),
      fala: LX('Whoever reads this code opens the beads at the same mysteries:', 'Quem ler este código abre as contas nos mesmos mistérios:'),
      nota: LX('The link carries only the day, the mysteries and the language. Your intentions and your name are not in it.', 'O link leva só o dia, os mistérios e a língua. Não leva as suas intenções nem o seu nome.') })
  };
  // the page of a link that cannot be opened whole: what is wrong, and what can be opened
  function pagina() {
    const x = S.x, v = x.erro === 'versao', T = v ? LX('This link is of a newer version', 'Este link é de uma versão mais nova do site') : LX('This link could not be read', 'Não foi possível ler este link');
    $('#app').innerHTML = `<div class="topbar"><span></span><span></span></div><div class="gerro"><h1>${T}</h1><p>${v ? LX('It was made by a newer version of the site, and its choices cannot be read here. Close the site and open it again with a connection; or open the same day and Hour with your own choices.', 'As escolhas dele não podem ser lidas aqui. Feche o site e abra de novo, com internet. Ou abra a mesma Hora do mesmo dia com as suas próprias escolhas.')
      : LX('It is incomplete or was changed on the way. Ask for it again, or read the code again.', 'O link está incompleto ou foi alterado. Peça outro, ou leia o código de novo.')}</p><button class="btn solid" data-ab>${v ? LX('Open ', 'Abrir ') + esc(titulo(x)) : LX('Open Today', 'Abrir o dia de hoje')}</button></div>`;
    $('#app [data-ab]').onclick = () => { location.hash = v ? propria(x) : '#/'; };
  }
  // the settings that belong to the text are the group's: they are not offered in "Aa" while it lasts
  function ajustes(b) {
    if (!S.on) return;
    b.querySelectorAll('#langseg,[data-opt],#silseg').forEach(s => { const f = s.closest('.fld'), h = f && f.previousElementSibling; if (f) { if (s.id === 'langseg' && h && h.matches('.bslbl')) h.remove(); f.remove(); } });
    b.insertAdjacentHTML('beforeend', `<p class="note">${LX('While you pray as a group, the language and the choices of the Office are those of whoever invited you.', 'Enquanto você reza em grupo, a língua e as escolhas do Ofício são as de quem convidou.')}</p>`);
  }
  Grupo.terco = terco;
  return { folha, hora, pagina, ajustes, segue, codeDe: () => codeDe($('#officeText')) };
};

// ---------- the address ----------
// Called at the head of route(): true when the page must be opened anew, because the address enters a group, changes it or leaves it. The Psalm, the chapter, the hymn or the rule
// opened from a line of the Hour does not leave the group. Leaving is a new opening of the page, so that nothing of the group's settings can remain.
function rota(hash) {
  const c = codigo(hash); if (c != null ? c === S.code : S.code == null || S.on && /^#\/(bib|text|hymns|sobre|dev|med)(\/|$)/.test(hash)) return false;
  location.reload(); return true;
}
Object.assign(Grupo, { donos, donosConta, qr, ler, escrever, escreverTerco, h4, abrir, rota, guardar, valor, S, palavras });
G.DWGrupo = Grupo;
})(typeof window !== 'undefined' ? window : globalThis);
