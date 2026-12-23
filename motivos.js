// "How this day was determined": the words for what DWEngine.motivos tells. The Portuguese sentences are built on "a festa de…", "a memória de…",
// so that a title in the plural (São Pedro e São Paulo) or without an article never breaks the agreement; no number of precedence is shown.
(typeof window !== 'undefined' ? window : globalThis).DWMotivos = X => {
  const { E, esc, LX, isPT, PDAY, rankLine, openSheet } = X;
  const cap = s => s.replace(/^./, x => x.toUpperCase()), nu = s => s.replace(/ \([^)]*\)$/, '');
  const data = md => PDAY(md).replace(/^1 de/, '1.º de');
  // Portuguese: the contraction of "de" with the article a title asks for; a saint's name asks for none
  const FEM = /^(Anunciação|Apresentação|Assunção|Ascensão|Bem-aventurada|Cátedra|Conversão|Dedicação|Epifania|Exaltação|Imaculada|Natividade|Paixão|Realeza|Sagrada|Transfiguração|Visitação)/, MASC = /^(Batismo|Bem-aventurado |Dia|Imaculado|Sacratíssimo|Santíssimo|Domingo)/, PL = /^(Bem-aventurados|Mártires|Primeiros|Santos|Sete)/;
  const de = s => (PL.test(s) ? 'dos ' : FEM.test(s) ? 'da ' : MASC.test(s) ? 'do ' : 'de ') + s;
  // English: the titles that ask for "the" and have none in the calendar
  const the = s => /^The /.test(s) ? 't' + s.slice(1) : /^(Annunciation|Presentation|Holy|Most Holy|First|Seven|English|Immaculate|Queenship)/.test(s) ? 'the ' + s : s;
  // a celebration inside a sentence: [words before the title, title]; the title goes in bold
  function partes(x) {
    let s = nu(x.t); const k = x.rank;
    if (isPT()) {
      if (x.tempo && (!/^(Solemnity|Feast)$/.test(k) || /^(Dia|Domingo) d/.test(s))) return [/^(\S+-feira|Septua|Sexag|Quinquag|Véspera)/.test(s) ? 'a ' : /^\d/.test(s) ? 'o dia ' : 'o ', s];
      if (/^(Solenidade|Comemoração)/.test(s)) return ['a ', s];
      const p = { Solemnity: 'a Solenidade ', Feast: 'a festa ', Memorial: 'a memória ', 'Optional Memorial': 'a memória ' }[k]; if (!p) return ['o ', s];
      const w = de(s); return [p + w.slice(0, w.length - s.length), s];
    }
    if (x.tempo && (!/^(Solemnity|Feast)$/.test(k) || /(Day|Sunday)$|^The Day /.test(s))) return /^The /.test(s) ? ['the ', s.slice(4)] : ['', s];
    if (/^Solemnity/.test(s)) return ['the ', s];
    if (k === 'Commemoration') return ['the ', s];
    if (/Day$|^Day of/.test(s)) return [/^Day of/.test(s) ? 'the ' : '', s];
    const p = { Solemnity: 'the Solemnity of ', Feast: 'the feast of ', Memorial: 'the memorial of ', 'Optional Memorial': 'the memorial of ' }[k] || 'the ', w = the(s);
    return w === s ? [p, s] : [p + 'the ', w.slice(4)];
  }
  // where: 0 begins the sentence; 1 stands in the middle, and a title with commas is closed by one; 2 ends the clause
  const q = (x, where) => { const [a, s] = partes(x); return (where ? a + '<b>' + esc(s) + '</b>' : a ? cap(a) + '<b>' + esc(s) + '</b>' : '<b>' + esc(cap(s)) + '</b>') + (where < 2 && s.includes(',') ? ',' : ''); };
  const A = (v, w) => q(v.a, w), B = (v, w) => q(v.b, w), C = (v, w) => q(v.c, w);
  const F = {
    so: () => LX('Nothing else fell on this day: the day of the season is kept.', 'Nada mais caía neste dia: guarda-se o dia do tempo.'),
    soA: v => LX(`Nothing else fell on this day: it is kept as ${A(v, 2)}.`, `Nada mais caía neste dia: guarda-se ${A(v, 2)}.`),
    guarda: v => LX(`The day is kept as ${A(v, 2)}.`, `Guarda-se ${A(v, 2)}.`),
    tempoDia: () => LX('The day of the season is kept.', 'Guarda-se o dia do tempo.'),
    soFac: v => v.varias ? LX('Only optional memorials fell on this day: the day of the season is kept.', 'Só caíam memórias facultativas neste dia: guarda-se o dia do tempo.') : LX('Only an optional memorial fell on this day: the day of the season is kept.', 'Só caía uma memória facultativa neste dia: guarda-se o dia do tempo.'),
    grau: v => LX(`${A(v, 0)} prevails over ${B(v, 2)}, being of higher rank`, `${A(v, 0)} prevalece sobre ${B(v, 2)}, por ter grau mais alto`) + (v.omite ? F.outra() : '.'),
    grauSenhor: v => LX(`${A(v, 0)} prevails over ${B(v, 2)}, being a feast of the Lord`, `${A(v, 0)} prevalece sobre ${B(v, 2)}, por ser festa do Senhor`) + F.outra(),
    outra: () => LX('; the other is omitted this year.', '; a outra omite-se neste ano.'),
    grauCom: v => LX(`${A(v, 0)} prevails, being of higher rank.`, `${A(v, 0)} prevalece, por ter grau mais alto.`) + ' ' + F.com(v),
    lugar: v => LX(`${A(v, 0)} takes the place of this Sunday.`, `${A(v, 0)} toma o lugar deste domingo.`),
    senhor: () => LX('It is a feast of the Lord, and so takes the place of this Sunday.', 'É festa do Senhor, e por isso toma o lugar deste domingo.'),
    domingo: v => LX('The Sunday prevails.', 'O domingo prevalece.') + ' ' + F.omite(v),
    domingoSo: () => LX('The Sunday prevails over the memorials and the feasts of the saints.', 'O domingo prevalece sobre as memórias e as festas dos santos.'),
    alto: v => LX('This day prevails over all other celebrations.', 'Este dia prevalece sobre todas as outras celebrações.') + ' ' + F.omite(v),
    altoSo: () => LX('This day prevails over all other celebrations.', 'Este dia prevalece sobre todas as outras celebrações.'),
    tempo: v => LX('In this season the weekday prevails over memorials.', 'Neste tempo o dia da semana prevalece sobre as memórias.') + ' ' + F[v.pode ? 'podeCom' : 'com'](v),
    tempoSo: () => LX('In this season the weekday prevails over memorials.', 'Neste tempo o dia da semana prevalece sobre as memórias.'),
    temporas: () => LX('It is an Ember Day, with its own Collect and its own place in the calendar.', 'É dia de Têmporas, que tem Coleta própria e lugar próprio no calendário.'),
    temporasCom: v => LX('It is an Ember Day, which comes before the memorials.', 'É dia de Têmporas, que passa à frente das memórias.') + ' ' + F[v.pode ? 'podeCom' : 'com'](v),
    temporasMem: v => LX(`${A(v, 0)} is kept on this Ember Day of Advent, and the Ember Day is commemorated.`, `${A(v, 0)} guarda-se neste dia de Têmporas do Advento, e as Têmporas ficam como comemoração.`),
    rogacoes: () => LX('It is a Rogation Day, with its own place in the calendar.', 'É dia de Rogações, que tem lugar próprio no calendário.'),
    rogacoesCom: v => LX('It is a Rogation Day, which comes before the memorials.', 'É dia de Rogações, que passa à frente das memórias.') + ' ' + F.com(v),
    transf: v => LX(`${A(v, 0)} has ${data(v.data)} as its own date, but this year ${C(v, 1)} prevails on that day; and so it is kept today.`, `${A(v, 0)} tem data própria em ${data(v.data)}, mas nesse dia prevalece, neste ano, ${C(v, 2)}; por isso guarda-se hoje.`),
    cnbb: v => `${A(v, 0)} tem data própria em ${data(v.data)}; no Brasil celebra-se no domingo, conforme a CNBB.`,
    imaculada: () => 'No Brasil, a Solenidade da <b>Imaculada Conceição</b> guarda-se sempre em 8 de dezembro, mesmo em domingo do Advento.',
    // how the date is found
    cnbbT: v => `No Brasil, ${A(v, 1)} celebra-se no domingo, conforme a CNBB.`,
    movel: v => LX(`The date of this day depends on Easter, which this year is ${data(v.pascoa)}.`, `A data deste dia depende da Páscoa, que neste ano é ${data(v.pascoa)}.`),
    pascoa: () => LX('Easter is kept on the Sunday after the first full moon, as the Church reckons it, on or after March 21.', 'A Páscoa guarda-se no domingo depois da primeira lua cheia, pelo cômputo da Igreja, a partir de 21 de março.'),
    corpusDom: () => LX('Here it is kept on the Sunday after Trinity Sunday.', 'Aqui guarda-se no domingo depois da Santíssima Trindade.'),
    epifaniaDom: () => LX('Here the Epiphany is kept on the Sunday between January 2 and 8.', 'Aqui a Epifania guarda-se no domingo entre 2 e 8 de janeiro.'),
    batismo: () => LX('The Baptism of the Lord is kept on the Sunday after January 6.', 'O Batismo do Senhor guarda-se no domingo depois de 6 de janeiro.'),
    batismo2: () => LX('When the Epiphany is kept on Sunday, January 7 or 8, the Baptism of the Lord is kept on the Monday after it.', 'Quando a Epifania se guarda no domingo 7 ou 8 de janeiro, o Batismo do Senhor guarda-se na segunda-feira seguinte.'),
    familia: () => LX('The Holy Family is kept on the Sunday within the Octave of Christmas, or on December 30 when there is none.', 'A Sagrada Família guarda-se no domingo dentro da oitava do Natal, ou em 30 de dezembro quando nela não cai domingo.'),
    rei: () => LX('Christ the King is kept on the last Sunday before Advent.', 'Cristo Rei guarda-se no último domingo antes do Advento.'),
    santosSab: () => 'No Brasil, quando 2 de novembro é domingo, Todos os Santos guarda-se no sábado, dia 1.º, conforme a CNBB.',
    dupla: v => LX(`When these two memorials meet, either may be chosen that year. This page gives that of Our Lady; under Mattins and Evensong, “Of the memorial” opens the Office with ${B(v, 1)}.`, `Quando estas duas memórias se encontram, pode escolher-se uma delas naquele ano. Aqui se dá a de Nossa Senhora; em Matinas e Vésperas, “Da memória” abre o Ofício com ${B(v, 1)}. `.trim()),
    // the others
    com: v => LX(`${B(v, 0)} is commemorated.`, `${B(v, 0)} fica como comemoração.`),
    podeCom: v => LX(`${B(v, 0)} may be commemorated.`, `${B(v, 0)} pode ficar como comemoração.`),
    omite: v => LX(`${B(v, 0)} is omitted this year.`, `${B(v, 0)} omite-se neste ano.`),
    foi: v => LX(`${A(v, 0)} falls on this date, but this year is kept on ${data(v.data)}.`, `${A(v, 0)} cai nesta data, mas neste ano guarda-se em ${data(v.data)}.`),
    foiCnbb: v => `${A(v, 0)} cai nesta data; no Brasil celebra-se no domingo, conforme a CNBB: neste ano, em ${data(v.data)}.`,
    foiDom: v => LX(`${A(v, 0)} falls on this date; here it is kept on the Sunday: this year, on ${data(v.data)}.`, `${A(v, 0)} cai nesta data; aqui celebra-se no domingo: neste ano, em ${data(v.data)}.`),
    fac: v => LX(`${B(v, 0)} is optional: it may be kept or not.`, `${B(v, 0)} é facultativa: pode rezar-se ou não.`),
    facCom: v => LX(`${B(v, 0)} is optional: it may be commemorated or not.`, `${B(v, 0)} é facultativa: pode comemorar-se ou não.`),
    facNao: v => LX(`${B(v, 0)} is optional, and is not kept on this day: ${A(v, 1)} prevails.`, `${B(v, 0)} é facultativa e não se guarda neste dia: prevalece ${A(v, 2)}.`),
    facUma: () => LX('Of several optional memorials only one is chosen.', 'Entre várias memórias facultativas escolhe-se uma só.')
  };
  const frase = v => F[v.k] ? F[v.k](v).replace(/,,/g, ',').replace(/,\./g, '.') : '';
  function fonte(L) {
    const n = [...new Set(L.flatMap(v => Array.isArray(v.n) ? v.n : []))].sort((a, b) => a - b), o = [];
    if (n.length) o.push(LX('Universal Norms on the Liturgical Year and the Calendar, ' + (n.length > 1 ? 'nos. ' : 'no. '), 'Normas Universais do Ano Litúrgico e do Calendário, n. ') + n.join(', ').replace(/, (\d+)$/, LX(' and $1', ' e $1')));
    if (L.some(v => v.n === 'ord')) o.push(LX('The calendar of the Ordinariate', 'Calendário do Ordinariato'));
    if (L.some(v => v.n === '62')) o.push(LX('The Ember Days of 1962', 'Têmporas de 1962'));
    if (L.some(v => v.n === 'cc')) o.push(LX('Congregation for Divine Worship, notification of December 8, 1998', 'Congregação para o Culto Divino, notificação de 8 de dezembro de 1998'));
    if (L.some(v => v.n === 'mrb')) o.push('Missal Romano (Brasil); CNBB');
    return o.length ? o.join('. ') + '.' : '';
  }
  // the three parts, in the language of the page: what fell (name, rank), the sentences of what prevailed with their source, those of the rest
  function ler(d) {
    const m = E.motivos(d), v = [m.venceu].concat(m.mais || []).filter(x => x && F[x.k]);
    return { caiam: m.caiam.map(x => [cap(x.t), x.dom && x.rank === 'Sunday' ? '' : rankLine({ rank: x.rank, t: { sunday: x.dom } }) || '']), venceu: v.map(frase), fonte: fonte(v), resto: m.resto.filter(x => F[x.k]).map(frase), fonteResto: fonte(m.resto) };
  }
  function folha(d) {
    const r = ler(d), h = t => `<h3 class="bslbl">${esc(t)}</h3>`, p = L => L.map(x => `<p>${x}</p>`).join(''), s = x => x ? `<p class="escn">${esc(x)}</p>` : '';
    openSheet(LX('How this day was determined', 'Como este dia foi definido'), `<div class="office motiv"><p class="escn">${esc(cap(d.toLocaleDateString(isPT() ? 'pt-BR' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })))}</p>` +
      h(LX('What fell on this day', 'O que caía neste dia')) + `<ul>${r.caiam.map(([n, g]) => `<li>${esc(n)}${g ? `&nbsp;· <small>${esc(g)}</small>` : ''}</li>`).join('')}</ul>` +
      (r.venceu.length ? h(LX('What prevailed', 'O que prevaleceu')) + p(r.venceu) + s(r.fonte) : '') +
      (r.resto.length ? h(LX('The rest', 'O resto')) + p(r.resto) + s(r.fonteResto) : '') + '</div>');
  }
  return { folha, ler };
};
