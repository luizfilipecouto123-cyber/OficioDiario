// "Pray in this season", "Pray with this saint", "Pray on this day": the ways from a page of explanation to the prayers the site already has.
// window.DWRezar(X) gives {tempo(slug), santo(slug, d), encher(root), daFesta(slug, feast)}. No text of its own but the labels, and nothing kept.
window.DWRezar = X => {
  'use strict';
  const { E, esc, LX, SV, DX, today, hymnList, novenasOn, serState, tookNow } = X;

  // 'devotion/part|English title': the title is checked against devotions.json here and by qa/data.py, so a part that moved is never opened by mistake.
  // Order of esteem: the book and the patrimony of the Ordinariate, the traditional devotions, the East (by the name of its Church).
  // h: the hymns, by the season under which the book prints them and by its own words on when each is sung. '@': not a devotion (OUTRO)
  const TEMPO = {
    advento: { h: ['ADVENT'], d: ['advent/0|Rorate, caeli', 'advent/1|The Advent Wreath', 'advent/3|The O Antiphons', 'novenas/0|St. Andrew Christmas Novena', 'tradicoes/5|The Ember Days', '@med/advent'] },
    'tempo-do-natal': { h: ['CHRISTMASTIDE', /Christmas/], d: ['rosario/0|The Joyful Mysteries', 'ladainhas/3|The Litany of the Holy Name of Jesus', '@med/christmas'] },
    'tempo-da-epifania': { h: ['CHRISTMASTIDE', /Epiphany/], d: ['tradicoes/1|The Epiphany: chalk and the blessing of homes', 'tradicoes/2|Candlemas (2 February)', 'ladainhas/3|The Litany of the Holy Name of Jesus', '@med/epiphany'] },
    'pre-quaresma': { h: ['CHRISTMASTIDE', /Pre-Lent|Septuagesima/], d: ['lent/3|The Seven Penitential Psalms', 'metodo/4|Confession', '@med/prelent'] },
    quaresma: { h: ['LENT'], d: ['lent/0|Lenten Prayers', 'lent/3|The Seven Penitential Psalms', 'viasacra|The Way of the Cross', '@med/lent', 'oriente/2|The Prayer of Saint Ephrem'] },
    'tempo-da-paixao': { h: ['PASSIONTIDE'], d: ['lent/1|The Seven Sorrows of Mary', 'viasacra|The Way of the Cross', 'brigida|The Fifteen Prayers of Saint Bridget', '@med/passion'] },
    'semana-santa': { h: ['PASSIONTIDE', /Palm Sunday/], d: ['tenebrae-wed|Tenebrae on Wednesday of Holy Week', 'lent/2|Walsingham Chaplet of the Five Wounds', 'viasacra|The Way of the Cross', '@med/passion'] },
    'triduo-pascal': { d: ['tenebrae/1|Maundy Thursday: Mattins', 'tenebrae/3|Good Friday: Mattins', 'tenebrae/5|Holy Saturday: Mattins', 'tres-horas|The Three Hours of the Agony', 'viasacra|The Way of the Cross', '@med/passion'] }, // no hymn: the book gives none to these three days
    'tempo-pascal': { h: ['EASTERTIDE', /^(?!.*(Ascension Day|Whitsun))/], d: ['@regina', 'easter-evening|Evening Prayer & Procession on Easter Day', 'rosario/2|The Glorious Mysteries', '@med/easter'] },
    'tempo-da-ascensao': { h: ['EASTERTIDE', /Ascension Day/], d: ['novenas/8|Novena to the Holy Spirit', 'oracoes/5|To the Holy Ghost', '@med/ascension'] },
    'pentecostes-oitava': { h: ['EASTERTIDE', /Whitsun/], d: ['ember|An Embertide Office', 'oracoes/5|To the Holy Ghost', 'tradicoes/5|The Ember Days', '@med/pentecost'] },
    'tempo-da-trindade': { h: ['TRINITYTIDE'], d: ['eucaristia/2|Visit to the Blessed Sacrament', 'ladainhas/1|The Litany of the Sacred Heart', 'ladainhas/4|The Litany of the Most Precious Blood', 'rosario/2|The Glorious Mysteries', '@med/trinity'] }
  };
  const AUX = ['auxiliadores/1|The Litany'], LOR = 'ladainhas/0|The Litany of Loreto';
  const SANTO = {
    'jose-esposo-da-virgem-maria': ['novenas/5|Novena of St. Joseph', 'ladainhas/2|The Litany of Saint Joseph', 'oracoes/2|To Saint Joseph', 'meses/2|March: Saint Joseph'],
    'antonio-de-padua': ['novenas/9|Novena of St. Anthony'], 'andre-apostolo': ['novenas/0|St. Andrew Christmas Novena'],
    'miguel-gabriel-e-rafael-arcanjos': ['novenas/15|Novena of St. Michael', 'saomiguel|The Chaplet of Saint Michael', 'tradicoes/6|Saint Michael (29 September)'], 'miguel-arcanjo': ['novenas/15|Novena of St. Michael', 'saomiguel|The Chaplet of Saint Michael', 'tradicoes/6|Saint Michael (29 September)', 'aossantos/1|Antiphon to Saint Michael'],
    'domingos-de-gusmao': ['dominicana/0|The Fifteen Tuesdays of Saint Dominic', 'aossantos/11|Memorare to Saint Dominic', 'completas|Dominican Compline'], 'brigida-da-suecia': ['brigida|The Fifteen Prayers of Saint Bridget'], 'afonso-maria-de-ligorio': ['viasacra|The Way of the Cross'], efrem: ['oriente/2|The Prayer of Saint Ephrem'],
    'joao-henrique-newman': ['patrimonio/6|Saint John Henry Newman: prayers and hymns'], bento: ['ocidente/1|Saint Benedict: the medal and a happy death'], 'francisco-de-assis': ['ocidente/2|Saint Francis of Assisi: three prayers'], 'sete-santos-fundadores-servitas': ['ocidente/0|Via Matris: the way of Our Lady’s sorrows'],
    'filipe-neri': ['aossantos/2|To Saint Philip Neri, for humility'], 'filipe-benicio': ['aossantos/12|Through Saint Philip Benizi, in time of need'], wilfrido: ['aossantos/0|Suffrage of Saints John, Wilfrid and Cuthbert'], cuthberto: ['aossantos/0|Suffrage of Saints John, Wilfrid and Cuthbert'],
    'agostinho-de-hipona': ['aossantos/13|Hymn to Saint Augustine'], romualdo: ['aossantos/6|Prayer of the family of Saint Romuald'], helena: ['aossantos/3|To Saint Helena'], irineu: ['aossantos/7|Collect of Saint Irenaeus, from Lyon'], 'mauricio-e-companheiros': ['aossantos/14|Through the martyrs of the Theban Legion'],
    bras: ['tradicoes/3|Saint Blaise (3 February)', ...AUX], jorge: AUX, pantaleao: AUX, 'vito-modesto-e-crescencia': AUX, cristovao: AUX, 'dionisio-e-companheiros': AUX, 'ciriaco-largo-e-esmaragdo': AUX, 'eustaquio-e-companheiros': AUX, gil: AUX, 'margarida-de-antioquia': AUX, 'catarina-de-alexandria': AUX, barbara: AUX
  };
  // the pages of a feast or of a day: not a saint's, and the title says so. An empty list: only the hymn, if it has one of its own
  const DIA = {
    'imaculada-conceicao-de-nossa-senhora': { d: ['novenas/1|Novena of the Immaculate Conception', LOR] }, 'nossa-senhora-de-guadalupe': { d: ['novenas/2|Novena of Our Lady of Guadalupe', LOR] },
    'natal-do-senhor': { h: ['CHRISTMASTIDE', /Mattins on Christmas Day/], d: ['novenas/3|Christmas Novena', 'rosario/0|The Joyful Mysteries', 'patrimonio/7|Nine Lessons and Carols'] }, 'nossa-senhora-de-lourdes': { d: ['novenas/4|Novena of Our Lady of Lourdes', LOR] },
    'anunciacao-do-senhor': { d: ['novenas/6|Novena of the Annunciation', LOR] }, 'nossa-senhora-de-fatima': { d: ['novenas/7|Novena of Our Lady of Fatima', LOR] },
    'domingo-de-pentecostes': { h: ['EASTERTIDE', /Mattins on Whitsunday/], d: ['novenas/8|Novena to the Holy Spirit', 'oracoes/5|To the Holy Ghost'] }, 'ascensao-do-senhor': { h: ['EASTERTIDE', /Mattins on Ascension Day/], d: ['novenas/8|Novena to the Holy Spirit'] },
    'sagrado-coracao-de-jesus': { h: ['TRINITYTIDE', /Mattins on the Most Sacred Heart/], d: ['novenas/10|Novena of the Sacred Heart', 'ladainhas/1|The Litany of the Sacred Heart', 'meses/5|June: The Sacred Heart'] },
    'nossa-senhora-do-carmo': { d: ['novenas/11|Novena of Our Lady of Mount Carmel', LOR] }, 'assuncao-de-nossa-senhora': { d: ['novenas/12|Novena of the Assumption', LOR] }, 'natividade-de-nossa-senhora': { d: ['novenas/13|Novena of the Nativity of Our Lady', LOR] },
    'nossa-senhora-de-walsingham': { d: ['novenas/14|Novena of Our Lady of Walsingham', 'patrimonio/0|The patrimony of the Ordinariates', LOR] }, 'nossa-senhora-do-rosario': { d: ['novenas/16|Novena of Our Lady of the Rosary', 'rosario|The Holy Rosary', LOR] }, 'nossa-senhora-aparecida': { d: ['novenas/17|Novena of Our Lady Aparecida', LOR] },
    'fieis-defuntos': { d: ['@dead', 'novenas/18|Novena for the Holy Souls', 'meses/10|November: The Holy Souls', 'patrimonio/5|The sick, the dying and the departed'] }, 'cristo-rei': { h: ['TRINITYTIDE', /Mattins on Christ the King/], d: ['novenas/19|Novena of Christ the King'] },
    'nossa-senhora-das-dores': { d: ['ocidente/0|Via Matris: the way of Our Lady’s sorrows', 'lent/1|The Seven Sorrows of Mary', 'meses/8|September: The Heart of Mary'] }, 'imaculado-coracao-de-maria': { d: ['meses/8|September: The Heart of Mary', LOR] },
    'preciosissimo-sangue': { d: ['ladainhas/4|The Litany of the Most Precious Blood', 'meses/6|July: The Precious Blood'] }, 'santissimo-nome-de-jesus': { d: ['psalterio|The Jesus Psalter', 'ladainhas/3|The Litany of the Holy Name of Jesus'] },
    'sagrada-familia': { h: ['CHRISTMASTIDE', /Mattins of the Sunday.*Holy Family/], d: ['meses/1|February: The Holy Family'] }, 'anjos-da-guarda': { d: ['meses/9|October: The Holy Angels'] }, 'todos-os-santos': { d: ['ladainhas/5|The Litany of the Saints'] },
    'epifania-do-senhor': { h: ['CHRISTMASTIDE', /Mattins on the Epiphany/], d: ['tradicoes/1|The Epiphany: chalk and the blessing of homes'] }, 'apresentacao-do-senhor': { d: ['tradicoes/2|Candlemas (2 February)'] },
    'corpus-christi': { h: ['TRINITYTIDE', /Mattins on Corpus Christi/], d: ['eucaristia/2|Visit to the Blessed Sacrament'] }, 'santissima-trindade': { h: ['TRINITYTIDE', /Mattins on Trinity Sunday/], d: [] },
    'quarta-feira-de-cinzas': { d: ['lent/6|A Commination', 'lent/3|The Seven Penitential Psalms', 'metodo/4|Confession'] }, 'quinta-feira-santa': { d: ['tenebrae/1|Maundy Thursday: Mattins'] }, 'sexta-feira-santa': { d: ['tenebrae/3|Good Friday: Mattins', 'tres-horas|The Three Hours of the Agony', 'viasacra|The Way of the Cross', 'ocidente/4|Benevento: When on the cross'] }, 'sabado-santo-e-vigilia-pascal': { d: ['tenebrae/5|Holy Saturday: Mattins'] },
    'domingo-de-pascoa': { d: ['@regina', 'easter-evening|Evening Prayer & Procession on Easter Day'] }, temporas: { d: ['ember|An Embertide Office', 'tradicoes/5|The Ember Days'] }, rogacoes: { d: ['tradicoes/4|The Rogation Days', 'ladainhas/5|The Litany of the Saints'] },
    'maria-mae-de-deus': { h: ['CHRISTMASTIDE', /Mattins on the Octave Day/], d: [LOR] }, 'batismo-do-senhor': { h: ['CHRISTMASTIDE', /Mattins on the Epiphany and on Baptism/], d: [] },
    'catedra-de-pedro-apostolo': { d: ['patrimonio/0|The patrimony of the Ordinariates'] }, 'visitacao-de-nossa-senhora': { d: [LOR] }, 'transfiguracao-do-senhor': { d: [] }, 'exaltacao-da-santa-cruz': { d: ['viasacra|The Way of the Cross'] }, 'dedicacao-da-basilica-do-latrao': { d: [] }
  };
  // the hymn the Proper of the day names, at Mattins or else at Evensong, when the book prints its text among the hymns of the month. Where it only sends the
  // reader to a Common ("Vide infra": the Exultet of the Apostles, O gloriosa femina), the hymn is not the saint's own and is not here. qa/data.py checks each
  const HINO = {
    'apresentacao-do-senhor': 'quod chorus vatum', 'catedra-de-pedro-apostolo': 'petrus beatus catenarum', 'jose-esposo-da-virgem-maria': 'iste quem laeti', 'marcos-evangelista': 'sinae sub alto vertice', 'filipe-e-tiago-apostolos': 'claro paschali gaudio',
    'matias-apostolo': 'claro paschali gaudio', 'visitacao-de-nossa-senhora': 'mundi salus affutura', 'joao-batista': 'o nimis felix', 'pedro-e-paulo-apostolos': 'aurea luce et decore rosea', 'maria-madalena': 'o maria noli flere',
    'joaquim-e-ana': 'in anne puerperio', 'transfiguracao-do-senhor': 'o nata lux de lumine', 'assuncao-de-nossa-senhora': 'aurora velut fulgida', 'natividade-de-nossa-senhora': 'ecce solemnae', 'exaltacao-da-santa-cruz': 'crux fidelis',
    'mateus-apostolo': 'christi perennes nuntii 2', 'miguel-gabriel-e-rafael-arcanjos': 'christe sanctorum decus angelorum', 'todos-os-santos': 'christe redemptor omnium 2', 'dedicacao-da-basilica-do-latrao': 'urbs beata hierusalem', 'imaculada-conceicao-de-nossa-senhora': 'te dicimus praeconio',
    'estevao-primeiro-martir': 'sancte dei preciose', 'joao-apostolo-e-evangelista': 'quae dixit egit pertulit', 'santos-inocentes': 'audit tyrannus'
  };
  const OUTRO = {
    regina: () => ['#/text/anthems', 'Regina Caeli', LX('Anthems of the Blessed Virgin Mary', 'Antífonas da Bem-aventurada Virgem Maria'), 'Regina Cæli'],
    dead: () => ['#/text/dead', LX('The Office of the Dead', 'O Ofício dos Defuntos'), ''],
    med: k => ['#/med/' + k, LX('Meditations of the season', 'Meditações do tempo'), LX('The Imitation of Christ', 'Imitação de Cristo')]
  };

  // ---------- the hymns ----------
  const HY = () => E.D.hymns.hymns;
  // [address, first line, Latin title]; the list of the Hymns leaves out one that stands twice: it keeps its own page and borrows the line
  function hino(k) {
    const h = HY()[k], L = hymnList(), x = L.find(y => y.k === k) || L.find(y => y.la === h.title);
    return x && ['#/hymns/' + encodeURIComponent(k), x.en, LX('Hymn: ', 'Hino: ') + h.title.replace(/^Antiphon: /, '')];
  }
  const hinosDo = ([g, re]) => Object.keys(HY()).filter(k => HY()[k].group === g && (!re || re.test(HY()[k].context || ''))).map(hino).filter(Boolean);

  // ---------- the lines ----------
  // Until devotions.json comes in, the line of a devotion stands empty and unseen: the return to a line goes by its number (data-volta), so none may be born later
  const linha = ([h, t, s, seek]) => `<a class="lnk" data-volta${seek ? ` data-seek="${esc(seek)}"` : ''} href="${h}"><span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</span>${SV.arrow}</a>`;
  const vaga = h => `<a class="lnk" style="display:none" data-volta href="${h}"></a>`;
  function novena(i) { // under way: the prayers said, if it was taken up; else the day of the calendar
    const di = E.iso(today()), T = tookNow().find(x => x.k === 'novenas/' + i), st = T && T.a <= di && serState(T, di), n = novenasOn(today()).find(x => x.i === i && !x.tomorrow);
    if (st && !st.done && !st.over) return LX(`Under way · days prayed: ${st.said} of ${T.n}`, `Em curso · dias rezados: ${st.said} de ${T.n}`);
    return n && !(st && st.done) ? LX(`Under way · day ${n.day} of ${n.len}`, `Em curso · ${n.day}.º dia de ${n.len}`) : '';
  }
  const SOZINHO = /^(novenas|ladainhas)$/; // whose parts name themselves
  function devo(x) {
    const [r, en] = x.split('|'), [k, i] = r.split('/'), h = '#/dev/' + r, D = E.D.dev && E.D.dev.dev; if (!D) return vaga(h);
    const v = D[k], p = i == null ? v : v && v.parts[+i], t = p && (i == null ? p.title : p.t); if (!t || t.en !== en) return vaga(h);
    return linha([h, DX(t), k === 'novenas' ? novena(+i) : k === 'oriente' ? LX('Churches of the Byzantine rite', 'Igrejas de rito bizantino') : i == null || SOZINHO.test(k) ? '' : DX(v.title)]);
  }
  const outra = x => { const [k, a] = x.slice(1).split('/'); return linha(OUTRO[k](a)); };

  // ---------- the block ----------
  // five lines at most, the rest under "More"; the fold is found open by one who comes back from a line of it
  const TIT = { t: () => LX('Pray in this season', 'Rezar neste tempo'), s: () => LX('Pray with this saint', 'Rezar com este santo'), d: () => LX('Pray on this day', 'Rezar neste dia') };
  let ABERTO = null;
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('.rezar a.lnk'); if (a) ABERTO = a.closest('details') ? a.closest('.rezar').dataset.rez : null; });
  function dentro(id) {
    const [q, slug] = id.split('|'), T = q === 't' ? TEMPO[slug] : q === 'd' ? DIA[slug] : { d: SANTO[slug] || [] };
    const H = (T.h ? hinosDo(T.h) : HINO[slug] ? [hino(HINO[slug])].filter(Boolean) : []).map(linha), L = H.slice(0, 1).concat(T.d.map(x => x[0] === '@' ? outra(x) : devo(x)), H.slice(1));
    if (!L.length) return '';
    const mais = L.slice(5).join('');
    return `<h2 class="sec">${TIT[q]()}</h2>` + L.slice(0, 5).join('') + (mais ? `<details class="rezmais"${ABERTO === id ? ' open' : ''}><summary>${LX('More', 'Mais')}</summary>${mais}</details>` : '');
  }
  const vista = h => /<a class="lnk" data-volta/.test(h); // a line with its name (vaga has none and is hidden)
  function bloco(id) { const h = dentro(id); return h ? `<section class="rezar xskip" data-rez="${id}"${E.D.dev ? '' : ' data-espera'}${vista(h) ? '' : ' style="display:none"'}>${h}</section>` : ''; }
  // the prayers of the feast itself, for the devotions of the day and the panel of the Calendar: {dev: [[key, part]], dead: the Office of the Dead goes with it, hino: [address, first line, title] or null, antes: the hymn leads},
  // or null. Its novena is not among them (it has its own days), nor an anthem of the Hours. Of a saint, only when the day is a feast of his (festa)
  function daFesta(slug, festa) {
    const T = DIA[slug] || (festa && SANTO[slug] ? { d: SANTO[slug] } : null), D = E.D.dev && E.D.dev.dev; if (!T) return null;
    const dev = !D ? [] : T.d.filter(x => !/^(@|novenas)/.test(x)).map(x => { const [r, en] = x.split('|'), [k, i] = r.split('/'), v = D[k], p = i == null ? v : v && v.parts[+i], t = p && (i == null ? p.title : p.t); return t && t.en === en ? [k, i == null ? null : +i] : null; }).filter(Boolean);
    const h = T.h ? hinosDo(T.h)[0] : HINO[slug] ? hino(HINO[slug]) : null;
    return dev.length || h ? { dev, dead: T.d.includes('@dead'), hino: h || null, antes: !!h && (!dev.length || /^(rosario|ladainhas)$/.test(dev[0][0])) } : null; // a prayer said all the year yields to the hymn, which is of this day alone
  }
  return {
    daFesta,
    tempo: slug => TEMPO[slug] ? bloco('t|' + slug) : '',
    santo: slug => bloco((DIA[slug] ? 'd|' : 's|') + slug),
    encher(root) { // the devotions have come in: the same lines, in the same order, now with their names
      if (!root || !E.D.dev) return;
      root.querySelectorAll('.rezar[data-espera]').forEach(z => {
        const op = z.querySelector('details[open]'), h = dentro(z.dataset.rez); z.removeAttribute('data-espera'); z.innerHTML = h; z.style.display = vista(h) ? '' : 'none';
        if (op && z.querySelector('details')) z.querySelector('details').open = true;
      });
    }
  };
};
