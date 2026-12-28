// Divine Worship: Daily Office (NAE) — calendar and office engine
(function (G) {
'use strict';
const D = {}; // data
const DAY = 864e5;
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORDN = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-First', 'Twenty-Second', 'Twenty-Third', 'Twenty-Fourth', 'Twenty-Fifth', 'Twenty-Sixth', 'Twenty-Seventh', 'Twenty-Eighth', 'Twenty-Ninth', 'Thirtieth'];
const OPT = { region: 'US', epiphany: 'sunday', ascension: 'thursday', corpus: 'sunday', psalter: 'lectionary', optional: true, memN: 0, licoes: '2', spirit: 'ghost', lay: true, suffrages: 'A', foreoffice: 'none', compline: true, complinePs: 'weekly', daytimeCollect: 'hour', hymns: 'festal' };

// ---------- dates ----------
const mk = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const add = (d, n) => new Date(d.getTime() + n * DAY);
const diff = (a, b) => Math.round((a - b) / DAY);
const md = d => String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
const iso = d => d.toISOString().slice(0, 10);
const parse = s => { const [y, m, d] = s.split('-').map(Number); return mk(y, m, d); };
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = (h + l - 7 * m + 114) % 31 + 1; return mk(y, mo, da); }
function advent1(y) { const x = mk(y, 12, 3); return add(x, -x.getUTCDay()); }

// ---------- liturgical year frame ----------
const YC = {};
function year(start) { // liturgical year beginning Advent of `start`
  if (YC[start]) return YC[start];
  const Y = start + 1, E = easter(Y);
  const f = { start, A1: advent1(start), xmas: mk(start, 12, 25), E, nextA1: advent1(Y) };
  if (OPT.epiphany === 'sunday') { const j2 = mk(Y, 1, 2); f.epi = add(j2, (7 - j2.getUTCDay()) % 7); } else f.epi = mk(Y, 1, 6);
  const ed = f.epi.getUTCDate();
  f.bapt = f.epi.getUTCDay() === 0 && ed >= 7 ? add(f.epi, 1) : add(f.epi, 7 - f.epi.getUTCDay());
  f.sept = add(E, -63); f.ash = add(E, -46); f.palm = add(E, -7);
  f.asc = OPT.ascension === 'sunday' ? add(E, 42) : add(E, 39);
  f.pent = add(E, 49); f.trin = add(E, 56);
  f.corpus = OPT.corpus === 'sunday' ? add(E, 63) : add(E, 60);
  f.sacred = add(E, 68); f.ckng = add(f.nextA1, -7);
  f.lectYear = (Y % 2) ? 'I' : 'II';
  f.nTrin = diff(f.ckng, f.trin) / 7 - 1; // number of Sundays after Trinity
  YC[start] = f; return f;
}
function frame(d) { const y = d.getUTCFullYear(); return d >= advent1(y) ? year(y) : year(y - 1); }

// ---------- temporal ----------
// returns {key, name, season, prec, lect:[entryName, dayKey], prop: title regex/list, sunday, color, lordFeast}
function temporal(d) {
  const f = frame(d), w = d.getUTCDay(), t = { date: d, w, f, sunday: w === 0 };
  const dd = (a) => diff(d, a);
  const S = (o) => Object.assign(t, o);
  // Advent
  if (d < f.xmas) {
    const wk = Math.floor(dd(f.A1) / 7) + 1;
    const late = d >= mk(f.start, 12, 17);
    S({ season: 'Advent', week: wk, color: wk === 3 && w === 0 ? 'rose' : 'violet', lect: ['Advent ' + wk, WD[w]], name: w === 0 ? `The ${ORDN[wk]} Sunday of Advent` : `${WDL[w]} in the ${ORDN[wk]} Week of Advent`, prec: w === 0 ? 2 : late ? 9 : 13, prop: w === 0 ? [`THE ${ORDN[wk].toUpperCase()} SUNDAY OF ADVENT`] : [`THE ${ORDN[wk].toUpperCase()} SUNDAY OF ADVENT`] });
    if (late) { t.oDay = d.getUTCDate() + ' DECEMBER'; if (w !== 0) t.prop = [t.oDay].concat(t.prop); }
    if (wk === (OPT.region === 'BR' ? 3 : 1) && [3, 5, 6].includes(w)) { t.ember = true; t.name = `Ember ${WDL[w]} in Advent`; t.prop = late ? [t.prop[0], `EMBER ${WDL[w].toUpperCase()} IN ADVENT`].concat(t.prop.slice(1)) : [`EMBER ${WDL[w].toUpperCase()} IN ADVENT`].concat(t.prop); /* from 17 December the day has its own Collect (Table, 9), and the Ember Collect follows it */ t.prec = Math.min(t.prec, 10); } // Brazil: the Ember Days of 1962, after Gaudete
    if (d.getUTCDate() === 24 && d.getUTCMonth() === 11) { t.xEve = true; if (w !== 0) { t.name = 'Christmas Eve'; t.prop = ['24 DECEMBER'].concat(t.prop); t.prec = 9; } } // on a Sunday the Fourth Sunday of Advent keeps the day
    return t;
  }
  // Christmas
  if (d < f.epi || (OPT.epiphany === 'jan6' && d < f.epi)) {
    const day = d.getUTCDate(), mon = d.getUTCMonth();
    S({ season: 'Christmas', color: 'white', prec: 9 });
    if (mon === 11) {
      const hf = (() => { for (let x = 26; x <= 31; x++) if (mk(f.start, 12, x).getUTCDay() === 0) return x; return 30; })();
      if (day === 25) return S({ name: 'The Nativity of the Lord (Christmas Day)', prec: 2, lect: ['Christmas Day', 'day'], prop: ['THE NATIVITY OF THE LORD:'], propSub: 'CHRISTMAS DAY', solemnity: true, lord: true });
      if (day === hf) return S({ name: 'The Holy Family of Jesus, Mary, and Joseph', prec: 5, lect: ['Christmas 1 (Holy Family)', w === 0 ? 'Sun' : 'day'], prop: ['THE HOLY FAMILY OF JESUS, MARY, AND JOSEPH', 'SUNDAY WITHIN THE OCTAVE OF THE NATIVITY'], lord: true, feastLord: true });
      if (day === 26) return S({ name: 'St. Stephen, the First Martyr', prec: 7, lect: ['St. Stephen', 'day'], sanct: '12-26' });
      if (day === 27) return S({ name: 'St. John, Apostle & Evangelist', prec: 7, lect: ['St. John, Apostle', 'day'], sanct: '12-27' });
      if (day === 28) return S({ name: 'The Holy Innocents, Martyrs', prec: 7, lect: ['Holy Innocents', 'day'], sanct: '12-28' });
      return S({ name: `${day} December, within the Octave of Christmas`, lect: ['Dec ' + day, 'day'], prop: ['THE NATIVITY OF THE LORD:'], propSub: 'CHRISTMAS DAY' });
    }
    if (day === 1) return S({ name: 'Solemnity of Mary, the Holy Mother of God', prec: 3, lect: ['Mary, Mother of God', 'day'], prop: ['THE OCTAVE DAY OF CHRISTMAS:', 'SOLEMNITY OF MARY,'], solemnity: true });
    if (w === 0) return S({ name: 'The Second Sunday of Christmas', prec: 6, lect: ['Christmas 2', 'Sun'], prop: ['THE SECOND SUNDAY OF CHRISTMAS'] });
    return S({ name: `${day} January`, prec: 13, lect: ['Jan ' + day, 'day'], prop: ['THE SECOND SUNDAY OF CHRISTMAS', 'SOLEMNITY OF MARY,'] });
  }
  // Epiphany
  if (d < f.sept) {
    if (iso(d) === iso(f.epi)) return S({ season: 'Epiphany', color: 'white', name: 'The Epiphany of the Lord', prec: 2, lect: ['Epiphany', 'Sun'], prop: ['THE EPIPHANY OF THE LORD'], solemnity: true, lord: true });
    if (iso(d) === iso(f.bapt)) return S({ season: 'Epiphany', color: 'white', name: 'The Baptism of the Lord', prec: 5, lect: ['Baptism of the Lord', 'Sun'], prop: ['THE BAPTISM OF THE LORD'], lord: true, feastLord: true });
    if (d < f.bapt) return S({ season: 'Epiphany', color: 'white', name: `${WDL[w]} after the Epiphany`, prec: 13, lect: ['Epiphany', WD[w]], prop: ['THE EPIPHANY OF THE LORD'] });
    const sun = add(d, -w), n = Math.floor(diff(sun, add(f.bapt, -f.bapt.getUTCDay())) / 7) + 1;
    const ln = n === 1 ? 'Baptism of the Lord' : 'Epiphany ' + n;
    return S({ season: 'Epiphany', week: n, color: 'green', name: w === 0 ? `The ${ORDN[n]} Sunday after the Epiphany` : `${WDL[w]} in the ${ORDN[n]} Week after the Epiphany`, prec: w === 0 ? 6 : 13, lect: [ln, WD[w]], prop: n === 1 ? ['THE BAPTISM OF THE LORD'] : [`THE ${ORDN[n].toUpperCase()} SUNDAY AFTER THE EPIPHANY`] });
  }
  // Pre-Lent
  if (d < f.ash) {
    const k = Math.floor(dd(f.sept) / 7), nm = ['Septuagesima', 'Sexagesima', 'Quinquagesima'][k];
    const pr = [['SEPTUAGESIMA', 'THE THIRD SUNDAY BEFORE LENT'], ['SEXAGESIMA', 'THE SECOND SUNDAY BEFORE LENT'], ['QUINQUAGESIMA,', 'THE SUNDAY NEXT BEFORE LENT']][k];
    let lect = [nm, WD[w]];
    if (k === 2 && w === 2) lect = ['Shrove Tues', 'day'];
    return S({ season: 'Pre-Lent', prelent: true, color: 'violet', name: w === 0 ? `${nm}` : `${WDL[w]} after ${nm}`, prec: w === 0 ? 6 : 13, lect, prop: pr });
  }
  // Lent
  if (d < f.E) {
    const lw = d < add(f.ash, 4) ? 0 : Math.floor(diff(d, add(f.ash, 4)) / 7) + 1; // 1..6
    S({ season: 'Lent', lent: true, color: 'violet', prec: w === 0 ? 2 : 9 });
    if (lw === 0) {
      const names = { 3: 'Ash Wednesday', 4: 'Thursday after Ash Wednesday', 5: 'Friday after Ash Wednesday', 6: 'Saturday after Ash Wednesday' };
      const props = { 3: 'THE FIRST DAY OF LENT', 4: 'THURSDAY AFTER ASH WEDNESDAY', 5: 'FRIDAY AFTER ASH WEDNESDAY', 6: 'SATURDAY AFTER ASH WEDNESDAY' };
      return S({ name: names[w], prec: w === 3 ? 2 : 9, lect: w === 3 ? ['Ash Wed', 'day'] : ['Ash Wed', WD[w]], prop: w === 3 ? [props[w]] : [props[w], 'THE FIRST DAY OF LENT'], ashwed: w === 3 });
    }
    if (lw <= 4) {
      const so = `THE ${ORDN[lw].toUpperCase()} SUNDAY IN LENT`;
      const lect = lw === 1 ? (w === 0 ? ['Lent 1', 'Sun'] : ['Mon after Lent 1', w === 1 ? 'day' : WD[w]]) : ['Lent ' + lw, WD[w]];
      const pr = w === 0 ? [so] : (lw === 1 && [3, 5, 6].includes(w) ? [`EMBER ${WDL[w].toUpperCase()} IN LENT`, so] : [`${WDL[w].toUpperCase()} IN THE ${ORDN[lw].toUpperCase()} WEEK OF LENT`, so]);
      if (lw === 1 && [3, 5, 6].includes(w)) t.ember = true;
      return S({ week: lw, color: lw === 4 && w === 0 ? 'rose' : 'violet', name: w === 0 ? `The ${ORDN[lw]} Sunday in Lent` : (t.ember ? `Ember ${WDL[w]} in Lent` : `${WDL[w]} in the ${ORDN[lw]} Week of Lent`), lect, prop: pr });
    }
    if (lw === 5) {
      S({ passiontide: true, week: 5 });
      if (w === 0) return S({ name: 'The Fifth Sunday in Lent (Passion Sunday)', lect: ['Passion Sunday', 'Sun'], prop: ['THE FIFTH SUNDAY IN LENT'] });
      const lect = w <= 4 ? ['Passion Sunday', WD[w]] : ['St Mary in Passiontide', w === 5 ? 'day' : 'Sat'];
      return S({ name: w === 5 ? 'Friday in Passion Week (St. Mary in Passiontide)' : `${WDL[w]} in Passion Week`, lect, prop: [`${WDL[w].toUpperCase()} IN PASSION WEEK`, 'THE FIFTH SUNDAY IN LENT'] });
    }
    S({ passiontide: true, holyweek: true, color: 'red' });
    if (w === 0) return S({ name: 'Palm Sunday (The Second Sunday in Passiontide)', lect: ['Palm Sunday', 'Sun'], prop: ['THE SECOND SUNDAY IN PASSIONTIDE'] });
    if (w <= 3) return S({ name: `${WDL[w]} in Holy Week`, prec: 2, color: 'violet', lect: ['Palm Sunday', WD[w]], prop: [`${WDL[w].toUpperCase()} IN HOLY WEEK`, 'THE SECOND SUNDAY IN PASSIONTIDE'] });
    if (w === 4) return S({ name: 'Maundy Thursday', prec: 1, triduum: true, color: 'white', lect: ['Maundy Thur', 'day'], prop: ['THURSDAY IN HOLY WEEK'] });
    if (w === 5) return S({ name: 'Good Friday', prec: 1, triduum: true, color: 'red', lect: ['Good Fri', 'day'], prop: ['GOOD FRIDAY'] });
    return S({ name: 'Holy Saturday', prec: 1, triduum: true, color: 'violet', lect: ['Holy Sat', 'day'], prop: ['HOLY SATURDAY'] });
  }
  // Eastertide
  if (d < f.trin) {
    S({ season: 'Easter', easter: true, color: 'white' });
    if (OPT.region === 'BR') { const a25 = mk(d.getUTCFullYear(), 4, 25), lm = iso(a25) === iso(f.E) || iso(a25) === iso(add(f.E, 1)) ? add(f.E, 2) : a25; if (iso(d) === iso(lm)) { t.rogation = true; t.litMaior = true; } } // Brazil, 1962: the Greater Litany
    const ew = Math.floor(dd(f.E) / 7) + 1;
    if (ew === 1) return S({ name: w === 0 ? 'Easter Day' : `${WDL[w]} in the Octave of Easter`, prec: w === 0 ? 1 : 2, octave: true, lect: ['Easter Day', WD[w]], prop: w === 0 ? ['EASTER DAY'] : [`${WDL[w].toUpperCase()} IN THE OCTAVE OF EASTER`, 'EASTER DAY'], solemnity: w === 0 });
    if (iso(d) === iso(f.asc)) return S({ name: 'The Ascension of the Lord', prec: 2, lect: ['Ascension Day', 'day'], prop: ['THE ASCENSION OF THE LORD'], solemnity: true, lord: true });
    if (d >= f.pent) {
      if (w === 0) return S({ name: 'The Day of Pentecost (Whitsunday)', prec: 2, color: 'red', lect: ['Whitsunday', 'Sun'], prop: ['THE DAY OF PENTECOST'], solemnity: true });
      const em = [3, 5, 6].includes(w);
      return S({ name: (em ? 'Ember ' : '') + `${WDL[w]} in Whitsun Week`, prec: (OPT.region === 'BR' && !em) ? 13 : 9, color: 'red', whitsun: true, ember: em, lect: ['Whitsunday', WD[w]], prop: [(em ? 'EMBER ' : '') + `${WDL[w].toUpperCase()} IN WHITSUN WEEK`, 'THE DAY OF PENTECOST'] });
    }
    const afterAsc = d > f.asc && OPT.ascension === 'thursday';
    if (w === 0) {
      if (ew === 7 && OPT.ascension === 'thursday') return S({ name: 'The Seventh Sunday of Easter (Sunday after Ascension)', prec: 2, lect: ['Easter 7', 'Sun'], prop: ['SEVENTH SUNDAY OF EASTER'] });
      return S({ name: `The ${ORDN[ew]} Sunday of Easter`, prec: 2, lect: ['Easter ' + ew, 'Sun'], prop: [`THE ${ORDN[ew].toUpperCase()} SUNDAY OF EASTER`] });
    }
    if (ew === 6 && afterAsc) return S({ name: `${WDL[w]} after the Ascension`, prec: 13, lect: ['Ascension Day', WD[w]], prop: ['THE ASCENSION OF THE LORD'] });
    if (ew === 6 && w <= 3 && w >= 1) t.rogation = true;
    // the Ascension kept on the Sunday: the Table has Psalms and Lessons for Friday and Saturday (under Ascension Day), none for this Thursday,
    // which takes those of the Seventh Sunday of Easter, whose place the Solemnity takes (Directory 48 leaves it to the Officiant)
    if (ew === 6 && w >= 4 && OPT.ascension === 'sunday') return S({ name: `${WDL[w]} in the Sixth Week of Easter`, prec: 13, lect: w === 4 ? ['Easter 7', 'Sun'] : ['Ascension Day', WD[w]], lectMoved: w === 4, prop: ['THE SIXTH SUNDAY OF EASTER'] });
    if (ew === 7) return S({ name: `${WDL[w]} in the Seventh Week of Easter`, prec: 13, lect: ['Easter 7', WD[w]], prop: ['SEVENTH SUNDAY OF EASTER'] });
    return S({ name: (t.rogation ? 'Rogation ' : '') + `${WDL[w]} in the ${ORDN[ew]} Week of Easter`, prec: t.rogation ? 10 : 13, lect: ['Easter ' + ew, WD[w]], prop: [`THE ${ORDN[ew].toUpperCase()} SUNDAY OF EASTER`] });
  }
  // Trinity season
  S({ season: 'Trinity', color: 'green' });
  if (d >= f.ckng) return S({ name: w === 0 ? 'Our Lord Jesus Christ, King of the Universe' : `${WDL[w]} before Advent`, prec: w === 0 ? 3 : 13, color: w === 0 ? 'white' : 'green', lect: ['Christ the King', WD[w]], prop: w === 0 ? ['SOLEMNITY OF OUR LORD JESUS CHRIST,'] : ['THE WEEKDAYS NEXT BEFORE ADVENT', 'SOLEMNITY OF OUR LORD JESUS CHRIST,'], solemnity: w === 0, lord: w === 0 });
  const tw = Math.floor(dd(f.trin) / 7); // 0 = Trinity week
  if (tw === 0) {
    if (w === 0) return S({ name: 'Trinity Sunday', prec: 3, color: 'white', lect: ['Trinity Sunday', 'Sun'], prop: ['TRINITY SUNDAY'], solemnity: true, lord: true });
    if (iso(d) === iso(f.corpus)) return S({ name: 'The Most Holy Body and Blood of Christ (Corpus Christi)', prec: 3, color: 'white', lect: ['Corpus Christi', 'day'], prop: ['THE MOST HOLY BODY AND BLOOD OF CHRIST'], solemnity: true, lord: true });
    return S({ name: `${WDL[w]} after Trinity Sunday`, prec: 13, lect: ['Trinity Sunday', WD[w]], prop: ['TRINITY SUNDAY'] });
  }
  if (iso(d) === iso(f.corpus)) return S({ name: 'The Most Holy Body and Blood of Christ (Corpus Christi)', prec: 3, color: 'white', lect: ['Corpus Christi', 'day'], prop: ['THE MOST HOLY BODY AND BLOOD OF CHRIST'], solemnity: true, lord: true });
  if (iso(d) === iso(f.sacred)) return S({ name: 'The Most Sacred Heart of Jesus', prec: 3, color: 'white', lect: ['Sacred Heart of Jesus', 'day'], prop: ['THE SACRED HEART OF JESUS'], solemnity: true, lord: true });
  const n = tw; // Sunday after Trinity number
  const ln = 'Trinity ' + Math.min(n, 26);
  const sp = n <= 24 ? (n === 1 ? ['[THE FIRST SUNDAY AFTER TRINITY]'] : [`THE ${ORDN[n].toUpperCase()} SUNDAY AFTER TRINITY`]) : ['ANY ADDITIONAL SUNDAYS'];
  let lect = [ln, WD[w]];
  const lastWeek = diff(f.ckng, d) <= 6 && diff(f.ckng, d) > 0 && f.nTrin >= 25; // p. 49 note 2: only when there are 25 or 26 Sundays after Trinity
  if (lastWeek && w > 0) lect = [ln, WD[w], 'eccles']; // the week's own New Testament Lessons, Ecclesiastes for the First Lessons
  const em = (() => { // Brazil (1962): Wednesday, Friday, Saturday after the third Sunday of September; otherwise after Holy Cross Day
    let wd; if (OPT.region === 'BR') { const s1 = mk(d.getUTCFullYear(), 9, 1); wd = add(s1, (7 - s1.getUTCDay()) % 7 + 14 + 3); } else { const hc = mk(d.getUTCFullYear(), 9, 14); wd = add(hc, (3 - hc.getUTCDay() + 7) % 7 || 7); }
    return [iso(wd), iso(add(wd, 2)), iso(add(wd, 3))].includes(iso(d)); })();
  const o = { week: n, name: w === 0 ? `The ${ORDN[n] || n + 'th'} Sunday after Trinity` : `${WDL[w]} in the ${ORDN[n] || n + 'th'} Week after Trinity`, prec: w === 0 ? 6 : 13, lect, prop: sp };
  if (em) { o.ember = true; o.name = `Ember ${WDL[w]} in September`; o.prop = [`EMBER ${WDL[w].toUpperCase()} IN SEPTEMBER`].concat(sp); o.prec = 10; o.color = 'violet'; }
  return S(o);
}

// ---------- sanctorale ----------
const RANKP = { Solemnity: 3, Feast: 7, Memorial: 10, 'Day of Prayer': 10, 'Optional Memorial': 12 };
function regionOK(regs) {
  if (!regs.length) return true;
  const mine = OPT.region === 'US' ? ['CSP', 'CSP (US)'] : OPT.region === 'BR' ? ['CSP', 'BR'] : ['CSP', 'CSP (Can)'];
  return regs.some(r => mine.includes(r));
}
function sanctOn(mmdd) {
  const L = D.sanct.filter(s => s.date === mmdd && regionOK(s.regions) && !/NATIVITY OF THE LORD|HOLY MOTHER OF GOD/.test(s.title));
  // a region-specific entry overrides the general one with the same title
  const out = [];
  for (const s of L) {
    const i = out.findIndex(o => norm(o.title) === norm(s.title));
    if (i >= 0) { if (s.regions.length) out[i] = s; } else out.push(s);
  }
  return out.map(s => Object.assign({}, s, { prec: s.title.match(/COMMEMORATION OF ALL THE FAITHFUL/) ? 3 : (RANKP[s.rank] || 12), lordFeast: /OF THE LORD|HOLY CROSS|LATERAN|TRANSFIGURATION|PRESENTATION OF THE LORD/i.test(s.title) }));
}
function norm(s) { return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/æ/g, 'ae').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }

