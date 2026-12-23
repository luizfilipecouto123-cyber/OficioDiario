// What is proper to the Order of Preachers: the Compline of its old Breviary by the day, and the dates of its saints. No DOM: loads in Node too.
// The seasons are those of Divinum Officium's "Ordo Praedicatorum 1962" (gettempora, horas.pl, capitulis.pl), reckoned from Easter; the Ascension is the day the site keeps it.
(typeof window !== 'undefined' ? window : globalThis).DWOP = E => {
  'use strict';
  // the keys of a day at Compline: Saturday evening is already of the Sunday, and the eve of the Ascension of the feast; the Psalms are those of the weekday (d0 to d6),
  // but those of Sunday (psdom) on the eve and day of the Ascension, from the eve of Pentecost through its Octave, in the Octave of Easter and in the Triduum
  function chaves(d) {
    const w = d.getUTCDay(), P = E.easter(d.getUTCFullYear()), n = E.diff(d, P), asc = E.diff(E.frame(d).asc, P);
    const e = n === -1 ? n : n + (w === 6 ? 1 : 0), K = new Set(['d' + w]), vig = n === asc - 1;   // Holy Saturday is of the Triduum
    const t = n >= -3 && n <= -2 ? 'triduo' : n === -1 ? 'sabado' : e >= -14 && e < 0 ? 'paixao' : e >= -28 && e < 0 ? 'media' : e >= -42 && e < 0 ? 'quaresma' : e >= 0 && e < 7 ? 'oitava'
      : e >= 49 && e < 56 ? 'pentecostes' : (e >= asc || vig) && e < 49 ? 'ascensao' : e >= 7 && e < asc ? 'pascal' : 'ano';
    K.add(t);
    if (w === 0 || /^(triduo|sabado|oitava|pentecostes)$/.test(t) || n === asc || vig) K.add('psdom');
    if (e >= -63 && e < 0) K.add('semaleluia');
    if (w === 0 || w === 6) K.add('dom');
    if (w === 2 && d.getUTCDate() <= 7) K.add('ter1');
    return K;
  }
  // the blocks of the day: ['SE', cond, ''] opens a passage said only on some days, ['SE', '', ''] closes it; cond: "a b" is a or b, "a&b" both, "-a" not a
  const vale = (c, K) => !c || c.split(' ').some(x => x.split('&').every(y => y[0] === '-' ? !K.has(y.slice(1)) : K.has(y)));
  function filtra(B, d) {
    if (!B.some(b => b[0] === 'SE')) return B;
    const K = chaves(d), out = []; let on = true;
    for (const b of B) if (b[0] === 'SE') on = vale(b[1], K); else if (on) out.push(b);
    return out;
  }
  // the date in the old calendar of the Order, for the saints of the site it keeps on another day than the present Roman calendar.
  // Both sources agree on each: the calendar of the Order for 2027 (after the Horas Dominicanas of 1940) and the calendar "OP1962" of Divinum Officium.
  // Saint Louis Bertrand alone: the 10th by the calendar for 2027 and the old Catholic Encyclopedia; OP1962 has already moved him to the 9th, the day of his death.
  const TR = ['translation of his relics', 'trasladação das suas relíquias'];
  const DATAS = { 'raimundo-de-penyafort': [['01-23']], 'tomas-de-aquino': [['03-07']], 'catarina-de-sena': [['04-30']], 'pio-v': [['05-05']], 'domingos-de-gusmao': [['08-04'], ['05-24', TR]], 'rosa-de-lima': [['08-30']], 'martinho-de-porres': [['11-05']], 'catarina-de-ricci': [['02-13']], 'joao-macias': [['09-18']], 'luis-bertrando': [['10-10']] };
  return { chaves, vale, filtra, DATAS, datas: k => DATAS[k] || [] };
};
