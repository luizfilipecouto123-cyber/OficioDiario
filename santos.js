// The list of the pages "Sobre" (#/santos, in the Library): the saints, the feasts and, apart, the terms; by letter, by month, or by the words typed.
// window.DWSantos(X) gives {page}. The names come from data/sobre/index.json, already in hand; a fold is written only when it is opened. Keeps nothing: what was open is found again while the site stays open.
window.DWSantos = X => {
  'use strict';
  const { $, esc, LX, SV, isPT, NORM, backFrom, PANO, segHTML, thumb } = X;
  let G = 's', V = 'l', Q = '', AB = new Set(), IX = null, IXK = '';
  const GEN = /^(domingo|oitava|vigilia)$/;   // words of the calendar, though the index has them among the feasts
  const kind = (k, p) => p.k === 'saint' ? 's' : p.k === 'feast' && !GEN.test(k) ? 'f' : 't';
  // the letter is that of the name: "São", "St" and the like do not count
  const TIT = { pt: /^(?:(?:Os|As|O|A) )?(?:(?:Bem-aventurad[oa]s?|Sant[oa]s?|São) )*(?:e )?/, en: /^(?:The )?(?:(?:Sts?|Bl\.?|Blessed|Saints?) )*/ };
  // the days of a page: those of the calendars in use; else those of 1962; else those of the Martyrology
  function dias(p) {
    const C = p.cv || [], pega = f => { const M = {}; C.filter(f).forEach(([d, c]) => { (M[d] = M[d] || new Set()).add(c); }); return Object.keys(M).sort().map(d => [d, [...M[d]]]); };
    let D = pega(z => z[1] === 'ord' || z[1] === 'no');
    if (D.length) return D.map(([d, c]) => [d, D.length < 2 || c.length > 1 ? '' : c[0] === 'ord' ? LX('Ordinariate', 'Ordinariato') : LX('Roman calendar', 'calendário romano')]);
    D = pega(z => z[1] === 'v62' && z[2] >= 1); if (D.length) return D.map(x => [x[0], LX('calendar of 1962', 'calendário de 1962')]);
    D = pega(z => z[1] === 'v62'); if (D.length) return D.map(x => [x[0], LX('older calendar', 'calendário antigo')]);
    return pega(z => z[1] === 'mart').map(x => [x[0], LX('Martyrology', 'Martirológio')]);
  }
  function indice() {
    const P = X.SOBI().pages, l = isPT() ? 0 : 1; if (IX && IXK === l + '' + Object.keys(P).length) return IX; IXK = l + '' + Object.keys(P).length;
    IX = Object.entries(P).map(([k, p]) => { const n = p.n[l], o = n.replace(TIT[l ? 'en' : 'pt'], ''); return { k, g: kind(k, p), t: p.k, n, o: NORM(o), d: dias(p), m: p.m[l], x: ' ' + NORM([...p.n, ...(p.e || [])].join(' ')) }; });
    IX.forEach((x, i) => { x.i = i; }); IX.az = IX.slice().sort((a, b) => a.o < b.o ? -1 : a.o > b.o ? 1 : 0); return IX;
  }
  const quando = x => x.d.map(([d, c]) => X.PDAY(d) + (c ? ` (${c})` : '')).join(LX(' and ', ' e '));
  const linha = (x, s) => `<a href="#/sobre/${x.k}">${esc(x.n)}${s ? `<span>${esc(s)}</span>` : ''}</a>`;
  // the folds of a view: [key, name, lines as they are to be written]
  function dobras() {
    const I = indice();
    if (G === 't') return [['season', LX('Seasons', 'Tempos')], ['rank', LX('Ranks of the days', 'Graus dos dias')], ['office', LX('The Office', 'O Ofício')], ['term', LX('Books and words', 'Livros e termos')]].map(([k, n]) => [k, n, I.filter(x => x.g === 't' && (x.t === k || k === 'term' && x.t === 'feast')).map(x => [x, x.m])]);
    const L = I.az.filter(x => x.g === G);
    if (V === 'l') { const M = {}; L.forEach(x => { const a = x.o[0].toUpperCase(); (M[a] = M[a] || []).push([x, quando(x)]); }); return Object.keys(M).sort().map(a => [a, a, M[a]]); }
    const R = Array.from({ length: 12 }, (_, i) => [String(i + 1), new Date(Date.UTC(2027, i, 1)).toLocaleDateString(isPT() ? 'pt-BR' : 'en-GB', { month: 'long', timeZone: 'UTC' }).replace(/^./, c => c.toUpperCase()), []]);
    L.forEach(x => x.d.forEach(([d, c]) => R[+d.slice(0, 2) - 1][2].push([x, X.PDAY(d) + (c ? ` (${c})` : ''), d])));
    R.forEach(r => r[2].sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0));
    const sem = I.filter(x => x.g === G && !x.d.length); if (sem.length) R.push(['0', G === 'f' ? LX('On a date that moves', 'Em data móvel') : LX('Without a day in these calendars', 'Sem dia nestes calendários'), sem.map(x => [x, ''])]);
    return R.filter(r => r[2].length);
  }
  function lista() {
    const z = $('#sanl'), ct = $('#sanc'); if (!z) return; const T = NORM(Q).split(' ').filter(w => w && !/^(sao|santo|santa|santos|santas|st|sts|saint|saints|d[aeo]s?|e|and|of|the)$/.test(w)), q = NORM(Q);
    $('#sanv').hidden = !!q; $('#sanm').hidden = !!q || G === 't'; $('.hsearch').classList.toggle('has', !!Q);
    if (q) { // the words typed look in the three lists together; a word of courtesy alone ("São") finds all that bear it, and is not a search
      const A = T.length ? indice().az.filter(x => T.every(w => x.x.includes(' ' + w))) : [];
      ct.textContent = T.length ? A.length ? LX(`${A.length} found`, A.length > 1 ? `${A.length} encontrados` : '1 encontrado') : LX('Nothing found. Try another spelling.', 'Nada encontrado. Tente outra grafia.') : LX('Type the name.', 'Digite o nome.');
      z.innerHTML = [['s', LX('Saints', 'Santos')], ['f', LX('Feasts', 'Festas')], ['t', LX('Terms', 'Termos')]].map(([g, n]) => { const L = A.filter(x => x.g === g); return L.length ? `<h2 class="label">${n}</h2><div class="hlist">${L.map(x => linha(x, g === 't' ? x.m : quando(x))).join('')}</div>` : ''; }).join(''); return;
    }
    const D = dobras(), id = k => G + V + k; ct.textContent = '';
    const corpo = r => `<div class="hlist">${r[2].map(([x, s]) => linha(x, s)).join('')}</div>`;
    z.innerHTML = D.map(r => { const a = AB.has(id(r[0])); return `<details class="catd" data-d="${r[0]}"${a ? ' open' : ''}><summary><h2 class="catc">${esc(r[1])}</h2><span>${r[2].length}</span></summary>${a ? corpo(r) : ''}</details>`; }).join('');
    z.querySelectorAll('details').forEach((d, i) => {
      d.querySelector('summary').onclick = () => { if (!d.open && !d.querySelector('.hlist')) d.insertAdjacentHTML('beforeend', corpo(D[i])); };
      d.ontoggle = () => { AB[d.open ? 'add' : 'delete'](id(D[i][0])); };
    });
  }
  function page() {
    const A = $('#app'), [bl, bf] = backFrom(LX('Library', 'Biblioteca'), () => { location.hash = '#/lib'; }), S = X.SOBI();
    const topo = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANO('vinho', 'santos')}<div class="nm">${LX('Saints and feasts', 'Santos e festas')}</div>`;
    if (!S) {
      A.innerHTML = topo + `</div><p class="note c" id="sanw">${LX('Opening…', 'Abrindo…')}</p>`; A.querySelector('[data-back]').onclick = bf;
      X.sobreLoad().then(x => { const w = $('#sanw'); if (!w) return; if (x) { page(); X.pronta(); } else w.textContent = LX('The list could not be opened. Try again with a connection.', 'Não foi possível abrir a lista. Tente de novo com conexão.'); }); return;
    }
    const I = indice(), n = g => I.filter(x => x.g === g).length;
    A.innerHTML = topo + `<div class="rk">${LX(`${n('s')} pages of saints and ${n('f')} of feasts`, `${n('s')} páginas de santos e ${n('f')} de festas`)}</div></div>` +
      `<div class="hsearch${Q ? ' has' : ''}"><input id="sanq" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="${esc(LX('Name of the saint or of the feast…', 'Nome do santo ou da festa…'))}" aria-label="${esc(LX('Search the saints and feasts', 'Procurar santos e festas'))}" value="${esc(Q)}"><button class="clr" aria-label="${esc(LX('Clear', 'Limpar'))}">${SV.x}</button></div>` +
      `<div class="lact" id="sanv">${segHTML('sang', [['s', LX('Saints', 'Santos')], ['f', LX('Feasts', 'Festas')], ['t', LX('Terms', 'Termos')]], G)}</div><div class="lact" id="sanm">${segHTML('sanp', [['l', LX('By letter', 'Por letra')], ['m', LX('By month', 'Por mês')]], V)}</div>` +
      `<p class="hcount" id="sanc" role="status"></p><div class="cat" id="sanl"></div><p class="note c">${LX('The days are those of the calendars in use; where another calendar is meant, it is named.', 'Os dias são os dos calendários em uso; quando é de outro, ele vem indicado.')}</p>`;
    A.querySelector('[data-back]').onclick = bf;
    A.querySelectorAll('.seg').forEach(s => s.querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', b.classList.contains('on'));
      b.onclick = () => { if (b.dataset.k === 'sang') G = b.dataset.v; else V = b.dataset.v; s.querySelectorAll('button').forEach(y => { y.classList.toggle('on', y === b); y.setAttribute('aria-pressed', y === b); }); thumb(s); lista(); if (!$('#sanm').hidden) thumb($('#sanm .seg')); };
    }));
    const inp = $('#sanq'); inp.oninput = () => { Q = inp.value; lista(); }; A.querySelector('.clr').onclick = () => { Q = inp.value = ''; lista(); inp.focus(); A.querySelectorAll('.seg').forEach(thumb); };
    lista();
  }
  return { page };
};
