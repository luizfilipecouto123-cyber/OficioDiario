// Listening: the device's own voice (speechSynthesis) reads the page that is open, paragraph by paragraph: an Hour, a Lesson, a devotion.
// window.DWOuvir(X) puts a button on the pages that have a text. Nothing begins by itself. Kept: ui.ouvVel (the speed) and ui.ouvVoz (the name of the voice).
// At the end the bar offers what the foot of the page does (depois.js): to mark it as prayed, and the one thing that follows. Neither is done, opened or read without a tap.
// The reading of rubrics lasts while the site is open.
// Pausing stops the voice and going on begins the sentence again: pause() of the browsers does not work on every phone.
window.DWOuvir = X => {
  'use strict';
  const { $, esc, LX, SV, isPT, openSheet, closeSheet, segHTML, BIBLE, UI, save } = X;
  const SS = window.speechSynthesis, TEM = !!(SS && window.SpeechSynthesisUtterance);
  const RATE = [.75, 1, 1.25, 1.5, 1.75, 2], rate = () => RATE.includes(UI.ouvVel) ? UI.ouvVel : 1; let rubricas = false;
  let P = null, vez = 0;   // P: what is being read {root, B: blocks, i, C: sentences of the block, c, on}; vez: a number for each utterance, so that a late event of an old one is ignored

  // ---------- the voices ----------
  const lingua = () => isPT() ? 'pt' : 'en', da = (v, l) => (v.lang || '').toLowerCase().replace('_', '-').split('-')[0] === l;
  const todas = () => { try { return SS.getVoices() || []; } catch (e) { return []; } };
  // Portuguese of Brazil first, then the rest; the device's own order otherwise
  const vozes = l => todas().filter(v => da(v, l || lingua())).sort((a, b) => (/br|us/i.test(b.lang) - /br|us/i.test(a.lang)) || (b.default === true) - (a.default === true));
  const voz = () => { const L = vozes(); return L.find(v => v.name === UI.ouvVoz) || L[0]; };
  // some browsers give the list a moment later
  const espera = () => new Promise(r => { if (todas().length) return r(); let k = 0; const t = setInterval(() => { if (todas().length || ++k > 15) { clearInterval(t); r(); } }, 100); });

  // ---------- from the page to what is said ----------
  const ABR = {};   // the abbreviations of the books, with the name to be said
  const PTAB = 'Gn Ex Lv Nm Dt Js Jz Rt 1Sm 2Sm 1Rs 2Rs 1Cr 2Cr Esd Ne Tb Jt Est Jó Sl Pr Ecl Ct Sb Eclo Is Jr Lm Br Ez Dn Os Jl Am Ab Jn Mq Na Hab Sf Ag Zc Ml 1Mc 2Mc Mt Mc Lc Jo At Rm 1Cor 2Cor Gl Ef Fl Cl 1Ts 2Ts 1Tm 2Tm Tt Fm Hb Tg 1Pd 2Pd 1Jo 2Jo 3Jo Jd Ap'.split(' ');
  const nomeLivro = nm => { const m = /^([123]) (.+)$/.exec(nm); if (!m) return nm; if (!isPT()) return ({ 1: 'First ', 2: 'Second ', 3: 'Third ' })[m[1]] + m[2]; const f = !/^(Samuel|Reis|Crônicas|Macabeus)$/.test(m[2]); return (f ? ['', 'Primeira de ', 'Segunda de ', 'Terceira de '] : ['', 'Primeiro de ', 'Segundo de ', 'Terceiro de '])[m[1]] + m[2]; };
  function abrev() {
    if (ABR.pt) return; ABR.pt = {}; ABR.en = {};
    BIBLE.forEach(([k, en, pt]) => { ABR.en[k] = en; ABR.en[en] = en; ABR.pt[pt] = pt; });
    // the Portuguese abbreviations are matched by the order of the books in the Bible of the site
    if (PTAB.length === BIBLE.length) PTAB.forEach((a, i) => { ABR.pt[a.replace(/^([123])/, '$1 ')] = BIBLE[i][2]; });
    ABR.pt.Sl = ABR.pt.Salmo = 'Salmo'; ABR.en.Psalm = 'Psalm'; ABR.en.Ps = 'Psalm'; ABR.en.Psalms = 'Psalm'; ABR.pt.Salmos = 'Salmo';
  }
  const E1 = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function referencias(s) {
    abrev(); const T = isPT() ? ABR.pt : ABR.en, K = Object.keys(T).sort((a, b) => b.length - a.length).map(E1).join('|');
    const RX = new RegExp('(^|[^\\wÀ-ÿ])(' + K + ')\\.?\\s(\\d+)(?:\\s?\\((\\d+)\\))?(?:[,:.]\\s?(\\d+)[a-z]?(?:\\s?[-–]\\s?(\\d+)[a-z]?)?((?:[.,]\\s?\\d+[a-z]?(?:[-–]\\d+[a-z]?)?)*))?(?![\\dÀ-ÿ])', 'g');
    return s.replace(RX, (m, a, l, c, h, v1, v2, mais) => {
      const n = T[l], ps = /^(Salmo|Psalm)$/.test(n); if (!v1 && !ps && !h && !/^\d/.test(l) && l.length > 4) return m;
      let o = a + nomeLivro(n) + ' ' + c;
      if (v1) { const R = (mais || '').split(/[.,]\s?/).filter(Boolean).map(x => x.replace(/[-–]/, LX(' to ', ' a '))); const um = !v2 && !R.length; o += ', ' + (um ? LX('verse ', 'versículo ') : LX('verses ', 'versículos ')) + v1 + (v2 ? LX(' to ', ' a ') + v2 : '') + (R.length ? (R.length > 1 ? ', ' + R.slice(0, -1).join(', ') : '') + LX(' and ', ' e ') + R[R.length - 1] : ''); }
      return o;
    });
  }
  // capitals such as SENHOR and the first word after a drop capital would be spelt letter by letter by some voices
  const ROMANO = /^(?:X{0,3}(?:IX|IV|V?I{0,3}))$/, RV = { I: 1, V: 5, X: 10 }, rom = r => [...r].reduce((n, c, i, a) => n + (RV[c] < RV[a[i + 1]] ? -RV[c] : RV[c]), 0);
  const maiusc = s => s.replace(/[A-ZÀ-Ý]{2,}/g, w => ROMANO.test(w) ? w : w[0] + w.slice(1).toLowerCase());
  function fala(s) {
    s = s.replace(/[✠✝☩*†‡¶•℣℟]/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/(\d+[AB]?(?:[-–]\d+)?)\s?\(\d+\)/g, '$1').replace(/\s·\s/g, '. ');   // the second number of a Psalm is not said
    s = maiusc(referencias(s));
    if (isPT()) s = s.replace(/\bvv\.\s?(?=\d)/g, 'versículos ').replace(/\bv\.\s?(?=\d)/g, 'versículo ').replace(/\bcf\.\s/gi, 'conforme ').replace(/(^|\s)Sto\.\s/g, '$1Santo ').replace(/(^|\s)Sta\.\s/g, '$1Santa ').replace(/(^|\s)S\.\s(?=[A-ZÀ-Ý])/g, '$1São ').replace(/(^|\s)D\.\s(?=[A-ZÀ-Ý])/g, '$1Dom ').replace(/(^|\s)Pe\.\s/g, '$1Padre ').replace(/\bN\.\s/g, 'nome ').replace(/(\d)\.ª/g, '$1ª').replace(/(\d)\.º/g, '$1º');
    else s = s.replace(/\bvv\.\s?(?=\d)/g, 'verses ').replace(/\bv\.\s?(?=\d)/g, 'verse ').replace(/\bcf\.\s/gi, 'compare ').replace(/\bSt\.\s/g, 'Saint ').replace(/\bN\.\s/g, 'name ');
    s = s.replace(/(Pio|Leão|Paulo|Bento|Gregório|Pius|Leo|Paul|Benedict|Gregory|Salmo|Psalm|século|century)\s([IVX]+)\b/g, (m, a, r) => ROMANO.test(r) ? a + ' ' + rom(r) : m);
    return s.replace(/\s+([,.;:!?])/g, '$1').replace(/([:;,.])\1+/g, '$1').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
  }
  const BLOCO = 'h2,h3,h4,p,li,blockquote,dt,dd,figcaption', FORA = '.xskip,.pills,.ioh,.dnav,.donebar,.srcp,.hnote,.meter,.pttb,button:not(.sob),svg,script,style,[aria-hidden=true]';
  const visivel = e => e.isConnected && e.getClientRects().length > 0 && !e.closest('.iog:not(.in)') && !e.closest('details:not([open])');
  const rubrica = e => e.classList.contains('rub');
  function texto(e) {
    const k = e.cloneNode(true); k.querySelectorAll('.dc').forEach(d => { d.replaceWith(d.textContent); });   // the drop capital keeps its letter
    k.querySelectorAll('.vm,sup,.pil,.dirn,.gl,.sobi,.chn,' + FORA).forEach(x => x.remove());
    if (!rubrica(e)) k.querySelectorAll('.r').forEach(x => { if (/^[^\wÀ-ÿ]*$|^[VR]\.?\s*$/.test(x.textContent) || !rubricas && !/^H/.test(e.tagName) && !x.classList.contains('sob')) x.remove(); });
    if (!rubricas) k.querySelectorAll('.spk').forEach(x => x.remove());
    k.querySelectorAll('.src,.ps,.inc,.gp,.ref,.cap,small').forEach(x => x.before(' '));
    k.querySelectorAll('br').forEach(b => b.replaceWith(' \n ')); const s = fala(k.textContent);
    return rubricas ? s : s.replace(/^(Oficiante e povo|Oficiante leigo|Sacerdote ou diácono|Oficiante|Povo|Leitor|Todos|Officiant and People|Lay Officiant|Priest or Deacon|Officiant|People|Lector|All)\s*:\s*/i, '');   // who speaks is a rubric too
  }
  // only the smallest blocks: a list item that holds paragraphs is left to them
  function blocos(root) {
    return [...root.querySelectorAll(BLOCO)].filter(e => !e.closest(FORA) && visivel(e) && !e.querySelector(BLOCO) && (rubricas || !rubrica(e))).map(e => ({ e, la: !!e.closest('.latin') || !!e.closest('[data-v=la]'), h: /^H/.test(e.tagName) })).filter(b => texto(b.e));
  }
  // short pieces: a long text said at once is cut by some browsers after some fifteen seconds
  function frases(s) {
    const L = []; (s.match(/[^.!?;:]+[.!?;:]*["”’)]*\s*/g) || [s]).forEach(f => { f = f.trim(); while (f.length > 180) { let c = f.lastIndexOf(',', 180); if (c < 60) c = f.lastIndexOf(' ', 180); if (c < 1) c = 180; L.push(f.slice(0, c + 1).trim()); f = f.slice(c + 1).trim(); } const u = L[L.length - 1]; if (f) u && u.length + f.length < 90 ? L[L.length - 1] = u + ' ' + f : L.push(f); });
    return L.filter(x => /[\wÀ-ÿ]/.test(x));
  }

  // ---------- reading ----------
  function marca(e) {
    document.querySelectorAll('.lendo').forEach(x => x.classList.remove('lendo')); if (!e) return; e.classList.add('lendo');
    const r = e.getBoundingClientRect(), alto = innerHeight - 150; if (r.top < 70 || r.bottom > alto) e.scrollIntoView({ block: r.height > alto - 80 ? 'start' : 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches || UI.mov === false ? 'auto' : 'smooth' });
  }
  function vai(i) {   // to block i
    if (!P) return; if (!P.root.isConnected) return fecha();
    while (P.B[i] && !visivel(P.B[i].e)) i++;
    if (!P.B[i]) { P.i = 0; P.C = null; P.c = 0; P.fim = true; pausa(); marca(null); return aviso(LX('The end of the reading.', 'Fim da leitura.')); }   // the end: the bar stays, ready to begin again
    P.fim = false; P.i = i; P.c = 0; P.C = frases(texto(P.B[i].e)); marca(P.B[i].e); if (P.on) diz(); barra();
  }
  function diz() {
    const n = ++vez; SS.cancel(); if (!P.C) return vai(P.i); if (P.c >= P.C.length) return vai(P.i + 1);
    const b = P.B[P.i], u = new SpeechSynthesisUtterance(P.C[P.c]), v = b.la && vozes('it')[0] || voz();   // Latin is said by an Italian voice, if the device has one
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = isPT() ? 'pt-BR' : 'en-US'; u.rate = rate();
    u.onend = () => { if (n !== vez || !P || !P.on) return; if (++P.c < P.C.length) diz(); else vai(P.i + 1); };
    u.onerror = e => { if (n !== vez || !P || /interrupted|canceled/.test(e.error || '')) return; pausa(); aviso(LX('The voice of the device stopped. Touch play to go on.', 'A voz do aparelho parou. Toque no botão de tocar para continuar.')); };
    P.u = u; SS.speak(u);   // kept in P: some browsers lose the end of an utterance that nobody holds
  }
  function pausa() { if (!P) return; P.on = false; vez++; SS.cancel(); barra(); }
  function segue() { if (!P) return; P.on = true; aviso(''); if (P.C) { marca(P.B[P.i].e); diz(); barra(); } else vai(P.i); }
  function fecha() { if (!P) return; P = null; vez++; SS.cancel(); marca(null); const b = $('#ouvb'); if (b) b.remove(); document.body.classList.remove('ouvindo'); }
  const aviso = s => { const x = $('#ouva'); if (x) x.textContent = s; };
  const ic = d => `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`, IC = { toca: ic('<path d="M7 4.5v15l12.5-7.5z"/>'), pausa: ic('<path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/>'), ant: ic('<path d="M6 5h2.4v14H6zM19 5v14L9.5 12z"/>'), prox: ic('<path d="M15.6 5H18v14h-2.4zM5 5v14l9.5-7z"/>') };
  // the row above the bar, at the end only: a page with no foot of its own (a list, a page "Sobre") has none
  function fim(b) {
    let f = b.querySelector('.ouvf'); const D = window.DWDepois, foot = P.fim && D && D.segue && $('#donebar'); if (!foot) { if (f) f.remove(); return; }
    const falta = foot.querySelector('[data-pray]'), sg = foot.querySelector('[data-adiante]') && D.segue(), tinha = f && f.contains(document.activeElement);
    if (!f) { f = document.createElement('div'); f.className = 'ouvf'; b.prepend(f); }
    f.innerHTML = (falta ? `<button type="button" class="btn sm solid" data-of="pray">${SV.check} ${esc(falta.textContent.trim())}</button>` : `<span class="dn">${SV.check} ${LX('Prayed', 'Rezado')}</span>`) + (sg ? `<button type="button" class="btn sm" data-of="segue"><span>${esc(sg.t)}</span> ${SV.arrow}</button>` : '');
    const q = k => f.querySelector(`[data-of=${k}]`); if (q('pray')) q('pray').onclick = () => { D.concluir(); if (P) fim(b); }; if (q('segue')) q('segue').onclick = () => sg.vai();
    if (tinha) (q('segue') || b.querySelector('.pl')).focus({ preventScroll: true });
  }
  const num = r => String(r).replace('.', LX('.', ',')) + '×';
  function barra() {
    if (!P) return; let b = $('#ouvb');
    if (!b) { b = document.createElement('div'); b.id = 'ouvb'; b.className = 'ouvb'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', LX('Listening', 'Ouvir')); document.body.appendChild(b); document.body.classList.add('ouvindo');
      b.innerHTML = `<button type="button" data-o="ajuste"></button><button type="button" data-o="ant" aria-label="${LX('Previous paragraph', 'Parágrafo anterior')}">${IC.ant}</button><button type="button" class="pl" data-o="pl"></button><button type="button" data-o="prox" aria-label="${LX('Next paragraph', 'Parágrafo seguinte')}">${IC.prox}</button><button type="button" data-o="fecha" aria-label="${LX('Stop listening', 'Parar de ouvir')}">${SV.x}</button><span class="sr" id="ouva" role="status"></span>`;
      const A = { ajuste, ant: () => vai(Math.max(0, P.i - 1)), pl: () => P.on ? pausa() : segue(), prox: () => vai(Math.min(P.B.length - 1, P.i + 1)), fecha: () => { fecha(); const o = $('#ouvBtn'); if (o) o.focus({ preventScroll: true }); } };
      b.querySelectorAll('[data-o]').forEach(x => x.onclick = () => A[x.dataset.o]()); }
    const p = b.querySelector('.pl'), s = P.on ? 'pausa' : 'toca'; if (p.dataset.s !== s) { p.dataset.s = s; p.innerHTML = IC[s]; p.setAttribute('aria-label', P.on ? LX('Pause', 'Pausar') : LX('Play', 'Tocar')); }
    const a = b.querySelector('[data-o=ajuste]'); a.textContent = num(rate()); a.setAttribute('aria-label', LX('Speed and voice', 'Velocidade e voz') + ': ' + num(rate())); fim(b);
  }
  function ajuste() {
    if (!P) return; const L = vozes(), v = voz(), H = P.B.map((b, i) => [b, i]).filter(([b]) => b.h);
    openSheet(LX('Listening', 'Ouvir'), `<div class="ouvs"><div class="fldl">${LX('Speed', 'Velocidade')}</div>${segHTML('ouvv', RATE.map(r => [r, num(r)]), rate())}` +
      `<div class="fldl" id="ouvvl">${LX('Voice', 'Voz')}</div><select id="ouvvz" aria-labelledby="ouvvl">${L.map(x => `<option value="${esc(x.name)}"${x === v ? ' selected' : ''}>${esc(x.name)} (${esc(x.lang.replace('_', '-'))})</option>`).join('')}</select>` +
      (H.length ? `<div class="fldl" id="ouvdl">${LX('Read from', 'Ler a partir de')}</div><select id="ouvde" aria-labelledby="ouvdl"><option value="">${LX('Where it is now', 'Onde está agora')}</option>${H.map(([b, i]) => `<option value="${i}">${esc(texto(b.e).slice(0, 60))}</option>`).join('')}</select>` : '') +
      `<label class="tg"><span>${LX('Read the rubrics', 'Ler as rubricas')}</span><span class="sw ${rubricas ? 'on' : ''}"></span></label><p class="note">${NOTA()}</p></div>`, b => {
      b.querySelectorAll('.seg button').forEach(x => x.onclick = () => { UI.ouvVel = +x.dataset.v; save(); b.querySelectorAll('.seg button').forEach(y => y.classList.toggle('on', y === x)); window.dispatchEvent(new Event('resize')); barra(); if (P && P.on) diz(); });
      b.querySelector('#ouvvz').onchange = e => { UI.ouvVoz = e.target.value; save(); if (P && P.on) diz(); };
      const d = b.querySelector('#ouvde'); if (d) d.onchange = () => { if (d.value === '') return; closeSheet(); vai(+d.value); };
      b.querySelector('.tg').onclick = e => { e.preventDefault(); rubricas = !rubricas; b.querySelector('.sw').classList.toggle('on', rubricas); if (!P) return; const a = P.B[P.i] && P.B[P.i].e; P.B = blocos(P.root); P.i = Math.max(0, P.B.findIndex(x => x.e === a)); };
    });
  }
  const NOTA = () => LX('The voice is that of this device, and so is its quality. On iPhone and iPad the reading stops when the screen turns off.', 'A voz é a deste aparelho, e a qualidade depende dele. No iPhone e no iPad, a leitura para quando a tela se apaga.');
  async function comeca() {
    if (P) return fecha(); const root = $('#officeText'); if (!root) return;
    const sem = TEM ? LX('This device has no voice in English. One can be added in its settings, under the reading of text.', 'Este aparelho não tem voz em português. É possível acrescentar uma nos ajustes dele, na parte de leitura de texto.') : LX('This browser does not read aloud.', 'Este navegador não lê em voz alta.');
    if (TEM) await espera();
    if (!TEM || !vozes().length) return openSheet(LX('Listening', 'Ouvir'), `<p>${sem}</p>`);
    if (!root.isConnected) return; const B = blocos(root); if (!B.length) return; const nt = $('#app .ouvn'); if (nt) nt.hidden = false;
    P = { root, B, i: 0, C: null, c: 0, on: true }; vai(0);
  }

  // ---------- the button, on every page with a text ----------
  function porta() {
    if (P && !P.root.isConnected) fecha();
    const T = $('#officeText'); if (!T || $('#ouvBtn') || !/^(office|text|dev|bib|missa|mart|med|sobre|hymns)$/.test(document.body.dataset.view || '')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'ouvBtn'; b.className = 'btn sm'; b.innerHTML = ic('<path d="M4 9.5v5h3.6L13 19V5L7.6 9.5z"/><path d="M16 8.6a5 5 0 0 1 0 6.8M18.6 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>').replace(/"22"/g, '"18"') + ' ' + LX('Listen', 'Ouvir'); b.onclick = comeca;
    let c = $('#app .ohctl'); if (!c) { c = document.createElement('div'); c.className = 'ohctl'; T.before(c); } c.insertBefore(b, c.querySelector('[data-mais]'));
    const n = document.createElement('p'); n.className = 'note center ouvn'; n.hidden = true; n.textContent = NOTA(); c.after(n);
  }
  // also when a page fills itself a moment after it opened
  document.addEventListener('pagina', porta); new MutationObserver(porta).observe($('#app'), { childList: true });
  window.addEventListener('hashchange', fecha); window.addEventListener('pagehide', fecha);
  window.DWOuvir.fala = fala;   // for the tests
};
