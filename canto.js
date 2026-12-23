// The chant: scores in four-line square notation, drawn here from GABC (data/canto.json, tools/canto_build.py, sources/canto/), and played with the note of now lit.
// window.DWCanto(X) gives {marca, monta, page}. marca(k): the closed fold "Partitura" that the pages of the anthems carry; it is filled only when opened.
// Kept: ui.cantoTom (semitones, -7 to 7) and ui.cantoVel (the speed). Nothing plays by itself. DWCanto.ler(gabc) is the reader of GABC alone, for the tests.
// Our own drawing, not the library exsurge (MIT): its last release on npm is of 2016, 108 kB, with its own glyphs and colours; here the few neumes needed take the colour, the letter and the width of the page.
(() => {
  'use strict';
  // ---------- GABC: a list of pieces, in order ----------
  // {k:'n', t: syllable, pal: it begins a word, N: notes} | {k:'b', b: bar, t: '*'} | {k:'t', t, r: red words such as "T. P."}
  // a note: {p: 0 to 12 (a to m), s: '' | 'v' virga | 'd' diamond | 'q' quilisma | 'o' oriscus | 's' stropha, l: liquescent, e: episema, i: ictus, m: mora, st: steps from do, fl: flat, g: the gap before it, n: number}
  function ler(src) {
    const out = [], clef = { c: 'c', l: 4, b: false }; let n = 0, flat = new Set(), first = true;
    for (const m of src.matchAll(/([^()]*)\(([^)]*)\)/g)) {
      let t = m[1], g = m[2].replace(/\[[^\]]*\]/g, '').trim();
      const c = /^([cf])(b?)([1-4])$/.exec(g); if (c) { Object.assign(clef, { c: c[1], b: !!c[2], l: +c[3] }); continue; }
      const it = /<i>(.*?)<\/i>/.exec(t); if (it) { out.push({ k: 't', t: it[1], r: 1 }); t = t.replace(it[0], ''); first = true; }
      const w = first || /^\s/.test(t); t = t.trim();
      if (!g || /^[:;,`]+$/.test(g)) {
        if (g) { const st = /^\*+$/.test(t); out.push({ k: 'b', b: g, t: st ? t : '' }); if (t && !st) out.push({ k: 't', t }); flat = new Set(); if (g !== '`' && (g !== ',' || !st)) first = false; }
        else if (t) out.push({ k: 't', t });
        continue;
      }
      const N = []; let gap = 0, acc = null;
      for (const q of g.matchAll(/([a-mA-M])([xy])?((?:[vVwWosO~<>]|'\d?|_\d?|\.\d?|\d)*)|(\/\/|\/|!| )/g)) {
        if (q[4]) { gap = Math.max(gap, q[4] === '//' ? 3 : q[4] === '/' ? 2 : 1); continue; }
        const L = q[1].toLowerCase(), p = L.charCodeAt(0) - 97;
        if (q[2]) { q[2] === 'x' ? flat.add(L) : flat.delete(L); acc = { p, x: q[2] }; continue; }
        const st = p - (2 * clef.l + 1) + (clef.c === 'f' ? 3 : 0), si = ((st % 7) + 7) % 7 === 6, z = q[3], rep = Math.max((z.match(/v/gi) || []).length, (z.match(/s/g) || []).length, 1);
        for (let r = 0; r < rep; r++) {
          const y = { p, s: q[1] !== L ? 'd' : /v/i.test(z) ? 'v' : /w/i.test(z) ? 'q' : /o/i.test(z) ? 'o' : /s/.test(z) ? 's' : '', l: /[~<>]/.test(z), e: /_/.test(z), i: /'/.test(z), m: /\./.test(z), st, fl: flat.has(L) || clef.b && si, g: gap, n: n++ };
          if (/\.\d?\./.test(z) && N.length) N[N.length - 1].m = true;
          if (acc) { y.x = acc; acc = null; } N.push(y); gap = 0;
        }
      }
      if (N.length) { out.push({ k: 'n', t, pal: w, N }); first = false; }
    }
    return { clef, P: out, n };
  }

  window.DWCanto = X => {
    const { $, esc, LX, SV, UI, save, segHTML, thumb, backFrom, PANO, trad } = X;
    const UP = { alma: 'Alma Redemptoris Mater', ave: 'Ave Regina cælorum', easter: 'Regina cæli', salve: 'Salve Regina', telucis: 'Te lucis ante terminum', salvanos: 'Salva nos, Domine' };
    const QUANDO = { alma: ['From Advent to the Presentation of the Lord', 'Do Advento à Apresentação do Senhor'], ave: ['From the Presentation of the Lord to Wednesday in Holy Week', 'Da Apresentação do Senhor à Quarta-feira Santa'], easter: ['In Eastertide', 'No Tempo Pascal'], salve: ['From Trinity Sunday to Advent', 'Da Santíssima Trindade ao Advento'],
      telucis: ['The hymn of Compline, to its weekday melody', 'O hino de Completas, na melodia dos dias de semana'], salvanos: ['The antiphon of the Song of Simeon, at Compline', 'A antífona do Cântico de Simeão, em Completas'] };
    const ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], VEL = [.6, .75, .9, 1, 1.15, 1.3, 1.5];
    let D = null, espera = null, uid = 0;
    const carrega = () => D ? Promise.resolve(D) : espera = espera || fetch('data/canto.json').then(r => r.ok ? r.json() : null).catch(() => null).then(j => { D = j && j.pecas ? j.pecas : null; espera = null; return D; });

    // ---------- the drawing. The unit u is the space between two lines; a step is half of it ----------
    const cv = document.createElement('canvas').getContext('2d'), r2 = x => Math.round(x * 100) / 100;
    const NW = .62, NH = .5;
    const quad = (x, y, w, h) => `M${r2(x)} ${r2(y - h / 2)}Q${r2(x + w / 2)} ${r2(y - h / 2 + h * .16)} ${r2(x + w)} ${r2(y - h / 2)}V${r2(y + h / 2)}Q${r2(x + w / 2)} ${r2(y + h / 2 - h * .16)} ${r2(x)} ${r2(y + h / 2)}Z`;
    // one syllable's neumes: shapes from x = 0, the width, the centre of the first note
    function neuma(N, u, y) {
      let x = 0, o = '', extra = ''; const pos = [], w = NW * u, h = NH * u, lin = .075 * u;
      const nota = (a, d) => { o += `<path data-n="${a.n}" d="${d}"/>`; };
      const vert = (X1, a, b) => { if (Math.abs(a - b) > 1) extra += `<path d="M${r2(X1 - lin)} ${r2(y(a))}H${r2(X1)}V${r2(y(b))}H${r2(X1 - lin)}Z"/>`; };
      const haste = (X1, a, len) => { extra += `<path d="M${r2(X1)} ${r2(y(a))}h${r2(lin)}v${r2(len)}h${r2(-lin)}Z"/>`; };
      const quadro = (a, X1) => {
        const Y = y(a.p), W = w * (a.l ? .62 : 1);
        pos[a.i0] = { x: X1, w: W };
        if (a.s === 'q') { const c = w / 3, b = h * .5; nota(a, `M${r2(X1)} ${r2(Y + b * .9)}V${r2(Y - b * .1)}L${r2(X1 + c * .8)} ${r2(Y - b * .75)}V${r2(Y - b * .15)}L${r2(X1 + c * 1.8)} ${r2(Y - b * 1.05)}V${r2(Y - b * .45)}L${r2(X1 + w)} ${r2(Y - b * 1.4)}V${r2(Y + b * .1)}L${r2(X1 + c * 2)} ${r2(Y + b * .75)}V${r2(Y + b * .2)}L${r2(X1 + c)} ${r2(Y + b * .95)}V${r2(Y + b * .4)}Z`); }
        else if (a.s === 'o') nota(a, `M${r2(X1)} ${r2(Y - h * .5)}Q${r2(X1 + w * .3)} ${r2(Y - h * .1)} ${r2(X1 + w * .5)} ${r2(Y - h * .3)}T${r2(X1 + w)} ${r2(Y - h * .4)}V${r2(Y + h * .5)}Q${r2(X1 + w * .7)} ${r2(Y + h * .1)} ${r2(X1 + w * .5)} ${r2(Y + h * .3)}T${r2(X1)} ${r2(Y + h * .4)}Z`);
        else if (a.s === 's') nota(a, `M${r2(X1)} ${r2(Y - h * .5)}L${r2(X1 + w * .5)} ${r2(Y - h * .2)}L${r2(X1 + w)} ${r2(Y - h * .5)}L${r2(X1 + w * .8)} ${r2(Y + h * .3)}L${r2(X1 + w * .45)} ${r2(Y + h * .6)}L${r2(X1 + w * .15)} ${r2(Y + h * .3)}Z`);
        else nota(a, quad(X1, Y, W, a.l ? h * .8 : h));
        if (a.s === 'v') haste(X1 + w - lin, a.p, u * 1.45);
        return W;
      };
      N.forEach((a, i) => { a.i0 = i; });
      let i = 0, prev = null, molaFim = 0;   // prev: the note just drawn
      // the dots of a glyph stand at its right, in the space beside the note
      const fimGl = () => { for (let j = molaFim; j < i; j++) if (N[j].m) { const nx = N[j + 1], livre = !nx || nx.g !== 0 || j === i - 1, X1 = livre || !pos[j + 1] || Math.abs(N[j].p - nx.p) < 3 ? x : pos[j].x + pos[j].w, p = N[j].p; extra += `<circle class="mo" cx="${r2(X1 + .24 * u)}" cy="${r2(y(p % 2 ? p + 1 : p))}" r="${r2(.115 * u)}"/>`; if (X1 === x) N[j].dot = 1; } if (N.slice(molaFim, i).some(a => a.dot)) x += .4 * u; molaFim = i; };
      while (i < N.length) {
        const a = N[i];
        if (prev) { const toca = a.g === 0 && a.p !== prev.p && a.s !== 'd' && prev.s !== 'd' && a.s !== 'v' && prev.s !== 'v';
          if (!toca) fimGl();
          if (a.g === 3) x += .75 * u; else if (a.g === 2) x += .4 * u; else if (a.s === 'd') x += (prev.s === 'd' ? -.06 : .08) * u; else if (a.p === prev.p) x += .2 * u; else if (prev.s === 'd') x += .12 * u; else if (a.g === 1 || !toca) x += .06 * u;
          else vert(x, prev.p, a.p); }
        if (a.x) { const Y = y(a.x.p), q = .5 * u;
          extra += a.x.x === 'x' ? bemol(x, Y, u) : `<path class="ac" d="M${r2(x + .06 * u)} ${r2(Y - q * 1.7)}V${r2(Y + q * .6)}L${r2(x + .36 * u)} ${r2(Y + q * .35)}M${r2(x + .36 * u)} ${r2(Y + q * 1.7)}V${r2(Y - q * .6)}L${r2(x + .06 * u)} ${r2(Y - q * .35)}"/>`; x += .62 * u; }
        const b = N[i + 1], c = N[i + 2], liso = z => z && z.g === 0 && z.s !== 'd' && z.s !== 'v' && !z.x;
        if (a.s === 'd') { const d = .33 * u, Y = y(a.p), W = .6 * u; pos[i] = { x, w: W }; nota(a, `M${r2(x)} ${r2(Y)}L${r2(x + W / 2)} ${r2(Y - d)}L${r2(x + W)} ${r2(Y)}L${r2(x + W / 2)} ${r2(Y + d)}Z`); x += W; prev = a; i++; continue; }
        const sobe = a.s !== 'v' && liso(b) && b.p > a.p, desce = a.s !== 'v' && liso(b) && b.p < a.p;
        if (sobe && !(liso(c) && c.p !== b.p)) {   // podatus: the higher note stands on the lower
          const W = quadro(a, x); vert(x + w, a.p, b.p); const k = b.l ? .62 : 1; pos[i + 1] = { x: x + w - w * k, w: w * k }; nota(b, quad(x + w - w * k, y(b.p), w * k, b.l ? h * .8 : h)); a.sob = 1; b.sobre = 1; x += Math.max(W, w); prev = b; i += 2; continue; }
        if (desce && !a.l && liso(c) && c.p > b.p) {   // porrectus: an oblique, and the third note above its end
          const W = w * 2.3, Y0 = y(a.p), Y1 = y(b.p), Ym = (Y0 + Y1) / 2, xm = x + W / 2, z = h * .46;
          if (!prev || a.g || prev.p === a.p || prev.s) haste(x, a.p, u * .95);
          nota(a, `M${r2(x)} ${r2(Y0 - z)}L${r2(xm)} ${r2(Ym - z)}V${r2(Ym + z)}L${r2(x)} ${r2(Y0 + z)}Z`); nota(b, `M${r2(xm)} ${r2(Ym - z)}L${r2(x + W)} ${r2(Y1 - z)}V${r2(Y1 + z)}L${r2(xm)} ${r2(Ym + z)}Z`);
          pos[i] = { x, w }; pos[i + 1] = { x: x + W - w, w }; b.sob = 1; c.sobre = 1; vert(x + W, b.p, c.p); const k = c.l ? .62 : 1; pos[i + 2] = { x: x + W - w * k, w: w * k }; nota(c, quad(x + W - w * k, y(c.p), w * k, c.l ? h * .8 : h)); x += W; prev = c; i += 3; continue; }
        if (desce && (!prev || a.g || prev.p === a.p || prev.s)) haste(x, a.p, u * .95);   // clivis: the stem on the left
        x += quadro(a, x); prev = a; i++;
      }
      fimGl();
      // the rhythmic signs, on the free side of the note
      N.forEach((a, j) => { const q = pos[j], Y = y(a.p), cx = q.x + q.w / 2;
        if (a.e) { const s = a.sob ? 1 : -1; extra += `<path class="ep" d="M${r2(q.x - .04 * u)} ${r2(Y + s * .44 * u)}h${r2(q.w + .08 * u)}"/>`; }
        if (a.i) { const s = a.sobre || a.s === 'v' ? -1 : 1; extra += `<path class="ic" d="M${r2(cx)} ${r2(Y + s * .36 * u)}v${r2(s * .34 * u)}"/>`; } });
      return { o: extra + o, w: x, c: pos[0].x + pos[0].w / 2, lo: Math.min(...N.map(a => a.p)), hi: Math.max(...N.map(a => a.p)) };
    }
    const bemol = (x, Y, u) => `<path class="ac" d="M${r2(x + .07 * u)} ${r2(Y - .95 * u)}V${r2(Y + .3 * u)}C${r2(x + .3 * u)} ${r2(Y + .22 * u)} ${r2(x + .45 * u)} ${r2(Y + .02 * u)} ${r2(x + .42 * u)} ${r2(Y - .16 * u)}C${r2(x + .38 * u)} ${r2(Y - .32 * u)} ${r2(x + .16 * u)} ${r2(Y - .24 * u)} ${r2(x + .07 * u)} ${r2(Y - .08 * u)}"/>`;
    function clave(C, u, y) {   // do (c) or fa (f) on its line, with the flat of the signature
      let x = 0, o = ''; const Y = y(2 * C.l + 1);
      if (C.c === 'f') { o += `<path d="${quad(0, Y, NW * u, NH * u)}M${r2(NW * u - .075 * u)} ${r2(Y)}h${r2(.075 * u)}v${r2(1.2 * u)}h${r2(-.075 * u)}Z"/>`; x = NW * u + .1 * u; }
      o += `<path d="M${r2(x)} ${r2(Y - .5 * u)}Q${r2(x + .1 * u)} ${r2(Y - .78 * u)} ${r2(x + .55 * u)} ${r2(Y - .74 * u)}V${r2(Y - .27 * u)}Q${r2(x + .3 * u)} ${r2(Y - .36 * u)} ${r2(x + .2 * u)} ${r2(Y - .22 * u)}V${r2(Y + .22 * u)}Q${r2(x + .3 * u)} ${r2(Y + .36 * u)} ${r2(x + .55 * u)} ${r2(Y + .27 * u)}V${r2(Y + .74 * u)}Q${r2(x + .1 * u)} ${r2(Y + .78 * u)} ${r2(x)} ${r2(Y + .5 * u)}Z"/>`; x += .62 * u;
      if (C.b) { const si = 2 * C.l + (C.c === 'f' ? -3 : 0), p = si > 10 ? si - 7 : si < 1 ? si + 7 : si; o += bemol(x + .12 * u, y(p), u); x += .7 * u; }
      return { o, w: x };
    }
    // the vowel of the syllable stands under its first note; "qu" and "gu" before a vowel are consonants, and so is i before a vowel at the head of a word
    function vogal(s) { const m = /^([^aeiouyæœáéíóúýǽ]*(?:(?:[qg]u|[ij])(?=[aeiouæœáéíóúǽ]))?)([aeiouyæœáéíóúýǽ]+)/i.exec(s); return m ? [m[1], m[2]] : ['', s]; }

    function desenha(peca, W, fs) {
      const S = ler(peca.gabc), u = r2(fs * .62), fam = getComputedStyle(document.documentElement).getPropertyValue('--body') || 'serif', tf = fs * .98;
      const mede = (t, f) => { cv.font = f || `${tf}px ${fam}`; return cv.measureText(t).width; }, esp = mede(' '), hf = mede('-');
      const y = p => (9 - p) * u / 2, P = S.P.map(z => ({ ...z }));
      // the initial, apart and in red
      const f1 = P.find(z => z.k === 'n'), ini = f1.t[0]; f1.t = f1.t.slice(1);
      for (const z of P) {
        if (z.k === 'n') { Object.assign(z, neuma(z.N, u, y)); if (z.t) { const [a, b] = vogal(z.t); z.pre = mede(a) + mede(b) / 2; z.tw = mede(z.t); } }
        else if (z.k === 'b') { z.w = z.b === '::' ? .3 * u : z.b === '`' ? .2 * u : .08 * u; z.c = z.w / 2; if (z.t) { z.tw = mede(z.t); z.pre = z.tw / 2; } }
        else { z.w = 0; z.c = 0; z.tw = mede(z.t, z.r ? `italic ${tf}px ${fam}` : null); z.pre = 0; }
      }
      const iniW = mede(ini, `${fs * 2.7}px "Cinzel Decorative",${fam}`) + .35 * u, K = clave(S.clef, u, y), res = [];
      // one line, from piece a: places them while they fit; ext is added to each gap when the line is justified
      const poe = (a, z1, x0, ext) => {
        let nx = x0 + K.w + .45 * u, tx = x0; const L = []; let ant = null;
        for (let i = a; i < z1; i++) {
          const z = P[i], junto = ant && z.k === 'n' && !z.pal;
          const gap = i === a ? .15 * u : z.k === 'b' ? .5 * u : ant.k === 'b' ? .6 * u : z.pal || z.k === 't' ? .95 * u : .6 * u;
          let x = nx + gap + (i === a ? 0 : ext), hif = 0;
          if (z.t) {
            const min = tx + (i === a ? 0 : junto && !/\*/.test(L[L.length - 1].ult || '') ? 0 : esp) + z.pre - z.c; if (x < min) x = min;
            if (junto) { const g = x + z.c - z.pre - tx; if (g > esp * .55 && /[^*.,;:]$/.test(L.ut || '')) { if (g < hf * 1.5) x += hf * 1.5 - g; hif = (tx + x + z.c - z.pre) / 2; } }
          }
          const q = { z, x, hif }; L.push(q); nx = Math.max(nx, x + z.w); if (z.t) { q.tx = x + z.c - z.pre; tx = q.tx + z.tw; L.ut = z.t; } q.ult = z.t; q.fim = Math.max(nx, tx); ant = z;
        }
        return L;
      };
      const meio = i => P[i] && P[i].k === 'n' && !P[i].pal && P[i - 1].k === 'n';   // a line that ends here ends inside a word
      let a = 0;
      while (a < P.length) {
        const x0 = res.length ? 0 : iniW, lim = W - .7 * u, T = poe(a, P.length, x0, 0), k = T.findIndex(q => q.fim > lim); let b = k < 0 ? P.length : a + Math.max(k, 1);
        if (k >= 0) {
          const preso = i => P[i].k === 'b' || P[i].k === 't' && P[i].t === '*';
          while (b > a + 1 && (preso(b) || meio(b) && T[b - a - 1].fim + hf > W)) b--;
          let v = b; while (v > a + 1 && (preso(v) || P[v].k === 'n' && !P[v].pal)) v--;
          if (v > a && (P[v].pal || P[v].k === 't') && T[v - a - 1].fim > W * .55) b = v;
        }
        let L = poe(a, b, x0, 0); const ult = b >= P.length, alvo = W - (ult ? 0 : meio(b) ? Math.max(.7 * u, hf) : .7 * u), sobra = alvo - L[L.length - 1].fim;
        if (L.length > 1 && sobra > 0 && (!ult || sobra < W * .12)) { let e0 = 0, e1 = 2 * sobra / (L.length - 1); for (let t = 0; t < 12; t++) { const e = (e0 + e1) / 2, M = poe(a, b, x0, e); if (M[M.length - 1].fim > alvo) e1 = e; else { e0 = e; L = M; } } }   // the largest gap that still fits
        res.push({ L, b, x0 }); a = b;
      }
      const svg = res.map((R, li) => {
        const N = R.L.filter(q => q.z.k === 'n'), hi = Math.max(9, ...N.map(q => q.z.hi)), lo = Math.min(3, ...N.map(q => q.z.lo)), top = (hi - 9) * u / 2 + 1.05 * u + (li ? 0 : .5 * u), yb = (9 - lo) * u / 2 + .75 * u + tf * .8, H = top + yb + tf * .38;
        const nxt = P.slice(R.b).find(z => z.k === 'n'); let o = '';
        for (let l = 0; l < 4; l++) o += `<path class="pau" d="M${r2(R.x0)} ${r2(l * u)}H${r2(W)}"/>`;
        o += `<g transform="translate(${r2(R.x0 + .12 * u)} 0)">${K.o}</g>`;
        if (!li) o += `<text class="ini" x="0" y="${r2(yb)}" font-size="${r2(fs * 2.7)}">${ini}</text><text class="mod" x="${r2((iniW - .35 * u) / 2)}" y="${r2(-.1 * u)}" font-size="${r2(fs * .82)}" text-anchor="middle">${ROM[peca.modo] || ''}</text>`;
        for (const q of R.L) {
          const z = q.z, x = r2(q.x);
          if (z.k === 'n') o += `<g class="ne" transform="translate(${x} 0)">${z.o}</g>`;
          else if (z.k === 'b') { const ln = (X1, A, B) => `<path class="bar" d="M${r2(X1)} ${r2(y(A))}V${r2(y(B))}"/>`; o += z.b === '`' ? `<path d="M${x} ${r2(-.35 * u)}q${r2(.3 * u)} ${r2(.12 * u)} ${r2(.02 * u)} ${r2(.62 * u)}q${r2(.42 * u)} ${r2(-.5 * u)} ${r2(.1 * u)} ${r2(-.66 * u)}Z"/>` : z.b === ',' ? ln(q.x, 9.7, 7.9) : z.b === ';' ? ln(q.x, 8, 4) : z.b === ':' ? ln(q.x, 9, 3) : ln(q.x, 9, 3) + ln(q.x + .3 * u, 9, 3); }
          if (z.t) o += `<text class="${z.k === 'n' ? 'sil' : 'sin'}${z.r ? ' it' : ''}" x="${r2(q.tx)}" y="${r2(yb)}" font-size="${r2(tf)}">${esc(z.t)}</text>`;
          if (q.hif) o += `<text class="sil" x="${r2(q.hif - hf / 2)}" y="${r2(yb)}" font-size="${r2(tf)}">-</text>`;
        }
        const last = R.L[R.L.length - 1];
        if (nxt) { const p = nxt.N[0].p, X1 = W - .55 * u, Y = y(p); o += `<path class="cus" d="M${r2(X1)} ${r2(Y - .16 * u)}l${r2(.3 * u)} ${r2(.1 * u)}v${r2(.28 * u)}l${r2(-.3 * u)} ${r2(-.1 * u)}ZM${r2(X1 + .25 * u)} ${r2(Y)}L${r2(X1 + .42 * u)} ${r2(Y - .95 * u)}h${r2(.05 * u)}L${r2(X1 + .3 * u)} ${r2(Y + .1 * u)}Z"/>`; }   // the custos: the first note of the next line
        if (P[R.b] && P[R.b].k === 'n' && !P[R.b].pal && last.z.k === 'n' && last.z.t) o += `<text class="sil" x="${r2(Math.min(last.tx + last.z.tw, W - hf))}" y="${r2(yb)}" font-size="${r2(tf)}">-</text>`;
        return `<svg class="pauta" width="${r2(W)}" height="${r2(H)}" viewBox="0 ${r2(-top)} ${r2(W)} ${r2(H)}" aria-hidden="true" focusable="false">${o}</svg>`;
      }).join('');
      return { svg, S };
    }

    // ---------- the sound: one voice, soft, with the vowel "a"; the time of the chant is free, so each note has its own length ----------
    // a simple note is one beat; the dot doubles it, the episema lengthens it by half, the note before the quilisma leans a little
    let V = null;   // what sounds now: {box, A: notes with their lengths, i, t, fila, tm, ate}
    function tempos(S) {
      const A = []; let par = false;
      for (const z of S.P) {
        if (z.k === 't' && z.r) par = true;   // "T. P.": only in Eastertide, so it is written and not played
        if (A.length && z.t && /^\*/.test(z.t) && !A.some(a => a.fimE)) A[A.length - 1].fimE = true;   // the first asterisk: so far goes "Intone"
        if (par) continue;
        if (z.k === 'b' && A.length) A[A.length - 1].pausa = { '`': .35, ',': .4, ';': .8, ':': 1.3 }[z.b] || 1.9;
        if (z.k === 'n') z.N.forEach((a, j) => { const nx = z.N[j + 1]; A.push({ n: a.n, midi: 12 * Math.floor(a.st / 7) + [0, 2, 4, 5, 7, 9, 11][((a.st % 7) + 7) % 7] - (a.fl ? 1 : 0), d: (a.m ? 2 : a.e ? 1.5 : 1) * (nx && nx.s === 'q' ? 1.25 : 1) * (a.l ? .9 : 1), at: j === 0 }); });
      }
      const M = A.map(a => a.midi), f = Math.round(57 - (Math.min(...M) + Math.max(...M)) / 2); A.forEach(a => { a.midi += f; });
      return A;
    }
    const AC = window.AudioContext || window.webkitAudioContext; let ctx = null;
    function voz() {
      const m = ctx.createGain(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), sum = ctx.createGain(); m.gain.value = 0;
      o1.type = 'sawtooth'; o2.type = 'triangle'; o2.detune.value = 5; lfo.frequency.value = 4.8; lg.gain.value = 5; lfo.connect(lg); lg.connect(o1.detune); lg.connect(o2.detune);
      const g2 = ctx.createGain(); g2.gain.value = .5; o2.connect(g2); g2.connect(sum); o1.connect(sum);
      [[640, 4, .55], [1080, 6, .3], [2500, 9, .07]].forEach(([f, q, g]) => { const b = ctx.createBiquadFilter(), v = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.value = g; sum.connect(b); b.connect(v); v.connect(m); });
      const lp = ctx.createBiquadFilter(), lv = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 420; lv.gain.value = .22; sum.connect(lp); lp.connect(lv); lv.connect(m); m.connect(ctx.destination);
      o1.start(); o2.start(); lfo.start(); return { m, o: [o1, o2], fim() { const t = ctx.currentTime; m.gain.cancelScheduledValues(t); m.gain.setTargetAtTime(0, t, .05); [o1, o2, lfo].forEach(x => x.stop(t + .4)); } };
    }
    const luz = (box, n) => { box.querySelectorAll('.pauta .on').forEach(e => e.classList.remove('on')); if (n == null) return; const e = box.querySelector(`.pauta [data-n="${n}"]`); if (!e) return; e.classList.add('on');
      const s = e.closest('svg'), r = s.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 90) s.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches || UI.mov === false ? 'auto' : 'smooth' }); };
    function passo() {
      if (!V) return; const agora = ctx.currentTime;
      while (V.i < V.ate && V.t < agora + .2) {
        const a = V.A[V.i], beat = .36 / vel(), d = a.d * beat, f = 440 * Math.pow(2, (a.midi + tom() - 69) / 12), g = V.v.m.gain, T = V.t;
        V.v.o.forEach(o => o.frequency.setTargetAtTime(f, T, a.at ? .008 : .02));
        if (a.at) g.setTargetAtTime(.28, T - .03, .015); g.setTargetAtTime(.75, T + .01, .04);
        const p = a.pausa ? a.pausa * beat : 0; if (p) g.setTargetAtTime(0, T + d - .04, .05);
        V.fila.push({ i: V.i, t: T }); V.t += d + p; V.i++;
      }
      while (V.fila.length && V.fila[0].t <= agora) { V.agora = V.fila.shift().i; luz(V.box, V.A[V.agora].n); }
      if (V.i >= V.ate && !V.fila.length && agora >= V.t) para(true);
    }
    const tom = () => Number.isInteger(UI.cantoTom) && Math.abs(UI.cantoTom) <= 7 ? UI.cantoTom : 0, vel = () => VEL.includes(UI.cantoVel) ? UI.cantoVel : 1;
    // fim: it came to the end (the next play begins again); otherwise it rests where it was
    function para(fim) { if (!V) return; clearInterval(V.tm); V.v.fim(); const b = V.box; b.resto = fim ? null : { i: V.agora || 0, ate: V.ate }; if (fim) luz(b, null); V = null; botoes(b); }
    function toca(box, ent) {
      if (V) { const mesmo = V.box === box; para(false); if (mesmo && !ent) return; }
      ctx = ctx || new AC(); if (ctx.state !== 'running') ctx.resume();
      const A = box.A, e = A.findIndex(a => a.fimE) + 1, r = !ent && box.resto, i = r ? r.i : 0;
      V = { box, A, i, ate: ent ? e : r ? r.ate : A.length, t: ctx.currentTime + .12, fila: [], v: voz(), agora: i }; V.tm = setInterval(passo, 40); botoes(box); passo();
    }
    const ic = d => `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`, SVP = { toca: ic('<path d="M7 4.5v15l12.5-7.5z"/>'), pausa: ic('<path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/>') };
    function botoes(box) { const b = box.querySelector('[data-toca]'); if (!b) return; const on = !!V && V.box === box; b.innerHTML = (on ? SVP.pausa : SVP.toca) + ' ' + (on ? LX('Pause', 'Pausar') : box.resto ? LX('Go on', 'Continuar') : LX('Play', 'Tocar')); const z = box.querySelector('[data-zera]'); if (z) z.hidden = !(on || box.resto);
      const t = tom(), v = vel(); box.querySelector('[data-tomv]').textContent = t > 0 ? '+' + t : String(t).replace('-', '−'); box.querySelector('[data-velv]').textContent = String(v).replace('.', LX('.', ',')) + '×';
      box.querySelector('[data-tom="-1"]').disabled = t <= -7; box.querySelector('[data-tom="1"]').disabled = t >= 7; box.querySelector('[data-vel="-1"]').disabled = v === VEL[0]; box.querySelector('[data-vel="1"]').disabled = v === VEL[VEL.length - 1]; }
    window.addEventListener('hashchange', () => para(true));
    document.addEventListener('pagina', () => { if (V && !V.box.isConnected) para(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) para(false); });

    // ---------- the fold ----------
    const marca = k => `<details class="ptt xskip" data-canto="${k}"><summary class="opt"><span>${LX('Score', 'Partitura')}</span><span class="ar" aria-hidden="true"></span></summary><div class="pttb"></div></details>`;
    const conf = p => p.confere === null ? LX('No second transcription was at hand to compare the notes.', 'Não havia segunda transcrição para comparar as notas.') : p.confere === 'b' ? LX('Notes compared with a second transcription, which leaves out the flat of the clef.', 'Notas comparadas com uma segunda transcrição, que omite o bemol da clave.') : p.confere ? LX(`Notes compared with a second transcription: ${p.confere} notes differ.`, `Notas comparadas com uma segunda transcrição: ${p.confere} notas diferem.`) : LX('Notes compared with a second transcription: the same.', 'Notas comparadas com uma segunda transcrição: iguais.');
    async function abre(det) {
      const k = det.dataset.canto, B = det.querySelector('.pttb'); if (B.childElementCount) return;
      B.innerHTML = `<p class="note">${LX('One moment…', 'Um momento…')}</p>`; await carrega();
      if (!D) { B.innerHTML = `<p class="note">${LX('The score could not be loaded. Try again with a connection.', 'Não foi possível carregar a partitura. Tente de novo, com internet.')}</p>`; det.addEventListener('toggle', () => { B.innerHTML = ''; }, { once: true }); return; }
      const T = D.filter(p => p.k === k), id = ++uid; let p = T[0];
      const mostra = () => {
        if (V && V.box === B) para(true); B.resto = null;
        B.innerHTML = (T.length > 1 ? `<div class="center">${segHTML('ptt' + id, [['simples', LX('Simple tone', 'Tom simples')], ['solene', LX('Solemn tone', 'Tom solene')]], p.tom, `role="group" aria-label="${LX('Tone', 'Tom')}"`)}</div>` : '') +
          `<div class="ptts" role="img" aria-label="${esc(LX('Score', 'Partitura') + ': ' + p.t + '. ' + LX('Mode', 'Modo') + ' ' + ROM[p.modo])}"></div>` +
          (AC ? `<div class="pttc"><button type="button" class="btn sm solid" data-toca></button><button type="button" class="btn sm" data-zera hidden>${LX('From the start', 'Do início')}</button><button type="button" class="btn sm" data-ent>${LX('Intonation', 'Entoação')}</button>` +
            [['tom', LX('Pitch', 'Altura'), LX('Lower', 'Mais grave'), LX('Higher', 'Mais agudo')], ['vel', LX('Speed', 'Velocidade'), LX('Slower', 'Mais lento'), LX('Faster', 'Mais rápido')]].map(([n, l, m, M]) => `<span class="ptn" role="group" aria-label="${l}"><span class="ptl">${l}</span><button type="button" data-${n}="-1" aria-label="${m}">−</button><b data-${n}v aria-live="polite"></b><button type="button" data-${n}="1" aria-label="${M}">+</button></span>`).join('') + '</div>' : '') +
          (p.k === 'telucis' ? `<p class="note pttl">${LX('Under the notes stand the Latin words of the hymn, to which this melody belongs. The English has the same measure, four lines of eight syllables, and can be sung to it.', 'Sob as notas estão as palavras latinas do hino, às quais esta melodia pertence. O texto em português tem a mesma medida, quatro versos de oito sílabas, e pode ser cantado com ela.')}</p>` : '') +
          `<div class="trad pttt">${trad(p.tr)}</div><p class="srcp">${LX('Mode', 'Modo')} ${ROM[p.modo]}. ${LX('Melody', 'Melodia')}: <i>${esc(p.livro.split(',')[0])}</i>,${esc(p.livro.split(',')[1])}. ${LX('Transcription', 'Transcrição')}: ${esc(p.por)}, GregoBase ${LX('no.', 'n.º')} ${p.gb}, ${LX('public domain', 'domínio público')} (CC0), ${LX('from the', 'do')} <i>${esc(p.de.split(',')[0])}</i>,${esc(p.de.split(',').slice(1).join(','))}. ${conf(p)}</p>`;
        const c = B.querySelector('.ptts'); let w0 = 0, f0 = 0;
        const faz = () => { const W = Math.floor(c.clientWidth), fs = parseFloat(getComputedStyle(c).fontSize); if (!W || W === w0 && fs === f0) return; w0 = W; f0 = fs; const R = desenha(p, W, fs); c.innerHTML = R.svg; B.A = tempos(R.S); if (V && V.box === B) luz(B, V.A[V.agora].n); };
        (document.fonts ? Promise.all([document.fonts.load('18px Alegreya'), document.fonts.load('40px "Cinzel Decorative"')]).catch(() => 0) : Promise.resolve()).then(() => { faz(); if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(faz)).observe(c); if (!AC || !B.A) return;
          B.querySelector('[data-ent]').hidden = !B.A.some(a => a.fimE); botoes(B); });
        B.querySelectorAll('.seg button').forEach(b => b.onclick = () => { if (b.classList.contains('on')) return; p = T.find(q => q.tom === b.dataset.v) || p; mostra(); B.querySelector('.seg .on').focus({ preventScroll: true }); });
        const S = B.querySelector('.seg'); if (S) { S.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('on'))); requestAnimationFrame(() => thumb(S)); }
        if (!AC) return;
        B.querySelector('[data-toca]').onclick = () => toca(B); B.querySelector('[data-ent]').onclick = () => toca(B, true);
        B.querySelector('[data-zera]').onclick = () => { if (V && V.box === B) para(true); B.resto = null; luz(B, null); botoes(B); B.querySelector('[data-toca]').focus(); };
        const todos = () => { save(); document.querySelectorAll('.pttb').forEach(x => x.A && botoes(x)); };
        B.querySelectorAll('[data-tom]').forEach(b => b.onclick = () => { UI.cantoTom = Math.max(-7, Math.min(7, tom() + +b.dataset.tom)); todos(); });
        B.querySelectorAll('[data-vel]').forEach(b => b.onclick = () => { UI.cantoVel = VEL[Math.max(0, Math.min(VEL.length - 1, VEL.indexOf(vel()) + +b.dataset.vel))]; todos(); });
      };
      mostra();
    }
    // office.js and the page of the anthems leave an empty place, <div data-canto="k">: here it becomes the fold
    const monta = root => root && (root.querySelectorAll('div[data-canto]').forEach(x => { x.outerHTML = marca(x.dataset.canto); }), root.querySelectorAll('details.ptt')).forEach(d => { if (d.dataset.on) return; d.dataset.on = 1; d.addEventListener('toggle', () => { if (d.open) abre(d); else if (V && d.contains(V.box)) para(false); }); if (d.open) abre(d); });

    // ---------- the page #/canto ----------
    function page() {
      const [bl, bf] = backFrom(LX('Library', 'Biblioteca'), () => { location.hash = '#/lib'; }), k = (/^#\/canto\/(\w+)/.exec(location.hash) || [])[1];
      const g = (h, L) => `<h2 class="label">${h}</h2>` + L.map(x => `<h3 class="sub pth">${UP[x]}<small>${LX(...QUANDO[x])}</small></h3>` + marca(x).replace('<details', x === k ? '<details open' : '<details')).join('');
      $('#app').innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANO('ouro', 'i:hinos')}<div class="nm">${LX('Chant', 'Canto')}</div><div class="rk">${LX('In square notation, on four lines', 'Em notação quadrada, em quatro linhas')}</div></div>` +
        `<article class="office cantop"><a class="lnk" href="#/text/anthems" style="text-decoration:none"><span>${LX('The text of the Anthems, with their collects', 'O texto das Antífonas, com as coletas')}</span>${SV.arrow}</a>${g(LX('Anthems of the Blessed Virgin Mary', 'Antífonas de Nossa Senhora'), ['alma', 'ave', 'easter', 'salve'])}${g(LX('Compline', 'Completas'), ['telucis', 'salvanos'])}` +
        `<p class="note">${LX('The sound is made by the device, to help you learn the melody. The words sung are Latin; the translation below each score is not set to the notes.', 'O som é feito pelo aparelho, para ajudar a aprender a melodia. As palavras cantadas são latinas; a tradução, abaixo de cada partitura, não segue as notas.')}</p></article>`;
      $('#app').querySelector('[data-back]').onclick = bf; monta($('#app'));
      if (k) { const d = $(`#app [data-canto="${k}"]`); if (d) setTimeout(() => d.previousElementSibling.scrollIntoView({ block: 'start' }), 60); }
    }
    return { marca, monta, page };
  };
  window.DWCanto.ler = ler;
})();
