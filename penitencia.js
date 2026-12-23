// The penance of a day: the law of today (lei), and what may be done by devotion, 1962 or the Rule of the Dominican Third Order (voto). No DOM: loads in Node too.
// Texts are [English, Portuguese]. In lei each language speaks the law of its own country, as the site joins them: English the Ordinariate in the United States, Portuguese Brazil.
(typeof window !== 'undefined' ? window : globalThis).DWPen = E => {
  'use strict';
  const { mk, add, iso, OPT } = E, same = (a, b) => iso(a) === iso(b);
  const plain = fn => { const o = OPT.optional; OPT.optional = false; try { return fn(); } finally { OPT.optional = o; } }; // the day itself, not the optional memorial chosen for the Hours

  // ---------- the law of today ----------
  const CIC = n => [`Code of Canon Law, can. ${n[0]}`, `Código de Direito Canônico, cân. ${n[1]}`], CNBB = 'CNBB, legislação complementar aos cân. 1251 e 1253';
  const com = (n, en, pt) => { const c = CIC(n); return [c[0] + (en ? '; ' + en : ''), c[1] + (pt ? '; ' + pt : '')]; };
  // Brazil, by the user's word (22 December 2026): the law is told as Rome gives it, the Code; what can. 1251 and 1253 leave to the bishops' conference comes after it
  const TROCA = ' O Código de Direito Canônico permite à Conferência dos Bispos admitir outra penitência em lugar da abstinência; no Brasil, segundo a CNBB, vale qualquer forma de penitência, sobretudo obra de caridade ou de piedade.';
  const SEXTA = 'Hoje, sexta-feira, a lei da Igreja pede abstinência de carne (a partir dos 14 anos).' + TROCA;
  const LEI = {
    // can. 1251 (both days), 1252 (ages: 14 completed; from 18 to the beginning of the 60th year); Paenitemini III, 2 (one full meal, some food morning and evening);
    // the two smaller meals: USCCB, "Fast & Abstinence"; the exchange in Brazil: CNBB on can. 1251 and 1253, which speaks of abstinence only
    cinzas: { t: ['Today fasting (18 to 59) and abstinence from meat (14 and over) are of obligation. To fast is to take one full meal, and two smaller meals that together do not equal a full meal.',
      'Hoje obrigam o jejum (dos 18 aos 59 anos) e a abstinência de carne (a partir dos 14). Jejuar é fazer uma só refeição completa, com algum alimento de manhã e à noite. O Código de Direito Canônico permite à Conferência dos Bispos admitir outra penitência; no Brasil, segundo a CNBB, só a abstinência pode ser trocada, e não o jejum.'],
      src: com(['1251–1252', '1251 e 1252'], 'USCCB, “Fast & Abstinence”', 'Paenitemini, III; ' + CNBB) },
    // can. 1251; USCCB, "Fast & Abstinence". Brazil: CNBB on can. 1251 and 1253: any Friday, meat or another food, or another penance, with no exception for Lent
    quaresma: { t: ['Today abstinence from meat is of obligation (14 and over).', 'Hoje, sexta-feira da Quaresma, a lei da Igreja pede abstinência de carne (a partir dos 14 anos).' + TROCA],
      src: com(['1251–1252', '1251 a 1253'], 'USCCB, “Fast & Abstinence”', CNBB) },
    // ordinariate.net/ember-days: the Ember Fridays, but for that of Whitsun Week. Not the law in Brazil: the words of any Friday
    temporas: { t: ['Today abstinence from meat is of obligation in the Ordinariate (14 and over): it is an Ember Friday.', SEXTA], src: ['Ordinariate of the Chair of Saint Peter, “Ember Days”', com(['', '1250 a 1253'], '', CNBB)[1]] },
    // can. 1250, 1251, 1253; United States: the bishops' Pastoral Statement on Penance and Abstinence, 18 November 1966, nn. 22 to 27, which ended the obligation of abstinence outside Lent and gives it the first place. Brazil: CNBB, as above
    sexta: { t: ['Today is a day of penance by the law of the Church; its form is yours to choose. The bishops give first place to abstinence from meat, freely undertaken.', SEXTA],
      src: com(['1250–1253', '1250 a 1253'], 'Bishops of the United States, Pastoral Statement on Penance and Abstinence (1966)', CNBB) },
    // can. 1251: "unless a solemnity should fall on a Friday"
    solenidade: { t: ['Today the law asks no abstinence: it is a Solemnity.', 'Hoje a lei não pede abstinência: é Solenidade.'], src: CIC(['1251', '1251']) },
    // can. 1251 with the Universal Norms on the Liturgical Year, n. 24: the first eight days of Easter are kept as solemnities of the Lord
    oitava: { t: ['Today the law asks no abstinence: the Octave of Easter is kept as a Solemnity of the Lord.', 'Hoje a lei não pede abstinência: a oitava da Páscoa guarda-se como Solenidade do Senhor.'],
      src: com(['1251', '1251'], 'Universal Norms on the Liturgical Year, no. 24', 'Normas Universais do Ano Litúrgico, n. 24') },
    // can. 1251 names Good Friday only; Sacrosanctum Concilium, 110, and the Universal Norms on the Liturgical Year, n. 20: the paschal fast, where it can be, is prolonged through Holy Saturday
    sabado: { t: ['Today the law does not bind to fasting. The Church commends keeping the Good Friday fast, where possible, until the Vigil.', 'Hoje a lei não obriga ao jejum. A Igreja recomenda prolongar, onde for possível, o da Sexta-feira Santa até a Vigília.'],
      src: com(['1251', '1251'], 'Second Vatican Council, Sacrosanctum Concilium, no. 110; Universal Norms on the Liturgical Year, no. 20', 'Concílio Vaticano II, Sacrosanctum Concilium, n. 110; Normas Universais do Ano Litúrgico, n. 20') },
    // can. 1250 and 1251: the penitential days are the Fridays and the season of Lent; fast and abstinence have their own days
    nada: { t: ['Today the law of the Church asks neither fast nor abstinence.', 'Hoje a lei da Igreja não pede jejum nem abstinência.'], src: CIC(['1250–1251', '1250 e 1251']) }
  };
  const TEMPO = [' All Lent is a season of penance.', ' Toda a Quaresma é tempo de penitência.']; // can. 1250: said also of a Solemnity, which lifts the abstinence and not the season
  // which case it is comes from the signs of the day (E.observances), so that the sheet can never say other than the sign
  function lei(d) {
    return plain(() => {
      const o = E.observances(d).find(x => /^(fast|abstain|penance|none)$/.test(x.k)), t = E.temporal(d), k = o ? o.k : null, voto = !!(o && o.voto);
      const c = voto ? 'sabado' : k === 'fast' ? 'cinzas' : k === 'abstain' ? (t.lent ? 'quaresma' : 'temporas') : k === 'penance' ? 'sexta' : k === 'none' ? (t.easter && t.octave ? 'oitava' : 'solenidade') : 'nada';
      const L = LEI[c]; return { k, voto, t: L.t.map((x, i) => x + ((c === 'nada' || c === 'solenidade') && t.lent ? TEMPO[i] : '')), src: L.src.slice() };
    });
  }

  // ---------- 1962 ----------
  // The common law of that year, reckoned from Easter and Advent alone: never from t.ember, which changes with the region.
  // Code of 1917, can. 1252: § 1 abstinence, every Friday; § 2 both, Ash Wednesday, the Fridays and Saturdays of Lent, the Ember Days, the vigils of Pentecost, the Assumption, All Saints and Christmas;
  // § 3 fast alone, the other days of Lent; § 4 it ceases on Sundays, and on feasts of precept outside Lent, and a vigil is not anticipated.
  // Holy Saturday until midnight: Maxima redemptionis (1955), III, 10. The vigil of the Assumption passed to that of the Immaculate Conception (25 July 1957), and that of Christmas may be kept on the 23rd (3 December 1959): secondary sources only.
  // The vigil of All Saints left the liturgy in 1955; whether its fast remained is not confirmed, so it is not marked.
  const PRECEITO = /^(01-01|01-06|06-29|08-15|11-01|12-08|12-25)$/; // can. 1247 § 1, those of a fixed date outside Lent (St. Joseph is always in Lent; the Ascension and Corpus Christi are Thursdays)
  function lei62(d) {
    const f = E.frame(d), w = d.getUTCDay(), md = E.md(d), lent = d >= f.ash && d < f.E, s1 = mk(d.getUTCFullYear(), 9, 1);
    if (w === 0 || (!lent && PRECEITO.test(md))) return [false, false];
    // Ember Days: after the third Sunday of Advent, the first of Lent, Pentecost, and the third Sunday of September (rubrics of 1960)
    const emb = [add(f.A1, 14), add(f.ash, 4), f.pent, add(s1, (7 - s1.getUTCDay()) % 7 + 14)].some(s => [3, 5, 6].some(n => same(d, add(s, n))));
    if (emb || same(d, f.ash) || (lent && w >= 5) || same(d, add(f.pent, -1)) || md === '12-07' || md === '12-24') return [true, true];
    return [lent, !lent && w === 5];
  }
  const NAO62 = [' That law binds no one today.', ' Essa lei hoje não obriga ninguém.'];
  function voto62(d) {
    const [j, a] = lei62(d), md = E.md(d), x = j && a ? ['fasting and abstinence', 'jejum e abstinência'] : j ? ['fasting only', 'só jejum'] : a ? ['abstinence only', 'só abstinência'] : null;
    const src = ['Code of Canon Law of 1917, can. 1252', 'Código de Direito Canônico de 1917, cân. 1252'], mais = (en, pt) => { src[0] += '; ' + en; src[1] += '; ' + pt; };
    const t = x ? [`In 1962 the common law asked today for ${x[0]}.`, `Em 1962, a lei comum pedia hoje ${x[1]}.`] : ['In 1962 the common law asked nothing today.', 'Em 1962, a lei comum não pedia nada hoje.'];
    if (same(d, add(E.frame(d).E, -1))) { t[0] = 'In 1962 the common law asked today for fasting and abstinence, until midnight.'; t[1] = 'Em 1962, a lei comum pedia hoje jejum e abstinência, até a meia-noite.'; mais('Maxima redemptionis (1955)', 'Maxima redemptionis (1955)'); }
    if (j && md === '12-24') { t[0] += ' They could be kept on the 23rd instead.'; t[1] += ' Podiam guardar-se no dia 23, em vez de hoje.'; mais('concession of 1959', 'concessão de 1959'); }
    if (j && md === '12-07') mais('the vigil of the Assumption, moved to this day in 1957', 'a vigília da Assunção, passada a este dia em 1957');
    return { j, a, louvavel: false, t: x ? t.map((y, i) => y + NAO62[i]) : t, src };
  }

  // ---------- the Third Order ----------
  // The Rule of the Third Order of St. Dominic, 23 April 1923: ch. VIII, n. 37, fast on the vigils of the Rosary, of St. Dominic and of St. Catherine of Siena, and it is praiseworthy to fast every Friday;
  // n. 71, its precepts do not bind under sin, except those of divine or ecclesiastical law. The feasts on their dates of 1923: 30 April, 4 August, 7 October. A vigil on a Sunday is not anticipated: silence.
  // Two of them are told, because the calendar in use keeps those saints on other days (29 April, 8 August).
  const VIG = { '04-29': ['Saint Catherine of Siena, then on 30 April', 'Santa Catarina de Sena, que então era em 30 de abril'], '08-03': ['Saint Dominic, then on 4 August', 'São Domingos, que então era em 4 de agosto'], '10-06': ['the Most Holy Rosary', 'Nossa Senhora do Rosário'] };
  const NAOOP = [' The Rule itself says that its precepts do not bind under sin, except what is already the law of God or of the Church.', ' A própria Regra diz que as suas prescrições não obrigam sob pecado, salvo o que já é lei de Deus ou da Igreja.'], SRCOP = ['Rule of the Third Order of Saint Dominic (1923), nos. 37 and 71', 'Regra da Ordem Terceira de São Domingos (1923), n. 37 e 71'];
  function votoOp(d) {
    const w = d.getUTCDay(), v = w ? VIG[E.md(d)] : null;
    // Friday on which the law dispenses from penance: our prudence, not the Rule's words, keeps silence there, lest the praise of a fast confuse
    if (!v && (w !== 5 || lei(d).k === 'none')) return null;
    const t = v ? [`The Rule of 1923 asks tertiaries who are not impeded to fast today, the eve of the feast of ${v[0]}.`, `A Regra de 1923 pede hoje jejum aos terciários que não estejam impedidos, na véspera da festa de ${v[1]}.`]
      : ['The Rule of 1923 commends fasting on Fridays.', 'A Regra de 1923 louva o jejum das sextas-feiras.'];
    return { j: !!v, a: false, louvavel: !v, t: t.map((y, i) => y + NAOOP[i]), src: SRCOP.slice() };
  }
  return { lei, voto: (d, q) => q === '62' ? voto62(d) : q === 'op' ? votoOp(d) : null };
};