// transfers of impeded solemnities (computed per liturgical year)
const TRC = {};
function transfers(start) {
  if (TRC[start]) return TRC[start];
  const f = year(start), map = {}; // iso -> sanct entry moved here
  const sols = [];
  for (let d = f.A1; d < f.nextA1; d = add(d, 1)) for (const s of sanctOn(md(d))) if (s.prec <= 3 || s.transferable) sols.push([d, s]);
  const taken = new Set();
  const BRM = OPT.region === 'BR' ? brMoves(start) : null;
  for (const [d, s] of sols) {
    if (BRM && BRM.moved.has(norm(s.title))) continue;
    const t = temporal(d); if (fixaBR(s, t)) continue;
    if (t.prec < 3 || (t.prec === 3 && t.solemnity)) {
      let x = add(d, 1);
      if (/ANNUNCIATION/.test(s.title) && t.holyweek || /ANNUNCIATION/.test(s.title) && t.octave) x = add(f.E, 8);
      if (/ST\. JOSEPH/.test(s.title) && t.holyweek) x = add(f.palm, -1);
      for (let g = 0; g < 30; g++, x = add(x, 1)) { const tx = temporal(x); if (tx.prec > 8 && !sanctOn(md(x)).some(z => z.prec <= 7) && !taken.has(iso(x))) break; }
      // the closest day: when the Sacred Heart falls on 24 June, the Baptist is kept on the 23rd (Congregation for Divine Worship, for 2022)
      if (s.date === '06-24' && iso(d) === iso(f.sacred)) { const y = add(d, -1), ty = temporal(y); if (ty.prec > 8 && !taken.has(iso(y))) x = y; }
      map[iso(d)] = 'out'; map[iso(x)] = s; taken.add(iso(x));
    }
  }
  if (BRM) for (const k in BRM.map) { map[k] = BRM.map[k]; }
  TRC[start] = map; return map;
}
// Brazil: the Immaculate Conception is kept on 8 December even on a Sunday of Advent (Roman Missal of Brazil, by leave of the Holy See, February 1973; cnbb.org.br/imaculada-conceicao-2o-domingo-advento/)
const fixaBR = (s, t) => OPT.region === 'BR' && t.sunday && s.date === '12-08' && /IMMACULATE CONCEPTION/.test(s.title);
// Brazil (CNBB): Sts. Peter & Paul, the Assumption and All Saints are kept on the following Sunday; but when 2 November is that Sunday, All Souls keeps it
// and All Saints stays on Saturday the 1st (cnbb.org.br/dia-2-de-novembro-todos-os-santos-ou-fieis-defuntos/, 27 October 2025)
function brMoves(start) {
  const Y = start + 1, map = {}, moved = new Set();
  const sun = (m, d) => { const x = mk(Y, m, d); return add(x, (7 - x.getUTCDay()) % 7); };
  for (const [m, d, re] of [[6, 28, /PETER & PAUL/], [8, 15, /ASSUMPTION/], [11, 1, /^ALL SAINTS/]]) {
    const orig = re.source === 'PETER & PAUL' ? mk(Y, 6, 29) : mk(Y, m, d), tgt = sun(m, d);
    const s = sanctOn(md(orig)).find(x => re.test(x.title)); if (!s) continue;
    moved.add(norm(s.title));
    if (md(tgt) === '11-02') continue;
    if (iso(tgt) === iso(orig)) continue;
    map[iso(orig)] = 'out'; map[iso(tgt)] = Object.assign({}, s, { cnbbMoved: md(orig) });
  }
  return { map, moved };
}

