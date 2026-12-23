// "After praying": one end for every prayer (an Hour, a devotion, a novena, the beads, the meditation, the Mass, the Bible). Three lines at most:
//   1. mark it as prayed; once marked, when, and Undo      2. Note (it takes the reference with it) and My intentions      3. one thing that follows, never more
// No count, no reproach, no reminder: what follows is an offer, and leaving is always free. Nothing is kept here: no key of its own in localStorage.
//
// HOW TO USE IT. app.js calls window.DWDepois(X) once; from then on any module may call
//   DWDepois.html(ctx)      the place of the panel, as HTML: put it where the prayer ends, one for each page
//   DWDepois.liga(ctx)      fills it and binds it; call it once the HTML is in the page, and again whenever something it says has changed
//   DWDepois.concluir(ctx)  marks as prayed, as the button does (with what was said inside the Hour), and draws the panel again if there is one
//   DWDepois.segue(ctx)     what follows, or null: {t: title, s: small line above it, vai: function that opens it}
// ctx may be left out: the page open says it all (logTargets in app.js; the beads, their alvo()). What is given takes the place of what the page says:
//   {id: 'donebar'             the id of the box, when a page has a second one
//    di: '2026-12-23', T: [['dev', 'novenas/3']], refs: all => ['Lk 1:57-66'], name: 'Novena'      where it is kept in the log, and how it is called
//    nota: 'Lc 1,57-66'        what the note brings; '' for a blank one
//    segue: {t, s, vai} | null    what follows; null for nothing}
// While a group prays together (grupo.js) nothing follows unless DWGrupo's object offers segue(), in the same shape.
// The buttons keep their marks for those who listen to them: [data-pray], [data-unpray], [data-anotar], [data-intencoes], [data-adiante].
window.DWDepois = X => {
  'use strict';
  const { $, esc, LX, SV, E, today, fmtS, hhmm, toast, logHas, refHas, INT } = X;
  const box = ctx => document.getElementById(ctx && ctx.id || 'donebar');
  const alvo = ctx => { const g = X.alvo(); return ctx && (ctx.T || ctx.di) ? { ...(g || {}), ...ctx } : g && ctx ? { ...g, ...ctx } : g; };
  const segue = ctx => ctx && 'segue' in ctx ? ctx.segue : X.segue(alvo(ctx));
  const html = ctx => `<section class="donebar depois" id="${esc(ctx && ctx.id || 'donebar')}" aria-label="${esc(LX('After praying', 'Depois de rezar'))}"></section>`;
  // how it stands in the log: prayed (ja), or prayed with something of the same page still to mark (falta: its name)
  function estado(g) {
    const RF = g.refs ? g.refs(true) : [], has = RF.length ? [refHas(g.di, RF)] : g.T.map(([c, s]) => logHas(g.di, c, s));
    return { ja: has.length > 0 && has.every(Boolean), ts: Math.max(0, ...has.map(x => +x || 0)), falta: X.falta(g) };
  }
  function concluir(ctx) { const g = alvo(ctx); if (!g) return false; X.marcar(g); if (box(ctx)) liga(ctx); toast(`${X.nomeTodo(g)}: ${LX('marked as prayed', 'registrado')}`); return true; }
  function liga(ctx) {
    const b = box(ctx), g = alvo(ctx); if (!b || !g) return;
    const { ja, ts, falta } = estado(g), done = ja && !falta, sg = segue(ctx), dia = [done && X.serie(g), g.di !== E.iso(today()) && fmtS(E.parse(g.di)), !(done && X.serie(g)) && ts && hhmm(ts)].filter(Boolean);
    b.classList.toggle('done', done);
    b.innerHTML = (done ? `<div class="dp1"><span class="dn">${SV.check} ${[LX('Prayed', 'Rezado'), ...dia.map(esc)].join(' · ')}</span><button class="btn sm ghost" data-unpray>${LX('Undo', 'Desfazer')}</button></div>`
      : `<div class="dp1"><button class="btn donebtn" data-pray>${SV.check} ${ja && falta ? LX('Mark too: ', 'Concluir também: ') + esc(falta) : LX('Mark as prayed', 'Concluir')}</button>${X.primeira() ? `<span class="dh">${LX('Kept on this device, in the prayer log.', 'Fica guardado neste aparelho, no registro de orações.')}</span>` : ''}</div>`) +
      `<div class="dp2"><button class="btn sm ghost" data-anotar>${SV.pen} ${LX('Note', 'Anotar')}</button><button class="btn sm ghost" data-intencoes>${SV.flame.replace(/20/g, '16')} ${LX('My intentions', 'Minhas intenções')}</button></div>` +
      (sg ? `<button class="dp3" data-adiante><span>${sg.s ? `<small>${esc(sg.s)}</small>` : ''}<b>${esc(sg.t)}</b></span>${SV.arrow}</button>` : '');
    const q = (s, f) => { const x = b.querySelector(s); if (x) x.onclick = f; }, foco = s => { const x = b.querySelector(s); if (x) x.focus({ preventScroll: true }); };
    q('[data-pray]', () => { concluir(ctx); foco('[data-unpray]'); });
    q('[data-unpray]', () => { X.desmarcar(g); liga(ctx); foco('[data-pray]'); });
    q('[data-anotar]', () => X.anotar(g, ctx && 'nota' in ctx ? ctx.nota : X.nota(g)));
    q('[data-intencoes]', () => INT.folha(X.chave()));
    if (sg) q('[data-adiante]', sg.vai);
    X.depois(b, done);
  }
  return Object.assign(window.DWDepois, { html, liga, concluir, segue });
};
