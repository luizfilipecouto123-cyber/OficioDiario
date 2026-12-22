// Short ways between things the site already has. Called by app.js (LIG), which hands in what is needed (X), so this file repeats none of it:
// window.DWLig(X) gives {ciclo, favHoje, folha, oriente, encher}. Nothing is kept here: no key of its own in localStorage.
window.DWLig = X => {
  'use strict';
  const { E, $, esc, LX, SV, OPT, withOpt, isToday, devRow, devSet, assuntoDe, favAll, favCards, asksL, asks, openSheet, enhance, MEDLOAD, medPick, medRef } = X;
  // the day itself, not the optional memorial chosen for the Hours
  const tempo = d => withOpt(false, () => E.celebration(d)).t;

  // ---------- Today: the week of the Psalter and the year ----------
  // The book does not number the weeks: the number is ours, and "of 7" keeps it apart from the four weeks of the Liturgy of the Hours.
  // It is silent when the Psalms are not those of the course. The monthly Psalter follows the date even on a feast; the 31st repeats the 30th.
  function ciclo(d) {
    const [y, w] = withOpt(false, () => [E.litYear(d), E.psalterWeek(d)]), n = Math.min(d.getUTCDate(), 30);
    const ps = OPT.psalter === '30day' ? LX(`Psalter: day ${n} of the month`, `Saltério: dia ${n} do mês`) : w.n && !w.own ? LX(`Psalter: week ${w.n} of 7`, `Saltério: semana ${w.n} de 7`) : '';
    return `<span class="ciclo">${ps ? ps + ' · ' : ''}${LX('Year', 'Ano')} ${y.abc} | ${y.wk}</span>`;
  }

  // ---------- Today: the favourites at hand ----------
  // Not here: the days kept (they are of another date), and the Mass, the Martyrology and the Meditation of the day (their cards stand just below).
  const favServe = k => !/^(day:|#\/(missa|mart|med)$)/.test(k);
  function favHoje(d) {
    if (!isToday(d)) return '';
    // one by one: a devotion that has not come in yet holds its place in the count and takes its row when it arrives; what no longer exists counts for nothing
    const F = favAll().filter(f => favServe(f.k)).sort((a, b) => (b.at || 0) - (a.at || 0)).map(f => ({ c: favCards([f])[0], tarda: !E.D.dev && f.k.startsWith('#/dev/') })).filter(x => x.c || x.tarda);
    const L = F.slice(0, 3).filter(x => x.c).map(({ c: [h, ti, sub] }) => devRow(h, assuntoDe(h), ti, sub));
    if (!L.length) return '';
    if (F.length > 3) L.push(devRow('#/lib', 'lib', LX('All the favourites', 'Todos os favoritos'), LX('Library', 'Biblioteca')));
    return `<h2 class="label">${LX('Favourites', 'Favoritos')}</h2><div class="devs">${devSet(L, 0)}</div>`;
  }

  // ---------- the sheet of a day's sign ----------
  // which lines of "What the Church asks" explain which sign
  const REGRA = { mass: ['preceito', 'domingos'], fast: ['cinzas'], abstain: ['sextas'], penance: ['sextas'], ember: ['temporas'], rogation: ['temporas'] };
  const lnk = (href, label, at) => `<a class="lnk" style="text-decoration:none"${at || ''} href="${href}"><span>${esc(label)}</span>${SV.arrow}</a>`;
  function folha(k, d, extra) {
    const R = REGRA[k]; if (!R) return;
    const pen = /^(fast|abstain|penance)$/.test(k), t = tempo(d), sab = k === 'fast' && t.triduum && d.getUTCDay() === 6;
    // on Holy Saturday the fast is commended, not commanded: the day's own words and the prayers, never the rule of the days of obligation
    const L = sab ? [] : asksL().filter(([x]) => R.includes(x));
    openSheet(pen ? LX('Penance of the day', 'Penitência do dia') : LX('What the Church asks', 'O que a Igreja pede'), `<div class="office">` +
      E.observances(d).filter(x => x.k === k).map(x => `<p>${esc(x.t)}</p>`).join('') +
      (L.length ? `<ul class="asks">${L.map(([, a, b]) => `<li><b>${a}:</b> ${b}</li>`).join('')}</ul>` : '') + (extra || '') +
      (pen ? lnk('#/dev/viasacra', LX('The Way of the Cross', 'Via Sacra')) + lnk('#/dev/metodo/4', LX('To prepare for Confession', 'Preparar-se para a Confissão')) : '') +
      (sab ? '' : `<button class="lnk" data-tudo><span>${LX('See the whole list', 'Ver a lista inteira')}</span>${SV.arrow}</button>`) + `</div>`,
      b => {
        // a link changes the address, and the change of address shuts the sheet (app.js)
        const q = b.querySelector('[data-tudo]'); if (!q) return;
        // the same sheet with other words: it stays open, so that closing it still returns to the sign; the button is gone, and the new title takes the focus
        q.onclick = () => { const [h, r] = asks().split('</h2>'), T = $('#bsT'); T.textContent = h.replace(/<[^>]+>/g, ''); b.innerHTML = r; b.scrollTop = 0; T.tabIndex = -1; T.style.outline = 'none'; T.focus({ preventScroll: true }); };
      });
  }

  // ---------- the Christian East beside the Hour ----------
  // after "Mark as prayed" and outside the article: not a part of the Office. The Byzantine first, then the Coptic, opened at its title (data-seek)
  const TRIS = () => ['#/dev/oriente/0', LX('Churches of the Byzantine rite: the Trisagion Prayers', 'Igrejas de rito bizantino: orações do Triságio')];
  const SONO = () => ['#/dev/oriente/7', LX('Churches of the Byzantine rite: Prayers before Sleep', 'Igrejas de rito bizantino: orações antes do sono')];
  const COP6 = () => ['#/dev/oriente/10', LX('Coptic Church: Troparia of the Sixth Hour', 'Igreja copta: tropários da Hora Sexta'), LX('Troparia of the Sixth Hour', 'Tropários da Hora Sexta')];
  const COP12 = () => ['#/dev/oriente/10', LX('Coptic Church: Troparia of the Twelfth Hour', 'Igreja copta: tropários da Hora Duodécima'), LX('Troparia of the Twelfth Hour (at Bedtime)', 'Tropários da Hora Duodécima (ao deitar)')];
  const ORI = { morning: [TRIS], sext: [COP6], compline: [SONO, COP12] };
  function oriente(hk, d, form, mem) {
    const L = ORI[hk]; if (!L || form || mem || tempo(d).triduum) return '';
    return `<nav id="oriente" class="office oriente" aria-labelledby="orienteT"><h2 class="label" id="orienteT">${LX('From the Christian East', 'Do Oriente cristão')}</h2>` +
      L.map(f => { const [h, l, s] = f(); return lnk(h, l, ' data-volta' + (s ? ` data-seek="${esc(s)}"` : '')); }).join('') + `</nav>`;
  }

  // ---------- the fold of the private devotions ----------
  // The empty places office.js leaves ([data-liga]), filled when their file is here. Called again when the devotions come in: what is full is not touched.
  const vazio = z => z.isConnected && (!z.textContent.trim() || z.dataset.falta);
  function encher(root, d) {
    if (!root) return;
    root.querySelectorAll('[data-liga="hora"]').forEach(z => {
      if (!vazio(z)) return; const h = window.DWOffice.horasDia(z.dataset.h); if (h) { z.innerHTML = h; enhance(z); }
    });
    const M = [...root.querySelectorAll('[data-liga="med"]')].filter(vazio); if (!M.length) return;
    MEDLOAD().then(J => M.filter(vazio).forEach(z => { // asked again: the page may have changed, or another call filled it
      if (!J) { z.dataset.falta = '1'; z.innerHTML = `<p class="note">${LX('The meditations could not be loaded.', 'Não foi possível carregar as meditações.')}</p>`; return; }
      const [k, n] = medPick(d), m = J.med[k][n % J.med[k].length]; delete z.dataset.falta;
      z.innerHTML = `<h3 class="sub">${esc(LX(m.t[0], m.t[1]))}</h3><p>${esc(LX(m.en, m.pt))}</p><p class="srcp">${esc(medRef(m))}</p>`; enhance(z);
    }));
  }
  return { ciclo, favHoje, folha, oriente, encher };
};