// ---------- the day ----------
// what falls on the day: the day of the season (t) and the celebrations of the calendar, those moved to it included. Read by celebration and by motivos
function candidatos(d) {
  const t = temporal(d), f = t.f, tr = transfers(f.start);
  let cands = (tr[iso(d)] === 'out') ? [] : sanctOn(md(d)).filter(s => !(t.sanct && t.sanct === s.date));
  if (OPT.region === 'BR' && tr[iso(d)] && tr[iso(d)] !== 'out') cands = cands.filter(s => norm(s.title) !== norm(tr[iso(d)].title));
  if (tr[iso(d)] && tr[iso(d)] !== 'out') cands.push(Object.assign({}, tr[iso(d)], { transferred: true }));
  if (iso(d) === iso(add(f.sacred, 1))) cands.push({ date: '05-31', title: 'The Immaculate Heart of the Blessed Virgin Mary', rank: 'Memorial', regions: [], prec: 10, moveable: true });
  { // moveable observances of the calendars of the United States and Canada
    const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate(), w = d.getUTCDay();
    if (OPT.region === 'US' && m === 11 && w === 4 && day >= 22 && day <= 28) cands.push({ date: md(d), title: 'Thanksgiving Day', rank: 'Optional Memorial', regions: ['CSP (US)'], prec: 12, moveable: true, colour: 'white' });
    if (OPT.region === 'US' && m === 5 && w === 1 && day >= 25) cands.push({ date: md(d), title: 'Memorial Day', rank: 'Optional Memorial', regions: ['CSP (US)'], prec: 12, moveable: true, colour: 'violet' });
    if (OPT.region === 'CA' && m === 10 && w === 1 && day >= 8 && day <= 14) cands.push({ date: md(d), title: 'Thanksgiving Day (Canada)', rank: 'Optional Memorial', regions: ['CSP (Can)'], prec: 12, moveable: true, colour: 'white' });
    // Saint Mary on Saturday (Votive Office of St. Mary, Commons): Saturdays that are plain weekdays, outside Lent
    if (w === 6 && t.prec === 13 && !t.lent && !cands.some(c => c.prec <= 10))
      cands.push({ date: md(d), title: 'St. Mary on Saturday', rank: 'Optional Memorial', regions: [], prec: 12.5, moveable: true, saturday: true, colour: 'white',
        common: 'of the Blessed Virgin Mary: ' + (t.season === 'Advent' ? 'From Advent to Christmas' : d < mk(t.f.start + 1, 2, 2) && d >= t.f.xmas ? 'From Christmas to Candlemas' : 'From Candlemas to Advent') });
  }
  return { t, tr, cands };
}
const emberFirst = t => t.ember && (t.season !== 'Advent' || OPT.region === 'BR'); // the Ember Days that come before a memorial
// a celebration c against the day of the season t: its place (p), whether it takes the day (sim) or is commemorated (com)
function vence(c, t) {
  const p = c.lordFeast && c.prec === 7 ? 5 : c.prec; // Lord feasts take precedence over ordinary Sundays (5 < 6); other feasts give way to Sundays
  const sim = fixaBR(c, t) || p < t.prec || (p === t.prec && !t.sunday && !emberFirst(t) && !t.rogation);
  return { p, sim, com: !sim && c.prec >= 10 && !!(t.prec === 9 || t.ember || t.rogation) };
}
function celebration(d) {
  const { t, cands } = candidatos(d);
  if (t.sanct) { // Christmas octave saints are in temporal data with sanctorale propers
    const s = sanctOn(t.sanct)[0]; if (s) Object.assign(t, { sanctEntry: s });
  }
  const res = { date: d, t, commemorations: [], sanct: null };
  // choose the highest-ranking candidate
  cands.sort((a, b) => a.prec - b.prec || (b.moveable ? 1 : 0) - (a.moveable ? 1 : 0));
  let best = cands[0];
  // the Immaculate Heart upon the memorial of a saint: that year either may be said (Congregation for Divine Worship, 8 December 1998). Our Lady's is given, and the saint's stands as the choice
  if (OPT.optional && best && best.moveable && best.date === '05-31' && t.prec > 10) { const s = cands.find(c => c !== best && c.prec === 10); if (s) best = Object.assign({}, s, { escolha: true }); }
  if (best && best.prec >= 12 && !OPT.optional) best = null;
  // several optional memorials on one day: any of them may be chosen (Table of Liturgical Days, 12). OPT.memN tells which, in the order of the book; past the last there is none
  if (best && best.prec >= 12 && OPT.memN) best = cands.filter(c => c.prec >= 12)[OPT.memN] || null;
  if (best) {
    const v = vence(best, t);
    if (v.sim) res.sanct = Object.assign({}, best, { prec: v.p });
    else if (v.com) res.commemorations.push(best); // commemoration in privileged seasons
  }
  // Universal Norms, n. 60: what is overcome by a solemnity, a Sunday or a feast is omitted that year; only beside a memorial or on a day of Lent or of its like is another commemorated
  if ((res.sanct ? res.sanct.prec : t.prec) >= 9) for (const c of cands) if (c !== best && !(best && best.escolha && best.title === c.title) && (c.prec <= 10 || c.prec === 12 && !c.moveable && !res.sanct && t.prec === 9) /* Table, 12: the optional memorials too, on the days of no. 9 */ && !res.commemorations.includes(c) && (!res.sanct || res.sanct.title !== c.title)) res.commemorations.push(c);
  res.prec = res.sanct ? res.sanct.prec : t.prec;
  res.name = res.sanct ? titleCase(res.sanct.title) : t.name;
  res.rank = res.sanct ? res.sanct.rank : (t.sanctEntry ? t.sanctEntry.rank : rankOfTemporal(t));
  if (res.sanct && /FAITHFUL DEPARTED/.test(res.sanct.title)) res.rank = 'Commemoration';
  if ((t.ember || t.rogation) && res.sanct && (res.sanct.prec >= 10 || (OPT.region === 'BR' && t.ember && res.sanct.prec > 2))) res.commemorations.unshift({ title: t.name, rank: t.ember ? 'Ember Day' : 'Rogation Day', ember: true });
  res.color = res.sanct ? sanctColor(res.sanct, t) : (t.sanctEntry ? sanctColor(t.sanctEntry, t) : t.color);
  if (OPT.lang === 'pt') { res.label = ptName(res); res.cnbb = res.sanct && res.sanct.prec <= 8 || /Corpus Christi|Sacred Heart|Holy Family/.test(res.name) || t.sanctEntry && /Feast|Solemnity/.test(t.sanctEntry.rank) ? '' : cnbbName(d);   /* a solemnity or feast is not a day of the season there either */ res.commLabels = res.commemorations.map(x => x.ember ? cap(ptTemporal(x.title)) : ptTitle(x.title)); }
  else res.label = res.name;
  res.hasFE = (t.sunday && !res.sanct) || res.prec <= 3 || (res.sanct && res.sanct.lordFeast && t.sunday) || (t.sunday && res.sanct && res.sanct.prec <= 5);
  if (t.ashwed || (t.triduum && t.w !== 4) || t.holyweek && t.w >= 1 && t.w <= 4) res.hasFE = t.sunday ? res.hasFE : false;
  if (t.w === 4 && t.triduum) res.hasFE = false;
  if (res.sanct && /FAITHFUL DEPARTED/.test(res.sanct.title)) res.hasFE = false; // All Souls has Mattins and Evensong of its own day, and no First Evensong (Office of the Dead)
  return res;
}
function rankOfTemporal(t) { if (t.solemnity) return 'Solemnity'; if (t.feastLord) return 'Feast'; if (t.sunday) return 'Sunday'; if (t.ember) return 'Ember Day'; if (t.rogation) return 'Rogation Day'; if (t.prec <= 2) return t.triduum ? 'Triduum' : 'Privileged day'; return 'Feria'; }
function sanctColor(s, t) {
  const T = s.title;
  if (s.colour) return s.colour === 'season' ? ((t && t.color) || 'green') : s.colour;
  if (/FAITHFUL DEPARTED/.test(T)) return 'black';
  if (/CHAIR OF ST|Chair of St|CONVERSION|Conversion|DEDICATION|Dedication|BASILICA|Basilica|John, Apostle|Archangel/.test(T)) return 'white';
  if (/martyr|APOSTLE|Apostle|EVANGELIST|Evangelist|HOLY CROSS|Holy Cross|Innocents|INNOCENTS|Passion of St|PASSION OF ST|First Martyr|FIRST MARTYR/i.test(T)) return 'red';
  return 'white';
}
function titleCase(s) {
  const head = s.split('(')[0];
  if (head !== head.toUpperCase()) return s;
  const small = new Set(['of', 'the', 'and', 'in', 'to', 'a', 'for', 'on', 'at', '&']);
  return s.toLowerCase().split(' ').map((w, i) => (i && small.has(w)) ? w : w.replace(/(^|[(\-])([a-z])/g, (m, a, b) => a + b.toUpperCase())).join(' ').replace(/\bSt\b/g, 'St').replace(/\bSts\b/g, 'Sts');
}

// ---------- propers lookup ----------
let PT = null, PS = null, PC = null, PW = null;
// Portuguese: the propers (collects, antiphons) through the translation table D.pt.tx, keyed by the English text
let PROP_EN = null, PROP_LANG = null, HY_EN = null;
function applyLang() {
  if (!D.propers) return;
  if (!PROP_EN) PROP_EN = D.propers;
  const lang = OPT.lang === 'pt' && D.pt && D.pt.tx ? 'pt' : 'en';
  if (lang === PROP_LANG) return;
  PROP_LANG = lang;
  if (!HY_EN && D.hymns) HY_EN = D.hymns;
  if (HY_EN) D.hymns = lang === 'pt' && D.pt.hymns ? { order: HY_EN.order, hymns: Object.fromEntries(Object.entries(HY_EN.hymns).map(([k, h]) => [k, D.pt.hymns[k] ? Object.assign({}, h, { html: D.pt.hymns[k], pt: true }) : h])) } : HY_EN;
  if (lang === 'en') D.propers = PROP_EN;
  else {
    const X = D.pt.tx, tr = s => (s && X[s]) || s;
    D.propers = PROP_EN.map(p => Object.assign({}, p, {
      collects: p.collects.map(c => Object.assign({}, c, c.text ? { text: tr(c.text) } : {}, c.title ? { title: tr(c.title) } : {}, c.note ? { note: tr(c.note) } : {})),
      antiphons: Object.fromEntries(Object.entries(p.antiphons || {}).map(([k, v]) => [k, v.map(a => a && a.text ? Object.assign({}, a, { text: tr(a.text) }) : a)]))
    }));
  }
  indexPropers();
}
function indexPropers() {
  PT = D.propers.filter(p => p.section === 'temporale');
  PS = D.propers.filter(p => p.section === 'sanctorale');
  PC = D.propers.filter(p => p.section === 'commons');
  PW = D.propers.filter(p => p.section === 'weekday');
}
function propT(title, sub) {
  if (title == null) return null;
  let i = PT.findIndex(p => p.title === title && (!sub || (p.subtitle || '').toUpperCase().startsWith(sub)));
  if (i < 0) i = PT.findIndex(p => p.title.startsWith(title));
  if (i < 0 && title === '') i = PT.findIndex(p => p.title === '' || p.subtitle === 'THE FIRST SUNDAY AFTER TRINITY');
  if (i < 0) return null;
  let p = PT[i];
  // titles split over two headings (e.g. SEPTUAGESIMA / THE THIRD SUNDAY BEFORE LENT)
  if (!p.collects.length && !Object.keys(p.antiphons).length && PT[i + 1]) p = merge(p, PT[i + 1]);
  return p;
}
function merge(a, b) { return Object.assign({}, a, { hymns: Object.assign({}, a.hymns, b.hymns), antiphons: Object.assign({}, a.antiphons, b.antiphons), collects: a.collects.concat(b.collects), notes: a.notes.concat(b.notes) }); }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function propMatch(L, n) {
  let best = L.find(p => norm(p.title) === n) || L.find(p => norm(p.title).startsWith(n.slice(0, 18))) || L.find(p => n.startsWith(norm(p.title).slice(0, 18)));
  if (!best) { const w = n.split(' ').filter(x => x.length > 3 && !['saint', 'bishop', 'priest', 'martyr', 'virgin', 'religious', 'doctor', 'church', 'martyrs'].includes(x)); const r = L.map(p => [p, w.filter(x => norm(p.title).includes(x)).length]).sort((a, b) => b[1] - a[1])[0]; best = r && r[1] ? r[0] : null; }
  return best;
}
function commonFor(ref) {
  const m = ref.match(/Common of ([^:.]+)(?::\s*([^.]*))?/); if (!m) return null;
  const key = norm(m[1]).replace(/^the /, '').split(' ').filter(x => x.length > 2);
  const g = PC.filter(c => c.group && key.every(k => norm(c.group).includes(k)));
  const want = m[2] ? norm(m[2]).replace(/^for (a |an |any )?/, '') : '';
  return (want && g.find(c => norm(c.title).includes(want))) || g.find(c => Object.keys(c.antiphons).length) || g[0] || null;
}
// the Common that fits a saint whose Proper the book does not print
function comumDe(PC, T, ET, nua) {
  const pickC = (g, t) => PC.find(x => x.group && norm(x.group).includes(g) && (!t || norm(x.title).includes(t)));
  let c = null;
  if (nua && /Our Lady|Blessed Virgin Mary/i.test(T)) c = PC.find(x => x.group === 'of the Blessed Virgin Mary');
  else if (/Innocents|Martyrs\b|& Companions/i.test(T)) c = pickC('martyrs', ET ? 'several martyrs in eastertide' : 'several martyrs out of eastertide');
  else if (/Martyr/i.test(T)) c = pickC('martyrs', /Pope|Bishop/i.test(T) ? 'martyr pope or bishop' : /Virgin/i.test(T) ? 'virgin martyr' : (ET ? 'one martyr in eastertide' : 'one martyr out of eastertide'));
  else if (/Doctor/i.test(T)) c = pickC('doctors');
  else if (/Pope|Bishop/i.test(T)) c = pickC('confessors', 'bishop');
  else if (/Priest/i.test(T)) c = pickC('confessors', 'priest');
  else if (/Abbot|Abbess/i.test(T)) c = pickC('holy men', 'abbot');
  else if (/Virgin/i.test(T)) c = pickC('virgins');
  else if (/St\.|Sts\.|Bl\./.test(T)) c = pickC('holy men', /Religious/i.test(T) ? 'religious' : 'any holy man');
  return c;
}
// the name in the place the Common leaves open (“blessed N.”, “especially N. (and N.)”), from the title of the day
function comNome(txt, s, P) {
  const full = P ? ptTitle(s.title) : titleCase(s.title), comp = /& Companions|e companheir/i.test(full);
  const OF = P ? /^(pap[ao]|bisp|presb[ií]ter|di[áa]con|virge|m[áa]rti|religios|abad|doutor|ap[óo]stol|eremit|confessor|e |o )/i : /^(pope|bishop|priest|deacon|virgin|martyr|religious|abbot|abbess|doctor|apostle|hermit|confessor|monk|& )/i;
  const nm = full.split(/,\s*/).filter((x, i) => i === 0 || !OF.test(x)).join(', ').replace(/^(Sts?\.|Bl\.|São|Santos?|Santas?|Bem-aventurad[oa]s?|Beat[oa]s?)\s+/i, '').replace(/ (VI|XXIII|II|I|X|VII)$/, '').trim();
  const nome = (P ? nm : nm.replace(/ & /g, ' and ')) + (comp ? P ? ' e companheiros' : ' and companions' : '');
  const tit = full.split(/,\s*/)[0].replace(/^St\. /, 'Saint ').replace(/^Bl\. /, 'Blessed ');
  const papa = /\bPope\b/.test(s.title);
  txt = txt.replace(/\bPope \(Bishop\)/g, papa ? 'Pope' : 'Bishop').replace(/\bPapa \(Bispo\)/g, papa ? 'Papa' : 'Bispo');
  return txt.replace(/\bN\. \((?:and|e) N\.\)/g, tit).replace(/\bN\. (?:and|e) N\./g, nome).replace(/\bN\.(?=[ ,;)])/g, nome);
}
function propS(s, depth) {
  if (!s) return null;
  const n = norm(s.title);
  let best = propMatch(PS.filter(p => p.date === s.date), n);
  if (!best) { // printed under a neighbouring date heading
    const [m, d] = s.date.split('-').map(Number);
    const near = PS.filter(p => p.date && p.date.slice(0, 2) === s.date.slice(0, 2) && Math.abs(+p.date.slice(3) - d) <= 3);
    const c = near.find(p => norm(p.title) === n) || near.find(p => norm(p.title).startsWith(n.slice(0, 22)));
    if (c) best = c;
  }
  if (!best && s.common) best = { title: s.title, date: s.date, section: 'sanctorale', hymns: {}, antiphons: {}, collects: [], notes: ['From the Common ' + s.common + '.'], other: [], notPrinted: true, added: s.added };
  if (!best) return null;
  best = Object.assign({}, best);
  const hasCol = p => p.collects.some(x => x.text && !/ \* /.test(x.text));
  // Vide supra / infra
  const vide = best.notes.find(x => /^Vide (supra|infra),/.test(x));
  if (vide && !depth) {
    const m = vide.match(/(\d+) (\w+)/);
    if (m) { const dd = String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0') + '-' + m[1].padStart(2, '0'); const o = propS({ date: dd, title: s.title }, 1); if (o) { if (!hasCol(best)) best.collects = o.collects; if (!Object.keys(best.antiphons).length) best.antiphons = o.antiphons; if (!Object.keys(best.hymns).length) best.hymns = o.hymns; best.videFrom = dd; } }
  }
  // From the Common ...
  const ref = best.notes.find(x => /^From the Common/.test(x));
  if (ref) {
    const c = commonFor(ref);
    if (c) {
      if (!Object.keys(best.antiphons).length) best.antiphons = Object.keys(c.antiphons).length ? c.antiphons : (PC.find(x => x.group === c.group && Object.keys(x.antiphons).length) || c).antiphons;   // “On the Anniversary” has them at the head of the Common
      if (!hasCol(best) && hasCol(c)) best.collects = c.collects.filter(x => x.text && !/ \* /.test(x.text)).slice(0, 1).map(x => ({ text: x.text.replace(/\bN\.(?=[ ,])/g, 'N.') }));
      best.commonUsed = (c.group || '') + (c.title !== c.group ? ': ' + c.title : '');
    }
  }
  return best;
}
function weekdayProp(w) { return PW.find(p => p.title === WDL[w]); }
function antiOne(list, t) {
  if (!list || !list.length) return null;
  const e = t && t.easter;
  const pick = list.find(a => a.when && (e ? /Easter/i.test(a.when) : t && t.season === 'Advent' ? /Advent/i.test(a.when) : false));
  const x = (pick || list[0]).text;   // “(Alleluia.)” of the Commons: silent from Septuagesima to the Vigil, said without the brackets in Eastertide
  return t && (t.prelent || t.lent || t.triduum) ? x.replace(/\s*\(al+eluia[^)]*\)\s*$/i, '') : e ? x.replace(/\((al+eluia[^)]*)\)\s*$/i, '$1') : x;
}

