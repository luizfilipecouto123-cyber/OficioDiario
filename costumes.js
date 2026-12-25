// The customs of the feasts the West has forgotten: one quiet line under the feast on Today, leading to the tab "Tradições" of its page. It is not "In other traditions" (riqLine), and says so.
//   window.DWCostumes(X): carrega() data/costumes.json, by tools/costumes_build.py · chave(d) the page of the day's customs, or null · linha(d) the line · html(k) the tab, drawn by riqHTML of app.js.
window.DWCostumes = X => {
  'use strict';
  const { E, LX, FX, esc, SV } = X; let C = null;
  const carrega = () => X.doLoad('costumes.json').then(x => { if (x) C = x; return C; });
  const FIXAS = { '02-02': 'apresentacao-do-senhor', '05-03': 'invencao-da-santa-cruz', '09-29': 'miguel-gabriel-e-rafael-arcanjos', '11-11': 'martinho-de-tours', '08-15': 'assuncao-de-nossa-senhora', '12-27': 'joao-apostolo-e-evangelista' };
  const SINAL = { 'apresentacao-do-senhor': 'chama', 'invencao-da-santa-cruz': 'defuntos', 'miguel-gabriel-e-rafael-arcanjos': 'anjo', 'martinho-de-tours': 'casa', rogacoes: 'ladainha', temporas: 'calendario', 'assuncao-de-nossa-senhora': 'lirio', 'joao-apostolo-e-evangelista': 'santo', 'domingo-de-pascoa': 'sol' };
  // the Greater Litany as in 1962: 25 April, or the Tuesday when that is Easter Day or Easter Monday. In both calendars of the site: the English one does not keep it, and its customs are still those of the day
  function ladainhaMaior(d) { const y = d.getUTCFullYear(), a = E.mk(y, 4, 25), n = E.diff(a, E.easter(y)); return E.iso(n === 0 || n === 1 ? E.add(E.easter(y), 2) : a) === E.iso(d); }
  function chave(d) {
    const t = X.dia(d).t || {}, viva = t.ember ? 'temporas' : t.rogation || ladainhaMaior(d) ? 'rogacoes' : null, k = E.diff(d, E.easter(d.getUTCFullYear())) === 0 ? 'domingo-de-pascoa' : E.md(d) === '05-03' ? viva || FIXAS['05-03'] : FIXAS[E.md(d)] || viva;   // the old feast of the Cross gives way to a Rogation Day (2027)
    return k && C && C[k] ? k : null;
  }
  function linha(d) {
    const k = chave(d); if (!k) return ''; const x = C[k];
    return `<a class="riq cost" href="#/sobre/${k}/r"><span class="ic">${X.icon(SINAL[k], 28)}</span><span><small>${x.ref ? LX('Kept on this date until 1960', 'Festa desta data até 1960') : LX('Customs of this day', 'Costumes deste dia')}</small><b>${esc(FX(x.n))}</b></span>${SV.arrow}</a>`;
  }
  const tem = k => !!(C && C[k]);
  return { carrega, chave, linha, tem, nome: k => FX(C[k].n), html: k => tem(k) ? X.riqHTML(k, C[k]) : '' };
};
