// The month as a list: one line for each day, with the colour, the name and the signs of the grid, read from the same functions.
// calendar() (app.js) draws the panel of the day after the <li> of the chosen line on a phone, and beside the list on a wide screen.
window.DWCalLista = X => {
  const { E, esc, LX, withOpt, NM, t, today, optMem, colourOf, rankLine, obsIcons, dayPrayed, logAll, UI, LOC } = X;
  const F = (d, o) => d.toLocaleDateString(LOC(), { timeZone: 'UTC', ...o });
  function linha(d, sel, td, PL) {
    const c = withOpt(false, () => E.celebration(d)), om = optMem(d), k = E.iso(d), col = colourOf(c), nm = NM(c), dom = !d.getUTCDay(), pr = dayPrayed(PL[k]);
    // a feria and a common Sunday are told by the name and the day of the week: the rank would only repeat them; so too a rank that is already the name
    const r = /^(Feria|Sunday)$/.test(c.rank) ? '' : rankLine(c), rk = r && r.toLowerCase() !== nm.toLowerCase() ? r : '';
    const cls = ['cl-d', k === sel && 'sel', k === td && 'today', dom && 'dom', c.prec <= 7 && 'fe', c.prec <= 5 && (!c.t.sunday || c.rank === 'Solemnity') && 'sol', c.rank === 'Feria' && !c.sanct && 'fr'].filter(Boolean).join(' ');
    return `<li><button class="${cls}" data-day="${k}" data-c="${col}" title="${esc(nm)}" aria-controls="calday" aria-expanded="${k === sel}"${k === td ? ' aria-current="date"' : ''}><span class="cb k-${col}"></span>` +
      `<span class="sr">${esc(F(d, { weekday: 'long', day: 'numeric', month: 'long' }))}: </span><span class="cl-n" aria-hidden="true"><b>${d.getUTCDate()}</b><small>${esc(F(d, { weekday: 'short' }).replace('.', ''))}</small></span>` +
      `<span class="cl-t"><span class="cl-nm${nm.length > 52 ? ' lg' : ''}">${esc(nm)}</span>${rk ? `<span class="sr">, </span><small class="cl-rk">${esc(rk)}</small>` : ''}${om ? `<span class="sr">. </span><span class="cl-ou">${LX('Or: ', 'Ou: ')}${esc(NM(om))}</span>` : ''}</span>` +
      `<span class="ic">${obsIcons(d, 15)}</span>${pr ? `<span class="pr"><span class="sr">${LX('Day with prayer', 'Dia com oração')}</span></span>` : ''}</button></li>`;
  }
  // the arrows walk the lines, Home and End go to the ends of the month; Enter and Space are the button's own
  document.addEventListener('keydown', e => {
    const b = e.target.closest && e.target.closest('.cl-d'); if (!b || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const L = [...b.closest('.cl').querySelectorAll('.cl-d')], i = L.indexOf(b), n = { ArrowDown: L[i + 1], ArrowUp: L[i - 1], Home: L[0], End: L[L.length - 1] };
    if (!(e.key in n)) return; e.preventDefault(); if (n[e.key]) n[e.key].focus();
  });
  return {
    lista(ym, sel) {
      const [Y, M] = ym.split('-').map(Number), PL = UI.dots === false ? {} : logAll(), s = E.iso(sel), td = E.iso(today()); let o = '';
      for (let d = E.mk(Y, M, 1); d.getUTCMonth() === M - 1; d = E.add(d, 1)) o += linha(d, s, td, PL);
      return `<ol class="cl" role="list" aria-label="${esc(F(E.mk(Y, M, 1), { month: 'long', year: 'numeric' }))}">${o}</ol>`;
    }
  };
};