// ---------- lectionary ----------
function lectEntry(name, sanct) {
  const L = sanct ? D.lect.sanctorale : D.lect.temporale;
  return L.find(e => e.name === name) || L.find(e => (e.date || '') + ' ' + e.name === name) || L.find(e => e.date === name);
}
function lectDay(key) {
  if (!key) return null;
  const e = lectEntry(key[0]);
  if (!e) return null;
  if (key[2] === 'eccles') { const e2 = lectEntry('Trinity 25/26'); const x = e2 && e2.days.find(y => y.day === key[1]); return x ? Object.assign({ entry: e2.name }, x) : null; }
  let dd = e.days.find(x => x.day === key[1]) || (key[1] === 'Sun' && e.days.find(x => x.day === 'day')) || (key[1] === 'day' && e.days[0]);
  return dd ? Object.assign({ entry: e.name }, dd) : null;
}
const MONABBR = { '01': 'Jan', '02': 'Feb', '03': 'March', '04': 'April', '05': 'May', '06': 'June', '07': 'July', '08': 'Aug', '09': 'Sept', '10': 'Oct', '11': 'Nov', '12': 'Dec' };
function sanctLect(s, eve) {
  if (!s) return null;
  if (/^of the Dedication/.test(s.common || '')) { const e = lectEntry('Common of the Dedication of a Church & Its Anniversary', true); return e ? e.days[eve ? 1 : 0] : null; }
  const [m, d] = (s.lectDate || s.date).split('-'); const tag = MONABBR[m] + ' ' + (+d);
  const L = D.lect.sanctorale;
  let i = L.findIndex(e => e.date && e.date.split(' / ').some(x => x.replace(/ \[.*\]/, '') === tag));
  if (i < 0) return null;
  if (eve) { const e = L[i - 1]; return e && /^Eve of/.test(e.name) ? e.days[0] : null; }
  return L[i].days[0];
}
function lessonsFor(day) { // returns {mp, ep, L1..E2}
  if (!day) return {};
  const f = frame(day.date || new Date()), ld = day;
  let L = ld.lessons;
  if (ld.years) L = ld.years[f.lectYear] || ld.years.I;
  return Object.assign({ mp: ld.psalms && ld.psalms.mp, ep: ld.psalms && ld.psalms.ep, alt: ld.psalms_alt }, L || {});
}



