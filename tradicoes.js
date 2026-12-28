// The traditions, living and historic (#/tradicoes, in the Library): one card for each, closed with its name, its communion and a line; opened, what it is, how it prays, its year, and what the site has of it.
// #/tradicoes/KEY opens that card. window.DWTradicoes(X) gives {page, carrega, dados}. The data are data/tradicoes.json, by tools/tradicoes_build.py.
window.DWTradicoes = X => {
  'use strict';
  const { $, esc, LX, SV, isPT, backFrom, PANO } = X;
  let T = null; const AB = new Set();
  const carrega = () => X.doLoad('tradicoes.json').then(x => { if (x) T = x; return T; });
  const l = () => isPT() ? 0 : 1, lk = (h, n, s) => `<a href="${h}">${esc(n)}${s ? `<span>${esc(s)}</span>` : ''}</a>`;
  function corpo(k) {
    const t = T.t[k], i = l(), ps = L => L.map(p => `<p>${esc(p)}</p>`).join(''), h = (e, p) => `<h3>${LX(e, p)}</h3>`;
    const F = X.festas(t.f), S = t.p.map(p => X.nomeDe(p)).filter(Boolean);
    return `<div class="trc">${ps(t.r[i])}${h('Communion', 'Comunhão')}<p>${esc(t.q[i])}</p>${t.e ? h('How it prayed', 'Como rezava') : h('How it prays', 'Como reza')}${ps(t.h[i])}${h('Its year', 'O seu ano')}${ps(t.a[i])}${t.b && isPT() ? `<h3>No Brasil</h3><p>${esc(t.b)}</p>` : ''}` +
      (t.s.length || S.length ? `${h('On this site', 'Neste site')}<div class="hlist">${t.s.map(([a, p, e]) => lk(a, i ? e : p)).join('')}${S.map(([a, n, m]) => lk(a, n, m)).join('')}</div>` : '') +
      (F.length ? `${h('Feasts', 'Festas')}<div class="hlist">${F.map(([a, n, d]) => lk(a, n, d)).join('')}</div>` : '') + '</div>';
  }
  function page(alvo) {
    const A = $('#app'), [bl, bf] = backFrom(LX('Library', 'Biblioteca'), () => { location.hash = '#/lib'; });
    const topo = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANO('ouro', 'santos')}<div class="nm">${LX('The traditions', 'As tradições')}</div><div class="rk">${LX('How the Churches and the Orders pray, and how they prayed', 'Como rezam, e como rezaram, as Igrejas e as Ordens')}</div></div>`;
    if (!T || !X.prontas()) {
      A.innerHTML = topo + `<p class="note c" id="trw">${LX('Opening…', 'Abrindo…')}</p>`; A.querySelector('[data-back]').onclick = bf;
      Promise.all([carrega(), X.junto()]).then(([x]) => { const w = $('#trw'); if (!w) return; if (x && X.prontas()) { page(alvo); X.pronta(); } else w.textContent = LX('The cards could not be opened. Try again with a connection.', 'Não foi possível abrir os cartões. Tente de novo com conexão.'); }); return;
    }
    const i = l(); if (alvo && Object.hasOwn(T.t, alvo)) AB.add(alvo); else alvo = null;
    const cartao = k => { const t = T.t[k], a = AB.has(k); return `<details class="trd" id="tr-${k}"${a ? ' open' : ''}><summary><b>${esc(t.n[i])}</b><i>${esc(t.c[i])}</i><span>${esc(t.l[i])}</span></summary>${a ? corpo(k) : ''}</details>`; };
    A.innerHTML = topo + `<p class="note trn">${LX('Fifty-three traditions, each by its own name: first the living, then the uses now rarely celebrated, and last those that belong to history. This site prays in that of the Ordinariates; the others are here to be known and loved, and they change nothing in the Office. The communion of each Church is always stated.', 'Cinquenta e três tradições, cada uma com o seu nome: primeiro as vivas, depois os usos hoje pouco celebrados e, por fim, as que pertencem à história. Este site reza na dos Ordinariatos; as outras estão aqui para serem conhecidas e amadas, e nada mudam no Ofício. A comunhão de cada Igreja vem sempre indicada.')}</p>` +
      `<div class="hlist trh">${lk('#/dev/patrimonio/0', LX('The Ordinariates: the house', 'Os Ordinariatos: a casa'), LX('The English patrimony in the Catholic Church, from which this site prays', 'O patrimônio inglês na Igreja Católica, em que este site reza'))}</div>` +
      `<nav class="dvfil lbnav" aria-label="${LX('Families', 'Famílias')}">${T.g.map(([g, p, e]) => `<button class="chip" data-sec="${g}">${esc(i ? e : p)}</button>`).join('')}</nav>` +
      T.g.map(([g, p, e, L]) => `<h2 class="label" id="tg-${g}" tabindex="-1">${esc(i ? e : p)}</h2><div class="trs">${L.map(cartao).join('')}</div>`).join('') +
      `<p class="note c">${LX('Written from the books and sites of each tradition, and still open to correction.', 'Textos escritos a partir dos livros e sites de cada tradição, ainda abertos a correção.')}</p>`;
    A.querySelector('[data-back]').onclick = bf;
    A.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { const h = $('#tg-' + b.dataset.sec); h.scrollIntoView({ behavior: X.RM() ? 'auto' : 'smooth', block: 'start' }); h.focus({ preventScroll: true }); });
    A.querySelectorAll('.trd').forEach(d => {
      const k = d.id.slice(3); d.querySelector('summary').onclick = () => { if (!d.open && !d.querySelector('.trc')) d.insertAdjacentHTML('beforeend', corpo(k)); };
      d.ontoggle = () => AB[d.open ? 'add' : 'delete'](k);
    });
    if (alvo) setTimeout(() => { const e = $('#tr-' + alvo); if (e) e.scrollIntoView({ block: 'start' }); }, 60);
  }
  return { page, carrega, dados: () => T };
};
