/* Ofício Divino · the words of the saint on Today, and the images to share.
   window.DWImagem(X): carrega() the words (data/frases.json, by tools/frases_build.py) · linha(s) the quiet line under the saint of the day · frontal(d), botao(k, art) the buttons ·
   hoje(d) the sheet of the day · sobre(k, art) that of a page "Sobre" · biblia() that of a passage, by whole verses · pintar(item, format) the picture itself.
   The picture is made on the device, on a canvas: the cloth of the day in its colour, the drawing in thread (arte.js), the text, the emblem and the address. Never a painting, never a person: the manger is empty under the star, and the angels are wings and a sword.
   A text is never cut: what does not fit in a letter that can be read on a telephone is refused, and the sheet says so. Keeps nothing. */
window.DWImagem = X => {
  const { E, $, esc, LX, isPT, SV, state, openSheet, closeSheet, toast, saveFile, plainName, FRAMED, segHTML, thumb } = X;
  // the cloth, the thread, the gold, the ink, the lesser ink and the flame: the light theme of index.html ([data-lit]), whatever the theme of the reader
  const PANOS = { green: ['#1f4a2c', '#efe6c6', '#e0bd6c', '#fbf4e2', '#dcdcbf', '#f0c765'], violet: ['#3a1c57', '#f3e6c4', '#e0bd6c', '#fbf4e2', '#d9c9e4', '#f0c765'], red: ['#7a1012', '#f6e6c8', '#e0bd6c', '#fbf4e2', '#f0cdbc', '#f0c765'],
    rose: ['#8f3f5c', '#fdeedd', '#f3d38a', '#fbf4e2', '#fbdde2', '#f0c765'], black: ['#1f1c1b', '#d9d2c4', '#c9b27a', '#fbf4e2', '#c3bbae', '#f0c765'], gold: ['#fffdf7', '#77511a', '#a8761a', '#33210d', '#6a4d26', '#c4851c'],
    white: ['#f9f5ea', '#6b4413', '#a06a14', '#33210d', '#6a4d26', '#c4851c'], silver: ['#e9e9e6', '#4a4f57', '#6f7682', '#22252a', '#4e535b', '#c4851c'], whitem: ['#fdfcf8', '#1d4a8c', '#a8761a', '#16294a', '#44597c', '#c4851c'] };
  // the sizes: on a telephone 360 points wide, 42 of these are 14 points
  const FMT = { post: { w: 1080, h: 1350, meta: 126, top: 168, foot: 124 }, story: { w: 1080, h: 1920, meta: 300, top: 350, foot: 330 } }, MIN = 42, LARG = 856, SITIO = 'ofíciododia.com.br';
  const T = 'Alegreya, Palatino, Georgia, serif', SC = '"Alegreya SC", Alegreya, Georgia, serif';

  // ---- the words of the saints
  let FR = null;
  const carrega = () => X.doLoad('frases.json').then(x => { if (x) FR = x; return FR; });
  const duvida = k => !!(FR && FR._d && FR._d.includes(k)); // words whose reference was not confirmed: shown on their page as attributed, nowhere else
  const frase = (k, own) => { const x = FR && k ? FR[k] : null; return x && (x.w || !own) ? { t: LX(x.en, x.pt), r: LX(x.ref[1], x.ref[0]) } : null; };
  const aspas = s => `“${s}”`;
  // s: the saint shown (saintsOf). A vigil opens the page of its feast: it has no words of its own
  function linha(s) { const x = s && !s.v && frase(s.s, true); return x ? `<p class="frase"><q>${esc(x.t)}</q> <cite>${esc(x.r)}</cite></p>` : ''; }

  // ---- the picture
  function figura(svg, w, h) { // an SVG by itself, as a picture; its colours are variables, given on its root
    return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${w}" height="${h || w}" `)); });
  }
  let EMB = null;
  const emblema = () => EMB || (EMB = fetch('emblem.svg').then(r => { if (!r.ok) throw 0; return r.text(); }).then(s => figura(s.slice(s.indexOf('<svg')), 240)).catch(() => { EMB = null; return null; }));
  const DAMASCO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g fill="none" stroke="COR" stroke-width="2.4"><path d="M0 80C40 40 40 40 80 80S120 120 160 80M0 80C40 120 40 120 80 80S120 40 160 80M80 0C40 40 40 40 80 80S120 120 80 160M80 0C120 40 120 40 80 80S40 120 80 160"/></g><path fill="COR" d="M80 62Q88 72 80 80Q72 72 80 62ZM80 98Q88 88 80 80Q72 88 80 98ZM62 80Q72 72 80 80Q72 88 62 80ZM98 80Q88 72 80 80Q88 88 98 80Z"/></svg>';
  async function letras(txt) { // the fonts of the site come before the drawing (each in its Latin and extended halves, as the text asks)
    if (!document.fonts || !document.fonts.load) return;
    await Promise.all(['400 40px Alegreya', 'italic 400 40px Alegreya', '700 40px Alegreya', '400 40px "Alegreya SC"', '700 40px "Alegreya SC"'].map(f => document.fonts.load(f, txt + SITIO + '“”').catch(() => null)));
  }
  // lines no wider than w, with as few as possible and near in length; null when a word alone is wider
  function quebra(g, txt, w) {
    const corre = lim => { const L = []; for (const p of txt.split('\n')) { let l = ''; for (const x of p.split(/[ \t\r]+/).filter(Boolean)) { if (g.measureText(x).width > lim) return null; const y = l ? l + ' ' + x : x; if (l && g.measureText(y).width > lim) { L.push(l); l = x; } else l = y; } if (l) L.push(l); } return L; };
    let best = corre(w); if (!best) return null; let a = w * .5, b = w;
    for (let i = 0; i < 9; i++) { const m = (a + b) / 2, L = corre(m); if (L && L.length === best.length) { best = L; b = m; } else a = m; }
    return best;
  }
  // item: {k, meta, head, t (the text), r: [lines under it], lit, art, n}. Gives the measure of everything, or null when it does not fit
  function medir(g, x, F) {
    const area = F.h - F.foot - 96 - F.top, dia = x.k === 'dia', est = dia ? '700 ' : x.k === 'frase' ? 'italic 400 ' : '400 ', max = dia ? 92 : 84, fr = dia ? 44 : 38;
    g.font = `400 40px ${SC}`; const hd = x.head ? quebra(g, x.head, LARG) : []; if (!hd) return null;
    g.font = `400 ${fr}px ${T}`; const R = []; for (const r of (x.r || []).filter(Boolean)) { const L = quebra(g, r, LARG); if (!L) return null; R.push(...L); }
    const fixo = (hd.length ? hd.length * 48 + 14 : 0) + (R.length ? 30 + R.length * fr * 1.3 : 0) + 44;
    for (const [low, art] of [[56, 320], [MIN, 220]]) for (let fs = max; fs >= low; fs -= 2) {
      g.font = `${est}${fs}px ${T}`; const L = quebra(g, x.t, LARG); if (!L) continue;
      const lh = Math.round(fs * (dia ? 1.12 : 1.3)), livre = area - fixo - L.length * lh; if (livre < art) continue;
      const a = Math.min(460, livre); return { hd, L, R, fs, lh, fr, est, a, alto: fixo + L.length * lh + a, area };
    }
    return null;
  }
  async function pintar(x, formato, tela) {
    const F = FMT[formato] || FMT.post, c = tela || document.createElement('canvas'), g = c.getContext('2d'), [pano, fio, ouro, tinta, leve, chama] = PANOS[x.lit] || PANOS.green;
    await letras([x.t, x.head, x.meta, ...(x.r || [])].join(' '));
    const m = medir(g, x, F); if (!m) return null;
    const svg = window.DWArt.season(x.art === 'anjos' ? 'arcanjos' : x.art, { n: x.n || 4, vazio: true }).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" style="color:${fio};--card:${pano};--gold:${ouro};--art-bg:${pano};--art-gold:${ouro};--art-flame:${chama}" `);
    const [arte, dam, emb] = await Promise.all([figura(svg, 920), figura(DAMASCO.replace(/COR/g, fio), 160), emblema()]);
    c.width = F.w; c.height = F.h; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    // the cloth: its damask, tone on tone, a light behind the drawing, the galloon and the fringe
    const mx = F.w / 2, barra = F.h - 44; let y = F.top + Math.max(0, (m.area - m.alto) / 2);
    g.fillStyle = pano; g.fillRect(0, 0, F.w, F.h);
    g.globalAlpha = .07; for (let i = 0; i < F.w; i += 160) for (let j = 0; j < barra; j += 160) g.drawImage(dam, i - 20, j, 160, 160);
    g.globalAlpha = 1; const luz = g.createRadialGradient(mx, y + m.a / 2, 20, mx, y + m.a / 2, 520); luz.addColorStop(0, ouro + '3d'); luz.addColorStop(1, ouro + '00'); g.fillStyle = luz; g.fillRect(0, 0, F.w, barra);
    g.strokeStyle = ouro; g.lineWidth = 5; g.strokeRect(38, 38, F.w - 76, barra - 76); g.lineWidth = 1.5; g.strokeRect(50, 50, F.w - 100, barra - 100);
    g.fillStyle = pano; g.fillRect(0, barra, F.w, 44); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, barra, F.w, 44); g.fillStyle = ouro; g.fillRect(0, barra - 9, F.w, 9); for (let i = 2; i < F.w; i += 9) g.fillRect(i, barra, 4, 36);
    // what is written: nothing stands over the drawing
    const W = (L, font, cor, passo, corpo) => { g.font = font; g.fillStyle = cor; for (const l of L) { g.fillText(l, mx, y + corpo * .8 + (passo - corpo) / 2); y += passo; } };
    if (x.meta) { g.font = `400 38px ${SC}`; g.fillStyle = leve; const w = g.measureText(x.meta).width; if (w > LARG) g.font = `400 ${Math.floor(38 * LARG / w)}px ${SC}`; g.fillText(x.meta, mx, F.meta); }
    g.drawImage(arte, mx - m.a / 2, y, m.a, m.a); const caixa = [mx - m.a / 2, y, m.a, m.a]; y += m.a + 44;
    if (m.hd.length) { W(m.hd, `400 40px ${SC}`, leve, 48, 40); y += 14; }
    const y0 = y; W(m.L, `${m.est}${m.fs}px ${T}`, tinta, m.lh, m.fs);
    if (m.R.length) { y += 30; W(m.R, `400 ${m.fr}px ${T}`, leve, m.fr * 1.3, m.fr); }
    // the foot: the emblem, small, and the address
    const fy = F.h - F.foot, e = 66; g.font = `700 40px ${T}`; const sw = g.measureText(SITIO).width, tot = sw + (emb ? e + 18 : 0), l = mx - tot / 2;
    if (emb) g.drawImage(emb, l, fy - e / 2 - 13, e, e); g.textAlign = 'left'; g.fillStyle = tinta; g.fillText(SITIO, l + tot - sw, fy);
    c.medida = { fs: m.fs, linhas: m.L, refs: m.R, arte: caixa, texto: y0, fim: y, pe: fy - 60 };   // for qa/imagem.py
    return c;
  }
  const arquivo = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));

  // ---- the sheet: what to show, the format, the picture as it goes, and the two ways out
  let FORM = 'post', VEZ = 0;
  function folha(itens, nome, extra) {
    if (!itens.length) return; let i = 0;
    openSheet(LX('Share as an image', 'Compartilhar como imagem'), `<div class="imgf">${itens.length > 1 ? `<div class="imgk" role="group" aria-label="${LX('What to show', 'O que mostrar')}">${itens.map((x, j) => `<button data-ik="${j}" aria-pressed="${!j}">${esc(x.n0)}</button>`).join('')}</div>` : ''}${extra ? extra.html : ''}` +
      `<div class="imgz"><canvas role="img" width="1080" height="1350"></canvas></div><p class="imgm" role="status" hidden></p>` +
      `<div class="lact">${segHTML('imgfmt', [['post', LX('Post 4:5', 'Publicação 4:5')], ['story', LX('Story 9:16', 'Stories 9:16')]], FORM)}</div>` +
      `<div class="lact"><button class="btn solid" data-ienv disabled>${SV.share} ${LX('Share', 'Compartilhar')}</button><button class="btn" data-isal disabled>${SV.dl} ${LX('Save the image', 'Salvar a imagem')}</button><button class="btn" data-ilk>${LX('Copy the link', 'Copiar o link')}</button></div><p class="note">${LX('The link opens this page of the site. It carries only the address, nothing of yours.', 'O link abre esta página do site. Leva só o endereço, nada do que é seu.')}</p></div>`, b => {
      const q = s => b.querySelector(s), env = q('[data-ienv]'), sal = q('[data-isal]'), msg = q('.imgm'), tela = q('canvas'); let blob = null;
      const file = () => new File([blob], `${plainName(itens[i].f || nome) || 'oficio'}.png`, { type: 'image/png' });
      const pode = () => { try { return !FRAMED && !!navigator.share && !!navigator.canShare && navigator.canShare({ files: [file()] }); } catch (e) { return false; } };
      async function faz() {
        const v = ++VEZ, x = itens[i]; blob = null; env.disabled = sal.disabled = true; let c = null, falha = false;
        try { const d = document.createElement('canvas'); c = await pintar(x, FORM, d); if (v !== VEZ || !tela.isConnected) return; if (c) blob = await arquivo(c); } catch (e) { console.warn(e); falha = true; }
        if (v !== VEZ || !tela.isConnected) return;
        msg.hidden = !!blob; q('.imgz').hidden = !blob;
        if (!blob) {
          let outro = false; if (!falha && FORM === 'post') { const g = document.createElement('canvas').getContext('2d'); outro = !!medir(g, x, FMT.story); }
          msg.textContent = falha ? LX('The image could not be made here.', 'Não foi possível fazer a imagem aqui.') : outro ? LX('This text is too long for the 4:5 format in a readable letter. It fits in 9:16.', 'Este texto é longo demais para o formato 4:5 em letra legível. Ele cabe no 9:16.')
            : x.k === 'verso' ? LX('This passage is too long for an image in a readable letter. Choose fewer verses.', 'Este trecho é longo demais para uma imagem em letra legível. Escolha menos versículos.') : LX('This text is too long for an image in a readable letter. It is not shown cut.', 'Este texto é longo demais para uma imagem em letra legível. Ele não aparece cortado.');
          return;
        }
        tela.width = c.width; tela.height = c.height; tela.getContext('2d').drawImage(c, 0, 0); tela.medida = c.medida; tela.dataset.pronta = v;
        tela.setAttribute('aria-label', LX('The image: ', 'A imagem: ') + [x.meta, x.head, x.t, ...(x.r || [])].filter(Boolean).join('. ').replace(/\n/g, ' ').replace(/([.,:;!?])\. /g, '$1 '));
        sal.disabled = false; env.disabled = false; env.hidden = !pode();
      }
      const salva = async () => { if (blob && await saveFile(file().name, blob)) toast(LX('Image saved', 'Imagem salva')); };
      b.querySelectorAll('[data-ik]').forEach(k => k.onclick = () => { i = +k.dataset.ik; b.querySelectorAll('[data-ik]').forEach(y => y.setAttribute('aria-pressed', y === k)); faz(); });
      const seg = q('.seg'); seg.querySelectorAll('button').forEach(k => k.onclick = () => { FORM = k.dataset.v; seg.querySelectorAll('button').forEach(y => y.classList.toggle('on', y === k)); thumb(seg); faz(); }); thumb(seg);
      sal.onclick = salva;
      q('[data-ilk]').onclick = async () => { // the address of what is shown: the day, the saint, the passage
        const url = raiz() + itens[i].l;
        try { await navigator.clipboard.writeText(url); toast(LX('Link copied', 'Link copiado')); }
        catch (e) { let a = q('.imglk'); if (!a) { q('[data-ilk]').parentNode.insertAdjacentHTML('afterend', `<input class="imglk" readonly aria-label="${LX('The link', 'O link')}">`); a = q('.imglk'); } a.value = url; a.focus(); a.select(); toast(LX('Select the link and copy it', 'Selecione o link e copie')); }
      };
      env.onclick = async () => { if (!blob) return; try { await navigator.share({ files: [file()] }); closeSheet(); } catch (e) { if (!e || e.name !== 'AbortError') salva(); } };
      if (extra) extra.liga(b, x => { itens = [x]; i = 0; faz(); });
      faz();
    });
    const z = $('#bsB'); z.scrollTop = 0; requestAnimationFrame(() => { z.scrollTop = 0; });   // the sheet goes to what is chosen: here it begins at the top
  }

  // the address of the site: its own, but for a copy opened inside claude.ai or from a file
  const raiz = () => FRAMED || !/^https?:$/.test(location.protocol) ? 'https://xn--ofciododia-l8a.com.br/' : location.origin + location.pathname.replace(/index\.html$/, '');
  // ---- where the texts come from
  const limpa = s => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s*\*\s*/g, ' ').replace(/[ \t]+/g, ' ').trim();
  // the book opens a Collect in capitals ("ALMIGHTY God", "Ó DEUS"): in the picture, as the rest
  const abre = s => s.replace(/^((?:Ó|O) )?((?:[A-ZÀ-Ý]{2,}[ ,]+)*[A-ZÀ-Ý]{2,})(?![a-zà-ÿ])/, (m, o, w) => (o || '') + w.toLowerCase().replace(/^./, c => c.toUpperCase()).replace(/ (deus|god|lord|senhor|jesus|jesu|cristo|christ)\b/g, (z, a) => ' ' + a[0].toUpperCase() + a.slice(1)));
  function hoje(d) {
    const D = X.dia(d), base = { meta: D.data, lit: D.lit, art: D.art, n: D.n, l: '#/' + E.iso(d) }, L = [], S = D.santo, ls = S && S.s && !S.v ? { l: '#/sobre/' + S.s } : {}, fr = S && !S.v && frase(S.s, true), nm = D.nome, fn = 'oficio-' + E.iso(d) + '-'; let coleta = null;
    L.push({ ...base, k: 'dia', n0: LX('The day', 'O dia'), t: nm, r: [D.grau], f: fn + 'dia' });
    if (S && S.s !== D.pagina && D.santoNome !== nm) L.push({ ...base, k: 'dia', n0: LX('The saint', 'O santo'), t: D.santoNome, ...ls, r: [D.santoGrau], f: fn + 'santo' });
    if (fr) L.push({ ...base, ...ls, k: 'frase', n0: LX('The words', 'A frase'), t: aspas(fr.t), r: [D.santoNome, fr.r], f: fn + 'frase' });
    for (const [o, a, b, z] of [['morning', LX('Antiphon, Mattins', 'Antífona, Matinas'), LX('Antiphon of the Benedictus', 'Antífona do Benedictus'), 'matinas'], ['evening', LX('Antiphon, Evensong', 'Antífona, Vésperas'), LX('Antiphon of the Magnificat', 'Antífona do Magnificat'), 'vesperas']]) {
      const p = X.plano(d, o); if (p && p.antiphon) L.push({ ...base, k: 'antifona', n0: a, head: b, t: limpa(p.antiphon), r: [X.NM(p.c)], f: fn + 'antifona-' + z });
      if (o === 'morning') { const c = p && p.collects && p.collects[0]; if (c && c.text) coleta = { ...base, k: 'coleta', n0: LX('Collect', 'Coleta'), head: LX('Collect', 'Coleta'), t: abre(limpa(c.text)), r: [c.title || nm], f: fn + 'coleta' }; }
    }
    if (coleta) L.push(coleta);
    folha(L, fn);
  }
  function sobre(k, art) { // the page as it stands: its name, epithet, rank and date
    const h = $('#app .sobh'), q = s => { const e = h && h.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, lit = h && h.dataset.lit; if (!lit || !PANOS[lit]) return;
    const base = { lit, art: window.DWArt.keys.includes(art) ? art : 'comum', l: '#/sobre/' + k }, nm = q('.nm'), gr = q('.sobrk').split(' · ')[0], fr = frase(k), L = [{ ...base, k: 'dia', n0: LX('The page', 'A página'), meta: q('.datec'), t: nm, r: [q('.sobep'), gr], f: k }];
    if (fr) L.unshift({ ...base, k: 'frase', n0: LX('The words', 'A frase'), t: aspas(fr.t), r: [nm, fr.r], f: k + '-frase' });
    folha(L, k);
  }
  // the verses of the page, in the order in which bible.js prints them
  function versos(data, P) { const o = []; for (const [c1, v1, c2, v2] of P.spans) for (let c = c1; c <= c2; c++) { const ch = data.ch[c]; if (!ch) continue; const a = c === c1 ? Math.min(v1, ch.length) : 1, b = Math.min(c === c2 ? v2 : 1e9, ch.length); for (let v = a; v <= b; v++) if (ch[v - 1]) o.push([c, v, ch[v - 1]]); } return o; }
  // "3:16-18, 21; 4:1": the verses chosen, as they are cited
  function citar(V) { const R = []; for (const [c, v] of V) { const u = R[R.length - 1]; if (u && u[0] === c && u[2] === v - 1) u[2] = v; else R.push([c, v, v]); } let c0 = null; return R.map(([c, a, b]) => { const s = (c === c0 ? '' : c + ':') + a + (b > a ? '-' + b : ''), sep = c0 === null ? '' : c === c0 ? ', ' : '; '; c0 = c; return sep + s; }).join(''); }
  // the text selected on the page: kept a moment after a tap on the button has undone it
  let SEL = null;
  function sel() { const s = window.getSelection(), t = $('#officeText'); if (!s || !s.rangeCount || s.isCollapsed || !t || !t.contains(s.anchorNode) || !t.contains(s.focusNode)) { if (SEL && !SEL.fim) SEL.fim = Date.now(); return; }
    const r = s.getRangeAt(0), U = [...t.querySelectorAll('.bibtx sup')], I = U.map((u, i) => { const w = document.createRange(); w.setStartAfter(u); if (U[i + 1]) w.setEndBefore(U[i + 1]); else w.setEndAfter(u.parentNode); return r.compareBoundaryPoints(Range.END_TO_START, w) < 0 && r.compareBoundaryPoints(Range.START_TO_END, w) > 0 && !!w.toString().trim() ? i : -1; }).filter(i => i >= 0);
    SEL = I.length ? { ref: state().ref, a: I[0], b: I[I.length - 1], fim: 0 } : null; }
  document.addEventListener('selectionchange', () => { if (state().view === 'bib') sel(); });
  function biblia() {
    const ref = state().ref, P = ref && window.DWBible.parse(ref); if (!P) return; const ps = P.book === 21, bk = ref.replace(/\s+\d[\s\S]*$/, ''), s = SEL && SEL.ref === ref && (!SEL.fim || Date.now() - SEL.fim < 2500) ? SEL : { a: 0, b: 0 }, D = X.dia(X.today());
    window.DWBible.load(isPT() ? 'pt' : 'en', P.book).then(data => {
      if (state().view !== 'bib' || state().ref !== ref) return;
      const V = data ? versos(data, P) : []; if (!V.length) return toast(LX('The text has not come: try again.', 'O texto não veio: tente de novo.')); const varios = V.some(v => v[0] !== V[0][0]), O = window.DWOffice;
      const item = (a, b) => { const W = V.slice(a, b + 1), c = citar(W), r = ps ? LX('Psalm ', 'Salmo ') + O.psPT(c) : isPT() ? O.refPT(bk + ' ' + c) : bk + ' ' + c;
        return { k: 'verso', n0: '', lit: D.lit, art: D.art, n: D.n, meta: ps ? LX('The Psalter', 'Saltério') : LX('Holy Scripture', 'Sagrada Escritura'), t: W.map(v => limpa(v[2])).join(ps ? '\n' : ' '), r: [isPT() ? r : r.replace(/-/g, '–')], f: `${bk}-${c}`, l: '#/bib/' + encodeURIComponent(bk + ' ' + c) }; };
      const op = n => V.map(([c, v], i) => `<option value="${i}"${i === n ? ' selected' : ''}>${varios ? c + (isPT() ? ',' : ':') : ''}${v}</option>`).join('');
      folha([item(s.a, s.b)], bk, { html: `<div class="imgv"><label>${LX('From verse', 'Do versículo')} <select data-va>${op(s.a)}</select></label><label>${LX('to', 'ao')} <select data-vb>${op(s.b)}</select></label></div>`,
        liga: (b, muda) => { const A = b.querySelector('[data-va]'), B = b.querySelector('[data-vb]'); A.onchange = () => { if (+B.value < +A.value) B.value = A.value; muda(item(+A.value, +B.value)); }; B.onchange = () => { if (+B.value < +A.value) A.value = B.value; muda(item(+A.value, +B.value)); }; } });
    });
  }
  const NOME = () => LX('Share as an image', 'Compartilhar como imagem');
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-img]'); if (!b) return; e.preventDefault(); const [q, k, art] = b.dataset.img.split('|'); if (q === 'hoje') hoje(E.parse(k)); else if (q === 'sobre') sobre(k, art); else biblia(); });
  return window.DWImagem.feito = { carrega, duvida, linha, hoje, sobre, biblia, pintar, PANOS,
    frontal: d => `<button class="imgb" data-img="hoje|${E.iso(d)}" aria-label="${NOME()}">${SV.share.replace(/16/g, '20')}</button>`,
    botao: (k, art) => `<button class="btn sm" data-img="${k ? `sobre|${k}|${art}` : 'biblia'}">${SV.share} ${k ? LX('Image', 'Imagem') : LX('Image of a verse', 'Imagem de um versículo')}</button>` };
};