// ---------- Portuguese names and the CNBB name of the day ----------
const PTW = { Sunday: 'domingo', Monday: 'segunda-feira', Tuesday: 'terça-feira', Wednesday: 'quarta-feira', Thursday: 'quinta-feira', Friday: 'sexta-feira', Saturday: 'sábado' };
const PTN = { First: 1, Second: 2, Third: 3, Fourth: 4, Fifth: 5, Sixth: 6, Seventh: 7, Eighth: 8, Ninth: 9, Tenth: 10, Eleventh: 11, Twelfth: 12, Thirteenth: 13, Fourteenth: 14, Fifteenth: 15, Sixteenth: 16, Seventeenth: 17, Eighteenth: 18, Nineteenth: 19, Twentieth: 20 };
const PTFIX = { 'Ash Wednesday': 'Quarta-feira de Cinzas', 'Christmas Eve': 'Véspera de Natal', 'Easter Day': 'Dia de Páscoa', 'Good Friday': 'Sexta-feira Santa', 'Holy Saturday': 'Sábado Santo', 'Maundy Thursday': 'Quinta-feira Santa', 'Our Lord Jesus Christ, King of the Universe': 'Nosso Senhor Jesus Cristo, Rei do Universo', 'Quinquagesima': 'Quinquagésima', 'Septuagesima': 'Septuagésima', 'Sexagesima': 'Sexagésima', 'Solemnity of Mary, the Holy Mother of God': 'Solenidade de Maria, Santa Mãe de Deus', 'The Ascension of the Lord': 'Ascensão do Senhor', 'The Baptism of the Lord': 'Batismo do Senhor', 'The Day of Pentecost (Whitsunday)': 'Dia de Pentecostes', 'The Epiphany of the Lord': 'Epifania do Senhor', 'The Holy Family of Jesus, Mary, and Joseph': 'Sagrada Família de Jesus, Maria e José', 'The Holy Innocents, Martyrs': 'Santos Inocentes, mártires', 'The Most Holy Body and Blood of Christ (Corpus Christi)': 'Santíssimo Corpo e Sangue de Cristo (Corpus Christi)', 'The Most Sacred Heart of Jesus': 'Sacratíssimo Coração de Jesus', 'The Nativity of the Lord (Christmas Day)': 'Natividade do Senhor (Dia de Natal)', 'Trinity Sunday': 'Domingo da Santíssima Trindade', 'St. John, Apostle & Evangelist': 'São João, apóstolo e evangelista', 'St. Stephen, the First Martyr': 'Santo Estêvão, o primeiro mártir' };
const ORDM = ['', 'Primeiro', 'Segundo', 'Terceiro', 'Quarto', 'Quinto', 'Sexto', 'Sétimo', 'Oitavo', 'Nono', 'Décimo'];
function ordPT(k, fem) {
  const u = k % 10, d = Math.floor(k / 10), U = ORDM[u] || '', T = ['', 'Décimo', 'Vigésimo', 'Trigésimo'][d] || '';
  let s = d ? (T + (u ? ' ' + U : '')) : U;
  return fem ? s.split(' ').map(w => w.replace(/o$/, 'a')).join(' ') : s;
}
function ptTemporal(n) {
  if (PTFIX[n]) return PTFIX[n];
  let m;
  const W = x => PTW[x] || x, N = x => PTN[x] || (x.startsWith('Twenty-') ? 20 + (PTN[x.slice(7)] || 0) : x);
  if ((m = n.match(/^(\d+) (January|December)(, within the Octave of Christmas)?$/))) return m[1] + ' de ' + (m[2] === 'January' ? 'janeiro' : 'dezembro') + (m[3] ? ', na oitava do Natal' : '');
  if ((m = n.match(/^Palm Sunday/))) return 'Domingo de Ramos';
  if ((m = n.match(/^(\w+) in Passion Week \(St\. Mary in Passiontide\)$/))) return W(m[1]) + ' da Semana da Paixão (Santa Maria no Tempo da Paixão)';
  if ((m = n.match(/^Ember (\w+) in (Advent|Lent|September|Whitsun Week)$/))) return W(m[1]) + ' das Têmporas ' + { Advent: 'do Advento', Lent: 'da Quaresma', September: 'de setembro', 'Whitsun Week': 'da Semana de Pentecostes' }[m[2]];
  if ((m = n.match(/^Rogation (\w+)/))) return W(m[1]) + ' de Rogações';
  if ((m = n.match(/^The ([\w-]+) Sunday (after Trinity|after the Epiphany|in Lent|of Advent|of Easter)( \(.*\))?$/))) {
    const k = N(m[1]), suf = { 'after Trinity': 'depois da Trindade', 'after the Epiphany': 'depois da Epifania', 'in Lent': 'da Quaresma', 'of Advent': 'do Advento', 'of Easter': 'da Páscoa' }[m[2]];
    return ordPT(k) + ' Domingo ' + suf + (m[3] ? (/Passion/.test(m[3]) ? ' (Domingo da Paixão)' : ' (Domingo depois da Ascensão)') : '');
  }
  if ((m = n.match(/^(\w+) in the ([\w-]+) Week (after Trinity|after the Epiphany|of Advent|of Easter|of Lent)$/))) {
    const k = N(m[2]);
    return W(m[1]) + ' da ' + ordPT(k, true) + ' Semana ' + { 'after Trinity': 'depois da Trindade', 'after the Epiphany': 'depois da Epifania', 'of Advent': 'do Advento', 'of Easter': 'da Páscoa', 'of Lent': 'da Quaresma' }[m[3]];
  }
  if ((m = n.match(/^(\w+) (after|before|in) (.*)$/))) {
    const tail = { 'Ash Wednesday': 'depois da Quarta-feira de Cinzas', Quinquagesima: 'depois da Quinquagésima', Septuagesima: 'depois da Septuagésima', Sexagesima: 'depois da Sexagésima', 'Trinity Sunday': 'depois do Domingo da Santíssima Trindade', 'the Ascension': 'depois da Ascensão', 'the Epiphany': 'depois da Epifania', Advent: 'antes do Advento', 'Holy Week': 'da Semana Santa', 'Passion Week': 'da Semana da Paixão', 'Whitsun Week': 'da Semana de Pentecostes', 'the Octave of Easter': 'na oitava da Páscoa' }[m[3]];
    if (tail) return W(m[1]) + ' ' + tail;
  }
  return n;
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const CMPT = { 'of the Dedication of A Church & Its Anniversary': 'da Dedicação de uma igreja e do seu aniversário', 'of the Dedication of a Church & Its Anniversary': 'da Dedicação de uma igreja e do seu aniversário', 'On the Day of Dedication': 'No dia da dedicação', 'On the Anniversary': 'No aniversário', 'of the Blessed Virgin Mary': 'da bem-aventurada Virgem Maria', 'For Votive Offices of St. Mary': 'Para os ofícios votivos de Santa Maria', 'on Saturdays and Other Occasions:': 'aos sábados e em outras ocasiões', 'From Advent to Christmas': 'Do Advento ao Natal', 'From Christmas to Candlemas': 'Do Natal à Candelária', 'From Candlemas to Advent': 'Da Candelária ao Advento', 'of Martyrs': 'dos Mártires', 'For One Martyr, out of Eastertide': 'Para um mártir, fora do Tempo Pascal', 'For One Martyr, in Eastertide': 'Para um mártir, no Tempo Pascal', 'For a Martyr Pope or Bishop': 'Para um mártir papa ou bispo', 'For a Martyr Bishop': 'Para um mártir bispo', 'For a Virgin Martyr': 'Para uma virgem mártir', 'For Several Martyrs, out of Eastertide': 'Para vários mártires, fora do Tempo Pascal', 'For Several Martyrs, in Eastertide': 'Para vários mártires, no Tempo Pascal', 'of Confessors': 'dos Confessores', 'For a Bishop': 'Para um bispo', 'For a Priest': 'Para um presbítero', 'For a Missionary:': 'Para um missionário', 'For a Missionary': 'Para um missionário', 'of Doctors of the Church': 'dos Doutores da Igreja', 'of Virgins': 'das Virgens', 'of Holy Men & Women': 'dos Santos e Santas', 'For Any Holy Man': 'Para um santo', 'For Any Matron or Holy Woman': 'Para uma santa', 'For Religious': 'Para religiosos', 'For an Abbot or Abbess': 'Para um abade ou abadessa', 'For an Educator': 'Para um educador' };
function commonPT(s) { return String(s).split(': ').map(x => CMPT[x] || CMPT[x.replace(/^the /, '')] || x).join(': '); }
function ptTitle(title) { const P = D.pt && D.pt.sanct; return (P && P[title]) || titleCase(title); }
function ptName(res) {
  if (res.sanct) return ptTitle(res.sanct.title);
  if (res.t.sanctEntry && PTFIX[res.t.name] == null) return ptTitle(res.t.sanctEntry.title);
  return cap(ptTemporal(res.t.name));
}
const ROM = n => { const r = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, l] of r) while (n >= v) { s += l; n -= v; } return s; };
function cnbbName(d) {
  const f = frame(d), w = d.getUTCDay(), sun = add(d, -w), WD = cap(PTW[WDL[w]] || '');
  const wk = (k, tail) => w ? `${WD} da ${ROM(k)} Semana ${tail}` : `${ROM(k)} Domingo ${tail}`;
  if (iso(d) === iso(f.asc)) return 'Ascensão do Senhor';
  if (d < f.xmas) { if (iso(d) === iso(add(f.xmas, -1))) return 'Véspera do Natal'; return wk(Math.floor(diff(d, f.A1) / 7) + 1, 'do Advento'); }
  const md_ = md(d);
  if (md_ === '12-25') return 'Natal do Senhor';
  if (md_ === '01-01') return 'Santa Maria, Mãe de Deus';
  if (iso(d) === iso(f.bapt)) return 'Batismo do Senhor';
  if (d > f.xmas && md_ >= '12-26' && md_ <= '12-31') return WD + ' da Oitava do Natal';
  if (d <= f.bapt) return (!w && md_ >= '01-02' && md_ <= '01-08') ? 'Epifania do Senhor' : w ? WD + ' do Tempo do Natal' : 'Domingo do Tempo do Natal';
  if (d < f.ash) { const b = add(f.bapt, -f.bapt.getUTCDay()); return wk(diff(sun, b) / 7 + 1, 'do Tempo Comum'); }
  if (iso(d) === iso(f.ash)) return 'Quarta-feira de Cinzas';
  if (d < add(f.ash, 4)) return WD + ' depois das Cinzas';
  if (d < f.palm) return wk(diff(sun, add(f.ash, 4)) / 7 + 1, 'da Quaresma');
  if (iso(d) === iso(f.palm)) return 'Domingo de Ramos e da Paixão do Senhor';
  if (d < f.E) return WD + ' da Semana Santa';
  if (iso(d) === iso(f.E)) return 'Domingo da Páscoa';
  if (d < add(f.E, 7)) return WD + ' da Oitava da Páscoa';
  if (d < f.pent) return wk(diff(sun, f.E) / 7 + 1, 'da Páscoa');
  if (iso(d) === iso(f.pent)) return 'Domingo de Pentecostes';
  if (iso(d) === iso(f.trin)) return 'Santíssima Trindade';
  if (iso(d) === iso(f.ckng)) return 'Nosso Senhor Jesus Cristo, Rei do Universo';
  return wk(34 - diff(f.ckng, sun) / 7, 'do Tempo Comum');
}

// ---------- what the Church asks (United States / Canada, Ordinariate of the Chair of St. Peter) ----------
function observances(d) {
  const c = celebration(d), t = c.t, f = t.f, w = t.w, out = [];
  const m = d.getUTCMonth() + 1, day = d.getUTCDate(), US = OPT.region === 'US';
  const sol = c.rank === 'Solemnity' || c.prec <= 3 && !/Commemoration/.test(c.rank);
  const isI = x => x && iso(x) === iso(d);
  let hdo = null;
  if (m === 12 && day === 25) hdo = 'Christmas';
  else if (m === 1 && day === 1) hdo = 'Mary, Mother of God';
  else if (isI(f.asc) && OPT.ascension === 'thursday') hdo = 'asc';
  else if (US && m === 8 && day === 15) hdo = 'Assumption';
  else if (US && m === 11 && day === 1) hdo = 'All Saints';
  else if (US && ((m === 12 && day === 8 && w !== 0) || (m === 12 && day === 9 && w === 1))) hdo = 'Immaculate Conception';
  if (OPT.region === 'BR') return obsBR(d, c, t, f, w, m, day, sol);
  if (w === 0) out.push({ k: 'mass', t: 'Sunday: take part in Mass, on the day or on Saturday evening.' });
  else if (hdo === 'asc') out.push({ k: 'mass', t: 'Holy day of obligation, kept on its traditional date, forty days after Easter, by the Ordinariate’s decree of 2016.' });
  else if (hdo) out.push({ k: 'mass', t: 'Holy day of obligation: take part in Mass, on the day or on the evening before.' });
  if (t.ashwed || /Good Friday/.test(t.name)) out.push({ k: 'fast', t: 'Fast and abstinence from meat. Fasting (18 to 59): one full meal, and two smaller meals that together do not equal a full meal. Abstinence (14 and over).' });
  else if (t.triduum && w === 6) out.push({ k: 'fast', voto: true, t: 'The Paschal fast is commended until the Easter Vigil.' });
  else if (w === 5 && (t.lent || t.passiontide) && !sol) out.push({ k: 'abstain', t: 'Abstinence from meat (14 and over), as on every Friday of Lent.' });
  else if (w === 5 && !sol && t.ember && (t.season === 'Advent' || /September/.test(t.name))) out.push({ k: 'abstain', t: 'Ember Friday: abstinence of obligation in the Ordinariate, by the Bishop’s decree.' });
  else if (w === 5 && sol) out.push({ k: 'none', t: t.easter && t.octave ? 'Octave of Easter: no Friday abstinence.' : 'A Solemnity: no Friday abstinence.' });
  else if (w === 5) out.push({ k: 'penance', t: 'A day of penance. Abstinence from meat is especially recommended; another act of penance, prayer or charity may be chosen instead.' });
  if (t.ember) out.push({ k: 'ember', t: 'Ember Day: a traditional day of fasting and prayer.' });
  if (t.rogation) out.push({ k: 'rogation', t: 'Rogation Day: a traditional day of prayer for the harvest.' });
  if (US && d >= add(f.E, -42) && d <= f.trin) out.push({ k: 'duty', t: 'Easter duty: the season for receiving Holy Communion at least once in the year.' });
  return out;
}

