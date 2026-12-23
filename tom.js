// The tone of the week of the Churches of the Byzantine rite, with its troparion and kontakion. Base: the Byzantine supplement. Never inside the Office.
// window.DWTom(X) gives {tom, festas, linha, hora, bloco}. The reckoning needs only E (dates), so it loads in Node too. Texts: data/tons.json (tools/tom_build.py). Nothing is kept here.
(typeof window !== 'undefined' ? window : globalThis).DWTom = X => {
  'use strict';
  const { E, LX, esc, SV } = X, HREF = '#/dev/oriente/12';

  // ---------- the reckoning ----------
  // Tone 1 on Thomas Sunday, then one tone each week, from one to eight and again, until the Friday before Lazarus Saturday; from Lazarus Saturday to Holy Saturday there is none.
  // In Bright Week a tone each day, the seventh left out. In the week of Pentecost the tone would be the seventh, but its hymns are those of the feast.
  // The Pascha is the Gregorian, as in the site and in the Eastern Catholic calendars compared (sources/east/tons-tabelas.json); pascha(y) is there for the proof with the Julian.
  const BRILHO = [1, 2, 3, 4, 5, 6, 8];
  function tom(d, pascha = E.easter) {
    const y = d.getUTCFullYear(); let n = Math.round((d - pascha(y)) / 864e5);
    if (n >= -8 && n < 0) return { n: 0, k: 'santa', dia: n };
    if (n < 0) n = Math.round((d - pascha(y - 1)) / 864e5);
    if (n < 7) return { n: BRILHO[n], k: 'brilho', dia: n };
    if (n === 49) return { n: 0, k: 'pentecostes', dia: n };
    return { n: (Math.floor(n / 7) - 1) % 8 + 1, k: n > 49 && n < 56 ? 'pentecostes' : '', dia: n };
  }
  // the great feasts on their Byzantine days: the fixed ones on their date, the Ascension on the fortieth day, whatever the Latin calendar does with them
  const FIXA = { '09-08': 'natividade', '09-14': 'cruz', '11-21': 'entrada', '12-25': 'natal', '01-06': 'teofania', '02-02': 'encontro', '03-25': 'anunciacao', '08-06': 'transfiguracao', '08-15': 'dormicao' };
  const MOVEL = { '-8': 'lazaro', '-7': 'ramos', 7: 'tome', 39: 'ascensao', 49: 'pentecostes' };
  const ORDEM = ['natividade', 'cruz', 'entrada', 'natal', 'teofania', 'encontro', 'anunciacao', 'lazaro', 'ramos', 'pascoa', 'tome', 'ascensao', 'pentecostes', 'transfiguracao', 'dormicao'];
  function festas(d) {
    const t = tom(d), f = FIXA[E.iso(d).slice(5)];
    return [t.k === 'brilho' ? 'pascoa' : MOVEL[t.dia], f].filter(Boolean);
  }

  // ---------- the words ----------
  // the Greek names the last four from the first four
  const NOME = n => ({ 5: LX('plagal of the first', 'plagal do primeiro'), 6: LX('plagal of the second', 'plagal do segundo'), 7: LX('the grave tone', 'tom grave'), 8: LX('plagal of the fourth', 'plagal do quarto') })[n];
  const titulo = n => `${LX('Tone', 'Tom')} ${n}${n > 4 ? `, ${NOME(n)}` : ''}`;
  const BIZ = () => LX('Churches of the Byzantine rite', 'Igrejas de rito bizantino'), NF = { ramos: ['Palm Sunday', 'Domingo de Ramos'], pascoa: ['Pascha', 'Páscoa'], tome: ['Thomas Sunday', 'Domingo de Tomé'], pentecostes: ['Pentecost', 'Pentecostes'] };
  const doDia = d => { const t = tom(d), f = NF[festas(d)[0]]; return f ? LX(...f) : LX(`Tone ${t.n} of the week`, `tom ${t.n} da semana`); };

  // Today, on Sundays only: one quiet line under the devotions of the day
  function linha(d) {
    if (d.getUTCDay() !== 0) return '';
    return `<p class="tomln"><a href="${HREF}"><span>${BIZ()}: ${esc(doDia(d))}</span>${SV.arrow}</a></p>`;
  }
  // beside Mattins, on Sundays and on the great feasts: [address, words]
  function hora(hk, d) {
    if (hk !== 'morning' || d.getUTCDay() !== 0 && !festas(d).length) return null;
    return [HREF, `${BIZ()}: ${LX('troparion and kontakion of the day', 'tropário e contácio do dia')}`];
  }

  // ---------- the page: part 12 of the devotion 'oriente', in the place of the block TOM ----------
  let T = null;
  const TIPO = k => ({ t: LX('Troparion', 'Tropário'), k: LX('Kontakion', 'Contácio') })[k];
  const par = x => `<p>${esc(LX(x[1], x[0]))}</p>`, h3 = s => `<h3 class="tomh">${s}</h3>`, h2 = s => `<h2 class="sec">${esc(s)}</h2>`;
  const tres = n => [['t', LX('Troparion of the Resurrection', 'Tropário da Ressurreição')], ['m', LX('To the Mother of God', 'À Mãe de Deus')], ['k', LX('Kontakion of the Resurrection', 'Contácio da Ressurreição')]].map(([k, l]) => h3(l) + par(T.t[n][k]) + (k === 't' && +n === 1 ? `<p class="note">${LX('In the Greek, “sealed by the Jews” (ὑπὸ τῶν Ἰουδαίων): the chief priests and the Pharisees, who had the tomb sealed (Matthew 27:62–66).', 'No grego, “selada pelos judeus” (ὑπὸ τῶν Ἰουδαίων): os sumos sacerdotes e os fariseus, que mandaram selar o sepulcro (Mt 27,62-66).')}</p>` : '')).join('');
  const festa = f => T.f[f].h.map(([k, n, x]) => h3(`${TIPO(k)} · ${LX('tone', 'tom')} ${n}`) + par(x)).join('');
  const nomeF = f => LX(T.f[f].n[1], T.f[f].n[0]);
  const dobra = (ti, corpo) => `<details class="tomd"><summary>${esc(ti)}</summary><div>${corpo}</div></details>`;
  const nota = t => t.k === 'santa' ? (t.dia === -8 ? LX('From today to Holy Saturday the eight tones are not sung.', 'De hoje ao Sábado Santo, não se cantam os oito tons.') : LX('In Holy Week the eight tones are not sung. They begin again at Pascha.', 'Na Semana Santa, não se cantam os oito tons. Recomeçam na Páscoa.'))
    : t.k === 'brilho' ? LX('In this week each day has its tone, from the first to the eighth, without the seventh.', 'Nesta semana, cada dia tem o seu tom, do primeiro ao oitavo, sem o sétimo.')
      : t.k === 'pentecostes' && t.n ? LX('It would be the week of tone 7, but the hymns of this week are those of Pentecost.', 'Seria a semana do tom 7, mas os hinos desta semana são os de Pentecostes.') : '';
  function corpo(d) {
    const t = tom(d), F = festas(d), pent = t.k === 'pentecostes', N = nota(t);
    const dia = d.toLocaleDateString(LX('en-US', 'pt-BR'), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    let o = `<p class="ref c">${esc(dia.charAt(0).toUpperCase() + dia.slice(1))}</p>` + (N ? `<p class="rub">${N}</p>` : '');
    F.concat(pent && t.n && !F.includes('pentecostes') ? ['pentecostes'] : []).forEach(f => { o += h2(nomeF(f)) + festa(f); });
    if (t.n && !pent) o += h2(titulo(t.n)) + tres(t.n);
    o += h2(LX('The eight tones', 'Os oito tons')) + [1, 2, 3, 4, 5, 6, 7, 8].map(n => dobra(titulo(n), tres(n))).join('');
    o += h2(LX('The great feasts', 'As grandes festas')) + ORDEM.map(f => dobra(nomeF(f), festa(f))).join('');
    return o + h2(LX('How the tone is reckoned', 'Como se conta o tom')) + `<p>${LX('The first tone begins on the Sunday after Pascha, Thomas Sunday. The tone changes each Sunday, from the Vespers of Saturday, and after the eighth the first returns. The count ends on the Friday before Lazarus Saturday.', 'O primeiro tom começa no domingo depois da Páscoa, o de Tomé. O tom muda a cada domingo, desde as Vésperas do sábado, e depois do oitavo volta o primeiro. A conta acaba na sexta-feira antes do Sábado de Lázaro.')}</p>` +
      `<p>${LX('The Pascha here is that of the Gregorian calendar, as many Eastern Catholic Churches keep it. Churches that follow the Julian Pascha may be in another tone today. In Lent, in Eastertide and near the feasts the books often have a kontakion of their own, which is not given here.', 'A Páscoa, aqui, é a do calendário gregoriano, como em muitas Igrejas católicas orientais. As Igrejas que seguem a Páscoa juliana podem estar hoje em outro tom. Na Quaresma, no Tempo Pascal e perto das festas, os livros têm muitas vezes um contácio próprio, que não está aqui.')}</p>`;
  }
  // drawn at once when the texts are in; otherwise the place waits for them
  function bloco(d) {
    if (T) return `<div data-tom>${corpo(d)}</div>`;
    X.doLoad('tons.json').then(x => {
      T = x || T; const z = document.querySelector('#officeText [data-tom="espera"]'); if (!z) return;
      if (!T) { z.innerHTML = `<p class="note">${LX('The hymns could not be loaded.', 'Não foi possível carregar os hinos.')}</p>`; return; }
      z.dataset.tom = ''; z.innerHTML = corpo(d); X.enhance(z); X.refresca();
    });
    return `<div data-tom="espera"><p class="note">${LX('Loading…', 'Carregando…')}</p></div>`;
  }
  return { tom, festas, linha, hora, bloco };
};
