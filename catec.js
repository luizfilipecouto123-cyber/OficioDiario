// The Roman Catechism (#/catec, and #/catec/<id> for one passage; #/catec/ac for Anglicanorum Coetibus) and the search that answers with its source.
// Texts and table of questions: data/catec.json, by tools/catec_build.py from sources/catec/. Keeps nothing.
// The search answers by rule only: the words typed, without accents, plurals, articles and prepositions, must be exactly those of a key.
// One word more, or a question word (why, who, when, how, where, how many) that the key does not have, and it is silent.
window.DWCatec = X => {
  'use strict';
  const { $, esc, LX, SV, isPT, NORM, backFrom, PANO, GLOSS } = X;
  let D = null; const load = () => X.doLoad('catec.json').then(x => D = x || D), L = () => isPT() ? 0 : 1;
  const T = id => D.trechos.find(x => x.id === id);
  const ref = x => { const [p, c, n] = x.r; return LX(`Roman Catechism, part ${p}, chapter ${c}, n. ${n}`, `Catecismo Romano, parte ${p}, cap. ${c}, n. ${n}`); };

  // ---------- the pages ----------
  const head = (nm, rk, art) => { const [bl] = backFrom(LX('Library', 'Biblioteca'), 0); return `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANO('terra', art)}<div class="nm">${nm}</div><div class="rk">${rk}</div></div>`; };
  const back = A => { A.querySelector('[data-back]').onclick = backFrom('', () => { location.hash = '#/lib'; })[1]; };
  function page() {
    const A = $('#app'), id = location.hash.split('/')[2] || '', ac = id === 'ac', l = L();
    const top = ac ? head('Anglicanorum Coetibus', LX('Benedict XVI, 4 November 2009', 'Bento XVI, 4 de novembro de 2009'), 'i:livro') : head(LX('Roman Catechism', 'Catecismo Romano'), LX('Sentences from the Catechism of the Council of Trent, 1566', 'Frases do Catecismo do Concílio de Trento, 1566'), 'i:livro');
    if (!D) {
      A.innerHTML = top + `<p class="note c" id="catw">${LX('Opening…', 'Abrindo…')}</p>`; back(A);
      load().then(() => { if (!$('#catw')) return; if (!D) $('#catw').textContent = LX('The text could not be opened. Try again with a connection.', 'Não foi possível abrir o texto. Tente de novo com conexão.'); else { page(); X.pronta(); } }); return;
    }
    if (ac) {
      A.innerHTML = top + `<div class="cat">${D.ac[isPT() ? 'pt' : 'en'].map(p => `<p class="catx">${esc(p)}</p>`).join('')}<p class="note">${LX('Our summary, not the text of the Constitution.', 'Resumo nosso, não o texto da Constituição.')}</p>` +
        `<div class="lact"><a class="btn sm" href="${esc(D.ac.u)}" target="_blank" rel="noopener">${LX('Read it at the Holy See', 'Ler no site da Santa Sé (em inglês)')}</a><a class="btn sm ghost" href="#/sobre/ordinariato">${LX('The Personal Ordinariate', 'O Ordinariato Pessoal')}</a></div></div>`;
      back(A); return;
    }
    let cap = '';
    const one = x => { const c = x.r[0] + '/' + x.r[1], h = c === cap ? '' : `<h3 class="catc">${esc(D.partes[x.r[0]][2][x.r[1]][l])}</h3>`; cap = c;
      return h + `<section class="catp${x.id === id ? ' alvo' : ''}" id="c-${x.id}"><h4>${esc(x.t[l])}</h4><p class="catx">${esc(x.x[l])}</p>${x.n ? `<p class="note">${esc(x.n[l])}</p>` : ''}<p class="catr">${esc(ref(x))}</p></section>`; };
    A.innerHTML = top + `<nav class="catn" aria-label="${esc(LX('The four parts', 'As quatro partes'))}">${[1, 2, 3, 4].map(p => `<button class="chip" data-parte="${p}">${esc(D.partes[p][1][l])}</button>`).join('')}</nav><div class="cat">` +
      [1, 2, 3, 4].map(p => `<h2 class="label" id="catp${p}" tabindex="-1">${esc(D.partes[p][0][l])} · ${esc(D.partes[p][1][l])}</h2>` + D.trechos.filter(x => x.r[0] === p).map(one).join('')).join('') +
      `<p class="note catf">${esc(D.nota[l])}</p></div>`;
    back(A);
    A.querySelectorAll('[data-parte]').forEach(b => b.onclick = () => { const h = $('#catp' + b.dataset.parte); h.scrollIntoView({ block: 'start', behavior: X.calmo() ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); });
    if (id && T(id)) setTimeout(() => { const s = $('#c-' + id); if (s) s.scrollIntoView({ block: 'center', behavior: 'auto' }); }, 60);
  }

  // ---------- the search that answers ----------
  const PERG = [[/^(o que (e|sao)( (o|a|os|as|um|uma))?|que (e|sao)|qual (e )?o (significado|sentido) d[aeo]s?|definicao d[aeo]s?|what (is|are|was)( the meaning of)?|meaning of|definition of) /, ''], [/^o que significa /, ''], [/^what does (.+) mean$/, '$1']];
  const INT = [[/\b(por que|porque|why)\b/g, 'qporque'], [/\b(quem|whom|who)\b/g, 'qquem'], [/\b(quando|when)\b/g, 'qquando'], [/\b(quantos|quantas|how many)\b/g, 'qquantos'], [/\b(como|how)\b/g, 'qcomo'], [/\b(onde|where)\b/g, 'qonde']];
  const STOP = new Set('o a os as um uma de do da dos das em no na nos nas ao aos para por com e se me eu que ha the an of in on at to for with and or i we you is are be was do does did it s'.split(' '));
  const MUDO = new Set(['prayers']);   // "The Prayers" names a part of the Office: it does not say what prayer is
  // plurals folded, alike in keys and in what is typed
  const uma = w => w.length < 4 || /ss$/.test(w) ? w : /(oes|aes)$/.test(w) ? w.slice(0, -3) + 'ao' : /ies$/.test(w) ? w.slice(0, -3) + 'y' : /ais$/.test(w) ? w.slice(0, -2) + 'l' : /ns$/.test(w) ? w.slice(0, -2) + 'm' : w.replace(/s$/, '');
  // the words that count, sorted, and whether it was asked as a question
  function chave(q) {
    let s = NORM(q), o = false;
    for (const [re, to] of PERG) if (re.test(s + (to ? '' : ' '))) { s = (s + (to ? '' : ' ')).replace(re, to).trim(); o = true; break; }
    INT.forEach(([re, k]) => { s = s.replace(re, k); });
    const W = [...new Set(s.split(' ').filter(w => w && !STOP.has(w)).map(uma))].sort();
    return { k: W.join(' '), o: o || /\?\s*$/.test(q) };
  }
  let TAB = null, SOBN = null;
  function tabela() {
    const P = X.SOBI();
    if (TAB && SOBN === P) return TAB;
    TAB = new Map(); SOBN = P;
    const put = (k, so, r) => { const c = chave(k).k; if (c && !TAB.has(c)) TAB.set(c, { so, r }); };
    D.resp.forEach(r => r.k.forEach(k => put(k.replace(/^\? /, ''), /^\? /.test(k), r)));
    // the seasons, feasts, Hours, ranks and terms that have a page, and the words of the glossary, by their names, when it is asked what they are
    if (P) Object.entries(P.pages).forEach(([s, p]) => { if (p.k !== 'saint') p.n.forEach(n => { const r = { s, n: p.n, x: p.m }; put(n, true, r); put(n.replace(/\s*\(.*\)$/, ''), true, r); }); });
    GLOSS.forEach(g => MUDO.has(g.k) || [g.en, g.pt].forEach(n => put(n, true, { g: g.k, s: g.s, n: [g.pt, g.en], x: [g.dpt, g.den] })));
    return TAB;
  }
  // what answers these words, or null
  function acha(q) { if (!D) return null; const c = chave(q), a = c.k && tabela().get(c.k); return a && (!a.so || c.o) ? a.r : null; }
  function responde(box, q) {
    if (!box) return;
    if (!D) { box.innerHTML = ''; if (q) load().then(() => { if (D && box.isConnected) X.redraw(); }); return; }
    const r = q && acha(q), l = L(); if (!r) { box.innerHTML = ''; return; }
    const x = r.c && T(r.c), go = r.c ? '#/catec/' + r.c : r.s ? '#/sobre/' + r.s : '';
    const de = x ? LX('The Roman Catechism answers', 'Responde o Catecismo Romano') : r.g ? LX('The glossary answers', 'Responde o glossário') : LX('Answered by the page', 'Responde a página') + ' ' + r.n[l];
    box.innerHTML = `<section class="catq" aria-label="${esc(de)}"><h2>${esc(de)}</h2>${x ? `<h3>${esc(x.t[l])}</h3>` : r.g ? `<h3>${esc(r.n[l])}</h3>` : ''}<p class="catx">${esc((x ? x.x : r.x)[l])}</p>${x && x.n ? `<p class="note">${esc(x.n[l])}</p>` : ''}${x ? `<p class="catr">${esc(ref(x))}</p>` : ''}` +
      (go || r.m ? `<div class="lact">${go ? `<a class="btn sm" href="${go}">${x ? LX('In the Catechism', 'No Catecismo') : LX('Read more', 'Saiba mais')} ${SV.arrow}</a>` : ''}${r.m ? `<a class="btn sm ghost" href="${r.m[0]}">${esc(r.m[isPT() ? 2 : 1])}</a>` : ''}</div>` : '') + '</section>';
  }
  const cartoes = () => [['#/catec', LX('Roman Catechism', 'Catecismo Romano'), LX('Sentences from the Catechism of the Council of Trent', 'Frases do Catecismo do Concílio de Trento')], ['#/catec/ac', 'Anglicanorum Coetibus', LX('What founded the Ordinariates, in brief', 'O que fundou os Ordinariatos, em resumo')]];
  return { page, load, responde, acha, chave, cartoes, dados: () => D };
};