// Brazil (CNBB): days of precept and penance
function obsBR(d, c, t, f, w, m, day, sol) {
  const out = [];
  const hdo = (m === 12 && day === 25) || (m === 1 && day === 1) || (m === 12 && day === 8) || iso(d) === iso(f.corpus) || (m === 11 && day === 1 && w === 6); // All Saints on its own Saturday, before All Souls on the Sunday
  if (w === 0) out.push({ k: 'mass', t: 'Domingo: participar da Missa, no dia ou na tarde de sábado.' });
  else if (hdo) out.push({ k: 'mass', t: 'Dia de preceito no Brasil: participar da Missa, no dia ou na tarde da véspera.' });
  // The signs say the law of the Code (can. 1250 to 1252), by the user's word; the sheet (penitencia.js) adds what the conference allows.
  // CNBB, complementary legislation to can. 1251 and 1253: on Ash Wednesday and Good Friday the faithful may exchange the abstinence (not the fast); on every other Friday, Lent's too, meat, another food or another penance
  if (t.ashwed || /Good Friday/.test(t.name)) out.push({ k: 'fast', t: 'Jejum (dos 18 aos 59 anos) e abstinência de carne (a partir dos 14 anos).' });
  else if (t.triduum && w === 6) out.push({ k: 'fast', voto: true, t: 'Recomenda-se o jejum pascal até a Vigília da Páscoa.' });
  else if (w === 5 && (t.lent || t.passiontide) && !sol) out.push({ k: 'abstain', t: 'Sexta-feira da Quaresma: abstinência de carne (a partir dos 14 anos).' });
  else if (w === 5 && sol) out.push({ k: 'none', t: t.easter && t.octave ? 'Oitava da Páscoa: não há abstinência de sexta-feira.' : 'Solenidade: não há abstinência de sexta-feira.' });
  else if (w === 5) out.push({ k: 'penance', t: 'Sexta-feira, dia de penitência: abstinência de carne (a partir dos 14 anos).' });
  if (t.ember) out.push({ k: 'ember', t: 'Têmporas (nas datas do calendário de 1962): dia tradicional de jejum e oração.' });
  if (t.litMaior) out.push({ k: 'rogation', t: 'Rogações maiores (Ladainha Maior), no dia de São Marcos: procissão com a Ladainha de Todos os Santos, pelos frutos da terra.' });
  else if (t.rogation) out.push({ k: 'rogation', t: 'Rogações menores: dia tradicional de oração pelas colheitas, antes da Ascensão.' });
  if (c.sanct && c.sanct.cnbbMoved) { const [mm, dd] = c.sanct.cnbbMoved.split('-'); out.push({ k: 'note', t: `Transferida de ${+dd}/${+mm} para o domingo, conforme a CNBB.` }); }
  if (m === 11 && day === 1 && w === 6) out.push({ k: 'note', t: 'Todos os Santos guarda-se hoje, e não no domingo, porque amanhã, 2 de novembro, é o dia de Finados.' });
  if (c.sanct && (c.sanct.regions || []).includes('BR')) out.push({ k: 'note', t: 'Próprio do Brasil.' });
  if (iso(d) === iso(f.asc)) out.push({ k: 'note', t: 'No Brasil, a Ascensão celebra-se no domingo, conforme a CNBB.' });
  return out;
}

