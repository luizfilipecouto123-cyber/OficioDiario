// The beads: the prayer cord, the guided Rosary and the other crowns (#/contas, #/contas/<k>[/<set>]).
// window.DWContas(X) gives {page, alvo, botao, busca, nome, HOJE}. The texts and the order of each crown are data (data/contas.json, tools/contas_build.py);
// here only the drawing, the steps and what is kept: localStorage['dwdo.contas'] = {k, s, i, d, int?}, one crown left unfinished, offered again on its own day
// (int: the id of the intention it is prayed for, never its words; the choice and the line are those of intencoes.js).
window.DWContas = X => {
  'use strict';
  const { E, $, esc, LX, SV, isPT, UI, store, save, today, segHTML, thumbs, devBlocks, devHoje, enhance, devLog, devFeita, doneBar, doneBarHTML, serDe, switches, backFrom, wake, assunto, devRow, devSet, PANO, FEITA } = X;

  const FX = a => Array.isArray(a) ? LX(a[0], a[1]) || a[0] || '' : a || '';   // the data's pairs are [en, pt]

  // the names stand here too, for what is drawn before the data comes: Search, the log, the buttons on the pages of the devotions.
  // [name, for the Search, the page of the devotion with its part, the subject whose colour it takes]
  const NOME = {
    rosario: [['The Holy Rosary, bead by bead', 'O Santo Rosário, conta a conta'], 'terço rosário guiado rezar o terço aprender como rezar guided rosary how to pray the rosary beads mistérios', 'rosario', 'rosario'],
    corda: [['The prayer cord', 'O cordão de oração'], 'komboskini chotki komvoskinion oração de jesus jesus prayer nós knots cordão bizantino rope', 'oriente/1', 'oriente'],
    saomiguel: [['The Chaplet of Saint Michael, bead by bead', 'A Coroinha de São Miguel, conta a conta'], 'terço de são miguel arcanjo anjos angels chaplet', 'saomiguel/0', 'saomiguel'],
    setedores: [['The Crown of the Seven Sorrows', 'A Coroa das Sete Dores'], 'terço das dores nossa senhora das dores servite rosary seven sorrows dolours', 'lent/1', 'passion'],
    preciosissimo: [['The Chaplet of the Precious Blood', 'A Coroa do Preciosíssimo Sangue'], 'terço do preciosíssimo sangue precious blood chaplet', null, 'christ'],
    anglicano: [['The Anglican rosary', 'O rosário anglicano'], 'terço anglicano contas anglican beads weeks semanas', 'chaplet/0', 'chaplet'],
    camaldulense: [['The Crown of the Lord, bead by bead', 'A Coroa do Senhor, conta a conta'], 'camaldulense camáldula são romualdo camaldolese 33 pai-nossos vida de cristo', 'ordens/0', 'christ'],
    brigidina: [['The Crown of Saint Bridget, bead by bead', 'A Coroa de Santa Brígida, conta a conta'], 'rosário brigidino terço brigidino santa brígida bridgettine brigittine rosary 63 ave-marias', 'ordens/2', 'rosario'],
    walsingham: [['The Walsingham Chaplet, bead by bead', 'O Terço de Walsingham, conta a conta'], 'cinco chagas five wounds nossa senhora de walsingham', 'lent/2', 'lady']
  };
  const CONJ = ['gozosos', 'dolorosos', 'gloriosos', 'luminosos'];   // the parts of the devotion 'rosario', in its order
  const cor = k => assunto((NOME[k] || NOME.rosario)[3])[0];
  let D = null, P = null, espera = null;   // the data; the crown being prayed {k, s, i, h, S: steps, G, vi}
  const carrega = () => D ? Promise.resolve(D) : espera = espera || fetch('data/contas.json').then(r => r.ok ? r.json() : null).catch(() => null).then(j => { D = j && j.coroas ? j : null; espera = null; return D; });
  const agora = () => E.iso(today());
  // praying with others (grupo.js): the crown is that of the link, and the place in it is kept for this visit only, so that one's own unfinished crown is left as it was
  const GT = () => (window.DWGrupo && window.DWGrupo.terco) || null, junto = () => { const t = GT(); return t && t.x(); };
  const guarda = v => { if (junto()) GT().guarda(v ? v.i : 0); else store.set('contas', v); };
  const guardado = () => { const x = junto(), g = x ? { k: x.k, s: x.s, i: GT().onde(), d: agora() } : store.get('contas', null); return g && g.d === agora() && D && D.coroas[g.k] && conjuntos(g.k).includes(g.s) && g.i > 0 ? g : null; };

  // ---------- the steps ----------
  const conjuntos = k => { const C = D.coroas[k]; return C.voltas ? C.voltas.map(String) : (C.conjuntos || []).length ? C.conjuntos.map(x => x.id) : ['']; };
  // the Rosary's mysteries of today, as everywhere on the site (devsFor); in the Triduum, when none is offered, those of the weekday
  const HOJE = () => CONJ[devHoje('rosario')[0] != null ? devHoje('rosario')[0] : [2, 0, 1, 2, 0, 1, 2][today().getUTCDay()]];
  const padrao = k => { const L = conjuntos(k), h = k === 'rosario' ? HOJE() : null; return L.includes(h) ? h : L[0]; };
  const conj = (k, s) => (D.coroas[k].conjuntos || []).find(x => x.id === s) || null;
  function passos(k, s) {
    const C = D.coroas[k];
    if (!C.voltas) return C.seq;
    const no = C.seq.filter(x => x.c != null), a = C.seq.findIndex(x => x.c != null), n = +s, fim = C.seq.slice(a + no.length);
    return C.seq.slice(0, a).concat(...Array.from({ length: n }, (_, j) => no.map(x => ({ ...x, c: j + 1, n: [j + 1, n] }))), fim);
  }
  // "3 of 10" in the language of the page, however the data writes it
  const pos = n => n == null ? '' : Array.isArray(n) ? typeof n[0] === 'number' ? LX(`${n[0]} of ${n[1]}`, `${n[0]} de ${n[1]}`) : FX(n) : isPT() ? String(n) : String(n).replace(' de ', ' of ');
  // the beads in the order they are met, and the short row (a decade) each step belongs to
  function monta(k, s) {
    const S = passos(k, s), forma = D.coroas[k].forma, B = [], por = {};
    S.forEach((x, i) => { if (x.c != null && !por[x.c]) B.push(por[x.c] = { c: x.c, t: x.tipo || 'pequena', g: x.g, i }); });
    const G = [], de = []; let u = null;
    if (forma === 'corda') { const n = B.length === 33 ? 11 : 10; B.forEach((b, j) => { const q = Math.floor(j / n); (G[q] = G[q] || []).push(b); }); S.forEach((x, i) => { u = x.c != null ? x.c : u; de[i] = u == null ? 0 : Math.floor((u - 1) / n); }); }
    else S.forEach((x, i) => {
      if (!i || x.g !== S[i - 1].g) { if (G.length && !G[G.length - 1].length) G.pop(); G.push([]); }
      const L = G[G.length - 1]; if (x.c != null && !L.includes(por[x.c])) L.push(por[x.c]); de[i] = G.length - 1;
    });
    if (G.length > 1 && !G[G.length - 1].length) { G.pop(); de.forEach((x, i) => { if (x >= G.length) de[i] = G.length - 1; }); }
    return { S, B, G, de, forma };
  }
  // the bead under the fingers at a step: its own, or the last one met
  const conta = (M, i) => { for (let j = Math.min(i, M.S.length - 1); j >= 0; j--) if (M.S[j].c != null) return M.S[j].c; return null; };

  // ---------- the drawing ----------
  const r1 = n => Math.round(n * 10) / 10;
  const LAT = 'M0-1V1.45M-.62-.38H.62';   // a Latin cross about its crossing, in units
  function peca(b, x, y, r) { // one bead at its place: the class tells whether it is prayed (f), under the fingers (h) or to come
    const g = (d, z) => `<g class="ct ct-${b.t}" data-c="${b.c}" transform="translate(${r1(x)} ${r1(y)})">${z ? '' : `<circle class="hal" r="${r1(r * 1.75)}"/>`}${d}</g>`;
    if (b.t === 'cruz') return g(`<circle class="hal" r="${r1(r * 2.3)}" cy="${r1(r * .3)}"/><path class="cz" transform="scale(${r1(r * 1.55)})" d="${LAT}"/><path class="cr" transform="scale(${r1(r * 1.55)})" d="${LAT}"/>`, 1);
    if (b.t === 'medalha') return g(`<ellipse class="bd" rx="${r1(r * 1.25)}" ry="${r1(r * 1.5)}"/><path class="mk" transform="scale(${r1(r * .62)})" d="${LAT}"/>`);
    if (b.t === 'no') return g(`<circle class="bd" r="${r1(r)}"/><path class="mk" transform="scale(${r1(r)})" d="M-.62-.62C0-.3 .3 0 .62 .62M.62-.62C.3 0 0 .3-.62 .62"/>`);
    return g(`<circle class="bd" r="${r1(r)}"/><path class="mk" transform="scale(${r1(r)})" d="M-.5-.18A.55.55 0 0 1-.1-.54"/>${b.t === 'grande' ? `<circle class="an" r="${r1(r * 1.36)}"/>` : ''}`);
  }
  const PESO = { pequena: 1, no: 1, grande: 2, medalha: 2.6, cruz: 3 };
  // the whole crown: a ring, and what hangs from it. What comes before the medal, or before the first group, hangs; the rest is the ring
  function inteira(M) {
    const { B, forma } = M, cx = 100; let roda, pend;
    if (forma === 'corda') { roda = B; pend = []; }
    else {
      const m = B.findIndex(b => b.t === 'medalha'), im = m < 0 ? Infinity : B[m].i, g0 = B.findIndex(b => b.g != null), ig = g0 < 0 ? Infinity : B[g0].i;
      const pende = b => b.t === 'medalha' || b.t === 'cruz' || (b.g == null ? true : m >= 0 && b.i < im && SOLTA(M, b, m));
      pend = B.filter(pende); roda = B.filter(b => !pende(b));
      const med = pend.filter(b => b.t === 'medalha'), cz = pend.filter(b => b.t === 'cruz'), antes = pend.filter(b => !med.includes(b) && !cz.includes(b) && b.i < ig + 1).reverse(), depois = pend.filter(b => !med.includes(b) && !cz.includes(b) && !antes.includes(b));
      pend = med.concat(antes, depois, cz);
    }
    const R = 82, cy = R + 14, tem = pend[0] && pend[0].t === 'medalha', solto = !tem && forma !== 'corda';
    const w = roda.map(b => PESO[b.t] || 1), T = w.reduce((a, b) => a + b, 0) + (solto ? 0 : tem ? 3.4 : 2.2), un = 2 * Math.PI * R / T, r = Math.min(4.6, un * .4);
    let s = '', a = solto ? -w[0] / 2 : tem ? 1.7 : 1.1;
    const fio = [`<circle class="fi" cx="${cx}" cy="${cy}" r="${R}"/>`], tam = t => t === 'grande' ? r * 1.35 : t === 'cruz' ? r * 2.4 : t === 'medalha' ? r * 1.9 : r;
    roda.forEach((b, j) => { const th = Math.PI / 2 - (a + w[j] / 2) / T * 2 * Math.PI; a += w[j]; s += peca(forma === 'corda' ? { ...b, t: 'no' } : b, cx + R * Math.cos(th), cy + R * Math.sin(th), forma === 'corda' ? Math.min(6, un * .46) : tam(b.t)); });
    let y = cy + R, H = y + 12;
    if (forma === 'corda') { // the cross woven of the same wool, with its tassel
      fio.push(`<path class="fi" d="M${cx} ${y}v10"/>`); s += `<path class="tr" d="M${cx} ${y + 8}v34M${cx - 11} ${y + 20}h22"/><path class="fr" d="M${cx} ${y + 42}l-8 20M${cx} ${y + 42}l-4 21M${cx} ${y + 42}v22M${cx} ${y + 42}l4 21M${cx} ${y + 42}l8 20"/>`; H = y + 68;
    } else {
      const y0 = y; let gap = solto && roda.length ? tam(roda[0].t) : 0;
      pend.forEach((b, j) => { const z = tam(b.t) * (b.t === 'cruz' ? 1.6 : b.t === 'medalha' ? 1.5 : 1); if (j || !tem) y += gap + z + (b.t === 'cruz' ? 5 : 3.6); s += peca(b, cx, y, tam(b.t)); gap = z; H = y + z * (b.t === 'cruz' ? 1.55 : 1) + 5; });
      fio.push(`<path class="fi" d="M${cx} ${r1(y0)}V${r1(y)}"/>`);
    }
    return `<svg class="ctw" viewBox="8 4 184 ${Math.ceil(H - 4)}" aria-hidden="true" focusable="false">${fio.join('')}${s}</svg>`;
  }
  // a bead of the first group that stands on the pendant (the Our Father of the first decade, said before the medal is reached)
  const SOLTA = (M, b) => b.t === 'grande' && M.S.findIndex(x => x.c === b.c && x.g == null) >= 0;
  // the row of now, enlarged: the thread sags as it does between two hands
  function fileira(M, q) {
    const L = M.G[q] || [], W = 360, n = L.length, corda = M.forma === 'corda'; if (!n) return '';
    const w = L.map(b => b.t === 'cruz' ? 1.7 : b.t === 'grande' || b.t === 'medalha' ? 1.45 : 1), T = w.reduce((a, b) => a + b, 0), un = Math.min(40, 332 / T), r = Math.min(12, un * .37);
    let a = (W - un * T) / 2, s = ''; const Y = x => 24 + 15 * (1 - ((x - W / 2) / (W / 2)) ** 2);
    L.forEach((b, j) => { const x = a + un * w[j] / 2; a += un * w[j]; s += peca(corda ? { ...b, t: 'no' } : b, x, Y(x) - (b.t === 'cruz' ? 3 : 0), b.t === 'grande' ? r * 1.2 : b.t === 'cruz' ? r * 1.05 : corda ? r * 1.15 : r); });
    return `<svg class="ctl" viewBox="0 0 ${W} 62" aria-hidden="true" focusable="false"><path class="fi" d="M0 24Q${W / 2} 54 ${W} 24"/>${s}</svg>`;
  }
  function acende(root, M, i) {
    const c = i >= M.S.length ? null : conta(M, i), pr = new Set(M.S.slice(0, i).map(x => x.c));
    root.querySelectorAll('.ct').forEach(g => { const v = g.dataset.c; g.classList.toggle('h', v === String(c)); g.classList.toggle('f', v !== String(c) && pr.has(+v)); });
  }

  // ---------- the pages ----------
  const topo = (l, extra) => `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(l)}</button><span>${extra || ''}</span></div>`;
  const sair = () => { document.body.classList.remove('contando'); };
  const INTN = () => (!junto() && window.DWInt && window.DWInt.escolhe ? window.DWInt : null), por = id => (id && INTN() ? INTN().linha(id) : '');   // nothing of the intentions while praying with others
  const parte = h => { const x = junto(); if (x) return [x.k, x.s]; const [, k, s] = h.replace(/^#\/?/, '').split('/'); return [k || null, s || null]; };
  function page() {
    const A = $('#app'), h = location.hash;
    if (P && P.h === h) { reza(); return; }   // drawn again while praying (a setting was changed)
    P = null; sair();
    if (!D) {
      A.innerHTML = `<p class="note c">${LX('Loading…', 'Carregando…')}</p>`;
      carrega().then(d => { if (location.hash !== h) return; if (d) { page(); X.pronta(); } else if (/^#\/contas\/rosario/.test(h)) location.replace(paginaDe('rosario', h.split('/')[3] || HOJE())); else A.innerHTML = topo(LX('Library', 'Biblioteca')) + `<p class="note c">${LX('The beads could not be loaded.', 'Não foi possível carregar as contas.')}</p>`, A.querySelector('[data-back]') && (A.querySelector('[data-back]').onclick = () => { location.hash = '#/lib'; }); });
      return;
    }
    const [k, s] = parte(h);
    if (k && D.coroas[k]) abertura(k, conjuntos(k).includes(s) ? s : padrao(k)); else indice();
  }
  const liga = A => A.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { location.hash = b.dataset.gt; });
  const ordem = () => Object.keys(NOME).filter(k => D.coroas[k]);
  // which steps are left, in words: "second mystery, 3 of 10"
  const ORD = [['first', 'primeiro'], ['second', 'segundo'], ['third', 'terceiro'], ['fourth', 'quarto'], ['fifth', 'quinto'], ['sixth', 'sexto'], ['seventh', 'sétimo'], ['eighth', 'oitavo'], ['ninth', 'nono']];
  const nomeC = (k, s) => { const C = D.coroas[k], Q = conj(k, s); return FX(C.t) + (Q && (C.conjuntos || []).length > 1 ? ': ' + FX(Q.t) : C.voltas ? ` · ${s} ${LX('knots', 'nós')}` : ''); };
  const onde = (k, s, i) => { const M = monta(k, s); return i >= M.S.length ? LX('Prayed to the end: it only remains to mark it', 'Rezado até o fim: falta só concluir') : LX('You stopped at: ', 'Você parou em: ') + diz(k, s, M, i); };
  function diz(k, s, M, i) { // what the screen reader hears, and the line of the bead left
    const x = M.S[i], T = D.textos[x.x], Q = conj(k, s), m = x.m != null && Q && Q.misterios[x.m];
    return [T ? FX(T.t) : '', pos(x.n), m ? (k === 'rosario' && ORD[x.m] ? FX(ORD[x.m]) + LX(' mystery', ' mistério') : FX(m.t)) : ''].filter(Boolean).join(', ');
  }
  function indice() {
    const A = $('#app'), g = guardado(), [bl, bf] = backFrom(LX('Library', 'Biblioteca'), () => { location.hash = '#/lib'; });
    const sub = k => { const C = D.coroas[k]; return k === 'rosario' ? LX('Today: ', 'Hoje: ') + esc(FX((conj(k, HOJE()) || C.conjuntos[0]).t)) : C.voltas ? esc([C.igreja && FX(C.igreja), C.voltas.join(', ').replace(/, (\d+)$/, LX(' or $1', ' ou $1')) + LX(' knots', ' nós')].filter(Boolean).join(' · ')) : esc(C.igreja ? FX(C.igreja) : `${monta(k, conjuntos(k)[0]).B.filter(b => /grande|pequena/.test(b.t)).length} ${LX('beads', 'contas')}`); };
    const row = k => devRow('#/contas/' + k, NOME[k][3], esc(FX(D.coroas[k].t)), sub(k)), L = ordem(), um = L.filter(k => k === 'rosario' || k === 'corda'), mais = L.filter(k => !um.includes(k));
    A.innerHTML = topo(bl) + `${PANO('azul', 'i:rosario')}<div class="nm">${LX('Pray with the beads', 'Rezar com as contas')}</div><div class="rk">${LX('One tap for each bead: the page keeps the count', 'Um toque a cada conta: a página guarda a contagem')}</div></div>` +
      (g ? continua(g) : '') + `<div class="devs">${devSet(um.map(row), um.length)}</div>` + (mais.length ? `<h2 class="label">${LX('Other crowns', 'Outras coroas')}</h2><div class="devs">${devSet(mais.map(row), 0)}</div>` : '');
    A.querySelector('[data-back]').onclick = bf; liga(A); retoma(A, g);
  }
  const continua = g => `<button class="ctcont" data-cor="${cor(g.k)}" data-cont><span><b>${LX('Continue', 'Continuar')}</b><small>${esc(nomeC(g.k, g.s))}</small><small>${esc(onde(g.k, g.s, g.i))}</small></span>${SV.arrow}</button>`;
  function retoma(A, g) { const b = A.querySelector('[data-cont]'); if (b) b.onclick = () => { const h = `#/contas/${g.k}/${g.s}`; if (parte(location.hash)[0] === g.k && conjuntos(g.k).length === 1 || location.hash === h) comeca(g.k, g.s, g.i, g.int); else { VAI = g; location.hash = h; } }; }
  // on Today, under the button of the frontal: a crown stopped today, by its name alone (the data may not have come yet)
  const parada = () => { const g = store.get('contas', null); return g && g.d === agora() && Object.prototype.hasOwnProperty.call(NOME, g.k) && g.i > 0 && /^[a-z0-9]{0,20}$/.test(g.s) ? g : null; };
  const continuarHoje = d => { const g = isHoje(d) && parada(); return g ? `<a class="ctvolta" data-ctvolta href="#/contas/${g.k}/${g.s}"><span>${g.k === 'rosario' ? LX('Continue the Rosary', 'Continuar o Rosário') : LX('Continue: ', 'Continuar: ') + esc(FX(NOME[g.k][0]).replace(/, (bead by bead|conta a conta)$/, ''))}</span>${SV.arrow}</a>` : ''; };
  const isHoje = d => E.iso(d) === agora();
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-ctvolta]') && !e.ctrlKey && !e.metaKey && !e.shiftKey) VAI = parada(); });
  let VAI = null;   // "Continue" tapped on another page: the crown opens at its bead
  function abertura(k, s) {
    if (junto()) return aberturaJuntos(k, s);
    if (VAI && VAI.k === k && VAI.s === s) { const g = VAI; VAI = null; comeca(k, s, g.i, g.int); return; }
    VAI = null;
    const A = $('#app'), C = D.coroas[k], M = monta(k, s), g = guardado(), meu = g && g.k === k && g.s === s, Q = conj(k, s), L = conjuntos(k), [bl, bf] = volta(k);
    const curto = x => FX(x.t).replace(/^(Os )?Mistérios |^(The )?| Mysteries$/g, '');
    const seg = L.length > 1 ? segHTML('ctc', C.voltas ? L.map(v => [v, `${v} ${LX('knots', 'nós')}`]) : C.conjuntos.map(x => [x.id, esc(curto(x)) + (k === 'rosario' && x.id === HOJE() ? `<small>${LX('Today', 'Hoje')}</small>` : '')]), s, 'id="ctseg"').replace('class="seg"', L.length === 4 ? 'class="seg q4"' : 'class="seg"') : '';
    const outro = !dvDe(k) && C.dev;   // a page that is beside the crown but is not its text: the Litany of the Precious Blood
    const vib = typeof navigator.vibrate === 'function', ap = D.aprenda && D.aprenda[k], dv = dvDe(k), [dk, di] = logDe(k, s), feita = dk && devFeita(agora(), dk, di);
    A.innerHTML = topo(bl) + `<div class="ohead pano ctp0" data-cor="${cor(k)}"><div class="ctfig">${inteira(M)}</div>${C.igreja ? `<div class="of">${esc(FX(C.igreja))}</div>` : ''}<div class="nm">${esc(FX(C.t))}</div><div class="rk">${feita ? FEITA() : ''}${esc(Q && L.length > 1 ? FX(Q.t) : C.voltas ? LX('One prayer on each knot', 'Uma oração em cada nó') : LX(`${M.S.length} prayers`, `${M.S.length} orações`))}</div></div>` +
      (seg ? `<div class="c">${seg}</div>` : '') +
      `<div class="ctini">${meu ? `<p class="note c">${esc(onde(k, s, g.i))}${por(g.int)}</p><button class="btn solid" data-cont>${LX('Continue', 'Continuar')}</button><button class="btn ghost" data-ini>${LX('Begin again', 'Começar de novo')}</button>` : `<button class="btn solid" data-ini>${LX('Begin', 'Começar')}</button>`}</div>` +
      (INTN() ? `<details class="ctap ctint"><summary>${LX('Pray for an intention', 'Rezar por uma intenção')}</summary><div class="intq"></div></details>` : '') +
      (g && !meu ? continua(g) : '') +
      (k === 'rosario' ? `<div class="cter"><p class="note c">${LX('The mysteries of the day', 'Os mistérios do dia')}</p>${segHTML('terco', [['semana', LX('By the week', 'Pela semana')], ['tempo', LX('By the season', 'Pelo tempo')]], UI.terco === 'tempo' ? 'tempo' : 'semana', 'id="terseg"')}${UI.terco === 'tempo' ? `<p class="note c small">${LX('Joyful from Advent to Candlemas (2 February), sorrowful in Lent, glorious in Eastertide; the great feasts have their own, and those of the Baptism of the Lord, the Transfiguration and Corpus Christi the luminous. In the rest of the year, by the week. It is a free choice: it extends to every day the old custom of the Sundays.', 'Gozosos do Advento à Candelária (2 de fevereiro), dolorosos na Quaresma, gloriosos no Tempo Pascal; as grandes festas têm os seus, e as do Batismo do Senhor, da Transfiguração e de Corpus Christi, os luminosos. No resto do ano, pela semana. É escolha livre: estende a todos os dias o costume antigo dos domingos.')}</p>` : ''}</div>` : '') +
      (Q && Q.misterios.length ? (Q.misterios.length > 9 ? `<details class="ctap"><summary>${esc(FX(Q.t))} · ${Q.misterios.length}</summary>` : '') + misterios(Q) + (Q.misterios.length > 9 ? '</details>' : '') : '') +
      (Q && Q.nota ? `<p class="note">${esc(FX(Q.nota))}</p>` : '') + (C.nota ? `<p class="note">${esc(FX(C.nota))}</p>` : '') +
      `<div class="ctop">${vib ? `<label class="tg"><span>${LX('Vibrate at each bead', 'Vibrar a cada conta')}<small>${LX('A short touch; a longer one on the large beads', 'Um toque curto; mais longo nas contas grandes')}</small></span><span class="sw ${UI.vib ? 'on' : ''}" data-vib></span></label>` : `<p class="note">${LX('This browser does not let a page vibrate (so it is on the iPhone). The beads work in the same way without it.', 'Este navegador não deixa a página vibrar (é o caso do iPhone). As contas funcionam do mesmo modo sem isso.')}</p>`}</div>` +
      (ap ? `<details class="ctap"><summary>${LX('Learn to pray', 'Aprenda a rezar')}</summary><article class="office">${devBlocks(ap)}</article></details>` : '') +
      `<div class="devs ctlk">${k === 'rosario' && GT() ? `<button class="opt" data-gjunto><span>${LX('Pray as a group', 'Rezar em grupo')}</span>${SV.arrow}</button>` : ''}${dv ? `<button class="opt" data-gt="${paginaDe(k, s)}"><span>${LX('Read the whole text', 'Ler o texto inteiro')}</span>${SV.arrow}</button>` : outro ? `<button class="opt" data-gt="#/dev/${esc(outro)}"><span>${esc(X.devNome(outro))}</span>${SV.arrow}</button>` : ''}<button class="opt" data-gt="#/contas"><span>${LX('Other crowns', 'Outras coroas')}</span>${SV.arrow}</button></div>` +
      (C.src ? `<p class="note small">${LX('Source: ', 'Fonte: ')}${esc(FX(C.src))}</p>` : '');
    A.querySelectorAll('#terseg button').forEach(b => b.onclick = () => { if (b.classList.contains('on')) return; UI.terco = b.dataset.v; save(); const h = HOJE(); if (h !== s) location.hash = '#/contas/rosario/' + h; else abertura(k, s); thumbs(A); });
    acende(A, M, meu ? g.i : 0); if (!meu) A.querySelectorAll('.ctfig .ct.h').forEach(x => x.classList.remove('h'));
    A.querySelector('[data-back]').onclick = bf; liga(A);
    A.querySelectorAll('[data-k=ctc]').forEach(b => b.onclick = () => { if (!b.classList.contains('on')) location.replace(`#/contas/${k}/${b.dataset.v}`); });
    const iq = A.querySelector('.intq'), pega = iq ? INTN().escolhe(iq, meu ? g.int : null) : () => null;
    A.querySelectorAll('[data-ini]').forEach(b => b.onclick = () => comeca(k, s, 0, pega()));
    const gj = A.querySelector('[data-gjunto]'); if (gj) gj.onclick = () => GT().folha(nomeC(k, s), s, impressao(k, s));
    if (meu) A.querySelector('.ctini [data-cont]').onclick = () => comeca(k, s, g.i, g.int); else retoma(A, g);
    const v = A.querySelector('[data-vib]'); if (v) v.closest('.tg').onclick = e => { e.preventDefault(); UI.vib = !UI.vib; save(); v.classList.toggle('on', UI.vib); if (UI.vib) treme('grande'); };
    switches(A); const d = A.querySelector('.ctap .office'); if (d) enhance(d);
    thumbs(A);
  }
  // the words of the crown in one line, for the print the link carries
  const impressao = (k, s) => GT().print(passos(k, s).map(x => { const T = D.textos[x.x], Q = conj(k, s); return x.x + FX(T.t) + T.b.map(b => FX([b[1], b[2]])).join('') + (x.m != null ? FX(Q.misterios[x.m].t) : ''); }).join(''));
  // the opening when praying with others: what is of the text is settled, and what is asked is one's own part
  function aberturaJuntos(k, s) {
    const A = $('#app'), C = D.coroas[k], M = monta(k, s), g = guardado(), Q = conj(k, s), x = junto(), [bl, bf] = volta(k), nm = nomeC(k, s), feita = devFeita(agora(), ...logDe(k, s));
    A.innerHTML = topo(bl) + `<div class="ohead pano ctp0" data-cor="${cor(k)}"><div class="ctfig">${inteira(M)}</div><div class="nm">${esc(FX(C.t))}</div><div class="rk">${feita ? FEITA() : ''}${esc(FX(Q.t))}</div></div>` + GT().barra(x.texto !== '0000' && x.texto !== impressao(k, s)) +
      `<div class="ctini">${g ? `<p class="note c">${esc(onde(k, s, g.i))}</p><button class="btn solid" data-cont>${LX('Continue', 'Continuar')}</button><button class="btn ghost" data-ini>${LX('Begin again', 'Começar de novo')}</button>` : `<button class="btn solid" data-ini>${LX('Begin', 'Começar')}</button>`}</div>${misterios(Q)}`;
    acende(A, M, g ? g.i : 0); if (!g) A.querySelectorAll('.ctfig .ct.h').forEach(y => y.classList.remove('h'));
    A.querySelector('[data-back]').onclick = bf; GT().liga(A, null, nm);
    A.querySelector('[data-ini]').onclick = () => comeca(k, s, 0); if (g) A.querySelector('[data-cont]').onclick = () => comeca(k, s, g.i);
  }
  const misterios = Q => `<ol class="ctmis">${Q.misterios.map(m => `<li><b>${esc(FX(m.t))}</b>${m.fruto ? `<small>${LX('Fruit: ', 'Fruto: ')}${esc(FX(m.fruto))}</small>` : ''}</li>`).join('')}</ol>`;
  // back: to the page the reader came from, if it was one of the site's; else to the list of the crowns
  function volta() { return X.volta([LX('The beads', 'As contas'), () => { location.hash = '#/contas'; }]); }
  // the page of the same devotion, and where it is marked in the log
  const dvDe = k => (NOME[k] || [])[2];
  function logDe(k, s) { const x = (NOME[k] || [])[2]; if (!x) return [null, null]; const [a, b] = x.split('/'); return [a, k === 'rosario' ? Math.max(0, CONJ.indexOf(s)) : +b || 0]; }
  const paginaDe = (k, s) => '#/dev/' + logDe(k, s).join('/');

  // ---------- praying ----------
  const mov = () => UI.mov !== false && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function comeca(k, s, i, int) {
    P = { k, s, i, int: int || null, h: location.hash, M: monta(k, s), q: -1, x: null, m: undefined };
    reza(); window.scrollTo(0, 0); const b = $('#app [data-av]'); if (b) b.focus({ preventScroll: true });
  }
  function reza() {
    const A = $('#app'), { k, s, M } = P, C = D.coroas[k], Q = conj(k, s);
    document.body.classList.add('contando'); P.q = -1; P.x = null; P.m = undefined; wake(true);
    A.innerHTML = `<div class="ctz" data-cor="${cor(k)}"><div class="ctt"><button class="ib" data-sai aria-label="${LX('Leave; your place is kept', 'Sair; o lugar fica guardado')}">${SV.x}</button><h1>${esc(FX(Q && conjuntos(k).length > 1 ? Q.t : C.t))}</h1><button class="ib aa" data-aa aria-label="${LX('Settings', 'Ajustes')}">Aa</button></div>` +
      `<div class="ctband"><div class="cttop"><div class="ctfig">${inteira(M)}</div><div class="ctwho"><p class="ctm1"></p><p class="ctm2"></p><p class="ctm3"></p></div></div><div class="ctrow"></div></div>` +
      `<div class="cttap"><h2 class="ctnm"></h2><article class="office" id="cttexto"></article></div><div class="ctpor"></div><div class="ctmed"></div>${junto() ? `<div class="ctgru">${GT().chips()}</div>` : ''}<div class="ctdone"></div>` +
      `<div class="ctbar"><i class="ctpr"><i></i></i><button class="btn" data-vo>${SV.left} ${LX('Back', 'Voltar')}</button><button class="btn solid" data-av>${LX('Next', 'Avançar')} ${SV.arrow}</button><button class="btn" data-fecha hidden>${LX('Close', 'Fechar')}</button></div><p class="sr" aria-live="polite" id="ctfala"></p></div>`;
    A.querySelector('[data-sai]').onclick = A.querySelector('[data-fecha]').onclick = () => { P = null; wake(false); page(); X.pronta(); window.scrollTo(0, 0); };
    A.querySelector('[data-aa]').onclick = X.ajustes;
    A.querySelector('[data-av]').onclick = () => anda(1); A.querySelector('[data-vo]').onclick = () => anda(-1);
    // a tap anywhere on the prayer or on the beads. A drag that scrolls the page gives no click, and a selection of text is not a tap
    let ult = 0; const toque = e => { if (e.target.closest('button,a,summary,details,input')) return; const z = window.getSelection && String(window.getSelection()); if (z || Date.now() - ult < 160) return; ult = Date.now(); anda(1); };
    A.querySelector('.cttap').onclick = toque; A.querySelector('.ctband').onclick = toque;
    A.querySelector('.ctdone').addEventListener('click', e => { if (e.target.closest('[data-pray]')) guarda(null); });
    if (junto()) GT().liga(A.querySelector('.ctgru'), A.querySelector('#cttexto'));
    mostra(true);
  }
  function treme(t) { try { if (UI.vib && navigator.vibrate) navigator.vibrate(t === 'pequena' ? 14 : [28, 50, 28]); } catch (e) {} }
  function anda(d) {
    if (!P) return; const n = P.M.S.length, i = P.i + d; if (i < 0 || i > n) return;
    const antes = conta(P.M, P.i); P.i = i;
    guarda(i > 0 && !(i === n && marcada()) ? { k: P.k, s: P.s, i, d: agora(), ...(P.int ? { int: P.int } : {}) } : null);
    if (d > 0) { const x = P.M.S[i], c = conta(P.M, i); if (i === n) treme('grande'); else if (c !== antes) treme(x.tipo || 'pequena'); }
    mostra(false);
  }
  const marcada = () => { const g = alvo(); return g.T.every(([c, x]) => X.logHas(g.di, c, x)); };
  function mostra(novo) {
    const A = $('#app'), { k, s, i, M } = P, n = M.S.length, fim = i >= n, x = M.S[Math.min(i, n - 1)], q = M.de[Math.min(i, n - 1)], Q = conj(k, s), T = D.textos[x.x], $a = z => A.querySelector(z);
    if (q !== P.q) { P.q = q; $a('.ctrow').innerHTML = fileira(M, q); }
    acende(A, M, i);
    const mi = !fim && x.m != null && Q ? x.m : null, m = mi != null ? Q.misterios[mi] : null;
    $a('.ctm1').textContent = fim ? '' : m ? k === 'rosario' ? LX(`${FX(ORD[mi]).replace(/^./, c => c.toUpperCase())} mystery`, `${mi + 1}.º mistério`) : Q.misterios.length < 10 ? `${mi + 1} ${LX('of', 'de')} ${Q.misterios.length}` : '' : '';
    $a('.ctm2').textContent = fim ? LX('Prayed to the end', 'Rezado até o fim') : m ? FX(m.t) : FX(T.t);
    $a('.ctm3').textContent = fim ? '' : pos(x.n);
    $a('.ctpr i').style.setProperty('--p', r1(i / n * 100) + '%');
    $a('[data-vo]').disabled = i === 0; $a('[data-av]').hidden = fim; $a('[data-fecha]').hidden = !fim;
    A.firstElementChild.classList.toggle('fim', fim); $a('.ctpor').innerHTML = i === 0 || fim ? por(P.int) : '';   // said at the beginning and at the end; the beads between are left in quiet
    if (fim) { $a('.ctnm').textContent = ''; $a('#cttexto').innerHTML = `<p class="c">${esc(nomeC(k, s))}</p>`; P.x = null; $a('.ctdone').innerHTML = doneBarHTML(); doneBar(); }
    else {
      $a('.ctdone').innerHTML = ''; $a('.ctnm').textContent = m ? FX(T.t) : '';
      if (P.x !== x.x) { P.x = x.x; const O = $a('#cttexto'); O.innerHTML = devBlocks(T.b); enhance(O); if (junto()) GT().marca(O, x.x); O.classList.toggle('longo', O.textContent.length > 420); O.classList.toggle('breve', O.textContent.length < 150); }
    }
    if (P.m !== mi) { // the Scripture of the mystery and its fruit: shut, it takes one line; it stays as the reader left it
      const op = $a('.ctmed details[open]'); P.m = mi; const B = $a('.ctmed');
      B.innerHTML = m ? (m.fruto && FX(m.fruto) ? `<p class="ctfr">${LX('Fruit: ', 'Fruto: ')}${esc(FX(m.fruto))}</p>` : '') + (m.ref ? `<details${op ? ' open' : ''}><summary>${LX('Scripture', 'Escritura')} · ${esc(X.refNome(m.ref))}</summary><div class="office"><div class="bib" data-k="les" data-r="${esc(m.ref)}"></div></div></details>` : '') : '';
      const d = B.querySelector('details'); if (d) { let eu = false; d.querySelector('summary').addEventListener('click', () => { eu = !d.open; });
        const f = () => { if (d.open) window.DWBible.fill(d, UI.lang).then(() => { if (eu && d.isConnected) d.scrollIntoView({ block: 'start', behavior: mov() ? 'smooth' : 'auto' }); eu = false; }); }; d.addEventListener('toggle', f); f(); }
    }
    if (!novo && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'auto' });
    $a('#ctfala').textContent = fim ? LX('Prayed to the end.', 'Rezado até o fim.') : diz(k, s, M, i);
    if (fim && !novo) { const b = $a('[data-pray]') || $a('[data-vo]'); if (b && document.activeElement && (document.activeElement === document.body || document.activeElement.hidden)) b.focus({ preventScroll: true }); }
  }
  // keys: right or space, onward; left, one back. On a button the space bar is the button's own
  document.addEventListener('keydown', e => {
    if (!P || P.h !== location.hash || !$('#app .ctz') || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || $('#bs').classList.contains('open') || $('#drawer').classList.contains('open')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); if (!e.repeat) anda(e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.key === ' ' && !(e.target.closest && e.target.closest('button,a,summary,input'))) { e.preventDefault(); if (!e.repeat) anda(1); }
  });
  window.addEventListener('hashchange', () => { if (P && P.h !== location.hash) P = null; if (!P) sair(); });
  document.addEventListener('visibilitychange', () => { if (P && document.visibilityState === 'visible') wake(true); });

  // what the end of a crown marks in the log: the same as the page of the devotion
  function alvo() {
    const k = P ? P.k : parte(location.hash)[0], s = P ? P.s : null; if (!k || !D) return null;
    const [a, b] = logDe(k, s);
    return a ? { di: serDe(a + '/' + b), T: [devLog(a, b)], name: nomeC(k, s) } : { di: agora(), T: [['dev', 'contas:' + k]], name: nomeC(k, s) };
  }
  // on the page of a devotion that has beads; on the card of the day's Rosary
  const hrefDe = (k, i) => { const c = Object.keys(NOME).find(c => { const x = NOME[c][2]; return x && (c === 'rosario' ? k === 'rosario' : x === k + '/' + (i || 0)); }); return c ? '#/contas/' + c + (c === 'rosario' ? '/' + CONJ[i || 0] : '') : null; };
  return {
    page, alvo, hrefDe, continuarHoje,
    hrefHoje: () => '#/contas/rosario/' + HOJE(),
    botao: (k, i) => { const h = hrefDe(k, i); return h ? `<button class="btn sm solid" data-contas="${h}">${window.DWArt.icon('rosario', 18)} ${LX('Pray with the beads', 'Rezar com as contas')}</button>` : ''; },
    cartao: (k, i, card) => { const h = k === 'rosario' && i != null && hrefDe(k, i); return h ? card.replace(/#\/dev\/rosario(\/\d)?/g, h) : card; },   // one card for the Rosary: it opens the beads, and the whole text is one tap further
    busca: () => Object.keys(NOME).map(k => ['#/contas/' + k, NOME[k][0], NOME[k][1]]),
    nome: k => NOME[k] ? FX(NOME[k][0]) : k,
    pagina: k => NOME[k] && NOME[k][2]
  };
};