// ---------- public: compute the plan for an office ----------
// the Eves that the Table of Lessons names otherwise than their feast
const EVEOF = { 'Christmas 1 (Holy Family)': 'Eve of Christmas 1', 'Sacred Heart of Jesus': 'Eve of the Sacred Heart' };
function plan(d, office) {
  const c = celebration(d), t = c.t;
  const o = { date: d, office, c, t };
  let evCel = c; // whose propers govern the evening
  if (office === 'evening' || office === 'compline') {
    const n = celebration(add(d, 1));
    if (n.hasFE && (n.prec < c.prec || ((t.xEve || (t.octave && t.w === 6)) && n.prec === c.prec))) { evCel = n; o.firstEvensong = true; } // Christmas Eve: First Evensong of the Nativity even on the Fourth Sunday of Advent
  }
  const cel = office === 'evening' || office === 'compline' ? evCel : c;
  o.cel = cel;
  const ct = cel.t;
  // propers
  const pT = ct.prop ? (propT(ct.prop[0], ct.propSub) || propT(ct.prop[1])) : null;
  const pTsun = ct.prop ? (propT(ct.prop[ct.prop.length - 1]) || pT) : null;
  let pS = cel.sanct ? propS(cel.sanct) : (ct.sanctEntry ? propS(ct.sanctEntry) : null);
  const sObj = cel.sanct || ct.sanctEntry;
  const hasCol = p => !!(p && p.collects && p.collects.some(x => x.text && !/ \* /.test(x.text)));
  // a feast in Brazil whose Proper the book prints for a memorial, with the Collect alone: antiphons and hymns from the Common
  const nua = !!(sObj && pS && hasCol(pS) && cel.prec <= 7 && !Object.keys(pS.antiphons || {}).length && !Object.keys(pS.hymns || {}).length && !pS.commonUsed && !sObj.moveable);
  if (sObj && (!pS || !hasCol(pS) || nua) && !sObj.moveable) { // Proper not printed in the 2020 book: use the fitting Common
    const T = sObj.title, ET = ct.easter;
    const c = comumDe(PC, T, ET, nua);
    if (c) {
      const base = pS || {};
      const cc = hasCol(c) ? c : (PC.find(x => x.group === c.group && hasCol(x)) || c);
      pS = Object.assign({ hymns: {}, notes: [], other: [] }, base, { antiphons: Object.keys(base.antiphons || {}).length ? base.antiphons : c.antiphons, collects: hasCol(base) ? base.collects : cc.collects.filter(x => x.text && !/ \* /.test(x.text)).slice(0, 1), soAnt: nua, commonUsed: (c.group || '') + (c.title !== c.group ? ': ' + c.title : ''), notPrinted: !base.title || !!base.notPrinted });
      if (/Innocents/.test(T)) pS.collects = pS.collects.map(x => Object.assign({}, x, { text: x.text.replace('blessed N. and N., thy', 'the blessed Innocents, thy').replace('bem-aventurados N. e N., vossos', 'bem-aventurados Inocentes, vossos') })); // the names the Common leaves open
    } else if (!pS) o.noProper = true;
  }
  if (o.firstEvensong) { // vigils printed separately
    const V = { 'THE ASCENSION OF THE LORD': 'THE VIGIL OF THE ASCENSION', 'THE DAY OF PENTECOST': 'THE VIGIL OF PENTECOST' }; // not the Epiphany: its First Evensong is printed with the feast (p. 303)
    if (ct.prop && V[ct.prop[0]]) o.vigil = propT(V[ct.prop[0]]);
    if (ct.prop && ct.prop[0] === 'THE NATIVITY OF THE LORD:' && ct.propSub === 'CHRISTMAS DAY') o.vigil = propT('THE NATIVITY OF THE LORD:', 'CHRISTMAS EVE');
  }
  o.pT = pT; o.pS = pS;
  const P = pS || pT;
  // antiphons
  const hourKey = office === 'morning' ? 'M' : (o.firstEvensong ? 'FE' : 'SE');
  const cant = office === 'morning' ? 'ben' : 'mag';
  const look = (p) => p && (p.antiphons[hourKey + '_' + cant] || p.antiphons[(office === 'morning' ? 'M' : 'E') + '_' + cant] || (office !== 'morning' && p.antiphons['FE_' + cant] && !o.firstEvensong && p.antiphons['E_' + cant]) || p.antiphons[hourKey + '_ant'] || p.antiphons[(office === 'morning' ? 'M' : 'E') + '_ant']);
  let ant = look(pS) || (o.vigil && o.vigil.antiphons['FE_mag']) || look(pT);
  { // the 'O' antiphons: evenings of 17-23 December, whatever is celebrated
    const dm = d.getUTCMonth() === 11 ? d.getUTCDate() : 0;
    if (office !== 'morning' && dm >= 17 && dm <= 23) { const op = propT(dm + ' DECEMBER'); if (op) ant = op.antiphons['SE_mag'] || op.antiphons['E_mag'] || ant; }
  }
  if (!look(pS) && !ct.sunday && cel.prec >= 10 && ['Trinity', 'Epiphany', 'Pre-Lent'].includes(ct.season) && !(ct.season === 'Epiphany' && ct.lect && ct.lect[0] === 'Epiphany')) { const wp = weekdayProp(ct.w); if (wp && wp.antiphons[(office === 'morning' ? 'M' : 'E') + '_' + cant]) ant = wp.antiphons[(office === 'morning' ? 'M' : 'E') + '_' + cant]; }
  if (!ant && pTsun) ant = look(pTsun);
  o.antiphon = antiOne(ant, ct);
  // hymn (proper)
  const hy = P && (P.hymns[hourKey] || P.hymns[office === 'morning' ? 'M' : 'E']);
  // Directory 20: a hymn on Sundays, Solemnities and Feasts; on other days only where the day has hymns of its own
  // (Easter Octave, Whitsun Week) or when the setting asks for the seasonal hymns every day
  const festal = cel.prec <= 7 || (cel.t.sunday && !cel.sanct) || o.firstEvensong || OPT.hymns === 'always' || (cel.t.xEve && office === 'morning'); // Vox clara also on 24 December
  const ownT = !pS && pT && cel.t.prop && pT.title === cel.t.prop[0] && /^(EMBER )?(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY) IN (THE OCTAVE OF EASTER|WHITSUN WEEK)/.test(pT.title);
  o.hymn = hy || (o.vigil && o.firstEvensong && (o.vigil.hymns.FE || o.vigil.hymns.E)) || (pT && !pS && (festal || ownT) && (pT.hymns[hourKey] || pT.hymns[office === 'morning' ? 'M' : 'E'])) || null;
  if (o.hymn && !festal && !ownT) o.hymn = null;
  if (o.hymn && /^Letabundus or /.test(o.hymn)) o.hymn = ct.prelent || ct.lent ? 'Quod chorus vatum' : 'Letabundus';   // “After Septuagesima, the hymn Quod chorus vatum is used instead”
  if (!o.hymn && cel.t.xEve && office === 'morning' && !cel.sanct) o.hymn = 'Vox clara ecce intonat';
  // “Every day” setting: a memorial without hymns of its own takes those of the fitting Common (Hymnody pp. 592–615)
  if (!o.hymn && OPT.hymns === 'always' && cel.sanct && office !== 'compline') {
    const T = cel.sanct.title, M = office === 'morning';
    const pair = /Virgin/i.test(T) && /Martyr/i.test(T) ? ['Jesu, corona Virginum', 'Quid sacram Virgo'] : /Virgin/i.test(T) ? ['Jesu, corona Virginum', 'Virginis proles']
      : /Martyrs/i.test(T) ? ['Rex gloriose Martyrum', 'Sanctorum meritis'] : /Martyr/i.test(T) ? ['Deus tuorum militum', 'Martyr Dei, qui unicum']
      : /Doctor/i.test(T) ? ['Vox succensa Deo', 'O qui perpetuus nos'] : /Bishop|Pope/i.test(T) ? ['Jesu, Redemptor omnium', 'Christe, pastorum']
      : /Priest|Deacon|Missionar/i.test(T) ? ['Jesu, corona celsior', 'Iste confessor'] : /Abbot|Abbess|Monk|Hermit/i.test(T) ? ['Quid tu, relictis urbibus', 'Tua beandos gloria']
      : /Religious|Matron|Queen|Widow|Woman/i.test(T) ? ['Fortem virili pectore', 'Ardet Deo quae femina'] : null;
    if (pair) { o.hymn = pair[M ? 0 : 1]; o.hymnFromCommon = true; }
  }
  // Sundays after Trinity at Mattins: Ecce iam noctis until 27 September, Primo dierum omnium from 28 September (Hymnody pp. 523–524)
  if (o.hymn && /Ecce iam noctis/.test(o.hymn) && /Primo dierum/.test(o.hymn)) { const m = md(d); o.hymn = (m >= '09-28' && m <= '11-26') ? 'Primo dierum omnium' : 'Ecce iam noctis'; }
  if (!o.hymn && pS && pS.commonUsed && (cel.prec <= 7 || OPT.hymns === 'always') && office !== 'compline') { // hymns of the Common
    const g = norm(pS.commonUsed.split(':')[0]).replace(/^of /, ''); const want = office === 'morning' ? 'mattins' : 'evensong';
    const H = Object.values(D.hymns.hymns).filter(h => /Commons/.test(h.section || '') && norm(h.group || '').includes(g.split(' ').slice(-1)[0]));
    const h = H.find(h => norm(h.context || '').includes(want)) || H[0]; if (h) { o.hymn = h.title; o.hymnFromCommon = true; }
  }
  // collects
  const cols = [];
  const pick = p => p && p.collects.filter(x => x.text && !x.label && !x.alt && !/ \* /.test(x.text))[0];
  { // Invitatory anthems (Christmas octave, Good Friday, Easter octave, Whitsun week)
    const inXmas = ct.season === 'Christmas' && ct.date >= ct.f.xmas && ct.date <= add(ct.f.xmas, 7);
    const cand = [pT, pTsun, ct.prop && propT(ct.prop[ct.prop.length - 1]), inXmas && propT('THE NATIVITY OF THE LORD:', 'CHRISTMAS DAY')].filter(Boolean); // Directory 14: through the Christmas Octave, saints' days included
    for (const p of cand) { const a = p.collects.find(x => x.text && / \* /.test(x.text) && !x.label); const n = (p.other || []).concat(p.notes || []).some(x => /in place of the Venite/.test(typeof x === 'string' ? x : x.text || '')); if (a && n) { o.anthem = a.text; break; } }
    if (o.anthem && !(ct.octave || ct.whitsun || (ct.season === 'Christmas' && ct.date <= add(ct.f.xmas, 7)) || /Good Friday|Easter Day|Pentecost/.test(ct.name))) o.anthem = null;
  }
  // the three Rogation Days before the Ascension: their own Collects, printed after that of the Sixth Sunday of Easter
  const pRog = cel === c && ct.rogation && !ct.litMaior && !cel.sanct ? propT('THE SIXTH SUNDAY OF EASTER') : null, cRog = pRog ? pRog.collects.filter(x => x.text && !/ \* /.test(x.text)).slice(1) : [];
  // Saint John the Baptist, Saints Peter and Paul, the Assumption: the first Collect is that of the Eve, the second “On the Day”
  const doDia = !o.firstEvensong && pS && (pS.notes || []).some(x => /^On the Day:/.test(x)) ? pS.collects.filter(x => x.text && !x.label && !x.alt && !/ \* /.test(x.text))[1] : null;
  const main = cRog[0] || doDia || pick(pS) || pick(o.vigil) || pick(pT) || pick(pTsun);
  // “Or:”, “Or one of these Collects:”: the others the Proper prints for the day, offered beside the first
  const daMain = main && [pS, o.vigil, pT, pTsun].find(p => p && p.collects.includes(main)), outras = cRog.length ? cRog.slice(1).map(x => x.text) : daMain && !daMain.commonUsed && !/SIXTH SUNDAY OF EASTER/.test(daMain.title) ? daMain.collects.filter(x => x !== main && x.alt && x.text).map(x => x.text) : [];
  const PTL = OPT.lang === 'pt';
  if (main) cols.push({ title: cel.label || cel.name, text: main.text, ou: outras, note: pS && pS.commonUsed && !pS.soAnt ? (PTL ? (pS.notPrinted ? 'O Próprio deste dia não vem impresso no livro; do Comum ' : 'Do Comum ') + commonPT(pS.commonUsed) + '.' : (pS.notPrinted ? 'The Proper for this day is not printed in the book; from the Common ' : 'From the Common ') + pS.commonUsed + '.') : (o.noProper ? (PTL ? 'Não há Próprio impresso para esta observância; diz-se a Coleta do tempo.' : 'No Proper is printed for this observance; the Collect of the season is said.') : null) });
  if (pS && !cel.sanct && ct.sanctEntry) {/* octave saints */}
  for (const m of c.commemorations) { if (!m.ember && cel !== c && cel.prec <= 7) continue; /* at the First Evensong of a Sunday or a solemnity the day that ends is no longer commemorated */ if (m.ember) { const pe = pick(propT(c.t.prop[0])); if (pe && office !== 'compline') cols.push({ title: (PTL ? 'Comemoração: ' + cap(ptTemporal(m.title)) : 'Commemoration: ' + m.title), text: pe.text, optional: true }); continue; } let x = pick(propS(m)); if (!x && /St\.|Sts\.|Ss\.|Bl\./.test(m.title) && !m.moveable) { const k = comumDe(PC, m.title, ct.easter, false), kk = k && (hasCol(k) ? k : PC.find(z => z.group === k.group && hasCol(z))), y = kk && kk.collects.find(z => z.text && !/ \* /.test(z.text)); if (y) x = Object.assign({}, y); } if (x && office !== 'compline') cols.push({ nomeDe: m, title: PTL ? 'Comemoração: ' + ptTitle(m.title) : 'Commemoration: ' + titleCase(m.title), text: x.text, optional: true }); }
  if (ct.season === 'Advent' && !(ct.sunday && ct.week === 1)) { const a1 = pick(propT('THE FIRST SUNDAY OF ADVENT')); if (a1 && !cols.some(x => x.text === a1.text)) cols.push({ title: PTL ? 'Primeiro Domingo do Advento' : 'The First Sunday of Advent', text: a1.text, note: PTL ? 'Pode repetir-se todos os dias do Advento, depois da Coleta do dia.' : 'May be repeated every day of Advent, after the Collect of the Day.' }); }
  if (ct.lent && !ct.ashwed && !ct.holyweek && !ct.triduum) { const aw = pick(propT('THE FIRST DAY OF LENT')); if (aw && !cols.some(x => x.text === aw.text)) cols.push({ title: PTL ? 'Quarta-feira de Cinzas' : 'Ash Wednesday', text: aw.text, note: PTL ? 'Pode dizer-se todos os dias da Quaresma, depois da Coleta do dia, até o Domingo de Ramos.' : 'May be said every day in Lent, after the Collect of the Day, until Palm Sunday.' }); }
  if (ct.ember && ct.oDay && cel === c && !cel.sanct && office !== 'compline') { const pe = propT(ct.prop[1]), x = pick(pe); if (x && !cols.some(y => y.text === x.text)) cols.splice(1, 0, { title: cel.label || cel.name, text: x.text, ou: pe.collects.filter(y => y !== x && y.alt && y.text).map(y => y.text) }); }
  for (const x of cols) if (/\bN\.(?=[ ,;)])/.test(x.text)) { const s = x.nomeDe || (cel.sanct || ct.sanctEntry); if (s) x.text = comNome(x.text, s, PTL); }
  o.collects = cols;
  // lessons & psalms
  let ld = null;
  if (o.firstEvensong) {
    // Eve propers (sanctorale eve entries, or temporal eves), otherwise the current day's evening lessons
    if (cel.sanct) { const ev = sanctLect(cel.sanct, true); if (ev) ld = ev; }
    if (!ld && ct.lect) { const e = lectEntry(EVEOF[ct.lect[0]] || 'Eve of ' + ct.lect[0]) || (ct.lect[0] === 'Christmas Day' ? lectEntry('Christmas Eve') : null); if (e) ld = e.days[0]; }
    // the Eve of the Ascension stands in the Table under the Wednesday (its second Lessons, "or"): on the Saturday, when the feast is kept on the Sunday
    if (!ld && ct.lect && ct.lect[0] === 'Ascension Day' && OPT.ascension === 'sunday') { const e = lectDay(['Easter 6', 'Wed']), or = s => s.split(' or ')[1] || s; ld = Object.assign({}, e, { lessons: { E1: or(e.lessons.E1), E2: or(e.lessons.E2) } }); }
  }
  if (!ld) {
    const base = office === 'evening' && o.firstEvensong ? c : cel;
    if (base.sanct && (base.sanct.prec <= 7 || base.sanct.prec <= 10 && !base.sanct.moveable)) ld = sanctLect(base.sanct, false);   // “selected Saints’ Days” (Directory 47): memorials too, where the Table gives them their own
    if (!ld && base.t.sanctEntry) ld = sanctLect(base.t.sanctEntry, false);
    if (!ld) ld = lectDay(base.t.lect);
    if (ld && base.t.lectMoved && !(base.sanct && base.sanct.prec <= 7)) o.lectMoved = true;
    if (ld && base.t.xEve && !base.t.sunday) ld = Object.assign({}, ld, { psalms: Object.assign({}, ld.psalms, { mp: lectEntry('Christmas Eve').days[0].psalms.mp }) }); // the Table (p. 37) gives 24 December its own Psalms at Mattins, the Lessons of the weekday
    if (ld && base.t.lect && base.t.lect[2] === 'eccles') { const reg = lectDay([base.t.lect[0], base.t.lect[1]]); if (reg) ld = Object.assign({}, reg, { lessons: Object.assign({}, reg.lessons, { L1: ld.lessons.L1, E1: ld.lessons.E1 }) }); }
  }
  if (ld) ld = Object.assign({ date: d }, ld);
  const LS = lessonsFor(ld || {});
  o.lectNotes = (ld && ld.notes) || [];
  o.lessonsRaw = LS;
  if (office === 'morning') o.lessons = [LS.L1, LS.L2];
  if (office === 'evening') o.lessons = [LS.E1, LS.E2];
  // psalms
  if (OPT.psalter === '30day') {
    let dn = d.getUTCDate(); if (dn === 31) dn = 30;
    const pd = D.psalter.days[String(dn)];
    o.psalms = pd ? pd[office === 'morning' ? 'morning' : 'evening'].map(u => u.part ? `${u.psalm}:${u.part}` : String(u.psalm)) : [];
    o.psalmSource = `The ${ORDN[dn] || dn} Day: ${office === 'morning' ? 'Morning' : 'Evening'} Prayer`;
  } else {
    const ps = office === 'morning' ? LS.mp : LS.ep;
    o.psalms = ps ? [ps] : [];
    o.psalmSource = 'Table of Lessons and Psalms';
  }
  return o;
}

// ---------- the week of the seven-week Psalter, and the year of the Table ----------
// The book does not number the weeks: the count is ours, from the First Sunday of Advent. It goes by the entry of the Table (t.lect[0]), never by
// counting days, for the Table leaps at the Baptism of the Lord, Septuagesima, Lent and Christ the King; an entry not named here is outside the course
const PSWEEK = {};
[['Advent 1', 'Baptism of the Lord', 'Sexagesima', 'Easter 2', 'Trinity Sunday', 'Trinity 7', 'Trinity 14', 'Trinity 21'],
  ['Advent 2', 'Epiphany 2', 'Quinquagesima', 'Shrove Tues', 'Ash Wed', 'Easter 3', 'Trinity 1', 'Trinity 8', 'Trinity 15', 'Trinity 22'],
  ['Advent 3', 'Epiphany 3', 'Lent 1', 'Mon after Lent 1', 'Easter 4', 'Trinity 2', 'Trinity 9', 'Trinity 16', 'Trinity 23'],
  ['Epiphany 4', 'Lent 2', 'Easter 5', 'Trinity 3', 'Trinity 10', 'Trinity 17', 'Trinity 24'],
  ['Epiphany 5', 'Lent 3', 'Easter 6', 'Ascension Day', 'Trinity 4', 'Trinity 11', 'Trinity 18', 'Trinity 25'],
  ['Epiphany 6', 'Lent 4', 'Easter 7', 'Trinity 5', 'Trinity 12', 'Trinity 19', 'Trinity 26'],
  ['Septuagesima', 'Passion Sunday', 'St Mary in Passiontide', 'Whitsunday', 'Trinity 6', 'Trinity 13', 'Trinity 20', 'Christ the King']].forEach((L, i) => L.forEach(e => { PSWEEK[e] = i + 1; }));
// n: 1 to 7, or null outside the course; own: the Psalms are those of a feast or of a day with an entry to itself (as plan() chooses them)
function psalterWeek(d) {
  const c = celebration(d), t = c.t, [e, k] = t.lect || [];
  const own = !!(c.sanct && c.sanct.prec <= 7 && sanctLect(c.sanct) || t.sanctEntry && sanctLect(t.sanctEntry)) || t.xEve && !t.sunday || !!t.lectMoved || k === 'day' && e !== 'Shrove Tues' && e !== 'Mon after Lent 1';
  const ld = lectDay([e, k]); // where the Table prints no Psalms (Easter 6 from Thursday, when the Ascension is kept on the Sunday) there is no week to tell
  return { n: ld && ld.psalms && PSWEEK[e] || null, own };
}
// Sundays A, B, C; weekdays I (odd years), II (even years): from the First Sunday of Advent
function litYear(d) { const f = frame(d); return { abc: 'ABC'[f.start % 3], wk: f.lectYear }; }

// ---------- how the day was determined ----------
// { caiam: [{t, rank, de}], venceu: {k, a, b, data}, resto: [{k, a, b, c, data}] }: what fell on the day, what prevailed and why, what became of the rest
// How the day was determined, for app/motivos.js, which has the words. caiam: what fell on the day; venceu: what prevailed; mais: how the date is found;
// resto: the others. k is the key of a sentence; a, b, c are celebrations { t: name in the language of the page, rank, tempo: a day of the season }; data and
// pascoa are 'MM-DD'; n the numbers of the Universal Norms, 'ord' (the Ordinariate's calendar) or '62' (the Ember Days of 1962), 'mrb' (the Roman Missal of Brazil). Where nothing is sure, no key
function motivos(d) {
  const o = OPT.optional; OPT.optional = false;
  try {
    const { t, tr, cands } = candidatos(d), f = t.f, id = iso(d), r = celebration(d), W = r.sanct, PTL = OPT.lang === 'pt', same = (x, y) => norm(x.title) === norm(y.title);
    const T = z => ({ t: z.t.sanctEntry ? (PTL ? ptTitle : titleCase)(z.t.sanctEntry.title) : PTL ? ptTemporal(z.t.name) : z.t.name, rank: z.t.sanctEntry ? z.t.sanctEntry.rank : rankOfTemporal(z.t), tempo: !z.t.sanctEntry, dom: z.t.sunday });
    const S = x => ({ t: PTL ? ptTitle(x.title) : titleCase(x.title), rank: /FAITHFUL DEPARTED/.test(x.title) ? 'Commemoration' : x.rank });
    const quem = z => z.sanct ? S(z.sanct) : T(z), fac = x => x.prec >= 12;
    // the entries of this date kept on another day this year, and the rest of that date, which celebration does not look at
    const here = sanctOn(md(d)), moved = here.map(x => [x, Object.keys(tr).find(k => k !== id && tr[k].title && tr[k].date === x.date && same(tr[k], x))]).filter(x => x[1]);
    const lost = tr[id] === 'out' ? here.filter(x => !moved.some(m => m[0] === x)) : [];
    const own = cands.filter(x => !x.transferred).concat(lost).sort((a, b) => a.prec - b.prec), com = x => r.commemorations.some(c => !c.ember && same(c, x));
    // a feast of the season whose own date this is, kept on a Sunday: 6 January, the Thursdays of the Ascension and of Corpus Christi
    const foi = md(d) === '01-06' && id !== iso(f.epi) ? f.epi : id === iso(add(f.E, 39)) && id !== iso(f.asc) ? f.asc : id === iso(add(f.E, 60)) && id !== iso(f.corpus) ? f.corpus : null, FOI = foi && T(celebration(foi));
    const caiam = [T(r)].concat(FOI || [], moved.map(m => S(m[0])), own.map(S)), rest = own.filter(x => !(W && same(W, x))), resto = [], mais = [];
    let venceu, dito = null; // dito: the celebration already accounted for in the sentence of what prevailed
    const orig = x => mk(x.date.startsWith('12') ? f.start : f.start + 1, ...x.date.split('-').map(Number));
    const nT = t.lent || t.litMaior ? null : t.ember && OPT.region === 'BR' && !t.whitsun ? '62' : t.ember || t.rogation || t.whitsun ? 'ord' : null;
    if (W) {
      const A = S(W);
      if (W.transferred) {
        if (W.cnbbMoved) venceu = { k: 'cnbb', a: A, data: W.cnbbMoved };
        else { const x = orig(W), joseph = x > d; venceu = { k: 'transf', a: A, c: quem(celebration(x)), data: W.date, n: W.rank !== 'Solemnity' ? 'ord' : joseph ? null : [60] }; }
      } else if (fixaBR(W, t)) venceu = { k: 'imaculada', a: A, n: 'mrb' };
      else if (t.sunday) venceu = W.prec === 5 ? { k: 'senhor', n: [5] } : { k: 'lugar', a: A, n: A.rank === 'Commemoration' ? [59] : [5] };
      else if (W.prec === t.prec) venceu = { k: 'temporasMem', a: A, n: 'ord' };
      else venceu = { k: 'grau', a: A, b: T(r), n: [59] };
      if (r.commemorations.some(c => c.ember)) { if (venceu.k !== 'temporasMem') resto.push({ k: 'com', b: T(r) }); }
    } else {
      const b = rest.find(x => !fac(x)), B = b && S(b), A = T(r), some = rest.length > 0, high = t.solemnity || t.feastLord || r.t.sanctEntry, algo = moved.length || foi;
      if (b) dito = b;
      if (b && com(b)) venceu = high || t.sunday ? { k: 'grauCom', a: A, b: B } : { k: t.ember ? 'temporasCom' : t.rogation ? 'rogacoesCom' : 'tempo', b: B, pode: t.lent, n: t.lent ? [14, 16] : nT || t.litMaior ? nT : (t.season === 'Christmas' ? [35, 59] : [16]) };
      else if (b && high) venceu = { k: t.feastLord && b.rank === 'Feast' ? 'grauSenhor' : 'grau', a: A, b: B, omite: true, n: t.name.startsWith('The Holy Family') ? [35, 59, 60] : [59, 60] };
      else if (b && t.sunday) venceu = { k: 'domingo', b: B, n: [5, 60] };
      else if (b) venceu = { k: 'alto', b: B, n: t.octave ? [24, 60] : [16, 60] };
      else if (t.octave && some) venceu = { k: 'altoSo', n: [24] };
      else if (high) venceu = { k: some || algo ? 'guarda' : 'soA', a: A };
      else if (t.sunday) venceu = algo ? { k: 'altoSo', n: [5] } : some ? { k: 'domingoSo', n: [5] } : { k: 'so' };
      else if (t.ember) venceu = { k: 'temporas', n: nT };
      else if (t.rogation) venceu = { k: 'rogacoes', n: nT };
      else if (t.prec <= 2) venceu = some || algo ? { k: 'altoSo', n: [t.triduum ? 59 : 16] } : { k: 'so' };
      else if (t.prec === 9 && some) venceu = { k: 'tempoSo', n: nT || (t.season === 'Christmas' ? [35, 59] : [16]) };
      else venceu = { k: some ? 'soFac' : algo ? 'tempoDia' : 'so', varias: rest.length > 1 };
    }
    // how the date is found
    const eq = x => id === iso(x), E0 = { k: 'movel', pascoa: md(f.E) };
    if (!W) {
      if (eq(f.E)) mais.push({ k: 'pascoa' });
      else if (eq(f.asc) && OPT.ascension === 'sunday' && OPT.region === 'BR') mais.push({ k: 'cnbbT', a: T(r), n: [7] }, E0);
      else if (eq(f.corpus) && OPT.corpus === 'sunday') mais.push({ k: 'corpusDom', n: [7] }, E0);
      else if ([f.sept, add(f.sept, 7), add(f.sept, 14), f.ash, f.palm, add(f.E, -3), add(f.E, -2), add(f.E, -1), f.asc, f.pent, f.trin, f.corpus, f.sacred].some(eq)) mais.push(E0);
      else if (eq(f.epi) && OPT.epiphany === 'sunday') mais.push(OPT.region === 'BR' ? { k: 'cnbbT', a: T(r), n: [7, 37] } : { k: 'epifaniaDom', n: [7, 37] });
      else if (eq(f.bapt)) mais.push({ k: t.sunday ? 'batismo' : 'batismo2', n: t.sunday ? [38] : null });
      else if (t.name.startsWith('The Holy Family')) mais.push({ k: 'familia', n: [35] });
      else if (eq(f.ckng)) mais.push({ k: 'rei', n: [6] });
    } else if (OPT.region === 'BR' && W.date === '11-01' && md(d) === '11-01' && t.w === 6) mais.push({ k: 'santosSab' });
    else if (W.moveable && eq(add(f.sacred, 1))) { mais.push(E0); const s = rest.find(x => x.prec === 10); if (s) mais.push({ k: 'dupla', b: S(s), n: 'cc' }); }
    // the others
    if (foi) resto.push({ k: OPT.region === 'BR' && foi !== f.corpus ? 'foiCnbb' : 'foiDom', a: FOI, data: md(foi), n: [7] });
    for (const [x, k] of moved) resto.push({ k: tr[k].cnbbMoved ? 'foiCnbb' : 'foi', a: S(x), c: quem(r), data: k.slice(5) });
    let livres = 0; const obr = !!W || rest.some(x => !fac(x) && com(x));
    for (const x of rest) {
      if (x === dito) continue;
      const v = vence(x, t), b = S(x);
      if (com(x)) resto.push({ k: t.lent && !fac(x) ? 'podeCom' : 'com', b, n: t.lent ? [14, 16] : null });
      else if (!fac(x)) resto.push({ k: 'omite', b });
      else if (!obr && v.sim) { livres++; resto.push({ k: 'fac', b }); }
      else if (!obr && v.com) { livres++; resto.push({ k: 'facCom', b }); }
      else resto.push({ k: 'facNao', b, a: quem(r) });
    }
    if (livres > 1) resto.push({ k: 'facUma', n: [14] });
    return { caiam, venceu, mais, resto };
  } finally { OPT.optional = o; }
}

// psalm reference expansion: "119:I–III" -> with verse ranges
function psalmRef(s) {
  if (!s) return '';
  return s.replace(/(\d+):([IVX]+)(?:–([IVX]+))?/g, (m, n, a, b) => {
    const P = D.psalter.psalms[n]; if (!P || !P.parts.length) return m;
    const pa = P.parts.find(x => x.part === a), pb = P.parts.find(x => x.part === (b || a));
    return pa && pb ? `${n}:${pa.start}–${pb.end}` : m;
  });
}

// ---------- lifecycle: init() takes every data file at once (pt included); reset() after any change of OPT
function reset() { applyLang(); indexPropers(); for (const k in YC) delete YC[k]; for (const k in TRC) delete TRC[k]; }
function init(data) { Object.assign(D, data); PROP_EN = null; PROP_LANG = null; HY_EN = null; reset(); }
G.DWEngine = { motivos, regionOK, commonPT, ptTitle, ptTemporal, cnbbName, D, OPT, observances, mk, add, diff, iso, parse, md, easter, frame, temporal, celebration, plan, psalterWeek, litYear, propT, propS, weekdayProp, lectDay, sanctLect, psalmRef, titleCase, norm, WDL, WD, ORDN, init, reset };
})(typeof window !== 'undefined' ? window : globalThis);
