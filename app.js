(function () {
'use strict';
const E = window.DWEngine, OPT = E.OPT, D = E.D;
const $ = s => document.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const UI = { theme: 'auto', fs: 18, lh: 1.55, just: false, wake: true, hour: 'auto', pen: '', calv: 'grade', santo: 'uso' };
const store = { get(k, d) { try { const v = localStorage.getItem('dwdo.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('dwdo.' + k, JSON.stringify(v)); } catch (e) {} } };
const OPT0 = { ...OPT };   // the settings as the book gives them: the kinds a restored copy is checked against
Object.assign(OPT, store.get('opt', {})); Object.assign(UI, store.get('ui', {}));
if (UI.theme === 'light' && !store.get('themeChosen', false)) UI.theme = 'auto';
// the Calendar is fixed to the use of the United States (CSP): no choice is offered
UI.v = UI.v || {};
const GS = window.DWGrupo.abrir(location.hash, OPT, UI);   // a link of a group (#/g/…): its settings for this page only (grupo.js)
// The first visit opens in the first language of the browser that the site has; a browser with neither Portuguese nor English gets English. The choice made by hand (PT, EN) is kept and always wins.
// Search engines read with an English browser: they get Portuguese, the first language of the site.
function browserLang() {
  try {
    if (/bot\b|crawl|spider|slurp|preview|facebookexternalhit|whatsapp/i.test(navigator.userAgent)) return 'pt';
    const L = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'pt']).map(x => String(x).slice(0, 2).toLowerCase());
    return L.find(x => x === 'pt' || x === 'en') || 'en';
  } catch (e) { return 'pt'; }
}
UI.lang = UI.lang || browserLang(); OPT.lang = UI.lang;
// i18n: isPT() is the one test of the interface language; LX(en, pt) picks a literal; t(en) looks up the shared table
const isPT = () => UI.lang === 'pt';
const LX = (en, pt) => isPT() ? pt : en; // same name and meaning as in office.js
const t = s => { const P = isPT() && D.pt && D.pt.app; return P && P[s] != null ? P[s] : s; }; // interface strings live in data/pt.json → app
// English: the calendar of the Ordinariate in the United States. Português: the same calendar adapted to Brazil (CNBB)
Object.assign(OPT, isPT() ? { region: 'BR', epiphany: 'sunday', ascension: 'sunday', corpus: 'thursday', optional: true } : { region: UI.pais === 'CA' ? 'CA' : 'US', epiphany: 'sunday', ascension: 'thursday', corpus: 'sunday', optional: true });
const LOC = () => LX('en-US', 'pt-BR');
const TMP = {}; // choices not remembered between days
const MON = isPT() ? ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'] : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WDS = isPT() ? ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)').matches : false;
const MQD = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
let state = { date: today(), view: 'home' }, booted = false, prev = null;

function today() { const n = new Date(); return E.mk(n.getFullYear(), n.getMonth() + 1, n.getDate()); }
function isToday(d) { return E.iso(d) === E.iso(today()); }
function fmt(d) { return d.toLocaleDateString(LOC(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }); }
function fmtS(d) { return d.toLocaleDateString(LOC(), { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); }
function nowHour() { return new Date().getHours(); }
// the Minor Hour of this moment, by hourNow(): Terce until noon, Sext until 15, then None
function autoMinor() { return ['terce', 'terce', 'sext', 'none', 'none', 'none'][hourNow()]; }

// on the public site only (its own host or GitHub Pages; never inside claude.ai), keep a copy for use without a connection
const SITE = 'serviceWorker' in navigator && /^(xn--ofciododia-l8a\.com\.br|www\.xn--ofciododia-l8a\.com\.br|[\w-]+\.github\.io)$/.test(location.hostname);
if (SITE) addEventListener('load', () => {
  const W = navigator.serviceWorker, had = !!W.controller; let seen = Date.now();
  W.register('sw.js').then(g => document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - seen > 216e5) { seen = Date.now(); g.update().catch(() => {}); } })).catch(() => {});
  // a new version entered while this page was open (another page let it in): the next page opened is already of the new one
  W.addEventListener('controllerchange', () => { if (had) addEventListener('hashchange', () => location.reload(), { once: true }); });
});
let DEVLATE = null;
function devReady(dev) { E.D.dev = dev || null; if (dev && dev.dev) dev.dev.santo = { title: { en: 'Saint of the Day', pt: 'Santo do dia' }, sub: { en: 'The saints of the day in the three calendars', pt: 'Os santos do dia nos três calendários' }, parts: [{ t: { en: '', pt: '' }, b: [] }] }; }
async function load() {
  // one path for every build: all data in hand first, then the engine is started once, already in the chosen language
  let data = window.__DATA;
  if (!data) {
    const get = (n, opt) => fetch('data/' + n + '.json').then(r => { if (!r.ok) throw new Error(n); return r.json(); }).catch(e => { if (opt) return null; throw e; });
    const names = ['ordinary', 'propers', 'hymns', 'lectionary', 'psalter', 'sanctorale'];
    // the day and the Hours do not wait for the Prayer Book, the largest file: it fills its places when it comes
    const late = get('devotions', true), now = !/^#\/?(dev|search|lib|me|log|journal|contas)/.test(location.hash);
    const [ord, propers, hymns, lect, psalter, sanct, pt, dev] = await Promise.all([...names.map(n => get(n)), get('pt', true), now ? null : late]);
    data = { ord, propers, hymns, lect, psalter, sanct, pt, dev };
    if (now) DEVLATE = late;
  }
  E.init(data); E.D.pt = data.pt || null; devReady(data.dev);
  E.reset(); if (window.DWOffice) window.DWOffice.resetPT();
  if (!window.__DATA) { try { const j = await fetch('data/imagens.json').then(r => r.json()); IMGS = Array.isArray(j) ? j : []; if (IMGS.length) await sobreLoad(); } catch (e) {} } // a painting is chosen by the page of the feast
  applyUI(); staticText(); primeiraVez(); route();
  Promise.all([sobreLoad(), IMG.carrega()]).then(([I]) => { if (I && state.view === 'home') homeFill(state.date); return festLoad(); }).then(F => { if (F && SOB && state.view === 'home') homeFill(state.date); if (state.view === 'cal') calFill(); });
  if (DEVLATE) DEVLATE.then(v => {
    devReady(v); DEVLATE = null;
    if (state.view === 'home') homeFill(state.date);
    else if (state.view === 'office') { altsFill(); doneBar(); serieHora(); const T = $('#officeText'); if (T) LIG.encher(T, state.date); }
    else if (state.view === 'sobre') REZ.encher($('#app'));
    else if (/^(dev|search|lib|me|log|journal|cal)$/.test(state.view)) render();
  });
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('noanim')));
}
function staticText() {
  document.documentElement.lang = LX('en', 'pt-BR');
  const S = (sel, en) => { const el = $(sel); if (el) el.textContent = t(en); };
  [['home', 'Today'], ['cal', 'Calendar'], ['lib', 'Library'], ['search', 'Search'], ['start', LX('New here?', 'Novo aqui?')]].forEach(([k, en]) => { const a = $(`#hnav a[data-tab=${k}]`); if (a) a.textContent = t(en); });
  $$('#tabbar button').forEach(b => { const lbl = { home: 'Today', cal: 'Calendar', lib: 'Library', search: 'Search', more: 'More' }[b.dataset.tab]; const n = [...b.childNodes].find(x => x.nodeType === 3); if (n) n.textContent = t(lbl); });
  S('.brand .bt', 'Daily Office');
  document.title = LX('Daily Office · Divine Worship (NAE)', 'Ofício Divino · Divine Worship (NAE)');
  const f = $('footer.foot'); if (f) f.innerHTML = LX('According to <cite>Divine Worship: Daily Office</cite>, North American Edition (Newman House Press, 2020), with the publisher’s errata.<br>Psalms from the Coverdale Psalter; Lessons from the Douay-Rheims Bible (Challoner). For personal use.<br><button class="erro" type="button">Found a mistake? Tell us</button>', 'Segundo o <cite>Divine Worship: Daily Office</cite>, edição norte-americana (Newman House Press, 2020), com as erratas do editor. Salmos e Leituras na tradução do Pe. Antônio Pereira de Figueiredo. Para uso pessoal.<br><button class="erro" type="button">Achou um erro? Avise</button>');
  if (f) f.querySelector('.erro').onclick = avisoErro;
  // labels for screen readers follow the language too
  [['#homeBtn', 'Today'], ['#aaBtn', 'Settings'], ['#menuBtn', 'Menu'], ['#backtop', 'Back to top'], ['#ctx', 'Contents']].forEach(([sel, en]) => { const el = $(sel); if (el) { el.setAttribute('aria-label', t(en)); if (el.title) el.title = t(en); } });
  $$('#tabbar button').forEach(b => b.setAttribute('aria-label', t({ home: 'Today', cal: 'Calendar', lib: 'Library', search: 'Search', more: 'More' }[b.dataset.tab])));
  const ld = $('#app .loading'); if (ld && ld.lastChild && ld.lastChild.nodeType === 3) ld.lastChild.nodeValue = LX('Preparing the Office…', 'Preparando o Ofício…');
}
// a reader tells of a mistake: a letter with the page already named; it is sent, or not, from his own mail
function avisoErro() {
  const h = location.hash.split('/'), priv = /^(me|journal|int|log|search|g|patrono|padroeiro|regra)$/.test(h[1] || '');   // what is his own does not go into the letter
  const pag = 'https://ofíciododia.com.br/' + (priv ? '#/' + h[1] : location.hash), onde = ($('#app .nm') || {}).textContent || '', of = state.view === 'office' ? ($('#app .of') || {}).textContent || '' : '';
  const quando = /^(office|home|missa|mart)$/.test(state.view) ? E.iso(state.date) : '', C = ['luizfilipecouto123', 'gmail.com'].join('@');
  const ass = LX('Daily Office: a mistake', 'Ofício: um erro') + (quando ? ` (${quando}${state.office ? ', ' + state.office + (state.hour ? '/' + state.hour : '') : ''})` : '');
  const txt = [LX('What is wrong, and how it should read:', 'O que está errado, e como deveria estar:'), '', '', '', '---', LX('Page: ', 'Página: ') + pag, priv ? '' : [of.trim(), onde.trim()].filter(Boolean).join(' '), LX('Language and calendar: ', 'Língua e calendário: ') + (isPT() ? 'PT' : 'EN') + ', ' + OPT_REGION()].filter((x, i) => x || i < 4).join('\n');
  openSheet(LX('Tell of a mistake', 'Avisar de um erro'), `<p>${LX('Your mail opens with the page already written in. Say what is wrong, and send it.', 'O seu e-mail abre com a página já escrita. Diga o que está errado e envie.')}</p><p class="muted">${LX('Nothing goes out from here by itself: only what you send. Your address will be seen by the one who receives it.', 'Daqui nada sai sozinho: só vai o que você enviar. Quem recebe verá o seu endereço.')}</p><div class="lact"><a class="btn solid" data-em href="mailto:${C}?subject=${encodeURIComponent(ass)}&body=${encodeURIComponent(txt)}">${LX('Open my mail', 'Abrir o e-mail')}</a><button class="btn" data-ec>${LX('Copy address and text', 'Copiar endereço e texto')}</button></div><p class="muted" style="user-select:all;overflow-wrap:anywhere">${C}</p>`, B => {
    B.querySelector('[data-ec]').onclick = async () => { try { await navigator.clipboard.writeText(C + '\n' + ass + '\n\n' + txt); toast(t('Text copied')); } catch (e) { toast(LX('Copy the address below', 'Copie o endereço abaixo')); } };
  });
}
function themeNow() { return UI.theme === 'auto' ? (MQD && MQD.matches ? 'dark' : 'light') : UI.theme; }
function applyUI() {
  const r = document.documentElement;
  r.dataset.theme = themeNow(); r.dataset.just = UI.just ? 'on' : 'off';
  r.style.setProperty('--fs', UI.fs + 'px'); r.style.setProperty('--lh', UI.lh);
  r.dataset.mov = UI.mov === false ? 'off' : 'on'; r.style.setProperty('--ui', Math.max(1, Math.min(1.35, UI.fs / 18)).toFixed(3));
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(r).getPropertyValue('--card').trim() || '#fffdf9';
}
if (MQD && MQD.addEventListener) MQD.addEventListener('change', () => { if (UI.theme === 'auto') applyUI(); });
function save() { if (GS.on) return window.DWGrupo.guardar(store, UI); store.set('opt', OPT); store.set('ui', UI); }
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }

// ---------- icons (observances) ----------
const ICON = {
  mass: (s = 12) => `<svg width="${s}" height="${s}" viewBox="0 0 16 16" aria-label="${LX('Mass of obligation', 'Missa de preceito')}"><title>${LX('Mass of obligation', 'Missa de preceito')}</title><circle cx="8" cy="8" r="7.5" fill="#c49a3c"/><path d="M5 4h6c0 2.4-1.2 3.8-2.3 4.2V11h1.6v1.3H5.7V11h1.6V8.2C6.2 7.8 5 6.4 5 4z" fill="#fff"/></svg>`,
  fast: (s = 12) => `<svg width="${s}" height="${s}" viewBox="0 0 16 16" aria-label="${LX('Fast and abstinence', 'Jejum e abstinência')}"><title>${LX('Fast and abstinence', 'Jejum e abstinência')}</title><circle cx="8" cy="8" r="7.5" fill="#2f5d9e"/><circle cx="8" cy="8" r="4" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M4.5 11.5l7-7" stroke="#fff" stroke-width="1.6"/></svg>`,
  abstain: (s = 12) => `<svg width="${s}" height="${s}" viewBox="0 0 16 16" aria-label="${LX('Abstinence', 'Abstinência')}"><title>${LX('Abstinence', 'Abstinência')}</title><circle cx="8" cy="8" r="7.5" fill="#2f5d9e"/><path d="M3.2 8c1.6-2 3.4-2.8 5.4-2.8 1.6 0 2.8.8 3.8 1.8l1.4-1.4v4.8L12.4 9c-1 1-2.2 1.8-3.8 1.8C6.6 10.8 4.8 10 3.2 8z" fill="#fff"/></svg>`,
  penance: (s = 12) => `<svg width="${s}" height="${s}" viewBox="0 0 16 16" aria-label="${LX('Day of penance', 'Dia de penitência')}"><title>${LX('Day of penance', 'Dia de penitência')}</title><circle cx="8" cy="8" r="7.5" fill="#5b2a86"/><path d="M7 3.5h2v3h3v2H9v4H7v-4H4v-2h3z" fill="#fff"/></svg>`,
  ember: (s = 12) => `<svg width="${s}" height="${s}" viewBox="0 0 16 16" aria-label="${t('Ember Day')}"><title>${t('Ember Day')}</title><circle cx="8" cy="8" r="7.5" fill="#b3261e"/><path d="M8 3c1.8 2 3.2 3.6 3.2 5.6A3.2 3.2 0 0 1 8 11.8a3.2 3.2 0 0 1-3.2-3.2c0-1.2.6-2.1 1.4-2.8 0 1 .5 1.7 1.2 2C7.1 6.4 7.2 4.6 8 3z" fill="#fff"/></svg>`,
  rogation: (s = 12) => `<svg width="${s}" height="${s}" viewBox="0 0 16 16" aria-label="${t('Rogation Day')}"><title>${t('Rogation Day')}</title><circle cx="8" cy="8" r="7.5" fill="#4f7d2b"/><path d="M8 13V4M8 6.5c-1.6-.2-2.4-1.2-2.6-2.4 1.4.1 2.4.9 2.6 2.4zm0 0c1.6-.2 2.4-1.2 2.6-2.4-1.4.1-2.4.9-2.6 2.4zm0 3c-1.6-.2-2.4-1.2-2.6-2.4 1.4.1 2.4.9 2.6 2.4zm0 0c1.6-.2 2.4-1.2 2.6-2.4-1.4.1-2.4.9-2.6 2.4z" stroke="#fff" stroke-width="1.1" fill="#fff"/></svg>`
};
const ICONKEYS = ['mass', 'fast', 'abstain', 'penance', 'ember', 'rogation'];
// labels are looked up when used, never at load time: the Portuguese data arrives after this file runs
const ICONNAME_EN = { mass: 'Mass', fast: 'Fast & abstain', abstain: 'Abstain', penance: 'Penance', ember: 'Ember', rogation: 'Rogation' };
const ICONNAME = new Proxy(ICONNAME_EN, { get: (o, k) => k in o ? t(o[k]) : undefined });
// in outline: what is commended or done by devotion, never the law (a full sign is only the law's)
const ICVOTO = (s, l) => `<svg class="ivoto" width="${s}" height="${s}" viewBox="0 0 16 16" aria-label="${l}"><title>${l}</title><circle cx="8" cy="8" r="6.8" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="8" r="3.4" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M5 11l6-6" stroke="currentColor" stroke-width="1.2"/></svg>`;
const obsIcon = (x, s) => x.k === 'voto' ? ICVOTO(s, LX('By devotion', 'Por devoção')) : x.voto ? ICVOTO(s, LX('Fast commended', 'Jejum recomendado')) : ICON[x.k] ? ICON[x.k](s) : '';
function obsIcons(d, s) { const o = E.observances(d); return ICONKEYS.map(k => o.find(x => x.k === k)).filter(Boolean).map(x => obsIcon(x, s)).join(''); }


const SV = {
  cal: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke-linecap="round"/></svg>',
  arrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  left: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  list: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
  dl: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  print: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/></svg>',
  cross: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3v18M6 8.5h12"/></svg>',
  litany: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 6h14M5 10h14M5 14h10M5 18h7"/></svg>',
  bell: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z"/><path d="M10 21h4" stroke-linecap="round"/></svg>',
  star: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
  music: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  book: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3zM21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z"/></svg>',
  help: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/></svg>',
  aa: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l5-14 5 14M5 14h6M15 19l3-8 3 8M16 16.5h4"/></svg>',
  share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg>',
  copy: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2"/></svg>',
  livreto: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M12 6v14M12 6C9.6 4.4 6.4 4 3 4.4v13.8c3.4-.4 6.6 0 9 1.8 2.4-1.8 5.6-2.2 9-1.8V4.4c-3.4-.4-6.6 0-9 1.6z"/></svg>',
  pdf: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3v6h6M12 12v6M9 15l3 3 3-3"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  flame: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2 2.6 3.2 4 3.2 6a3.2 3.2 0 0 1-6.4 0c0-2 1.2-3.4 3.2-6zM9 15h6v6H9z"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-3.8 4.2-5.7 7.5-5.7s6.3 1.9 7.5 5.7"/></svg>',
  pen: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>'
};

// ---------- routing ----------
let PREV = null; // the page left just before this one
// the way the reader came: one entry for each address of the browser's own history, which carries its number (history.state), so that Back in the page and Back in the browser agree.
// [{h: address, v: view, nm: its name, set when it is left}]; nothing is stored, and a page loaded anew begins its own way
const TRILHA = [], VEZ = Date.now().toString(36); let AQUI = -1, HLEN = 0;
function trilhar() {
  const s = history.state, h = location.hash;
  if (s && s.vez === VEZ && TRILHA[s.i]) AQUI = s.i;
  else {
    const troca = AQUI >= 0 && AQUI === TRILHA.length - 1 && history.length === HLEN && HLEN < 50;   // the address took the place of the one before (location.replace)
    if (s && s.vez !== VEZ) { TRILHA.length = 0; AQUI = -1; }   // an address of before the page was loaded anew
    if (!troca) AQUI++; TRILHA.length = AQUI;
    try { history.replaceState({ vez: VEZ, i: AQUI }, ''); } catch (e) {}
  }
  const x = TRILHA[AQUI]; TRILHA[AQUI] = { h, v: state.view, y: x && x.h === h ? x.y : 0 }; HLEN = history.length;
}
// going back, by the page or by the browser, finds the page where it was left; again as its texts come in, unless the reader has moved meanwhile
let RETORNO = 0;
function retornar() {
  const y = RETORNO, h = location.hash; RETORNO = 0; if (!y || SEEK || voltando()) return;
  let meu = true; const larga = () => { meu = false; }, E3 = ['touchstart', 'wheel', 'keydown', 'mousedown'], ir = () => { if (meu && location.hash === h) window.scrollTo({ top: y, behavior: 'auto' }); };
  posT = Date.now() + 1500; ir(); E3.forEach(x => window.addEventListener(x, larga, { passive: true, once: true }));
  [40, 160, 450, 1000].forEach(ms => setTimeout(ir, ms)); setTimeout(() => E3.forEach(x => window.removeEventListener(x, larga)), 1100);
}
// addresses that are one page to the reader (the parts of a devotion, the days, the chapters of a book) are passed over on the way back
function mesma(h) {
  const p = h.replace(/^#\/?/, '').split('/').filter(Boolean), [a, b, c] = p; if (!a) return 'dia';
  return /^\d{4}-/.test(a) ? b ? 'hora' : 'dia' : /^(dev|contas|text|sobre|catec)$/.test(a) ? a + '/' + (b || '') : a === 'hymns' ? a + (b ? '/1' : '') : a;
}
const irA = i => { const n = i - AQUI; if (n) history.go(n); };
// where the reader came from: [name, way back]; null at the beginning of the way
function origem() {
  const eu = mesma(location.hash); let i = AQUI - 1; while (i >= 0 && TRILHA[i] && mesma(TRILHA[i].h) === eu) i--;
  const x = TRILHA[i]; return x && x.nm ? [x.nm, () => irA(i), x] : null;
}
// the name of the page open, before the state changes: short, as the Back button says it
function nomeAqui() {
  const v = state.view, dv = k => E.D.dev && E.D.dev.dev[k], H = $('#app .ohead .nm');
  return v === 'home' ? isToday(state.date) ? t('Today') : fmtS(state.date) : v === 'office' ? OTITLE[state.curHour || state.office] : v === 'text' ? TEXTTITLES()[state.text]
    : v === 'dev' && state.dev && dv(state.dev) ? DX(dv(state.dev).title) : v === 'dev' ? state.dev === 'santo' ? LX('Saint of the day', 'Santo do dia') : LX('Prayer Book', 'Devocionário')
    : { santos: LX('Saints', 'Santos'), lib: t('Library'), search: t('Search'), cal: t('Calendar'), missa: LX('Mass readings', 'Leituras da Missa'), mart: LX('Martyrology', 'Martirológio'), med: LX('Meditation', 'Meditação'), int: LX('My intentions', 'Minhas intenções'), journal: LX('Journal', 'Diário'), me: LX('Profile', 'Perfil'), log: LX('Prayer log', 'Registro'), bprog: LX('The Bible in the Office', 'A Bíblia no Ofício'), contas: LX('The beads', 'As contas'), regra: LX('Rule of life', 'Regra de vida'), patrono: LX('Patron of the year', 'Patrono do ano'), padroeiro: LX('My patron saint', 'Meu santo padroeiro'), canto: LX('Chant', 'Canto'), catec: LX('Catechism', 'Catecismo'), start: LX('New here?', 'Novo aqui?') }[v]
    || H && H.textContent.trim() || LX('Back', 'Voltar');
}
// an address is text that anyone may write: only a day that exists is taken from it (1900 to 2199)
const diaOK = x => { if (!/^(19|20|21)\d\d-\d\d-\d\d$/.test(x || '')) return false; const d = E.parse(x); return !isNaN(d) && E.iso(d) === x; };
function route() {
  if (!E.D || !E.D.sanct) return;   // the address changed while the books were still coming: boot() calls again
  if (window.DWGrupo.rota(location.hash)) return;
  const before = { view: state.view, date: state.date, cal: state.cal, office: state.office, hour: state.hour, form: state.form };
  PREV = booted ? { view: before.view, h: HASH } : null; HASH = location.hash;
  const saio = AQUI; if (booted && TRILHA[AQUI]) { TRILHA[AQUI].nm = nomeAqui(); TRILHA[AQUI].y = window.scrollY; }
  const h = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean), fo = h[0] === 'dev' ? formOf(h) : null;
  if (fo) { location.replace('#/' + E.iso(today()) + '/' + fo); return; }
  if (h[0] === 'cal') { state.view = 'cal'; state.cal = diaOK(h[1] + '-01') ? h[1] : E.iso(state.date || today()).slice(0, 7); if (diaOK(state.cal + '-' + h[2])) state.date = E.parse(state.cal + '-' + h[2]); }
  else if (h[0] === 'g') { const x = GS.x; state.view = !GS.on ? 'grupo' : x.ct ? 'contas' : 'office'; if (GS.on && !x.ct) { state.date = E.parse(x.d); state.office = x.off; state.hour = memI(x.form) >= 0 ? x.form : x.hr; state.form = memI(x.form) >= 0 ? null : x.form; } }
  else if (h[0] === 'text') { state.view = 'text'; state.text = h[1]; state.dirN = h[1] === 'directory' && /^\d+$/.test(h[2] || '') ? +h[2] : null; }
  else if (h[0] === 'hymns') { state.view = 'hymns'; state.hymn = h[1] ? decodeURIComponent(h[1]) : null; }
  else if (h[0] === 'start') { state.view = 'start'; }
  else if (h[0] === 'lib') { state.view = 'lib'; state.libSheet = h[1] || null; }
  else if (h[0] === 'me') { state.view = 'me'; }
  else if (h[0] === 'med') { state.view = 'med'; state.medD = diaOK(h[1]) ? h[1] : null; state.medK = state.medD ? null : h[1] || null; state.medI = h[2] != null ? +h[2] : 0; }
  else if (h[0] === 'bprog') { state.view = 'bprog'; }
  else if (h[0] === 'int') { state.view = 'int'; }
  else if (h[0] === 'contas' || h[0] === 'regra' || h[0] === 'patrono' || h[0] === 'padroeiro' || h[0] === 'canto' || h[0] === 'catec' || h[0] === 'santos') { state.view = h[0]; }
  else if (h[0] === 'tradicoes') { state.view = 'tradicoes'; state.trad = h[1] || null; }
  else if (h[0] === 'journal') { state.view = 'journal'; state.jd = diaOK(h[1]) ? h[1] : null; }
  else if (h[0] === 'search') { state.view = 'search'; }
  else if (h[0] === 'mart' || h[0] === 'missa') { state.view = h[0]; if (diaOK(h[1])) state.date = E.parse(h[1]); if (h[0] === 'missa' && /^(62|no)$/.test(h[2] || '')) UI.mass = h[2]; }
  else if (h[0] === 'log') { state.view = 'log'; state.lm = /^\d{4}-\d\d$/.test(h[1] || '') ? h[1] : null; }
  else if (h[0] === 'bib') { state.view = 'bib'; state.ref = decodeURIComponent(h.slice(1).join('/')); }
  else if (h[0] === 'sobre') { state.view = 'sobre'; state.sob = h[1] || null; if (h[2]) SOBTAB = h[2]; }
  else if (h[0] === 'dev') { state.view = 'dev'; state.dev = h[1] || null; state.devPart = h[2] != null ? +h[2] : null; state.devHour = /^(terce|sext|none)$/.test(h[3]) ? h[3] : null; }
  else {
    state.form = /^(familia|diurno)$/.test(h[h.length - 1]) ? h.pop() : null;
    if (diaOK(h[0])) state.date = E.parse(h[0]); else if (!h[0]) state.date = state.date || today();
    state.view = h[1] ? 'office' : 'home'; state.office = h[1] || null; state.hour = h[2] || null;
  }
  if (!state.date || isNaN(state.date)) state.date = today();
  let dir = 'none';
  if (booted && before.view === state.view) {
    if (state.view === 'cal' && before.cal !== state.cal) dir = state.cal > before.cal ? 'fwd' : 'back';
    else if ((state.view === 'home' || state.view === 'office') && E.iso(before.date) !== E.iso(state.date)) dir = state.date > before.date ? 'fwd' : 'back';
    else if (state.view === 'office' && (before.hour !== state.hour || before.form !== state.form)) dir = 'fwd';
  }
  trilhar(); RETORNO = AQUI < saio && TRILHA[AQUI].y || 0;
  if (VOLTA) VOLTA.on = !!PREV && (PREV.h === VOLTA.h && HASH === VOLTA.to || !!VOLTA.on && before.view === 'bib' && state.view === 'bib' || !!VOLTA.on && HASH === VOLTA.h);
  document.documentElement.dataset.dir = dir;
  closeDrawer(); closeSheet();
  render();
}
function go(d, office, hour, form) { location.hash = '#/' + E.iso(d) + (office ? '/' + office + (hour ? '/' + hour : '') + (form ? '/' + form : '') : ''); }
// the shorter Offices are forms of an Hour: their old addresses among the devotions open the Hour of today in that form
function formOf(h) {
  if (h[1] === 'family' && /^[1-4]$/.test(h[2] || '')) return ['morning', 'daytime/' + (/^(terce|sext|none)$/.test(h[3]) ? h[3] : 'sext'), 'evening', 'compline'][h[2] - 1] + '/familia';
  if (h[1] === 'diurnum' && (h[2] == null || h[2] === '0')) return 'daytime/' + (/^(terce|sext|none)$/.test(h[3]) ? h[3] : autoMinor()) + '/diurno';
  return null;
}
function calHash(d) { return '#/cal/' + E.iso(d).slice(0, 7) + '/' + E.iso(d).slice(8); }
// the back button names the page it returns to: the one the reader came from, whichever it is; label and fn serve the page opened by its address
function backFrom(label, fn) { const o = origem(); return o ? [o[0], o[1]] : [label, fn]; }
// a link out of an Hour (data-volta: the whole Psalm or chapter, the Method) keeps the place it was tapped at; the Back button of the page
// it opens names the Hour, and the return, by it or by the browser, finds the same line at the same height
let HASH = '', VOLTA = null; // {h: the page left, to: the page opened, name, i: which of its links, top: its height on the screen, y, on: the way back is open}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-volta]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  VOLTA = { h: location.hash, name: state.view === 'office' ? OTITLE[state.curHour || state.office] : state.view === 'text' ? TEXTTITLES()[state.text] : ($('.devparts .on') || {}).textContent || LX('Back', 'Voltar'), i: $$('#app a[data-volta]').indexOf(a), top: a.getBoundingClientRect().top, y: window.scrollY, to: a.getAttribute('href') };
});
// the Back button of a page opened so; from a neighbouring chapter it goes to the Hour all the same
function voltaFrom() { const v = VOLTA; return v && v.on && HASH !== v.h ? [v.name, () => { if (HASH === v.to) return history.back(); const i = TRILHA.slice(0, AQUI).map(x => x.h).lastIndexOf(v.h); if (i >= 0) irA(i); else location.hash = v.h; }] : null; }
const voltando = () => !!(VOLTA && VOLTA.on && HASH === VOLTA.h);
function voltaGo() {
  if (!voltando()) return;
  const v = VOLTA, at = () => { const a = $$('#app a[data-volta]')[v.i]; window.scrollTo({ top: a && a.getClientRects().length ? a.getBoundingClientRect().top + window.scrollY - v.top : v.y, behavior: 'auto' }); return a; };
  v.on = false; posT = Date.now() + 1500;
  const a = at(); if (a) a.focus({ preventScroll: true });
  // again as the texts of the Bible come in, unless the reader has moved meanwhile
  let mine = true; const off = () => { mine = false; }, E3 = ['touchstart', 'wheel', 'keydown', 'mousedown'];
  E3.forEach(x => window.addEventListener(x, off, { passive: true, once: true }));
  [40, 160, 450, 1000].forEach(ms => setTimeout(() => { if (mine && location.hash === v.h) at(); }, ms));
  setTimeout(() => E3.forEach(x => window.removeEventListener(x, off)), 1100);
}
window.addEventListener('hashchange', route);

// ---------- helpers ----------
const NM = c => c.label || c.name;
const CT = x => isPT() ? E.ptTitle(x.title) : E.titleCase(x.title);
function shortName(c) {
  if (isPT()) return NM(c).split(',')[0].replace(/ \(.*\)$/, '');
  let n = c.name.replace(/^The /, '').replace(/ \(.*\)$/, '');
  if (c.t.sunday && !c.sanct) n = n.replace(/^(\w+) Sunday (after|of|in|before) (the )?/, (m, a, b) => '').trim() ? n : n;
  return n.split(',')[0];
}
function stripLabel(c) {
  const t = c.t;
  if (t.ashwed && !c.sanct) return LX('Ash Wednesday', 'Cinzas');
  if (isPT()) {
    const W = { Advent: 'Advento', Lent: 'Quaresma', Trinity: 'Trindade', Easter: 'Páscoa' }[t.season];
    if (t.sunday && !c.sanct && W && t.week && !(t.season === 'Easter' && t.week < 2)) return W + ' ' + t.week;
    if (!c.sanct && (c.rank === 'Feria' || /Privileged|Ember|Rogation/.test(c.rank))) return /Ember/.test(c.rank) ? 'Têmporas' : /Rogation/.test(c.rank) ? 'Rogações' : 'Féria';
    return shortName(c).replace(/^Santa Maria no sábado$/, 'Sta. Maria').replace(/^Nossa Senhora da Conceição Aparecida.*/, 'N. Sra. Aparecida').replace(/^Nossa Senhora/, 'N. Sra.').replace(/^Santíssimo Corpo e Sangue de Cristo/, 'Corpus Christi');
  }
  if (t.sunday && !c.sanct && t.season === 'Advent') return 'Advent ' + t.week;
  if (t.sunday && !c.sanct && t.season === 'Lent' && t.week) return 'Lent ' + t.week;
  if (t.sunday && !c.sanct && t.season === 'Trinity' && t.week) return 'Trinity ' + t.week;
  if (t.sunday && !c.sanct && t.season === 'Easter' && t.week && t.week > 1) return 'Easter ' + t.week;
  if (!c.sanct && (c.rank === 'Feria' || /Privileged|Ember|Rogation/.test(c.rank))) return /Ember|Rogation/.test(c.rank) ? c.rank : 'Feria';
  return shortName(c).replace(/^St\. /, 'St ').replace(/^Sts\. /, 'Sts ');
}
function rankLine(c) {
  const r = c.rank === 'Privileged day' || c.rank === 'Triduum' ? '' : c.rank;
  return t(r === 'Feria' && c.t.sunday ? 'Sunday' : r);
}
// The colour of the day as drawn. White in three steps, as the owner of the site ordered (25 December 2026): plain; on the solemn days ('gold': solemnities, feasts of the Lord, white
// Sundays) and on the white days of their octaves, which are the solemnity prolonged, adorned with arabesques of gold; on the days of Our Lady ('whitem') with arabesques of blue. Blue trimmings on
// white are free everywhere; wholly blue vestments were a privilege of Spain and its former lands, not of Brazil: they are told, with grey and the others, only in the sheet of the colours
const MARIAN = /BLESSED VIRGIN MARY|OUR LADY|ST\. MARY ON SATURDAY|MARY, THE HOLY MOTHER OF GOD|ST\. MARY AT THE CROSS|SAINT MARY MAJOR|ANNUNCIATION OF THE LORD|APARECIDA/i;
const NOTMARIAN = /JOSEPH, SPOUSE|JOACHIM|HOLY FAMILY/i;
function colourOf(c) {
  const k = c.color || 'green'; if (k !== 'white') return k;
  const title = (c.sanct && c.sanct.title) || c.name || '';
  if (MARIAN.test(title) && !NOTMARIAN.test(title)) return 'whitem';
  const oct = c.t && (c.t.octave || c.t.season === 'Christmas' && c.date && /^(12-2[5-9]|12-3|01-01)/.test(E.md(c.date)));
  return c.prec <= 5 || oct ? 'gold' : 'white';
}


// An optional memorial is offered beside the Office of the day (the feria), not in its place
// n: which of them, when the day has several (0 the first)
function withOpt(v, fn, n) { const o = OPT.optional, m = OPT.memN; OPT.optional = v; OPT.memN = n || 0; try { return fn(); } finally { OPT.optional = o; OPT.memN = m; } }
function optMems(d) { const L = []; let c; const a = optMem(d); if (a) { L.push(a); if (!a.sanct.escolha) while (L.length < 5 && (c = withOpt(true, () => E.celebration(d), L.length)).sanct && c.sanct.prec >= 12 && !L.some(x => x.name === c.name)) L.push(c); } return L; }
// the address of the Hour of a memorial: mem, mem2, mem3
const memH = i => 'mem' + (i ? i + 1 : ''), memI = h => /^mem\d?$/.test(h || '') ? Math.max(0, (+h.slice(3) || 1) - 1) : -1;
function optMem(d) { const a = withOpt(false, () => E.celebration(d)), b = withOpt(true, () => E.celebration(d)); return b.sanct && (b.sanct.prec >= 12 || b.sanct.escolha) && b.name !== a.name ? b : null; }
function seasonOf(c) { const s = c.t && c.t.season; return s && !/^(Feria)$/.test(s) ? t(s) : ''; }

// ---------- small UI primitives ----------
// a sliding thumb under the active button of a segmented control
function thumb(box) {
  if (!box || !box.isConnected) return;
  const on = box.querySelector(':scope > button.on');
  let t = box.querySelector(':scope > .thumb'), fresh = false;
  if (!t) { t = document.createElement('span'); t.className = 'thumb'; box.prepend(t); fresh = true; }
  box.querySelectorAll(':scope > button').forEach(b => b.setAttribute('aria-pressed', b === on));
  if (!on || !on.offsetWidth) { t.style.opacity = 0; return; }
  if (fresh || t.style.opacity === '0') t.style.transition = 'none';
  t.style.opacity = 1; t.style.top = '0'; t.style.left = '0';
  t.style.width = on.offsetWidth + 'px'; t.style.height = on.offsetHeight + 'px';
  t.style.transform = `translate(${on.offsetLeft}px,${on.offsetTop}px)`;
  if (t.style.transition === 'none') { void t.offsetWidth; t.style.transition = ''; }
}
function thumbs(root) { $$('.seg, .pills, .hours', root || document).forEach(thumb); }
window.addEventListener('resize', () => { clearTimeout(window.__rt); window.__rt = setTimeout(() => thumbs(), 120); });
function segHTML(key, opts, cur, attr) { return `<div class="seg" ${attr || ''}>${opts.map(([v, l]) => `<button data-v="${v}" data-k="${key}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
function swipe(el, onL, onR) {
  let x0, y0, t0;
  el.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); }, { passive: true });
  el.addEventListener('touchend', e => {
    if (x0 == null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - t0 < 600) (dx < 0 ? onL : onR)();
  }, { passive: true });
}

// ---------- views: Today ----------
function strip(d) {
  const td = E.iso(today());
  let o = `<div class="stripw"><div class="strip" id="strip">`;
  for (let i = -10; i <= 10; i++) {
    const x = E.add(d, i), c = withOpt(false, () => E.celebration(x)), k = E.iso(x);
    o += `<button class="${i === 0 ? 'on' : ''}${k === td ? ' td' : ''}" data-d="${k}" title="${esc(NM(c))}" ${i === 0 ? 'aria-current="date"' : 'tabindex="-1"'} aria-label="${esc(fmt(x) + ': ' + NM(c))}"><span class="w">${WDS[x.getUTCDay()]}</span><span class="n">${x.getUTCDate()}</span><span class="dot k-${colourOf(c)}"></span></button>`;
  }
  return o + '</div></div>';
}
function officeLabel(p, office, hour, name) {
  const l = office === 'morning' ? t('Mattins of')
    : office === 'evening' ? (p.firstEvensong ? t('First Evensong of') : (p.cel.hasFE || p.cel.t.sunday ? t('Second Evensong of') : t('Evensong of')))
    : office === 'compline' ? t('Compline of')
    : ({ terce: t('Terce of'), sext: t('Sext of'), none: t('None of') }[hour] || t('Daytime Prayer of'));
  return isPT() && name ? l.replace(/ de$/, ' ' + ptOf(name)) : l;
}
// "de" with the article the name takes: do Quarto Domingo, da Natividade, da Sexta-feira, de São José, de Nossa Senhora
function ptOf(name) {
  if (/^bem-aventurada virgem/i.test(name)) return 'da';
  const w = (name.split(/[\s,]/)[0] || '').toLowerCase();
  if (/^sant[oa]s$/.test(w)) return w === 'santos' ? 'dos' : 'das';
  if (/^(s[ãa]o|santo|santa|beato|beata|bem-aventurad[oa]s?|nossa|todos|todas|fi[ée]is|jesus|cristo|maria|nosso)$/.test(w)) return 'de';
  if (/-feira$/.test(w) || /^(oitava|semana|vigília|festa|solenidade|comemoração|dedicação|ascensão|epifania|anunciação|apresentação|assunção|transfiguração|exaltação|natividade|visitação|purificação|circuncisão|conversão|cátedra|imaculada|sagrada|santíssima|maternidade|páscoa|quaresma|paixão|ressurreição|segunda|terça|quarta|quinta|sexta|véspera|quinquagésima|sexagésima|septuagésima|virgem)$/.test(w)) return 'da';
  if (/^(domingo|sábado|primeiro|segundo|terceiro|quarto|quinto|sexto|sétimo|oitavo|nono|décimo|vigésimo|último|sagrado|santíssimo|sacratíssimo|imaculado|preciosíssimo|batismo|corpo|natal|dia|tríduo|pentecostes|advento|tempo|sábado|nascimento|martírio|preciosíssimo|coração)$/.test(w)) return 'do';
  return 'de';
}
const OTITLE_EN = { morning: 'Mattins', evening: 'Evensong', compline: 'Compline', terce: 'Terce', sext: 'Sext', none: 'None' };
const OTITLE = new Proxy(OTITLE_EN, { get: (o, k) => k in o ? t(o[k]) : undefined });
// ---------- one table for the whole site: each subject has its colour of illumination (--il-*, by data-cor) and its sign (DWArt.icon) ----------
const ASSUNTO = Object.fromEntries(Object.entries({
  carmim: { psalter: 'salterio', psalterio: 'salterio', horas: 'angelus', diurnum: 'livro', offices: 'livro', patrimonio: 'livro', andrewes: 'livro', christ: 'cristo', spirit: 'chama', start: 'comecar' },
  vinho: { mart: 'martirologio', santo: 'santo', santos: 'santo', saints: 'santo', auxiliadores: 'santo', passion: 'paixao', viasacra: 'paixao', lamentacoes: 'paixao', brigida: 'paixao', ocidente: 'paixao', 'tres-horas': 'paixao', aossantos: 'santo', tenebrae: 'meditacao', 'tenebrae-wed': 'meditacao' },
  azul: { ordens: 'rosario', cores: 'calendario', anthems: 'lirio', mary: 'lirio', lady: 'lirio', rosario: 'rosario', 'sarum-rosary': 'rosario', chaplet: 'rosario', dominicana: 'rosario', beads: 'rosario', contas: 'rosario' },
  noite: { med: 'meditacao', night: 'lua', completas: 'lua' },
  ouro: { diarias: 'sol', novenas: 'novena', vivas: 'santo', hymns: 'hinos', canto: 'hinos', morning: 'sol', trinity: 'trindade', tradicoes: 'comecar', patrono: 'santo', padroeiro: 'santo', festas: 'comecar', tempo: 'sol', 'easter-evening': 'sol', meses: 'calendario', months: 'calendario', dia: 'calendario' },
  verde: { missa: 'missa', eucaristia: 'missa', eucharist: 'missa', year: 'calendario' },
  roxo: { preceitos: 'chave', litany: 'ladainha', ladainhas: 'ladainha', litanies: 'ladainha', penance: 'chave', advent: 'meditacao', lent: 'paixao', ember: 'ladainha' },
  terra: { dev: 'livro', oracoes: 'livro', basic: 'livro', metodo: 'regras', regra: 'regras', exame: 'chave', bible: 'biblia', bprog: 'biblia', catec: 'livro', joseph: 'esquadro' },
  petroleo: { angelus: 'angelus', coletanea: 'oriente', day: 'angelus', int: 'meditacao', week: 'angelus', oriente: 'oriente', copta: 'copta', east: 'oriente', angels: 'anjo', saomiguel: 'anjo', sick: 'oleo' },
  rosa: { family: 'casa', oratorio: 'oratorio', grupo: 'casa', exportar: 'livro' },
  cinza: { ajustes: 'regras', aplicativo: 'casa', guardar: 'livro', me: 'regras', log: 'calendario', journal: 'livro', dead: 'defuntos', death: 'defuntos', latin: 'latim', directory: 'regras' }
}).flatMap(([cor, o]) => Object.entries(o).map(([k, ic]) => [k, [cor, ic]])));
const assunto = k => ASSUNTO[k] || ASSUNTO.dev;
// the subject of an address of the site: "#/text/litany" is litany, a day is dia, a Psalm is the Psalter
function assuntoDe(h) { const [a, b] = h.replace(/^#\/(text\/)?/, '').split('/'); return a === 'dev' && b ? b : a === 'bib' ? /^Ps/.test(decodeURIComponent(b || '')) ? 'psalter' : 'bible' : /^\d{4}-/.test(a) ? 'dia' : a === 'sobre' ? (SOB && SOB.pages[b] && SOB.pages[b].k !== 'saint' ? 'directory' : 'santo') : a === 'lib' && b ? b : a; }
const medal = (k, s) => `<span class="ic">${DWArt.icon(assunto(k)[1], s || 24)}</span>`;
// a card, or a row of a group: title and note are given ready, as HTML
const devRow = (href, k, title, sub, extra) => `<button class="dev" data-cor="${assunto(k)[0]}" data-gt="${href}">${medal(k)}<span class="t"><b>${title}</b><small>${sub}</small>${extra || ''}</span><span class="ar">${SV.arrow}</span></button>`;
// the first n are cards of their own, two of them side by side; the others stand together in one leaf
const devSet = (L, n) => { const a = L.slice(0, n).map(x => x.replace('class="dev"', 'class="dev destaque"')), b = L.slice(n); return (a.length > 1 ? `<div class="par">${a.join('')}</div>` : a.join('')) + (b.length ? `<div class="grupo">${b.join('')}</div>` : ''); };
// ---------- the altar frontal: the day in its colour, with the sign of the season in thread, or a painting in its place ----------
const HRS = [['morning', null, 'mattins'], ['daytime', 'terce', 'terce'], ['daytime', 'sext', 'sext'], ['daytime', 'none', 'none'], ['evening', null, 'evensong'], ['compline', null, 'compline']];
const HWHEN = () => isPT() ? ['manhã', 'meio da manhã', 'meio-dia', 'meio da tarde', 'tarde', 'noite'] : ['morning', 'midmorning', 'midday', 'midafternoon', 'evening', 'night'];
// the one place that says which Hour it is now: Mattins until 9, Terce until 12, Sext until 15, None until 17, Evensong until 20, then Compline
const HFROM = [5, 9, 12, 15, 17, 20];
function hourNow() { const h = nowHour(); return HFROM.reduce((a, f, j) => h >= f ? j : a, 0); }
// how long until an Hour still to come begins: in whole hours, so that it stays true without a clock running
function hourIn(j) { const n = new Date(), m = HFROM[j] * 60 - n.getHours() * 60 - n.getMinutes(), h = Math.round(m / 60); return m < 60 ? LX('Begins in less than 1 h', 'Começa em menos de 1 h') : LX(`Begins in ${h} h`, `Começa em ${h} h`); }
function rulePool() { const R = ruleAll(), P = HRS.filter(h => R.includes(h[2])); return P.length ? P : HRS; }
// the Hour to offer first: the one of this moment, or the next not yet prayed; on another day, the first not yet prayed
function hourNext(d) {
  const di = E.iso(d), P = rulePool(), i = isToday(d) ? hourNow() : 0;
  for (const j of [0, 1, 2, 3, 4, 5].filter(x => x >= i)) if (P.includes(HRS[j]) && !logHas(di, HRS[j][2])) return j;
  return null;
}
function artKey(c) { // the feast first, by the name of the calendar (DWArt.festa: capitals or not), then the colour, then the season
  const col = colourOf(c), k = seasonKey(c), T = (c.sanct || (c.t && c.t.sanctEntry) || {}).title || '', n = (c.t && c.t.name) || '', nm = T || n || c.name || '';
  if (col === 'black') return 'defuntos';
  const own = DWArt.festa(nm); if (own) return own;
  if (T) {
    if (col === 'whitem' || /\b(Our Lady|Blessed Virgin Mary|Immaculate|Assumption|Mother of God)\b/i.test(nm)) return 'maria';
    return col === 'red' ? 'martires' : 'santos';
  }
  if (col === 'whitem') return 'maria';
  if (/Epiphany of the Lord/.test(n)) return 'epifania';
  return { advento: 'advento', 'tempo-do-natal': 'natal', 'tempo-da-epifania': 'epifania', 'pre-quaresma': 'quaresma', quaresma: 'quaresma', 'tempo-da-paixao': 'paixao', 'semana-santa': 'paixao', 'triduo-pascal': 'paixao', 'pentecostes-oitava': 'pentecostes', 'tempo-da-ascensao': 'ascensao', 'tempo-pascal': 'pascoa' }[k] || 'comum';
}
// the candles of the Advent wreath: one for each Sunday reached
function advWeek(d) { const x = E.mk(d.getUTCFullYear(), 12, 25), A1 = E.add(x, -(x.getUTCDay() || 7) - 21); return Math.max(1, Math.min(4, Math.floor(E.diff(d, A1) / 7) + 1)); }
// a real picture, when there is one for the day: data/imagens.json, made by tools/imagens_build.py from the checked works
let IMGS = [];
// the work of a feast shows on that feast only, also when it is transferred (found by its title); a feast without a work keeps its drawing. Those of a season share its ordinary days, in turn by date
const PICT = /^(advento|natal|epifania|quaresma|paixao|pascoa|ascensao|pentecostes|comum)$/;
function pictureFor(c, d, key) {
  if (!IMGS.length || !SOB) return null; // until the pages of the feasts come, the drawing: never the work of a season on a feast
  const turn = (...u) => { const L = IMGS.filter(i => i.k.some(k => u.includes(k))), n = E.diff(d, E.mk(1970, 1, 1)); return L.length ? L[(n % L.length + L.length) % L.length] : null; };
  const s = c.sanct || (c.t && c.t.sanctEntry), sk = seasonKey(c), dia = 'dia:' + E.md(d); let k = celKey(c, d);
  if (s) {
    if (!c.sanct || k === sk) { k = null; for (const L of Object.values(SOB ? SOB.days : {})) { const x = L.find(y => y.s && y.c.some(z => z[0] === 'ord' && z[2] === s.title)); if (x) { k = x.s; break; } } }
    return k ? turn('pagina:' + k) : turn(dia);
  }
  if (k !== sk && / (after|before) /.test((c.t && c.t.name) || '')) k = sk; // "Monday after Trinity Sunday" is not Trinity Sunday
  if (k !== sk) return turn('pagina:' + k);
  return turn(dia) || turn('pagina:' + sk, PICT.test(key) && sk !== 'pre-quaresma' ? 'tempo:' + key : ''); // the days before Lent are not yet Lent
}
const picHTML = x => { const set = e => x.w.map(w => `img/${x.f}-${w}.${e} ${w}w`).join(', '); return `<picture class="pintura" style="--foco:${x.x}% ${x.y}%">${x.avif ? `<source type="image/avif" srcset="${set('avif')}" sizes="(min-width:720px) 370px, 250px">` : ''}<img src="img/${x.f}-${x.w[0]}.webp" srcset="${set('webp')}" sizes="(min-width:720px) 370px, 250px" alt="${esc(x.alt[isPT() ? 1 : 0])}" decoding="async"></picture>`; };
const picCredit = x => { const w = esc(x.credit[isPT() ? 1 : 0]); return `<small class="obra">${/^https:/.test(x.u || '') ? `<a href="${esc(x.u)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;min-height:44px;color:inherit">${w}</a>` : w}</small>`; };
// an ornament draws itself once for each page in a session; after that it is simply there
function firstTime(k) { try { const S = sessionStorage, s = JSON.parse(S.getItem('dwdo.seen') || '[]'); if (s.includes(k)) return ''; s.push(k); S.setItem('dwdo.seen', JSON.stringify(s.slice(-60))); } catch (e) { return ''; } return ' bordar'; }
const dayTitle = (c, d) => sobLink(celKey(c, d), esc(NM(c)), 'h1b');
function dayGrau(c) {
  const rk = rankLine(c), se = seasonOf(c), L = [];
  if (rk) L.push(sobLink(rankKey(c), esc(rk), 'gl0') + (sobHas(rankKey(c)) ? '' : glBtn(RANKGL[c.rank === 'Feria' && c.t.sunday ? 'Sunday' : c.rank])));
  if (se) L.push(sobLink(seasonKey(c), esc(se), 'gl0'));
  if (c.t.ember && rankKey(c) !== 'temporas') L.push(sobLink('temporas', LX('Ember Day', 'Têmporas'), 'gl0'));
  if (c.t.rogation && rankKey(c) !== 'rogacoes') L.push(sobLink('rogacoes', LX('Rogation Day', 'Rogações'), 'gl0'));
  L.push(colBtn(c, 'gl0'));
  return L.join('<i class="mid">·</i>');
}
// whoever begins has the short form on the button, and the whole Hour beside the reason of the day
function inteira(d) { const j = hourNext(d); return !isToday(d) || !novato() || posOf(d) || j == null ? '' : `<a class="pqb" href="${hourHref(E.iso(d), j)}">${LX('The whole Hour', 'A Hora inteira')}</a>`; }
function placa(d) {
  const di = E.iso(d), ps = posOf(d), j = hourNext(d), nm = i => OTITLE[HRS[i][1] || HRS[i][0]], href = i => `#/${di}/${HRS[i][0]}${HRS[i][1] ? '/' + HRS[i][1] : ''}`;
  if (ps) return `<a class="placa" data-resume href="#/${di}/${ps.off}${ps.hr ? '/' + ps.hr : ''}">${DWArt.hour(HOURCOL[ps.key] || 'mattins')}<span><b>${LX('Continue', 'Continuar')} ${esc(ps.name)}</b><small>${LX('from', 'em')} ${esc(ps.t)}</small></span></a>`;
  if (j == null) { const i = isToday(d) ? hourNow() : 0; return `<a class="placa" href="${href(i)}">${DWArt.hour(HRS[i][2])}<span><b>${esc(nm(i))}</b><small>${LX('The Hours to this moment are prayed', 'As Horas até aqui já foram rezadas')}</small></span></a>`; }
  if (isToday(d) && novato()) return `<a class="placa" href="${href(j)}/familia">${DWArt.hour(HRS[j][2])}<span><b>${LX('Pray', 'Rezar')} ${esc(nm(j))}</b><small>${LX('Family Prayer, the short form', 'Ofício Familiar, a forma breve')}</small></span></a>`;   // whoever begins
  const sub = !isToday(d) ? fmtS(d) : j === hourNow() ? LX('The Hour of this moment', 'É a Hora de agora') : hourIn(j);
  return `<a class="placa" href="${href(j)}">${DWArt.hour(HRS[j][2])}<span><b>${LX('Pray', 'Rezar')} ${esc(nm(j))}</b><small${isToday(d) && j !== hourNow() ? ` data-falta="${j}"` : ''}>${esc(sub)}</small></span></a>`;
}
// a sign of the day (Mass, fast, abstinence, penance, Ember and Rogation Days): a tap opens the rule in a sheet (LIG.folha); a mere note is not a button
const OBSK = ['mass', 'fast', 'abstain', 'penance', 'ember', 'rogation', 'voto'];
const obsRow = (x, d, n) => { const g = obsIcon(x, n) || (n > 13 ? '<span class="icosp"></span>' : ''); return OBSK.includes(x.k) ? `<button class="obsb" data-obs="${x.k}" data-od="${E.iso(d)}">${g}<span>${esc(x.t)}</span>${SV.arrow}</button>` : `<p>${g}<span>${esc(x.t)}</span></p>`; };
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-obs]'); if (b) { e.preventDefault(); return LIG.folha(b.dataset.obs, E.parse(b.dataset.od)); }
  if (e.target.closest && e.target.closest('[data-quanto]')) { e.preventDefault(); return REG.quanto(); }
  const q = e.target.closest && e.target.closest('[data-porque]'); if (q) { e.preventDefault(); return MOT.folha(E.parse(q.dataset.porque)); }
  const a = e.target.closest && e.target.closest('a[data-volta][data-seek]'); if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) SEEK = a.dataset.seek;
});
// the signs of the day: the law's and, when a discipline was chosen by devotion (UI.pen), what it marks on a day the law leaves free
function obsDia(d) {
  const L = E.observances(d), v = UI.pen && PEN.voto(d, UI.pen); if (!v || !(v.j || v.a) || L.some(x => /^(fast|abstain|penance)$/.test(x.k))) return L;
  const w = v.j && v.a ? LX('fast and abstinence', 'jejum e abstinência') : v.j ? LX('fast', 'jejum') : LX('abstinence', 'abstinência');
  return L.concat({ k: 'voto', t: LX(`By devotion (${UI.pen === '62' ? '1962' : 'Third Order'}): ${w}`, `Por devoção (${UI.pen === '62' ? '1962' : 'Ordem Terceira'}): ${w}`) });
}
const obsHTML = d => obsDia(d).map(x => obsRow(x, d, 16)).join('');
// the choice made in the sheet of the sign: kept, and the signs of the page drawn again
function setPen(q) { UI.pen = /^(62|op)$/.test(q) ? q : ''; save(); const z = $('#obsz'); if (z && state.view === 'home') z.innerHTML = obsHTML(state.date); if (state.view === 'cal') calFill(); if (sheetBack && !sheetBack.isConnected) sheetBack = $('#obsz [data-obs], .obsl [data-obs]'); }
const porque = d => `<button class="pqb" data-porque="${E.iso(d)}">${LX('How this day was determined', 'Como este dia foi definido')}</button>`;
function dayhero(d) {
  const p = withOpt(false, () => E.plan(d, 'morning')), c = p.c, mem = optMem(d), key = artKey(c), pic = pictureFor(c, d, key);
  const out = c.sanct && !c.t.sunday && c.prec < 13 ? (isPT() ? E.ptTemporal(c.t.name).replace(/^./, x => x.toUpperCase()) : c.t.name) : null;
  const wd = d.toLocaleDateString(LOC(), { weekday: 'long', timeZone: 'UTC' }), my = d.toLocaleDateString(LOC(), { month: 'long', year: 'numeric', timeZone: 'UTC' });
  let o = `<section class="frontal${pic ? ' com-pintura' : ''}${firstTime('h' + E.iso(d))}" data-lit="${colourOf(c)}">${pic ? picHTML(pic) : ''}${favBtn(dayKey(c))}${IMG.frontal(d)}${isToday(d) ? '' : `<button class="volta" data-today>${t('Back to today')}</button>`}<div class="data"><b>${d.getUTCDate()}</b><span>${esc(wd)}</span><span>${esc(my)}</span></div><div class="arte" aria-hidden="true"${pic ? ' style="aspect-ratio:1"' : ''}>${pic ? '' : DWArt.season(key, key === 'advento' ? { n: advWeek(d) } : {})}</div><h1 id="dayT">${dayTitle(c, d)}</h1><p class="grau" id="dayG">${dayGrau(c)}</p>`;
  const more = [];
  if (c.cnbb && c.cnbb !== NM(c)) more.push(`<i>CNBB: ${esc(c.cnbb)}</i>`);
  if (/Second Sunday of Easter/.test(c.t.name || '') && !c.sanct) more.push(`<i>${LX('Divine Mercy Sunday', 'Domingo da Divina Misericórdia')}</i>`);
  if (mem) optMems(d).forEach(m => more.push(`${esc(t(m.rank))}: <b>${esc(NM(m))}</b>`));
  if (out) more.push(`${t('Outranked:')} <b>${esc(out)}</b>`);
  if (c.sanct && c.sanct.transferred) more.push(t('Transferred to this day.'));
  if (more.length) o += `<p class="mais">${more.join('<br>')}</p>`;
  o += `<div class="obs" id="obsz">${obsHTML(d)}</div>`;
  if (pic) o += picCredit(pic);
  return o + placa(d) + CON.continuarHoje(d) + `<p class="mais pq">${inteira(d)}${porque(d)}</p><i class="franja" aria-hidden="true"></i></section>`;
}
// the six Hours: the greater, then the lesser. A tap selects an Hour and shows under it the ways to pray it (hourPanel); a second tap opens it
let HSEL = null;
function hoursList(d) {
  const di = E.iso(d), nx = isToday(d) ? hourNow() : -1, W = HWHEN(), P = rulePool(), PO = window.DWOffice, done = [];
  if (!HSEL || HSEL.di !== di) HSEL = { di, i: -1 };   // no Hour is opened by itself: the button of the frontal has the one of now
  const tile = i => {
    const [off, hr, col] = HRS[i], ok = logHas(di, col); if (ok) done.push(i);
    const p = withOpt(false, () => E.plan(d, off === 'daytime' ? 'morning' : off)), c = off === 'evening' || off === 'compline' ? p.cel : p.c;
    let sub = '';
    if (off === 'evening' && p.firstEvensong) sub = officeLabel(p, off, hr, NM(c)) + ' ' + NM(c);
    else if (off === 'morning' || off === 'evening') sub = [(p.psalms || []).length ? LX('Ps ', 'Sl ') + p.psalms.map(x => isPT() ? PO.psPT(E.psalmRef(x)) : E.psalmRef(x)).join('; ') : '', ...(p.lessons || []).filter(Boolean).map(x => isPT() ? PO.refPT(x) : x)].filter(Boolean).join(' · ');
    const com = off === 'morning' || off === 'evening' ? c.commemorations.filter(x => !x.ember) : [];
    return `<li class="${off === 'daytime' ? 'menor' : off === 'compline' ? 'fim' : 'maior'}${ok ? ' feita' : ''}${i === nx ? ' agora' : ''}${i === HSEL.i ? ' sel' : ''}" data-ceu="${col}" data-h="${i}"><a href="${hourHref(di, i)}" aria-expanded="${i === HSEL.i}" aria-controls="hpan"${i === nx ? ' aria-current="time"' : ''}><span class="hceu">${DWArt.hour(col)}${ok ? `${OKSVG}<span class="sr">${LX('prayed', 'rezada')}</span>` : ''}</span><span class="n">${esc(OTITLE[hr || off])}${i === nx ? `<span class="q"><span class="ja">${LX('Now', 'Agora')}</span></span>` : `<span class="q">${W[i]}</span>`}${sub ? `<small>${esc(sub)}</small>` : ''}${com.length ? `<small>${t('Commemoration: ')}${com.map(x => esc(CT(x))).join('; ')}</small>` : ''}</span></a></li>`;
  };
  const row = L => L.map(tile).join('') + (L.includes(HSEL.i) ? hourPanel(d, HSEL.i) : '');
  const maior = row([0, 4]), menor = row([1, 2, 3]) + row([5]);
  const n = P.filter(h => logHas(di, h[2])).length;
  return `<h2 class="sect">${LX('Hours of the day', 'Horas do dia')} <small class="anel">${n} ${LX('of', 'de')} ${P.length} ${DWArt.ring(done, nx < 0 ? null : nx)}</small></h2><h3 class="hsub">${LX('Major Hours', 'Horas maiores')}</h3><ul class="horas">${maior}</ul><h3 class="hsub">${LX('Minor Hours', 'Horas menores')}</h3><ul class="horas">${menor}</ul>` +
    `<div class="dprog" id="dprog">${dprogHTML(d)}</div>`;
}
// under the Hours: what else was prayed and, by the rule, what is still to pray besides the Hours, each with its link
function dprogHTML(d) {
  const di = E.iso(d), dv = logHas(di, 'dev'), nmc = k => LOGCOLS().find(c => c[0] === k)[1];
  const also = [...['rosary', 'bible', 'meditation'].filter(k => logHas(di, k)).map(nmc), dv ? dv + ' ' + LX(dv === 1 ? 'devotion' : 'devotions', dv === 1 ? 'devoção' : 'devoções') : ''].filter(Boolean);
  const owe = isToday(d) ? ruleAll().filter(k => !HRS.some(h => h[2] === k) && ruleName(k) && !ruleHas(di, k)) : [];
  return LIG.semana(d) + (isToday(d) ? `<span><button class="pqb" data-quanto>${LX('How much time have you?', 'Quanto tempo você tem?')}</button></span>` : '') + REG.exameHoje(d) + `${also.length ? `<span>${LX('Also prayed', 'Também rezado')}: ${esc(also.join(', '))}</span>` : ''}${owe.length ? `<span class="dpo">${LX(`Of the rule, besides the Hours, still today:`, `Da regra, além das Horas, ainda hoje:`)} ${owe.map(k => `<a href="${ruleHref(k)}">${esc(ruleFull(k))}</a>`).join(', ')}</span>` : ''}<span class="dpa"><a class="dpr" href="#/journal/${di}">${LX('Journal', 'Diário')}</a><a class="dpr" href="#/log">${LX('Prayer log', 'Registro')}</a></span>`;
}
const OKSVG = '<svg class="ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const hourHref = (di, i) => `#/${di}/${HRS[i][0]}${HRS[i][1] ? '/' + HRS[i][1] : ''}`;
// the ways to pray the Hour selected: the Hour itself, the memorial of the day where the book allows it, and the shorter forms
const novato = () => !UI.met && !Object.keys(logAll()).length;
function hourPanel(d, i) {
  const di = E.iso(d), [off, hr, col] = HRS[i], nm = OTITLE[hr || off], mems = off === 'morning' || off === 'evening' ? optMems(d) : [];
  const op = (href, b, s, c) => `<a class="hop${c || ''}" href="${href}"><span><b>${esc(b)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span>${SV.arrow}</a>`;
  const inteira = op(hourHref(di, i), LX('Pray ', 'Rezar ') + nm, logHas(di, col) ? LX('Already prayed today', 'Já rezada neste dia') : LX('The whole Hour', 'A Hora inteira') + (REG.min('h/' + (hr || off)) ? ' · ' + LX(`about ${REG.min('h/' + (hr || off))} min`, `cerca de ${REG.min('h/' + (hr || off))} min`) : ''), ' hop1'), mdia = mems.map((m, j) => op(`#/${di}/${off}/${memH(j)}`, LX('Of the memorial', 'Da memória'), t(m.rank) + ': ' + NM(m))).join(''), breves = altForms(d, hr || off).map(([h, b, s]) => op(h, b, s + (REG.min('f/' + (hr || off)) ? ' · ' + LX(`about ${REG.min('f/' + (hr || off))} min`, `cerca de ${REG.min('f/' + (hr || off))} min`) : ''))).join('');
  return `<li class="hpan" id="hpan" data-ceu="${col}" data-p="${i}">${novato() ? breves + inteira + mdia : inteira + mdia + breves}</li>`;   // whoever begins sees the short form first
}
function hourPick(d, i) {
  HSEL = { di: E.iso(d), i }; const old = $('#hpan'); if (old) old.remove();
  $$('.horas li[data-h]').forEach(x => { const on = +x.dataset.h === i; x.classList.toggle('sel', on); x.firstElementChild.setAttribute('aria-expanded', on); });
  $(`.horas li[data-h="${{ 0: 4, 1: 3, 2: 3 }[i] || i}"]`).insertAdjacentHTML('afterend', hourPanel(d, i));
  const p = $('#hpan'); p.classList.add('abre-se'); p.scrollIntoView({ block: 'nearest', behavior: UI.mov === false || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
function hourBind(d) { $$('.horas li[data-h]').forEach(x => x.firstElementChild.onclick = e => { const i = +x.dataset.h; if (i === HSEL.i || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); hourPick(d, i); }); }
// another form that may be said in place of the Hour: Family Prayer. The Diurnum is not offered here, by the user's wish: its Psalms are a choice in the Hour, and it stands in the Prayer Book
function altForms(d, key) {
  const DV = E.D.dev && E.D.dev.dev, L = [], di = E.iso(d); if (!DV) return L;
  const P = isPT(), fam = { morning: 1, terce: 2, sext: 2, none: 2, evening: 3, compline: 4 }[key];
  if (DV.family && fam != null) L.push([hourHref(di, HRS.findIndex(h => (h[1] || h[0]) === key)) + '/familia', P ? 'Ofício Familiar' : 'Family Prayer', DX(DV.family.parts[fam].t)]);
  return L;
}
function altRow(d, key, form) {
  if (!(E.D.dev && E.D.dev.dev)) return `<div class="alts" id="altrow" data-k="${key}"></div>`;
  const P = isPT(), L = altForms(d, key).filter(x => !x[0].endsWith('/' + form)); if (!L.length && !form) return '';
  // in a shorter form, the way back to the whole Hour comes first
  if (form) L.unshift([hourHref(E.iso(d), HRS.findIndex(h => (h[1] || h[0]) === key)), OTITLE[key], LX('the whole Hour', 'a Hora inteira')]);
  return `<div class="alts" id="altrow" data-k="${key}"><span class="altl">${form ? LX('Other forms of this Hour', 'Outras formas desta Hora') : P ? (/s$/.test(OTITLE[key]) ? 'Em lugar das ' : 'Em lugar da ') + OTITLE[key] + ', pode rezar-se' : 'In place of ' + OTITLE[key]}</span>${L.map(([h, l, s]) => `<button class="alt" data-gt="${h}">${esc(l)} · ${esc(s)} ${SV.arrow}</button>`).join('')}</div>`;
}
function home() {
  const d = state.date;
  const first = novato();
  $('#app').innerHTML = strip(d) + dayhero(d) +
    (first ? `<p class="prim"><a href="#/start">${LX('New here? How to pray the Office, and all that is on this site', 'Novo aqui? Como rezar o Ofício e tudo o que há neste site')}</a><button class="ib" data-met aria-label="${LX('Dismiss', 'Dispensar')}">${SV.x}</button></p>` : '') +
    `<div id="padz">${REG.meuCartao(d)}</div><div id="santo">${saintLine(d, withOpt(false, () => E.plan(d, 'morning')).c)}</div><div id="riqz">${COS.linha(d) + riqLine(d)}</div>` + hoursList(d) +
    `<div id="favz">${LIG.favHoje(d)}</div><h2 class="label">${LX('Readings of the day', 'Leituras do dia')} <small class="anel">${LIG.ano(d)}</small></h2>` + litCardsHTML(medHomeHTML(d)) + `<div id="devday">${devDayHTML(d)}</div>`;
  bindCommon(d); hourBind(d); devMore(); OPENED = { di: E.iso(d), today: E.iso(today()), h: hourNow() };
  const mt = $('[data-met]'); if (mt) mt.onclick = () => { UI.met = 1; save(); mt.parentElement.remove(); };
  const rs = $('[data-resume]'); if (rs) rs.addEventListener('click', () => { RESUME = true; });
  const st = $('#strip'), on = st.querySelector('.on'); if (on) st.scrollLeft = on.offsetLeft - (st.clientWidth - on.clientWidth) / 2;
  st.onkeydown = e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const b = document.activeElement, x = b && b.closest('#strip') && (e.key === 'ArrowRight' ? b.nextElementSibling : b.previousElementSibling); if (x) { e.preventDefault(); e.stopPropagation(); x.focus(); } };
  swipe($('.frontal'), () => go(E.add(d, 1)), () => go(E.add(d, -1)));
  litCards(d); medHomeFill(d);
}
function devMore() { const dm = $('[data-devmore]'); if (dm) dm.onclick = () => { $('#devmore').hidden = false; dm.parentElement.remove(); }; }
// what comes in after the page: the index of the saints and the Prayer Book fill their own places, and nothing else is drawn again
function homeFill(d) {
  const c = withOpt(false, () => E.plan(d, 'morning')).c, put = (sel, html) => { const x = $(sel); if (x && x.innerHTML !== html) { x.innerHTML = html; bindCommon(d, x); } };
  put('#dayT', dayTitle(c, d)); put('#dayG', dayGrau(c)); put('#padz', REG.meuCartao(d)); put('#santo', saintLine(d, c)); put('#riqz', COS.linha(d) + riqLine(d)); put('#devday', devDayHTML(d)); put('#dprog', dprogHTML(d)); put('#favz', LIG.favHoje(d)); devMore(); altsFill();
}
function altsFill() {
  const hp = $('#hpan'); if (hp) { hp.outerHTML = hourPanel(state.date, +hp.dataset.p); return; }
  const x = $('#altrow'); if (!x || x.children.length) return; x.outerHTML = altRow(state.date, x.dataset.k); $$('#altrow [data-gt]').forEach(b => b.onclick = () => { location.hash = b.dataset.gt; }); }
function bindCommon(d, root) {
  const A = root || $('#app');
  A.querySelectorAll('[data-d]').forEach(b => b.onclick = () => go(E.parse(b.dataset.d)));
  A.querySelectorAll('[data-today]').forEach(b => b.onclick = () => go(today()));
  A.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { location.hash = b.dataset.gt; });
}

// ---------- choices in the text ----------
// a row of options above the text (vg), Include/Omit for a part (iog)
function choices(root, rerender) {
  const setters = [];
  root.querySelectorAll('.vg').forEach(g => {
    const k = g.dataset.k, np = g.dataset.np, opts = [...g.children].filter(x => x.classList.contains('vo'));
    if (!opts.length) return;
    const has = v => opts.some(o => o.dataset.v === v);
    let cur = k in OPT && typeof OPT[k] !== 'boolean' ? String(OPT[k]) : np ? TMP[k] : UI.v[k];
    if (/^la-/.test(k) && UI.v.lang && has(UI.v.lang)) cur = UI.v.lang;
    if (!has(cur)) cur = has(g.dataset.def) ? g.dataset.def : opts[0].dataset.v;
    if (GS.on) cur = window.DWGrupo.valor(g, has, cur);
    let pills = null;
    const show = (v, fx) => {
      opts.forEach(o => { const on = o.dataset.v === v; o.classList.toggle('on', on); if (on && fx) { o.classList.remove('fx'); void o.offsetWidth; o.classList.add('fx'); } });
      if (pills) { pills.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); thumb(pills); }
      const vis = opts.find(o => o.dataset.v === v); if (vis) thumbs(vis);
    };
    if (opts.length > 1) {
      pills = document.createElement('div'); pills.className = 'pills'; pills.setAttribute('role', 'tablist');
      pills.innerHTML = opts.map(o => `<button role="tab" data-v="${esc(o.dataset.v)}">${o.dataset.l}</button>`).join('');
      g.insertBefore(pills, g.firstChild);
      pills.querySelectorAll('button').forEach(b => b.onclick = () => {
        const v = b.dataset.v;
        if (b.classList.contains('on')) return;
        if (k === 'compline-later') { OPT.compline = v === 'nt'; save(); return rerender(); }
        if (k in OPT && typeof OPT[k] !== 'boolean') { OPT[k] = v; save(); }
        else if (np) TMP[k] = v; else { UI.v[k] = v; save(); }
        show(v, true);
        // the same language choice everywhere in the Office
        if (/^la-/.test(k)) { UI.v.lang = v; save(); setters.forEach(s => { if (s.g !== g && /^la-/.test(s.k)) s.set(v); }); }
      });
    }
    setters.push({ g, k, set: (v, fx = true) => { if (has(v)) show(v, fx); } });
    show(cur);
  });
  // Directory 45: with Compline following, the Nunc dimittis is said in Compline, so Evensong takes the New Testament Canticle
  const ndLink = (on, fx) => { const s = setters.find(x => x.k === 'compline-later'); if (s) s.set(on || OPT.compline ? 'nt' : 'nunc', fx); };
  root.querySelectorAll('.iog').forEach(g => {
    const k = g.dataset.k, np = g.dataset.np;
    const body = document.createElement('div'); body.className = 'iob';
    const inner = document.createElement('div'); inner.className = 'iobi'; body.appendChild(inner);
    while (g.firstChild) inner.appendChild(g.firstChild);
    const head = document.createElement('div'); head.className = 'ioh';
    const fold = g.classList.contains('fold1');
    // one control for both kinds: a fold (arrow) or a part to include (switch)
    head.innerHTML = `<button class="opt" ${fold ? 'aria-expanded="false"' : 'role="switch" aria-checked="false"'}><span>${g.dataset.l}</span>${fold ? '<span class="ar"></span>' : '<span class="sw"></span>'}</button>`;
    g.appendChild(head); g.appendChild(body);
    let cur = np ? TMP['io:' + k] : UI.v['io:' + k]; if (cur == null) cur = g.dataset.def === '1';
    if (GS.on) cur = window.DWGrupo.valor(g, null, cur);
    const btn = head.querySelector('.opt'), sw = head.querySelector('.sw');
    const show = v => {
      cur = v; g.classList.toggle('in', v);
      btn.setAttribute(fold ? 'aria-expanded' : 'aria-checked', v);
      if (sw) sw.classList.toggle('on', v);
      if (v) thumbs(inner);
    };
    btn.onclick = () => {
      const v = !cur;
      if (np) TMP['io:' + k] = v; else { UI.v['io:' + k] = v; save(); }
      show(v); readingRefresh(); pdvCount(root);
      if (k === 'compline-follow') { ndLink(v, true); doneBar(); }
      if (k === 'with-mass' && v) massWord(g);
    };
    show(cur);
    if (k === 'compline-follow') ndLink(cur, false);
    if (k === 'with-mass' && cur) massWord(g);
  });
  pdvCount(root);
  requestAnimationFrame(() => thumbs(root));
}
// the private-devotions fold of an Hour says how many prayers are chosen
function pdvCount(root) {
  root.querySelectorAll('.pdv').forEach(p => {
    const sp = p.querySelector(':scope > .iog[data-k^="pdv-"] > .ioh .opt > span'); if (!sp) return;
    const base = sp.dataset.base || (sp.dataset.base = sp.textContent);
    const n = p.querySelectorAll(':scope > .iog.in:not([data-k^="pdv-"])').length;
    sp.textContent = base + (n ? ' · ' + (n === 1 ? LX('1 chosen', '1 escolhida') : LX(n + ' chosen', n + ' escolhidas')) : '');
  });
}
function keepScroll(fn) { return () => { const y = window.scrollY; fn(); favMount(); window.scrollTo(0, y); readingRefresh(); }; }
// who speaks: the leader's lines take ℣, the answers ℟, in both languages
const SPK_V = /^(Officiant|Lay Officiant|Priest or Deacon|Sacerdote ou diácono|Priest|Deacon|Cantor|Celebrant|Oficiante|Oficiante leigo|Sacerdote|Diácono|Cantor|Celebrante)$/;
const SPK_R = /^(People|All|Answer|Povo|Todos|Resposta)$/;
// ---------- alternatives the book introduces with "Or:" ----------
// A rubric "Or:", "Or this:", "Or, especially in Eastertide:" (Portuguese "Ou:", "Ou este:") standing between two texts
// means: say one of them. Such a run "A / Or: B / Or: C" becomes a variant group (.vg), so it gets the same row of
// choices as every other alternative; the reader's choice is kept (key from the first text). A qualifier in the
// rubric ("especially in Eastertide") names the option and stays as a rubric inside it.
const ORX = /^(?:Or|Ou)(?:\s+(?:this|else this|else|the following|este|esta|ainda|o seguinte|a seguinte))?(?:,?\s+([^:]{2,70}))?:$/i;
// the name a choice is known by: a proper name (Confiteor), the reference of a Scripture sentence, or the opening words
const ORNAMES = [[/^(dearly beloved|irmaos carissimos)/, 'Exhortation', 'Exortação'], [/^(let us humbly confess|confessemos humildemente)/, 'Short bidding', 'Convite breve'],
  [/^(i confess to god|confesso a deus)/, 'Confiteor', 'Confiteor'], [/^(almighty and most merciful father|pai todo poderoso e misericordiosissimo)/, 'General Confession', 'Confissão Geral'],
  [/^(hail holy queen|salve rainha)/, 'Salve Regina', 'Salve Regina'], [/^(our father|pai nosso)/, 'Our Father', 'Pai-Nosso'], [/^(i believe in god|creio em deus)/, 'Apostles’ Creed', 'Símbolo dos Apóstolos']];
const SCRREF = /^(?:[1-3] ?)?[A-ZÀ-Ý][a-zà-ÿ]{0,12}\.? \d+(?:[,:]\d+(?:[–-]\d+)?(?:[.,]\d+)*)?(?:[–-]\d+(?:[,:]\d+)?)?[a-d]?$/;
function orLabel(el) {
  const t = el.textContent.replace(/[✠¶]/g, '').replace(/\s+/g, ' ').trim(), k = NORM(t);
  const nm = ORNAMES.find(([rx]) => rx.test(k)); if (nm) return isPT() ? nm[2] : nm[1];
  // a Scripture sentence: its reference, printed in red at the end
  const rs = [...el.querySelectorAll('span.r, .ref, i')].map(x => x.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean), last = rs[rs.length - 1];
  if (last && SCRREF.test(last) && t.endsWith(last)) return last;
  // the opening words, to the first pause when that comes soon
  const seg = t.match(/[^,;:.!?]+[,;:.!?]?/g) || [t]; let head = '';
  for (let i = 0; i < seg.length; i++) { head += seg[i]; const n = head.trim().split(' ').length; if (n >= 3 || n >= 2 && /^\s*(que|who|which|whose|qui)\b/i.test(seg[i + 1] || '')) break; }
  head = head.trim().replace(/[,;:.!?]+$/, '');
  const w = head.split(' ').length <= 6 ? head : t.split(' ').slice(0, 5).join(' ').replace(/[,;:.!?]+$/, '') + '…';
  return (w.charAt(0) + w.slice(1).toLowerCase()).replace(/\bi\b/g, 'I').replace(/\b(god|lord|deus|senhor|jesus|cristo|christ|mary|maria|pai|father|saviour|salvador|son|filho|rainha|queen)\b/gi, x => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase());
}
// the season the page is read for, to open a seasonal alternative ("Or, in Lent:") by itself
function seasonNow() { try { const c = withOpt(false, () => E.plan(state.date || today(), 'morning')).c; return (c.t && c.t.season) || ''; } catch (e) { return ''; } }
const SEASONX = [[/Lent|Quaresma|Passion|Paixão/i, 'Lent'], [/Easter|Pascal|Páscoa/i, 'Easter'], [/Advent|Advento/i, 'Advent']];
function orChoices(root) {
  const isText = el => el && ((el.tagName === 'P' && !el.classList.contains('rub') && !el.classList.contains('latin')) || (el.tagName === 'DIV' && /\b(ant|hymn|cant)\b/.test(el.className)));
  const isHead = el => el && /^H[34]$/.test(el.tagName);
  const isOr = el => el && el.matches && el.matches('p.rub') && ORX.test(el.textContent.trim());
  const stop = el => !el || /^H[1-4]$/.test(el.tagName) || (el.matches('p.rub') && !isOr(el)) || el.classList.contains('vg');
  // one alternative: a single text, or (when it opens with a title) the title and everything under it
  const after = start => { if (isText(start)) return [start]; if (!isHead(start)) return null; const out = [start]; for (let x = start.nextElementSibling; x && !isOr(x) && !stop(x); x = x.nextElementSibling) out.push(x); return out.length > 1 ? out : null; };
  // the alternative before the first "Or": when the next one is a titled section, so is this one (back to its title)
  const before = (r, section) => {
    if (!section) { const p = r.previousElementSibling; return isText(p) ? [p] : null; }
    const out = []; for (let x = r.previousElementSibling; x; x = x.previousElementSibling) { if (isHead(x)) { out.unshift(x); return out; } if (stop(x)) return null; out.unshift(x); }
    return null;
  };
  const hash = s => { let h = 5381; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const label = els => isHead(els[0]) ? els[0].textContent.replace(/[¶]/g, '').split(' · ')[0].trim() : orLabel(els[0]);
  [...root.querySelectorAll('p.rub')].forEach(r => {
    if (!r.isConnected || !isOr(r)) return;
    const b0 = after(r.nextElementSibling), first = b0 && before(r, isHead(b0[0])); if (!first) return;
    const alts = [{ els: first, note: '' }], drop = [];
    for (let cur = r; isOr(cur); ) {
      const els = after(cur.nextElementSibling); if (!els) break;
      alts.push({ els, note: (cur.textContent.trim().match(ORX)[1] || '').trim() }); drop.push(cur); cur = els[els.length - 1].nextElementSibling;
    }
    const g = document.createElement('div'); g.className = 'vg'; g.dataset.k = 'or:' + hash(first.map(x => x.textContent).join(' ').trim().slice(0, 80)); g.dataset.def = '0';
    // a seasonal alternative opens by itself in its season, and is not remembered beyond the page
    const sn = seasonNow(), si = alts.findIndex(a => a.note && SEASONX.some(([rx, s]) => rx.test(a.note) && s === sn));
    if (alts.some(a => a.note && SEASONX.some(([rx]) => rx.test(a.note)))) { g.dataset.np = '1'; if (si > 0) g.dataset.def = String(si); }
    first[0].before(g);
    alts.forEach((a, i) => {
      const o = document.createElement('div'); o.className = 'vo'; o.dataset.v = String(i);
      const nt = a.note ? a.note.charAt(0).toUpperCase() + a.note.slice(1) : '';
      o.dataset.l = nt ? (isHead(a.els[0]) ? nt + ': ' + label(a.els) : nt) : label(a.els);
      if (nt) o.insertAdjacentHTML('beforeend', `<p class="rub">${esc(nt)}:</p>`);
      a.els.forEach(x => o.appendChild(x)); g.appendChild(o);
    });
    drop.forEach(x => x.remove());
  });
}

// enrich the composed Office with the book's typography
function enhance(root) {
  CAN.monta(root);
  glossify(root);
  if (window.DWBible) setTimeout(() => DWBible.fill(root, UI.lang), 0);
  // a note on where a hymn's text comes from is a small note at its foot, not a rubric
  root.querySelectorAll('p').forEach(p => { const x = p.textContent.trim(); if (!/^(Missing from the first printing|Not printed in the Hymnody|Faltava na primeira impressão|Não vem impresso no hinário)/.test(x)) return; p.className = 'hnote'; p.textContent = x; const hy = p.closest('.hymn'); if (hy) hy.appendChild(p); });
  // Scripture references at the end of a Sentence or Chapter, set apart on the right
  root.querySelectorAll('p.sentence, .vo > p').forEach(p => { if (p.querySelector('.ref')) return; const m = p.innerHTML.match(/\s*\(?((?:[1-3]\s)?(?:St\.\s)?[A-Z][a-z]+\.?\s\d+[.:]\d+(?:[–-]\d+)?(?:[.:]\d+)?)\)?\.?\s*$/); if (m && p.textContent.length > m[1].length + 30) p.innerHTML = p.innerHTML.slice(0, m.index) + `<span class="ref">${m[1]}</span>`; });
  root.querySelectorAll('p').forEach(p => {
    const f = p.firstElementChild;
    if (f && f.tagName === 'I' && p.firstChild === f) {
      const t = f.textContent.trim().replace(/:$/, '');
      const m = SPK_V.test(t) ? 'v' : SPK_R.test(t) ? 'rr' : null;
      if (m) { f.remove(); p.classList.add('vr'); p.insertAdjacentHTML('afterbegin', `<span class="vm ${m}" title="${t}"></span>`); }
    }
  });
  // "V." / "R." (with or without the cross that follows) become the versicle and response marks
  root.querySelectorAll('span.r').forEach(s => { const m = s.textContent.trim().match(/^([VR])\.?\s*(✠?)$/); if (!m) return; s.className = 'vm ' + (m[1] === 'V' ? 'v' : 'rr'); s.textContent = ''; if (m[2]) s.insertAdjacentHTML('afterend', '<span class="r">✠</span> '); });
  root.querySelectorAll('span.spk').forEach(s => {
    const t = s.textContent.trim();
    const m = SPK_V.test(t.replace(/:$/, '')) ? 'v' : SPK_R.test(t.replace(/:$/, '')) ? 'rr' : null;
    if (m && s.parentElement && s.parentElement.firstElementChild === s) { s.parentElement.classList.add('vr'); s.outerHTML = `<span class="vm ${m}" title="${t}"></span>`; }
  });
  // the Invitatory antiphon is framed like the others
  root.querySelectorAll('p.rub').forEach(p => { if (/^(Invitatory Antiphon|Antífona invitatória)/i.test(p.textContent.trim())) { const a = p.nextElementSibling; if (a && a.tagName === 'P') a.classList.add('ant'); } });
  root.querySelectorAll('h2#invitatory').forEach(h => { let x = h.nextElementSibling, last = null; while (x && x.tagName !== 'H2') { if (x.tagName === 'P' && !x.className) last = x; x = x.nextElementSibling; } const first = h.parentElement.querySelector('p.ant'); if (last && first && last.textContent.trim() === first.textContent.trim()) last.classList.add('ant'); });
  // after a ℣ or ℟ mark the text starts at the mark's edge, without a stray space
  root.querySelectorAll('.vm').forEach(v => { for (let n = v.nextSibling; n && n.nodeType === 3; n = n.nextSibling) { n.nodeValue = n.nodeValue.replace(/^\s+/, ''); if (n.nodeValue) break; } const b = v.nextElementSibling; if (b && b === v.nextSibling && b.firstChild && b.firstChild.nodeType === 3) b.firstChild.nodeValue = b.firstChild.nodeValue.replace(/^\s+/, ''); });
  // a canticle or hymn title ends with its metre ("Irreg.", "L.M.", "8.7.8.7."): set it on its own line, small
  root.querySelectorAll('p, h3').forEach(p => { const l = p.lastElementChild; if (l && l.tagName === 'I' && !l.nextSibling && /^(Irreg\.?|[LCS]\.\s?M\.(\s?D\.)?|\d+(\.\d+)+\.?(\s?D\.?)?)$/.test(l.textContent.trim()) && p.querySelector('b')) l.className = 'mtr'; });
  // "Officiant and People:" is a speaker's label, printed in italic, though the book sets it now in red, now in italic
  root.querySelectorAll('p').forEach(p => { const x = p.textContent.trim(); if (/^(Officiant and People|Oficiante e povo):?$/.test(x)) { p.className = ''; p.innerHTML = `<i>${x.replace(/:?$/, ':')}</i>`; } });
  // a paragraph written wholly in red is a rubric, and looks like one
  // (titles in black italic, like Angelus, may stand inside it)
  root.querySelectorAll('p').forEach(p => { if (p.className) return; const ns = [...p.childNodes], r = ns.filter(n => n.nodeType === 1 && n.classList.contains('r')); if (!r.length || !ns.every(n => r.includes(n) || (n.nodeType === 1 && n.tagName === 'I') || (n.nodeType === 3 && !n.nodeValue.trim()))) return; p.className = 'rub'; r.forEach(x => x.replaceWith(...x.childNodes)); });
  // "Or:" / "Or this:" / "Ou:" between alternatives: the alternatives become a choice above the text (see orChoices)
  orChoices(root);
  // a canticle's title is set like a Psalm's: its name, the Latin incipit below, and the reference
  root.querySelectorAll('p, h3').forEach(p => {
    if (p.className && p.className !== 'sub' || p.querySelector('.mtr')) return;
    const m = p.innerHTML.replace(/<\/?b>/g, '').match(/^\s*<i>([^<]{3,60}?)\.?\s*<\/i>\s*([^<]{3,80}?)\s*(?:(?:<br>)?\s*<i>([^<]{3,80})<\/i>)?\s*$/);
    if (!m || /^(Officiant|Oficiante)/.test(m[1])) return;
    const u = document.createElement('ul'), psn = m[2].trim().match(/^(?:Psalm|Salmo) (?:\d+\()?(\d+)\)?$/); u.className = 'pslist cant';   // the Invitatory Psalm
    u.innerHTML = `<li>${psn ? window.DWOffice.tobib('Ps ' + psn[1], m[2].trim(), 'ps') : `<span class="ps">${m[2].trim()}</span>`}<span class="inc">${m[1].trim().replace(/\.$/, '')}</span>${m[3] ? `<span class="src">${m[3].trim()}</span>` : ''}</li>`;
    p.replaceWith(u);
  });
  root.querySelectorAll('p.rub').forEach(p => { if (!/^Ant\b/.test(p.textContent)) p.insertAdjacentHTML('afterbegin', '<span class="pil">¶</span>'); });
  // a rubric longer than a line (on a phone) is set flush left: centred, it is hard to read; a short one stays centred
  root.querySelectorAll('p.rub').forEach(p => { if (p.textContent.length > 70) p.classList.add('long'); });
  // drop capitals on prayers and canticles
  root.querySelectorAll('p').forEach(p => {
    if (p.classList.contains('rub') || p.classList.contains('vr') || p.classList.contains('ant') || p.classList.contains('ref') || p.classList.contains('small') || p.classList.contains('ctitle') || p.closest('.hymn')) return;
    const txt = p.textContent.replace(/^[\s✠]+/, '');
    if (txt.length < 70) return;
    // the opening words in capitals: OUR Father; O COME; A MINHA alma; LEVANTA-TE; Ó LUZ radiante
    const m = txt.match(/^(\p{Lu}(?:[\p{Lu}’'-]*\p{Lu})?(?:\s+\p{Lu}(?:[\p{Lu}’'-]*\p{Lu})?)*)(?![\p{L}’'-])/u);
    if (!m || m[1].replace(/[^\p{L}]/gu, '').length < 2 || !/\p{Lu}{2}/u.test(m[1])) return;
    const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode()) && !/\p{L}/u.test(n.nodeValue));
    if (!n) return;
    const v = n.nodeValue, i = v.search(/\p{Lu}/u);
    const first = v[i], run = m[1].slice(1), restWord = run && v.slice(i + 1).startsWith(run) ? run : null;
    let after = v.slice(i + 1);
    const span = document.createElement('span'); span.className = 'dc fil'; span.innerHTML = DWArt.initial('') + `<span>${first}</span>`;
    const frag = document.createDocumentFragment();
    if (v.slice(0, i)) frag.appendChild(document.createTextNode(v.slice(0, i)));
    frag.appendChild(span);
    if (restWord && after.startsWith(restWord)) {
      const lead = restWord.match(/^\s*/)[0]; if (lead) frag.appendChild(document.createTextNode(lead)); const sc = document.createElement('span'); sc.className = 'scw'; sc.textContent = restWord.slice(lead.length).toLowerCase().replace(/\b(deus|senhor|jesus|cristo|maria|god|lord|christ|mary)\b/g, x => x[0].toUpperCase() + x.slice(1)); // a name keeps its capital (in small capitals, and when copied) frag.appendChild(sc); after = after.slice(restWord.length);
    }
    frag.appendChild(document.createTextNode(after));
    n.parentNode.replaceChild(frag, n);
    p.classList.add('hasdc');
  });
}

// ---------- the reading view: contents, scroll-spy, progress ----------
let RD = null; // { heads:[], label }
function visibleHeads(root) { return $$('h2.sec', root).filter(h => h.id !== 'top' && !h.closest('.iog:not(.in)') && !h.closest('.vo:not(.on)') && h.textContent.trim() && h.getClientRects().length); }
function setupReading(root, label) {
  RD = { root, label };
  $('#ctx1').textContent = label;
  readingRefresh();
}
function readingRefresh() {
  if (!RD) return;
  RD.heads = visibleHeads(RD.root);
  const has = RD.heads.length >= 3;
  document.body.classList.toggle('has-toc', has);
  $('#side').innerHTML = has ? `<nav class="toc2"><h4>${t('Contents')}</h4>${RD.heads.map((h, i) => `<a href="#" data-hi="${i}">${esc(h.textContent)}</a>`).join('')}</nav>` : '';
  $$('#side [data-hi]').forEach(a => a.onclick = () => { jumpTo(+a.dataset.hi); return false; });
  onScroll();
}
function jumpTo(i) { const h = RD && RD.heads[i]; if (h) h.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); closeSheet(); }
function openContents() {
  if (!RD || !RD.heads || !RD.heads.length) return;
  const cur = RD.cur || 0;
  openSheet(t('Contents'), `<nav class="toc2">${RD.heads.map((h, i) => `<a href="#" data-hi="${i}" class="${i === cur ? 'on' : ''}">${esc(h.textContent)}</a>`).join('')}</nav>`, b => b.querySelectorAll('[data-hi]').forEach(a => a.onclick = () => { jumpTo(+a.dataset.hi); return false; }));
}
let lastY = 0, ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = window.scrollY, H = document.documentElement.scrollHeight - innerHeight, hdr = $('#top').offsetHeight;
    $('#backtop').classList.toggle('show', y > 900);
    const reading = !!RD;
    if (reading) {
      $('#prog').style.transform = `scaleX(${H > 0 ? Math.min(1, y / H) : 0})`;
      const oh = $('#app .ohead'); const past = oh ? oh.getBoundingClientRect().bottom < hdr : false;
      $('#top').classList.toggle('reading', past);
      let cur = 0; (RD.heads || []).forEach((h, i) => { if (h.getBoundingClientRect().top < hdr + 60) cur = i; });
      if (RD.cur !== cur || !$('#ctx2').textContent) {
        RD.cur = cur; const h = RD.heads && RD.heads[cur];
        $('#ctx2').textContent = h ? h.textContent : '';
        $$('#side a').forEach((a, i) => a.classList.toggle('on', i === cur));
        const a = $('#side a.on'); if (a && a.scrollIntoViewIfNeeded) a.scrollIntoViewIfNeeded(false);
      }
    } else { $('#prog').style.transform = 'scaleX(0)'; $('#top').classList.remove('reading'); }
    // the tab bar steps aside while reading downwards
    const tb = $('#tabbar'), hide = reading && y > lastY + 4 && y > 300;
    if (hide) { tb.classList.add('hide'); document.body.classList.add('tabs-hidden'); }
    else if (y < lastY - 4 || y < 300) { tb.classList.remove('hide'); document.body.classList.remove('tabs-hidden'); }
    lastY = y;
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
// keep the screen awake while praying
let wakeLock = null;
async function wake(on) {
  try {
    if (on && UI.wake && 'wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (RD) wake(true);
  // the day has turned while the page was put aside, or another Hour has come: Today is today again. An open Hour is left alone
  if (state.view === 'home') { const was = OPENED; if (was && was.di === E.iso(state.date) && was.di === was.today && (was.today !== E.iso(today()) || was.h !== hourNow())) { if (was.today !== E.iso(today())) go(today()); else render(); } const f = $('[data-falta]'); if (f && was && was.h === hourNow()) f.textContent = hourIn(+f.dataset.falta); }
});
let OPENED = null;

// ---------- where the reading stopped ----------
// localStorage['dwdo.pos'] = {k: 'date/office/hour', h: index of the heading, t: its text, o: pixels below it, at}: one Hour only, for its own day
const posKeyOf = (d, off, hr) => E.iso(d) + '/' + off + (off === 'daytime' ? '/' + hr : '') + (state.view === 'office' && state.form ? '/' + state.form : '');
const posKey = () => state.view === 'office' && memI(state.hour) < 0 ? posKeyOf(state.date, state.office, state.curHour) : null;
let posT = 0;
function posKeep() {
  if (!RD || !RD.heads || !RD.heads.length || document.body.dataset.view !== 'office') return;
  const k = posKey(), h = RD.heads[RD.cur || 0]; if (!k || !h || Date.now() < posT) return;
  const o = Math.round(($('#top').offsetHeight + 12) - h.getBoundingClientRect().top), H = document.documentElement.scrollHeight - innerHeight, y = window.scrollY;
  const was = store.get('pos', null);
  if (y > H - 500 || logTargets().T.every(([c, x]) => logHas(E.iso(state.date), c, x))) { if (was && was.k === k) store.set('pos', null); return; }   // the end was reached
  if ((RD.cur || 0) < 1 && o < 400) return;   // barely begun: what was kept before stays
  store.set('pos', { k, h: RD.cur || 0, t: h.textContent.replace(/\?$/, '').trim(), o: Math.max(0, o), at: Date.now() });
}
let posTm = null;
window.addEventListener('scroll', () => { clearTimeout(posTm); posTm = setTimeout(posKeep, 350); }, { passive: true });
// what can be taken up again on a day: the Hour left unfinished, unless it was marked as prayed since
function posOf(d) {
  const p = store.get('pos', null); if (!p || !p.k.startsWith(E.iso(d) + '/')) return null;
  const [di, off, hr] = p.k.split('/'), key = hr || off;
  return logHas(di, HOURCOL[key]) ? null : { ...p, off, hr: hr || null, key, name: OTITLE[key] };
}
function posGo(p) {
  const go2 = () => { const h = RD && RD.heads && (RD.heads.find((x, i) => i === p.h && x.textContent.startsWith(p.t)) || RD.heads.find(x => x.textContent.startsWith(p.t)) || RD.heads[p.h]); if (!h) return; window.scrollTo({ top: h.getBoundingClientRect().top + scrollY - $('#top').offsetHeight - 12 + p.o, behavior: 'auto' }); };
  posT = Date.now() + 1500; go2(); setTimeout(go2, 450);   // once more, when the texts of the Bible have come in
}
let RESUME = false;
function posOffer() {
  if (voltando()) return;   // back from a Psalm or a chapter: the place is found by itself
  const p = posOf(state.date); if (!p || p.k !== posKey()) return;
  if (RESUME) { RESUME = false; posT = Date.now() + 2000; setTimeout(() => posGo(p), 160); return; }
  posT = Date.now() + 1200;
  const b = document.createElement('button'); b.className = 'resume'; b.innerHTML = `<span><small>${LX('Continue where you stopped', 'Continuar de onde parou')}</small><b>${esc(p.t)}</b></span>${SV.arrow}`;
  b.onclick = () => { posGo(p); b.remove(); };
  const c = $('#app .ohctl'); if (c) c.before(b);
}

// ---------- views: an Office ----------
const SEQ = [['morning'], ['daytime', 'terce'], ['daytime', 'sext'], ['daytime', 'none'], ['evening'], ['compline']];
function office() {
  const d = state.date, off = state.office;
  if (memI(state.hour) >= 0 && off !== 'daytime') return withOpt(true, () => officeBody(d, off, null, true), Math.min(memI(state.hour), Math.max(0, optMems(d).length - 1)));
  return withOpt(false, () => officeBody(d, off, state.hour, false));
}
let ARTE = null;   // the drawing of the day of the Hour open, for the cover of the booklet
const FORMNM = f => f === 'familia' ? LX('Family Prayer', 'Ofício Familiar') : f === 'diurno' ? LX('Diurnum', 'Diurno') : '';
function officeBody(d, off, sh, mem) {
  const form = mem ? null : state.form;
  // the Minor Hours and the shorter forms take texts from the Prayer Book, which comes in behind the page
  if ((off === 'daytime' || form) && !E.D.dev && DEVLATE) { $('#app').innerHTML = `<div class="loading">${LX('Loading…', 'Carregando…')}</div>`; const k = location.hash; DEVLATE.then(() => setTimeout(() => { if (location.hash === k) render(); }, 0)); return; }
  const hour = off === 'daytime' ? (sh || (UI.hour === 'auto' || UI.hour === 'compline' ? autoMinor() : UI.hour)) : null;
  const hr = hour === 'compline' ? 'none' : hour;
  const p = E.plan(d, off === 'daytime' ? 'morning' : off); p.office = off; p.form = form;
  let html;
  // joined to the Mass only in the Hour for which it was asked: another day or Hour begins without it
  if (TMP.withMass !== E.iso(state.date) + p.office) { delete TMP['io:with-mass']; TMP.withMass = E.iso(state.date) + p.office; }
  try { html = window.DWOffice.render(p, hr); } catch (e) { console.error(e); html = `<p class="rub">Error composing this Office: ${esc(e.message)}</p>`; }
  const c = off === 'evening' || off === 'compline' ? p.cel : p.c; ARTE = artKey(c);
  // from the page of its day the Hour returns to the day; from the Mass, the Search or any other, to that page
  const de = origem(), [bl, bf] = de && !/^(home|start|grupo)$/.test(de[2].v) ? de : [fmtS(d), () => go(d)];
  let o = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>`;
  const plainOf = !(off === 'evening' && p.firstEvensong), hk = hr || off;
  o += `<header class="ohead abre${firstTime('o' + posKeyOf(d, off, hr))}" data-lit="${colourOf(c)}" data-ceu="${HOURCOL[hk]}"><i class="faixa" aria-hidden="true"></i><i class="ceu" aria-hidden="true"></i><div class="ramo" aria-hidden="true">${DWArt.margin({ h: 368 })}</div><div class="sinal${hk === 'compline' ? ' vela' : ''}" aria-hidden="true">${hk === 'compline' ? DWArt.vela() : DWArt.hour(HOURCOL[hk])}</div><div class="corpo"><h1>${esc(OTITLE[hk])}</h1>${form ? `<p class="forma">${esc(FORMNM(form))}</p>` : ''}<p class="de"><span class="of${plainOf ? ' sr' : ''}">${officeLabel(p, off, hr, NM(c))}</span> <span class="nm">${esc(NM(c))}</span></p><p class="grau"><span class="rk">${esc(rankLine(c))}</span><span class="dt">${esc(fmt(d))}</span></p></div></header>`;
  o += `<div class="ohctl">${off === 'daytime' ? segHTML('h', ['terce', 'sext', 'none'].map(h => [h, OTITLE[h]]), hr, 'id="hourseg"') : ''}<button class="btn sm tocbtn" data-toc>${SV.list} ${t('Contents')}</button><button class="btn sm" data-mais aria-expanded="false" aria-controls="ohmais">${LX('More', 'Mais')} <i class="seta" aria-hidden="true"></i></button></div><div class="ohmais" id="ohmais" hidden><div class="ohmb"><button class="btn sm" data-exp>${SV.share} ${t('Export')}</button></div>` + (mem ? '' : altRow(d, hk, form)) + '</div>';
  o += `<article class="office" id="officeText">${html}</article><nav class="office tomadas" id="tomadas"></nav>` + doneBarHTML() + LIG.oriente(hk, d, form, mem);
  state.curHour = hr || off;
  const pc = E.celebration(E.add(d, -1)), ncel = E.celebration(E.add(d, 1));
  o += `<div class="dnav"><button data-prev><small>‹ ${LX('Previous day', 'Dia anterior')}</small><span>${esc(fmtS(E.add(d, -1)))} · ${esc(stripLabel(pc))}</span></button><button class="nx" data-next><small>${LX('Next day', 'Dia seguinte')} ›</small><span>${esc(fmtS(E.add(d, 1)))} · ${esc(stripLabel(ncel))}</span></button></div>`;
  $('#app').innerHTML = o;
  const T = $('#officeText');
  enhance(T); REG.silencio(T); LIG.encher(T, d); if (!GS.on) INT.fold(T, posKeyOf(d, off, hr), form === 'familia'); choices(T, keepScroll(office)); GRU.hora(T);
  const A = $('#app');
  A.querySelector('[data-back]').onclick = bf;
  A.querySelectorAll('#altrow [data-gt]').forEach(b => b.onclick = () => { location.hash = b.dataset.gt; });
  A.querySelector('[data-prev]').onclick = () => go(E.add(d, -1), off, off === 'daytime' ? state.hour : null, form);
  A.querySelector('[data-next]').onclick = () => go(E.add(d, 1), off, off === 'daytime' ? state.hour : null, form);
  { const m = A.querySelector('[data-mais]'), z = $('#ohmais'); m.onclick = () => { z.hidden = !z.hidden; m.setAttribute('aria-expanded', !z.hidden); }; }
  A.querySelector('[data-toc]').onclick = openContents; A.querySelector('[data-exp]').onclick = exportSheet;
  A.querySelectorAll('#hourseg button').forEach(b => b.onclick = () => { if (b.classList.contains('on')) return; $$('#hourseg button').forEach(x => x.classList.toggle('on', x === b)); thumb($('#hourseg')); setTimeout(() => go(d, 'daytime', b.dataset.v, form), 180); });
  setupReading(T, `${OTITLE[hr || off]} · ${form ? FORMNM(form) : shortName(c)}`);
  posOffer();
  doneBar();
  wake(true);
}

// ---------- export: PDF, text, sharing ----------
// Inside claude.ai the page runs in a sandboxed frame: files are saved through the platform's downloads capability,
// and printing and the share sheet are not available there. Elsewhere the browser's own means are used.
const FRAMED = (() => { try { return window.top !== window; } catch (e) { return true; } })();
let DLP = null;
function dlCap() { if (!DLP) DLP = window.claude && typeof window.claude.use === 'function' ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : Promise.resolve(null); return DLP; }
async function saveFile(name, blob) {
  const d = await dlCap();
  if (d) {
    try { await d.save({ filename: name, data: blob }); return true; }
    catch (e) { const c = e && e.code; if (c !== 'declined') toast(c === 'host_unavailable' ? t('This app cannot save files: open the page in a browser.') : t('The file could not be saved here.')); return false; }
  }
  if (FRAMED) { toast(t('The file could not be saved here.')); return false; }
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); return true;
}
const plainName = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
function exportMeta() {
  const h = $('#app .ohead'), q = s => { const e = h && h.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
  const of = q('.of'), name = q('.nm'), date = q('.dt');
  return { of, name, rank: q('.rk'), date, short: (RD && RD.label) || name, colophon: state.view === 'med' ? state.medCredito : LX('Daily Office · Divine Worship: Daily Office (North American Edition)', 'Ofício Divino · Divine Worship: Daily Office (edição norte-americana)') };
}
function exportName(m, ext) { return [plainName((m.of || '').replace(/\s+(de|do|da|of)$/i, '') || m.name) || 'Oficio', state.view === 'office' ? E.iso(state.date) : ''].filter(Boolean).join('_') + '.' + ext; }
function exportSheet() {
  const T = $('#officeText'); if (!T) return;
  const canShare = !FRAMED && !!navigator.share, canPrint = !FRAMED;
  const row = (k, ic, a, b) => `<button class="ln xrow" data-x="${k}">${ic}<span><b>${a}</b><small>${b}</small></span></button>`;
  openSheet(t('Export'), `<div class="xlist">${row('pdf', SV.pdf, t('PDF'), t('The text as it stands now: the alternatives chosen, the optional parts opened.'))}${LIVRETOS().map(([p, n]) => row('livreto-' + p, SV.livreto, n, LX('Two pages on each side of the sheet, already in the order of the fold.', 'Duas páginas em cada lado da folha, já na ordem da dobra.'))).join('')}<p class="note xnote lvcomo">${LX('To print the booklet: both sides of the paper, landscape, flipping on the short edge, at actual size.', 'Para imprimir o livreto: frente e verso, em paisagem, virando na borda curta, em tamanho real.')}<br>${LX('To fold it: the sheets together in the order they come out, cover outside, folded in the middle.', 'Para dobrar: as folhas juntas, na ordem em que saem, a capa por fora, dobradas ao meio.')}</p>${row('copy', SV.copy, t('Copy the text'), t('Plain text, with ℣ and ℟, to paste anywhere.'))}${canShare ? row('share', SV.share.replace(/16/g, '20'), t('Share'), t('Send the text through another app.')) : ''}${canPrint ? row('print', SV.print, t('Print'), t('The printer of this device.')) : ''}</div><p class="note xnote">${t('Optional parts left shut do not go into the PDF or the text.')}</p>`, b => {
    b.querySelectorAll('[data-x]').forEach(x => x.onclick = () => exportDo(x.dataset.x, x));
  });
}
// the booklet to fold (livreto.js): A4; in English, Letter first. On its cover the colour and the drawing of the day, or of the subject
const LIVRETOS = () => isPT() ? [['a4', 'Livreto para dobrar']] : [['letter', 'Booklet to fold (Letter)'], ['a4', 'Booklet to fold (A4)']];
async function livretoDo(T, m, papel, btn) {
  if (btn.classList.contains('busy')) return;
  const h = $('#app .ohead'), q = s => { const e = $(s); return e ? [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.data).join('').trim() : ''; }, of = state.view === 'office', lit = h && h.dataset.lit, d = h && h.querySelector('.oart svg');
  const arte = of && ARTE ? DWArt.season(ARTE, ARTE === 'advento' ? { n: advWeek(state.date) } : {}) : d ? d.outerHTML : DWArt.icon('livro');
  Object.assign(m, { hora: of ? q('#app .ohead h1') : '', forma: of ? q('#app .ohead .forma') : '', parte: q('#deadseg .on') || q('.devparts .on') });
  btn.classList.add('busy'); const sm = btn.querySelector('small'), was = sm.textContent; sm.setAttribute('role', 'status'); sm.textContent = LX('Composing the booklet…', 'Compondo o livreto…');
  try {
    const r = await window.DWLivreto.pdf(T, m, { papel, arte, lit, dc: h && h.dataset.cor, cor: lit && COLNM[lit] ? LX('Colour of the day: ', 'Cor do dia: ') + LX(...COLNM[lit]) : '' });
    const n = r.cadernos.length, f = r.folhas; sm.textContent = was;
    if (await saveFile(exportName(m, '').slice(0, -1) + LX('_booklet', '_livreto') + '.pdf', r.blob)) sm.textContent = LX(`Ready: ${r.paginas} pages, ${f} ${f > 1 ? 'sheets' : 'sheet'}.`, `Pronto: ${r.paginas} páginas, ${f} ${f > 1 ? 'folhas' : 'folha'}.`) + (n > 1 ? LX(` In ${n} parts, of ${r.cadernos.map(x => x / 4).join(' + ')} sheets: fold each one, then set them one after another.`, ` Em ${n} cadernos, de ${r.cadernos.map(x => x / 4).join(' + ')} folhas: dobre cada um e ponha um depois do outro.`) : '');
  } catch (e) { console.warn(e); sm.textContent = was; toast(t('The PDF could not be made.')); }
  btn.classList.remove('busy');
}
async function exportDo(k, btn) {
  const T = $('#officeText'), m = exportMeta();
  if (k === 'copy') {
    const txt = window.DWExport.text(T, m);
    try { await navigator.clipboard.writeText(txt); toast(t('Text copied')); closeSheet(); }
    catch (e) { $('#bsB').insertAdjacentHTML('beforeend', `<textarea class="xtxt" readonly>${esc(txt)}</textarea>`); const a = $('#bsB .xtxt'); a.focus(); a.select(); toast(t('Select the text and copy it')); }
    return;
  }
  if (k === 'share') { try { await navigator.share({ title: [m.of, m.name].filter(Boolean).join(' · '), text: window.DWExport.text(T, m) }); } catch (e) {} closeSheet(); return; }
  if (k === 'print') { closeSheet(); $$('.office .iog.in > .iob').forEach(x => x.style.transition = 'none'); setTimeout(() => window.print(), 350); return; }
  if (k.startsWith('livreto-')) return livretoDo(T, m, k.slice(8), btn);
  if (k === 'pdf') {
    if (btn.classList.contains('busy')) return;
    btn.classList.add('busy'); const sm = btn.querySelector('small'), was = sm.textContent; sm.textContent = t('Composing the PDF…');
    try { const blob = await window.DWExport.pdf(T, m); sm.textContent = was; btn.classList.remove('busy'); if (await saveFile(exportName(m, 'pdf'), blob)) closeSheet(); }
    catch (e) { console.warn(e); sm.textContent = was; btn.classList.remove('busy'); toast(t('The PDF could not be made.')); }
  }
}

// ---------- the prayer log: what was prayed, day by day, kept on this device only ----------
// Each Hour, devotion, common text and Bible passage ends with a button to mark it prayed. The day page shows the
// Hours already said, and the log page lays the month out as a grid (the Hours, the Rosary, Scripture, meditation,
// other devotions), with daily reminders for a calendar app.
const LOGCOLS = () => [['mattins', t('Mattins')], ['terce', t('Terce')], ['sext', t('Sext')], ['none', t('None')], ['evensong', t('Evensong')], ['compline', t('Compline')], ['rosary', LX('Holy Rosary', 'Santo Rosário')], ['bible', LX('Scripture', 'Bíblia')], ['meditation', LX('Meditation', 'Meditação')], ['dev', LX('Devotions', 'Devoções')]];
const HOURCOL = { morning: 'mattins', evening: 'evensong', compline: 'compline', terce: 'terce', sext: 'sext', none: 'none' };
const logAll = () => store.get('log', {});
function logDay(di) { return logAll()[di] || {}; }
function logHas(di, col, sub) { const x = logDay(di); return col === 'dev' ? (sub ? (x.dev && x.dev[sub]) || null : (x.dev ? Object.keys(x.dev).length : 0)) : x[col] || null; }
function logSet(di, col, sub, on) {
  const L = logAll(), x = L[di] = L[di] || {};
  if (col === 'dev') { x.dev = x.dev || {}; if (on) x.dev[sub] = Date.now(); else delete x.dev[sub]; if (!Object.keys(x.dev).length) delete x.dev; }
  else if (on) x[col] = Date.now(); else { delete x[col]; if (col === 'bible') delete x.ref; }
  if (!Object.keys(x).length) delete L[di];
  store.set('log', L);
}
// the passages read outside the Office stand beside the Scripture column: log[date].ref = {"Jn 3:16-21": ts}, in English references as in #/bib/.
// Undoing takes away the references of the page, and the column with the last of them, unless it was marked before without a reference
const refHas = (di, R) => { const x = logDay(di).ref || {}; return Math.max(0, ...R.map(r => +x[r] || 0)); };
function logRefs(di, R, on) {
  const L = logAll(), x = L[di] = L[di] || {}, F = x.ref = x.ref || {}, now = Date.now();
  if (on) { R.forEach(r => { F[r] = now; }); if (!x.bible) x.bible = now; }
  else {
    const ts = R.map(r => F[r]).filter(Boolean); R.forEach(r => delete F[r]);
    const left = Object.values(F); if (ts.includes(x.bible)) { if (left.length) x.bible = Math.min(...left); else delete x.bible; }
  }
  if (!Object.keys(F).length) delete x.ref; if (!Object.keys(x).length) delete L[di];
  store.set('log', L);
}
// a reference as #/bib/ writes it ("Matt 2:19-23." or "4 Kings 5:1-15" of the 1962 files are "Mt 2:19-23", "2 Kings 5:1-15"); null when it is not understood
const REF62 = { '3 Kings': '1 Kings', '3 Kgs': '1 Kings', '4 Kings': '2 Kings', '4 Kgs': '2 Kings', '2 Esd': 'Neh', '1 John': '1 Jn', John: 'Jn', Joann: 'Jn', Eccli: 'Sir', Hebr: 'Heb', James: 'Jas', Osee: 'Hos', Ezech: 'Ezek', Judith: 'Jdt', Esther: 'Esth', Jonas: 'Jon', Apoc: 'Rev' };
function refKey(r) {
  const m = String(r || '').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim().match(/^((?:[1-4] )?[A-Z][a-z]+)[.,]? (\d.*)$/); if (!m) return null;
  const v = m[2].replace(/^(\d+)[.:] (?=\d)/, '$1:').replace(/[\s.;,]+$/, ''), P = window.DWBible.parse((REF62[m[1]] || m[1]) + ' ' + v);
  return P && BIBLE[P.book - 1] ? BIBLE[P.book - 1][0] + ' ' + v : null;
}
// the references of the Mass readings on the page: those shown (the alternatives chosen), or all of them
function massRefs(all, root) {
  const L = [...(root || $('#officeText')).querySelectorAll('.bib[data-r], [data-ref]')].filter(e => all || e.getClientRects().length);
  return [...new Set(L.map(e => refKey(e.dataset.ref || (e.dataset.k === 'ps' ? 'Ps ' : '') + e.dataset.r)).filter(Boolean))];
}
// where a devotion is kept in the log: Family Prayer and the Diurnum count as their Hour, the Rosaries as the Rosary
function devLog(k, i) {
  if (k === 'family') return [{ 1: 'mattins', 2: 'sext', 3: 'evensong', 4: 'compline' }[i] || 'dev', `family/${i}`];
  if (k === 'diurnum') return [autoMinor()];
  return k === 'sarum-rosary' || k === 'chaplet' || k === 'rosario' ? ['rosary'] : ['dev', `${k}/${i}`];
}
// was it prayed that day? A card that names no part is marked by any part of it
function devFeita(di, k, i) { const [c, s] = devLog(k, i || 0); return c === 'dev' && i == null ? Object.keys(logDay(di).dev || {}).some(x => x.startsWith(k + '/')) : !!logHas(di, c, s); }
const FEITA = () => `<span class="rz">${SV.check}${LX('Prayed', 'Rezado')}</span> · `;
// what a page counts as, in the log
function logTargets() {
  const v = state.view;
  if (v === 'office') { const hr = state.curHour || state.office; return { di: E.iso(state.date), T: [[HOURCOL[hr] || 'dev', state.form === 'familia' ? 'family/' + ({ morning: 1, evening: 3, compline: 4 }[hr] || 2) : 'office']], name: OTITLE[hr] }; }
  const di = E.iso(today());
  if (v === 'dev' && state.dev) {
    const k = state.dev, i = state.devPart || 0, DV = E.D.dev.dev[k], nm = DX(DV.parts.length > 1 ? DV.parts[i].t : DV.title) || DX(DV.title);
    return { di: serDe(k + '/' + i), T: [devLog(k, i)], name: nm };
  }
  if (v === 'contas') return CON.alvo();
  if (v === 'sobre' && SOB && state.sob && SOBTAB === 'l' && doDia(state.sob)) return { di: E.iso(state.date), T: [devLog('santo', 0)], name: LX('Saint of the day', 'Santo do dia') };
  if (v === 'med') return { di: state.medLog || di, T: [['meditation']], name: state.medName || LX('Meditation', 'Meditação') };
  if (v === 'text') return { di, T: [['dev', 'text:' + state.text]], name: TEXTTITLES()[state.text] };
  if (v === 'hymns' && state.hymn) return { di, T: [['dev', 'hymn:' + state.hymn]], name: hymnFirst(D.hymns.hymns[state.hymn]) };
  if (v === 'bib') return { di, T: [['bible']], refs: () => [refKey(state.ref)].filter(Boolean), name: $('#app .ohead .nm') ? $('#app .ohead .nm').textContent : '' };
  if (v === 'mart') return { di, T: [['dev', 'mart']], name: LX('The Roman Martyrology', 'Martirológio Romano') };
  if (v === 'missa') return { di, T: [['bible']], refs: massRefs, name: LX('Mass readings', 'Leituras da Missa') };
  return null;
}
const hhmm = ts => new Date(ts).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' });
const doneBarHTML = () => window.DWDepois.html();
// the meditation said inside the Hour (its switch in the private devotions) is marked with it; undone with it when the same tap marked both
const medNaHora = () => state.view === 'office' && $$('#officeText [data-liga="med"]').some(m => !m.dataset.falta && !m.closest('.iog:not(.in)') && m.getClientRects().length > 0);   // only one that is in sight: not in a Compline that is shut, nor where the Litany takes the place
// an optional part of the Hour open and in sight
const naHora = k => state.view === 'office' && $$(`#officeText .iog.in[data-k="${k}"]`).find(x => !x.parentElement.closest('.iog:not(.in)') && x.getClientRects().length > 0);
const angelusNaHora = () => !!naHora('angelus-' + (state.curHour || state.office));
const completasNaHora = () => state.office === 'evening' && !!naHora('compline-follow');
// what is said inside the Hour besides the Hour itself, and is marked with it: the Meditation, Compline said after Evensong, the Angelus, the readings of the Mass joined to it
function naMesmaHora() {
  if (state.view !== 'office') return { T: [], R: [] };
  const m = naHora('with-mass'), T = []; if (medNaHora()) T.push(['meditation']); if (completasNaHora()) T.push(['compline']); if (angelusNaHora()) T.push(['dev', ANGR]);
  return { T, R: m ? massRefs(false, m) : [] };
}
// marks a page, with what was said in it; what was already marked apart keeps its own time, and undoing leaves it. JUNTO: what each page marked besides itself.
// A page opened anew no longer has it: there, what bears the same second as the Hour was marked with it
const JUNTO = {}, chaveJ = g => g.di + '/' + g.T[0].join('/');
function marcar(g) {
  if (g.refs && g.refs(true).length) return logRefs(g.di, g.refs(), true);
  const x = naMesmaHora(), J = JUNTO[chaveJ(g)] = JUNTO[chaveJ(g)] || { T: [], R: [] };
  g.T.forEach(([c, s]) => { if (!logHas(g.di, c, s)) logSet(g.di, c, s, true); });
  x.T.forEach(z => { if (!logHas(g.di, ...z)) { logSet(g.di, z[0], z[1], true); J.T.push(z.join('/')); } });
  const R = x.R.filter(r => !refHas(g.di, [r])); if (R.length) { logRefs(g.di, R, true); J.R.push(...R); }
}
function desmarcar(g) {
  const RF = g.refs ? g.refs(true) : []; if (RF.length) return logRefs(g.di, RF, false);
  const z = +logHas(g.di, ...g.T[0]), J = JUNTO[chaveJ(g)] || { T: [], R: [] }, com = ts => ts && z && Math.abs(ts - z) < 1000; delete JUNTO[chaveJ(g)];
  g.T.forEach(([c, s]) => logSet(g.di, c, s, false)); if (state.view !== 'office') return;
  [['meditation'], ['dev', ANGR], ...(state.office === 'evening' ? [['compline']] : [])].forEach(x => { if (J.T.includes(x.join('/')) || com(+logHas(g.di, ...x))) logSet(g.di, x[0], x[1], false); });
  const R = Object.entries(logDay(g.di).ref || {}).filter(([r, ts]) => J.R.includes(r) || com(ts)).map(x => x[0]); if (R.length) logRefs(g.di, R, false);
}
// after an Hour: the next one of the rule (or of the six) not yet prayed that day; then what the rule still has for today; then the first Hour of tomorrow. After Evensong with Compline, Compline is not offered
function horaSeguinte() {
  const d = state.date, di = E.iso(d), P = rulePool(), f = state.form, hr = state.office === 'daytime' ? state.curHour : null, eu = HRS.findIndex(h => h[0] === state.office && h[1] === hr), junto = completasNaHora();
  const abre = (i, dd) => () => go(dd, HRS[i][0], HRS[i][1], f === 'familia' || f === 'diurno' && HRS[i][0] === 'daytime' ? f : null), nm = i => OTITLE[HRS[i][1] || HRS[i][0]];
  for (let i = eu + 1; i < HRS.length; i++) if (P.includes(HRS[i]) && !(junto && i === 5) && !logHas(di, HRS[i][2])) return { t: nm(i) + ' · ' + HWHEN()[i], vai: abre(i, d) };
  const x = isToday(d) && REG.pendente(location.hash, true).find(y => y.h !== HRS[eu][2]); if (x)   // the series offered at the end of this Hour stands above the panel already
    return { t: x.t, vai: () => { location.hash = x.href; } };
  const i = HRS.indexOf(P[0]), a = E.add(d, 1); return { t: nm(i) + ' · ' + (isToday(d) ? LX('tomorrow', 'amanhã') : fmtS(a)), vai: abre(i, a) };
}
// the end of every prayer (depois.js); the pages call doneBar() again when something it says has changed
const doneBar = () => { if ($('#donebar')) DEP.liga(); };
// what the note of a page brings to the journal: the name of the prayer, and the passage where there is one
function notaDe(g) {
  const v = state.view;
  if (v === 'missa') return state.notaMissa || g.name;
  if (v === 'med') return state.medName + (state.medRef ? ` (${state.medRef})` : '');
  if (v === 'dev' && state.dev && E.D.dev.dev[state.dev]) { const ti = DX(E.D.dev.dev[state.dev].title); return g.name === ti ? ti : `${ti}: ${g.name}`; }
  if (v !== 'office') return g.name;
  const off = state.office, L = off === 'morning' || off === 'evening' ? withOpt(memI(state.hour) >= 0, () => E.plan(state.date, off), Math.max(0, memI(state.hour))).lessons || [] : [], R = L.filter(Boolean).map(x => isPT() ? window.DWOffice.refPT(x) : x);
  return (state.date > today() ? fmtS(state.date) + ', ' : '') + g.name + (R.length ? ` (${R.join('; ')})` : '');
}
function anotar(g, ref) { const h = E.iso(today()); JADD = ref || null; location.hash = '#/journal/' + (g.di > h ? h : g.di); }
// what follows, one thing: back to the Hour from which this was opened; after an Hour, the next; else what the rule or a series still has for today
const aHora = nm => LX('Back to ' + nm, 'Voltar ' + (/s$/.test(nm) ? 'às ' : 'à ') + nm), eHora = nm => HRS.some(h => OTITLE[h[1] || h[0]] === nm);
function oQueSegue() {
  if (GS.on) return GRU.segue ? GRU.segue() : null;
  const v = voltaFrom(), o = origem(), A = LX('Next', 'A seguir');
  if (state.view === 'office') { const h = horaSeguinte(); return { s: A, t: h.t, vai: h.vai }; }
  if (v && eHora(v[0])) return { t: aHora(v[0]), vai: v[1] };
  if (o && o[2].v === 'office') return { t: aHora(o[0]), vai: o[1] };
  if (state.view === 'missa' && E.D.dev) return { s: A, t: LX('After Communion', 'Depois da Comunhão'), vai: () => { location.hash = '#/dev/eucaristia/1'; } };
  // nothing left of the rule at this moment: the next Hour still to come, else the page of today
  const x = REG.pendente(location.hash)[0], di = E.iso(today()), P = rulePool(), i = HRS.findIndex((h, j) => j > hourNow() && P.includes(h) && !logHas(di, h[2]));
  const y = x || (i >= 0 ? { s: A, t: OTITLE[HRS[i][1] || HRS[i][0]] + ' · ' + HWHEN()[i], href: hourHref(di, i) } : { t: LX('Back to Today', 'Voltar a Hoje'), href: '#/' + di }); return { s: y.s, t: y.t, vai: () => { location.hash = y.href; } };
}
function logPage() {
  const A = $('#app'), ym = state.lm || E.iso(today()).slice(0, 7), [Y, M] = ym.split('-').map(Number), C = LOGCOLS(), tdi = E.iso(today());
  const days = new Date(Date.UTC(Y, M, 0)).getUTCDate(), pv = M === 1 ? `${Y - 1}-12` : `${Y}-${String(M - 1).padStart(2, '0')}`, nx = M === 12 ? `${Y + 1}-01` : `${Y}-${String(M + 1).padStart(2, '0')}`;
  const L = logAll(), tot = C.map(() => 0);
  let rows = '';
  for (let dd = 1; dd <= days; dd++) {
    const d = E.mk(Y, M, dd), di = E.iso(d), fut = di > tdi, x = L[di] || {};
    rows += `<tr class="${di === tdi ? 'tdy' : ''}${d.getUTCDay() === 0 ? ' sun' : ''}"><th scope="row"><a href="#/${di}">${dd}<small>${WDS[d.getUTCDay()]}</small></a></th>` + C.map(([k, l], ci) => {
      const v = k === 'dev' ? (x.dev ? Object.keys(x.dev).length : 0) : x[k]; if (v) tot[ci]++;
      return `<td><button class="lc${v ? ' on' : ''}" data-d="${di}" data-k="${k}" ${fut ? 'disabled' : ''} aria-pressed="${v ? 'true' : 'false'}" aria-label="${esc(l)} · ${dd}">${k === 'dev' && v > 1 ? `<span>${v}</span>` : ''}</button></td>`;
    }).join('') + `</tr>`;
  }
  const streak = streaks();
  const R = UI.rem || { mattins: '06:30', evensong: '18:00', compline: '21:30' };
  const [bl, bf] = backFrom(t('Today'), () => go(today()));
  A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>` +
    `${PANO('carmim', 'anel')}<div class="nm">${LX('Prayer log', 'Registro de orações')}</div><div class="rk">${LX('What was prayed, day by day. It is kept on this device only.', 'O que foi rezado, dia a dia. Fica guardado só neste aparelho.')}</div></div>` +
    `<div class="lnav"><button class="btn sm" data-lm="${pv}" aria-label="${LX('Previous month', 'Mês anterior')}">${SV.left}</button><b>${MON[M - 1]} ${Y}</b><button class="btn sm" data-lm="${nx}" aria-label="${LX('Next month', 'Próximo mês')}">${SV.arrow}</button></div>` +
    `<p class="lsum">${streak > 1 ? `<span>${LX('Days in a row with Mattins or Evensong', 'Dias seguidos com Matinas ou Vésperas')}: <b>${streak}</b></span>` : ''}<span>${LX('Tap a square to mark or clear it.', 'Toque num quadrado para marcar ou desmarcar.')}</span>${ruleAll().some(k => /^(dev|text):/.test(k)) || tookNow().length ? `<span>${LX('Under Devotions, the square opens the list of the day.', 'Em Devoções, o quadrado abre a lista do dia.')}</span>` : ''}</p>` +
    `<div class="lwrap"><table class="lgrid"><thead><tr><th scope="col"><span>${LX('Day', 'Dia')}</span></th>${C.map(([, l]) => `<th scope="col"><span>${esc(l)}</span></th>`).join('')}</tr></thead><tbody>${rows}</tbody><tfoot><tr><th scope="row">Σ</th>${tot.map(n => `<td>${n || ''}</td>`).join('')}</tr></tfoot></table></div>` +
    `<h2 class="label">${LX('Reminders', 'Lembretes')}</h2><p class="note">${LX('A calendar file with a daily reminder at the hours chosen: open it on the phone or computer and the calendar app will add the reminders.', 'Um arquivo de calendário com um lembrete diário nas horas escolhidas: abra-o no celular ou no computador, e o aplicativo de calendário acrescenta os lembretes.')}</p>` +
    `<div class="rems">${C.slice(0, 6).map(([k, l]) => `<label class="rem"><input type="checkbox" data-rk="${k}" ${R[k] ? 'checked' : ''}><span>${esc(l)}</span><input type="time" data-rt="${k}" value="${esc(R[k] || { mattins: '06:30', terce: '09:00', sext: '12:00', none: '15:00', evensong: '18:00', compline: '21:30' }[k])}"></label>`).join('')}</div>` +
    `<div class="lact"><button class="btn" data-ics>${SV.cal.replace(/22/g, '16')} ${LX('Download the reminders (.ics)', 'Baixar os lembretes (.ics)')}</button><button class="btn sm ghost" data-csv>${SV.dl} ${LX('The log as a table (.csv)', 'O registro em tabela (.csv)')}</button><button class="btn sm ghost" data-clr>${LX('Clear this month', 'Apagar este mês')}</button></div>`;
  A.querySelector('[data-back]').onclick = bf;
  A.querySelectorAll('[data-lm]').forEach(b => b.onclick = () => { location.hash = '#/log/' + b.dataset.lm; });
  A.querySelectorAll('.lc').forEach(b => b.onclick = () => {
    const di = b.dataset.d, k = b.dataset.k, on = !b.classList.contains('on');
    if (k === 'dev') { if (diaLista(di).length > 1) return diaSheet(di); logSet(di, 'dev', 'manual', on); }
    else logSet(di, k, null, on);
    const y = window.scrollY; logPage(); window.scrollTo(0, y);
  });
  const saveR = () => { const o = {}; A.querySelectorAll('[data-rk]').forEach(c => { if (c.checked) o[c.dataset.rk] = A.querySelector(`[data-rt="${c.dataset.rk}"]`).value || '06:30'; }); UI.rem = o; save(); return o; };
  A.querySelectorAll('.rems input').forEach(i => i.onchange = saveR);
  A.querySelector('[data-ics]').onclick = () => {
    const o = saveR(), ks = Object.keys(o); if (!ks.length) { toast(LX('Choose at least one Hour.', 'Escolha ao menos uma Hora.')); return; }
    const t0 = E.iso(E.add(today(), 1)).replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const V = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Oficio Divino//PT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + LX('Daily Office', 'Ofício Divino')];
    ks.forEach(k => { const [h, m] = o[k].split(':'), nm = C.find(c => c[0] === k)[1]; V.push('BEGIN:VEVENT', `UID:dwdo-${k}@oficio`, 'DTSTAMP:' + stamp, `DTSTART:${t0}T${h}${m}00`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY', 'SUMMARY:' + nm, 'DESCRIPTION:' + LX('Time for ', 'Hora de rezar ') + nm, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + nm, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'); });
    V.push('END:VCALENDAR');
    saveFile(LX('daily-office-reminders.ics', 'lembretes-oficio.ics'), new Blob([V.join('\r\n')], { type: 'text/calendar' }));
  };
  A.querySelector('[data-csv]').onclick = () => {
    const rows2 = [[LX('Date', 'Data'), ...C.map(c => c[1])].join(';')];
    Object.keys(L).sort().forEach(di => { const x = L[di]; rows2.push([di, ...C.map(([k]) => k === 'dev' ? (x.dev ? Object.keys(x.dev).length : '') : x[k] ? hhmm(x[k]) : '')].join(';')); });
    saveFile(LX('prayer-log.csv', 'registro-de-oracoes.csv'), new Blob(['﻿' + rows2.join('\r\n')], { type: 'text/csv' }));
  };
  const clr = A.querySelector('[data-clr]');
  clr.onclick = () => {
    if (!clr.classList.contains('arm')) { clr.classList.add('arm'); clr.textContent = LX('Tap again to clear ', 'Toque de novo para apagar ') + MON[M - 1]; setTimeout(() => { if (clr.isConnected) { clr.classList.remove('arm'); clr.textContent = LX('Clear this month', 'Apagar este mês'); } }, 4000); return; }
    const L2 = logAll(); Object.keys(L2).filter(k => k.startsWith(ym)).forEach(k => delete L2[k]); store.set('log', L2); logPage(); toast(LX('Month cleared', 'Mês apagado'));
  };
}

// ---------- the pages "Sobre": saints, feasts, seasons, ranks and terms (data/sobre, built by tools/sobre_build.py) ----------
// index.json loads after the first page (the days' saints, the pages' names); a page's text loads when it is opened
let SOB = null;
// a day of a page may be of Brazil alone (BR) or of every other calendar (!BR): the others are left out, once
function soPais(x) { const br = OPT.region === 'BR'; Object.values(x.pages).forEach(p => { if (p.cv && p.cv.some(z => z[3])) p.cv = p.cv.filter(z => !z[3] || (z[3] === 'BR') === br); }); }
function sobreLoad() { return doLoad('sobre/index.json').then(x => { if (x) { SOB = x; soPais(x); } return SOB; }); }
// what the other traditions keep of a feast of the calendar (F.f, by page of Sobre), and their feasts it does not have (F.r): data/festas.json, by tools/festas_build.py
let FEST = null;
function festLoad() { return Promise.all([doLoad('festas.json'), COS.carrega()]).then(([x]) => { if (x) FEST = x; return FEST; }); }
const IGNM = { estrigonia: ['Esztergom, in Hungary', 'Esztergom, na Hungria'], bizantina: ['Byzantine tradition', 'Tradição bizantina'], siriaca: ['Syriac Church', 'Igreja siríaca'], maronita: ['Maronite Church', 'Igreja maronita'], copta: ['Coptic Church', 'Igreja copta'], armenia: ['Armenian Church', 'Igreja armênia'], assiria: ['Assyrian and Chaldean Churches', 'Igrejas assíria e caldeia'], etiope: ['Ethiopian Church', 'Igreja etíope'], ambrosiana: ['Ambrosian rite', 'Rito ambrosiano'], mocarabe: ['Hispano-Mozarabic rite', 'Rito hispano-moçárabe'], inglesa: ['English tradition', 'Tradição inglesa'], latina: ['Latin Church', 'Igreja latina'], portuguesa: ['Portuguese tradition', 'Tradição portuguesa'] };
const FX = a => a[isPT() ? 0 : 1];
// under the feast of the day the other traditions stand only when they part from the Latin day (the user's rule): a feast it does not have (refsOf),
// or one it keeps on another date, which the East keeps today. What they keep of a feast of the same day is in the tab of its page
const NODIA = { 'epifania-do-senhor': '01-06', 'pedro-e-paulo-apostolos': '06-29', 'assuncao-de-nossa-senhora': '08-15', 'ascensao-do-senhor': 39, 'todos-os-santos': 56, 'efrem': '01-28', 'joaquim-e-ana': '07-25', 'joao-crisostomo': '11-13' };
function divOf(d) {
  if (!FEST || !SOB) return null; const n = E.diff(d, E.easter(d.getUTCFullYear())), md = E.md(d), k = Object.keys(NODIA).find(x => NODIA[x] === md || NODIA[x] === n);
  return k && FEST.f[k] && celKey(withOpt(false, () => E.plan(d, 'morning')).c, d) !== k ? k : null;
}
// F.r also holds those written by tools/referencias_build.py (z): the traditions and the older Roman calendar, with h 1 a use of the past, 2 the older calendar, 3 the present or that of 1962.
// By Rome's rule for lesser days they are silent on the Triduum, Easter Day and Christmas; "all" lists them even then
function refsOf(d, all) {
  if (!FEST) return []; const y = d.getUTCFullYear(), md = E.md(d), n = E.diff(d, E.easter(y)), sil = !all && (n >= -3 && n <= 0 || md === '12-25'), bis = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const cop = (y + 1) % 4 ? '09-11' : '09-12'; // the Coptic new year, a day later before a leap year
  const entre = ([a, b]) => a <= b ? md >= a && md <= b : md >= a || md <= b;   // from December into January
  const am = E.md(E.add(d, 1)), dw = d.getUTCDay(), fixa = w => bis && w.bis || w.md;   // a vigil on a Sunday was kept on the Saturday before
  const ort = E.diff(d, pascoaOrt(y));   // days from the Orthodox Easter, for what only the Orthodox keep
  return FEST.r.filter(({ w, z, reg }) => !(z && sil) && !(reg === 'xBR' && OPT.region === 'BR') && (w.ort !== undefined ? w.ort === ort : w.cop ? (cop === '09-12' ? w.cop : w.md) === md : w.vig ? dw !== 0 && fixa(w) === md || dw === 6 && fixa(w) === am : w.dep ? dw !== 0 && w.md === md || dw === 1 && w.md === E.md(E.add(d, -1)) : w.md ? (w.md === '09-11' && !z ? cop : (bis && w.bis || w.md)) === md : w.pascoa !== undefined ? [].concat(w.pascoa).includes(n) : w.entre ? d.getUTCDay() === w.sem && entre(w.entre) : d.getUTCDay() === 0 && entre(w.domEntre)))
    .sort((a, b) => (a.z ? (a.h ? 4 - a.h : 0) + 1 : 0) - (b.z ? (b.h ? 4 - b.h : 0) + 1 : 0));
}
// the Easter of the Julian reckoning, by the civil calendar (Meeus; good from 1900 to 2099)
function pascoaOrt(y) { const d = (19 * (y % 19) + 15) % 30, e = (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7, n = d + e + 114; return E.add(E.mk(y, Math.floor(n / 31), n % 31 + 1), 13); }
const refVida = r => r.s && sobHas(r.s) ? `<p><a class="riqv" href="#/sobre/${r.s}">${LX('Life of the saint', 'Ler a vida')}</a></p>` : '';
const refQuem = r => r.h >= 2 ? FX(r.c) : (r.h ? LX('Formerly on this day', 'Antes, neste dia') : LX('Kept today', 'Hoje guardam')) + ' · ' + FX(r.c);
function riqLine(d) {
  const k = divOf(d), x = k && FEST.f[k];
  return (x ? `<a class="riq" href="#/sobre/${k}/r"><span class="ic">${DWArt.icon('oriente', 28)}</span><span><small>${LX('In other traditions', 'Em outras tradições')}</small><b>${esc(FX(x.n))}</b><span>${esc(FX(x.m))}</span></span>${SV.arrow}</a>` : '') +
    refsHTML(d);
}
function refsHTML(d) {
  const L = refsOf(d); if (!L.length) return '';
  if (L.length === 1) return L.map(r => `<details class="riqr"><summary><span><small>${esc(refQuem(r))}</small><b>${esc(FX(r.n))}</b></span></summary><p>${esc(FX(r.x))}</p>${refVida(r)}</details>`).join('');
  return `<details class="riqr"><summary><span><small>${LX('In other traditions and calendars', 'Em outras tradições e calendários')}</small><b>${LX(`${L.length} feasts on this day`, `${L.length} festas neste dia`)}</b></span></summary>${L.map(r => `<div class="riqi1"><small>${esc(refQuem(r))}</small><b>${esc(FX(r.n))}</b><p>${esc(FX(r.x))}</p>${refVida(r)}</div>`).join('')}</details>`;
}
function riqHTML(k, x = FEST.f[k]) { // x: another entry of the same form (the customs, costumes.js), with x.l the prayers the site already holds
  const S = [];
  return `<p class="sobsum">${esc(FX(x.m))}</p>` + x.p.map(p => { p.s.forEach(z => { if (!S.includes(z)) S.push(z); });
    return `<h2 class="sec">${esc(FX(p.t))}</h2><p class="riqi">${esc(LX(...IGNM[p.c]))}</p>` + FX(p.x).map(t => `<p>${esc(t)}</p>`).join('') +
      (p.o ? `<div class="riqo"><h3>${esc(FX(p.o.t))}</h3>${FX(p.o.x).map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''); }).join('') +
    (x.u ? `<h2 class="sec">${LX('At home', 'Em casa')}</h2><p>${esc(FX(x.u))}</p>` : '') +
    (x.l ? `<h2 class="sec">${LX('To pray', 'Para rezar')}</h2>` + x.l.map(([h, pt, en]) => LNK(h, LX(en, pt))).join('') : '') +
    `<p class="note">${LX('The Office and the Mass of the day do not change. The prayers were translated here from the original.', 'O Ofício e a Missa do dia não mudam. As orações foram traduzidas aqui do original.')}</p><p class="srcp">${LX('References: ', 'Referências: ')}${esc(S.join('; '))}</p>`;
}
const sobHas = k => !!(k && SOB && Object.hasOwn(SOB.pages, k));
const sobLink = (k, html, cls) => sobHas(k) ? `<button class="sob ${cls || ''}" data-sob="${k}">${html}<span class="sobi" aria-hidden="true"></span></button>` : cls && /chip/.test(cls) ? `<span class="${cls}">${html}</span>` : html;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sob]'); if (!b) return; e.preventDefault(); e.stopPropagation(); location.hash = '#/sobre/' + b.dataset.sob; });
const SOBRANK = { Solemnity: 'solenidade', Feast: 'festa', Memorial: 'memoria', 'Optional Memorial': 'memoria-facultativa', Feria: 'feria', Commemoration: 'comemoracao' };
function rankKey(c) { if (c.t.sunday && !c.sanct && c.rank === 'Feria') return 'domingo'; if (/Ember/.test(c.rank)) return 'temporas'; if (/Rogation/.test(c.rank)) return 'rogacoes'; return SOBRANK[c.rank] || (/Feria|Privileged/.test(c.rank) ? 'feria' : null); }
function seasonKey(c) {
  const t = c.t || {};
  if (t.season === 'Advent') return 'advento';
  if (t.season === 'Christmas') return 'tempo-do-natal';
  if (t.season === 'Epiphany') return 'tempo-da-epifania';
  if (t.season === 'Pre-Lent') return 'pre-quaresma';
  if (t.season === 'Lent') return t.triduum ? 'triduo-pascal' : t.holyweek ? 'semana-santa' : t.passiontide ? 'tempo-da-paixao' : 'quaresma';
  if (t.season === 'Easter') return t.whitsun || /Pentecost/.test(t.name || '') ? 'pentecostes-oitava' : /Ascension|Seventh (Sunday|Week) of Easter/.test(t.name || '') ? 'tempo-da-ascensao' : 'tempo-pascal';
  if (t.season === 'Trinity') return 'tempo-da-trindade';
  return null;
}
// the page of the day's celebration: the saint of the Ordinariate calendar, a feast of the year, or the season
function celKey(c, d) {
  if (c.sanct && SOB) { const L = SOB.days[E.md(d)] || []; const x = L.find(y => y.c.some(z => z[0] === 'ord' && z[2] === c.sanct.title)); if (x && x.s) return x.s; }
  const n = (c.t && c.t.name) || c.name || '', T = [[/Nativity of the Lord|Christmas Day/, 'natal-do-senhor'], [/Holy Family/, 'sagrada-familia'], [/Epiphany of the Lord/, 'epifania-do-senhor'], [/Baptism of the Lord/, 'batismo-do-senhor'], [/Septuagesima|Sexagesima|Quinquagesima/, 'septuagesima'], [/Ash Wednesday/, 'quarta-feira-de-cinzas'], [/Palm Sunday/, 'domingo-de-ramos'], [/Maundy Thursday|Holy Thursday/, 'quinta-feira-santa'], [/Good Friday/, 'sexta-feira-santa'], [/Holy Saturday|Easter Vigil/, 'sabado-santo-e-vigilia-pascal'], [/Easter Day|Sunday of the Resurrection/, 'domingo-de-pascoa'], [/Ascension/, 'ascensao-do-senhor'], [/Pentecost|Whitsun/, 'domingo-de-pentecostes'], [/Trinity Sunday|Most Holy Trinity/, 'santissima-trindade'], [/Corpus Christi|Body and Blood/, 'corpus-christi'], [/Sacred Heart/, 'sagrado-coracao-de-jesus'], [/Christ the King|King of the Universe/, 'cristo-rei']];
  for (const [re, k] of T) if (re.test(n) && sobHas(k)) return k;
  if (c.t && c.t.easter && c.t.octave && sobHas('oitava-da-pascoa')) return 'oitava-da-pascoa';
  return seasonKey(c);
}
// the feasts and days whose date moves, as the engine reckons them: the liturgical year of the day shown and the next, [{t, days}]
const MOVK = /^(sagrada-familia|epifania-do-senhor|batismo-do-senhor|septuagesima|quarta-feira-de-cinzas|domingo-de-ramos|quinta-feira-santa|sexta-feira-santa|sabado-santo-e-vigilia-pascal|domingo-de-pascoa|oitava-da-pascoa|ascensao-do-senhor|domingo-de-pentecostes|santissima-trindade|corpus-christi|sagrado-coracao-de-jesus|cristo-rei|temporas|rogacoes)$/;
function sobMov(k) {
  if (!MOVK.test(k)) return [];
  const f0 = E.frame(state.date), R = [], set = { temporas: 'ember', rogacoes: 'rogation' }[k];
  for (const f of [f0, E.frame(f0.nextA1)]) {
    if (k === 'oitava-da-pascoa') { R.push({ days: [f.E, E.add(f.E, 7)] }); continue; }
    for (let d = f.A1, g = null; d < f.nextA1; d = E.add(d, 1)) {
      const t = E.temporal(d);
      if (!set) { if (celKey({ t }, d) === k) { R.push({ t, days: [d] }); break; } }
      else if (t[set]) { if (g && !g.t.litMaior === !t.litMaior && E.diff(d, g.days[0]) < 6) g.days.push(d); else R.push(g = { t, days: [d] }); }
    }
  }
  return R;
}
// the one to offer: the feast of this year until long past, as nextMD does; of the Ember and Rogation Days, those that come
const movNext = (k, M) => /^(temporas|rogacoes)$/.test(k) ? M.find(g => g.days[g.days.length - 1] >= state.date) : M.find(g => E.diff(g.days[0], state.date) >= -200);
function movHTML(k, M) {
  const up = s => s.replace(/^./, c => c.toUpperCase()), D = (d, y, w) => d.toLocaleDateString(LOC(), { weekday: w || 'long', day: 'numeric', month: 'long', ...(y ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  if (k === 'oitava-da-pascoa') return M.map(({ days: [a, b] }) => LNK('#/' + E.iso(a), LX(`From ${D(a)} to ${D(b, 1)}`, `De ${D(a)} a ${D(b, 1)}`))).join('');
  if (!/^(temporas|rogacoes)$/.test(k)) return M.map(g => LNK('#/' + E.iso(g.days[0]), up(D(g.days[0], 1)))).join('');
  const nm = t => k === 'rogacoes' ? (t.litMaior ? LX('Greater Litany', 'Ladainha Maior') : LX('Before the Ascension', 'Antes da Ascensão')) : { Advent: LX('Advent', 'Advento'), Lent: LX('Lent', 'Quaresma'), Easter: LX('Whitsun Week', 'Pentecostes'), Trinity: LX('September', 'Setembro') }[t.season];
  return `<dl class="ficha movd">${M.map(g => `<div class="fr"><dt>${nm(g.t)}, ${g.days[0].getUTCFullYear()}</dt><dd>${g.days.map(d => `<button class="lk" data-go="${E.iso(d)}">${esc(up(D(d, 0, 'short')))}</button>`).join('')}</dd></div>`).join('')}</dl>`;
}
const CLS62 = ['', 'I', 'II', 'III', 'IV'];
const RANKNM = { Solemnity: ['Solemnity', 'Solenidade'], Feast: ['Feast', 'Festa'], Memorial: ['Memorial', 'Memória'], Mem: ['Memorial', 'Memória'], 'Optional Memorial': ['Optional memorial', 'Memória facultativa'], OpMem: ['Optional memorial', 'Memória facultativa'], Commemoration: ['Commemoration', 'Comemoração'] };
const CALNM = { ord: ['Ordinariate', 'Ordinariato'], no: ['Roman calendar', 'Calendário Romano'], v62: ['1962', '1962'], mart: ['Martyrology', 'Martirológio'] };
function rankName(cal, r) { if (cal === 'mart') return LX('Roman Martyrology', 'Martirológio Romano'); if (cal === 'v62') return !r ? LX('older calendar, before 1960', 'calendário antigo, anterior a 1960') : r === 4 ? LX('commemoration', 'comemoração') : LX(`class ${CLS62[r]}`, `${CLS62[r]} classe`); const x = RANKNM[r]; return x ? LX(...x) : String(r || ''); }
function rankW(cal, r) { if (cal === 'v62') return [9, 1, 2, 4, 6][r] || 9; return { Solemnity: 1, Feast: 2, Memorial: 4, Mem: 4, 'Optional Memorial': 5, OpMem: 5, Commemoration: 6 }[r] || 9; }
const calRank = ([cal, r]) => cal === 'mart' || cal === 'v62' && !r ? rankName(cal, r).replace(/^./, c => c.toUpperCase()) : (cal === 'v62' ? LX('1962: ', '1962: ') : LX(CALNM[cal][0], CALNM[cal][1]) + ': ') + rankName(cal, r);
const SN = x => (x.v || (SOB && x.s && SOB.pages[x.s] ? SOB.pages[x.s].n : x.n))[isPT() ? 0 : 1]; // v: a vigil, which opens the page of its feast
// the saints of a day, one per page, the greater rank first (an Ordinariate entry of another region is left out)
// Of the calendar in use: in English the Ordinariate's; in Portuguese the Ordinariate's as kept in Brazil, brought up to date with the memorials
// of the present General Calendar it lacks. Beside it, today's saints of 1962 (old) and, on a day with neither, the one of the Martyrology (mart).
function saintsOf(d) {
  const R = { list: [], old: [], mart: [], main: null, from: 'cal' }; if (!SOB || !E.D.sanct) return R;
  const br = OPT.region === 'BR', all = SOB.days[E.md(d)] || [], pick = f => all.map(x => Object.assign({}, x, { c: x.c.filter(f) })).filter(x => x.c.length)
    .map(x => Object.assign(x, { w: Math.min(...x.c.map(([c, r]) => rankW(c, r))) })).sort((a, b) => a.w - b.w);
  R.list = pick(z => z[0] === 'ord' ? E.regionOK(z[3] || []) : z[0] === 'no' && br);
  const has = x => R.list.some(y => x.s ? y.s === x.s : y.n[1] === x.n[1]), v62 = pick(z => z[0] === 'v62' && z[1] >= 1);
  // what is kept today though its date is another: a feast moved here, and in Brazil the memorial of the Mother of the Church, the Monday after Pentecost
  const cs = withOpt(false, () => E.celebration(d)), z = cs.sanct;
  if (z && z.prec <= 8 && !all.some(x => x.c.some(y => y[0] === 'ord' && y[2] === z.title))) { const o = Object.values(SOB.days).flat().find(x => x.c.some(y => y[0] === 'ord' && y[2] === z.title)); if (o) R.list = [Object.assign({}, o, { w: 0, mov: 1 }), ...R.list]; }
  if (br && E.iso(d) === E.iso(E.add(E.easter(d.getUTCFullYear()), 50)) && !z) R.list = [{ n: ['Bem-aventurada Virgem Maria, Mãe da Igreja', 'The Blessed Virgin Mary, Mother of the Church'], c: [['no', 'Memorial']], w: 4 }, ...R.list];
  R.old = v62.filter(x => !has(x));
  R.mart = pick(z => z[0] === 'mart');
  if (R.list.length) R.main = R.list[0]; else if (R.old.length) { R.main = R.old[0]; R.from = 'v62'; } else if (R.mart.length) { R.main = R.mart[0]; R.from = 'mart'; }
  // by choice (UI.santo), the saint of 1962 first; the calendar in use beside him. It changes only the saint shown, never the Office
  if (UI.santo === '62' && v62.length) { R.uso = R.list; R.old = v62; R.main = v62[0]; R.from = 'v62'; }
  return R;
}
// when 1962 keeps a saint: his days in that calendar (the class 0 entries, which 1960 had dropped, are left out)
function in62(slug, d) {
  const pg = SOB && SOB.pages[slug]; if (!pg) return '';
  if (slug === 'santissimo-nome-de-jesus' && d) { // moveable in 1962: the Sunday from 2 to 5 January, or else the 2nd
    const y = d.getUTCFullYear(), n = [2, 3, 4, 5].find(x => E.mk(y, 1, x).getUTCDay() === 0) || 2;
    return E.md(d) === '01-0' + n ? LX('In 1962: on this same day', 'Em 1962: neste mesmo dia') : LX('In 1962: ', 'Em 1962: ') + PDAY('01-0' + n);
  }
  const D = [...new Set((pg.cv || []).filter(z => z[1] === 'v62' && z[2] >= 1).map(z => z[0]))].sort();
  if (!D.length) return LX('Not in the calendar of 1962', 'Não consta no calendário de 1962');
  if (d && D.includes(E.md(d))) return LX('In 1962: on this same day', 'Em 1962: neste mesmo dia');
  return LX('In 1962: ', 'Em 1962: ') + D.map(PDAY).join(LX(' and ', ' e '));
}
// on the day's card: the saint of the day in the calendar in use, always; under him, his day in 1962, and whom 1962 keeps today
function saintLine(d, c) {
  const S = saintsOf(d), s = S.main; if (!s) return '';
  const pg = SOB.pages[s.s], casa = pg ? '#/sobre/' + s.s : '#/dev/santo', fe = pg && pg.k === 'feast', aqui = !fe || S.from !== 'cal' || celKey(c, d) === s.s || s.mov,   // a feast of this date that the day does not keep (moved, or overcome) is not called the feast of the day
     n = S.from === 'cal' ? S.list.length : S.from === 'v62' ? S.old.length : 1;
  const lab = (fe ? (aqui ? LX('Feast of the day', 'Festa do dia') : LX('Feast of this date', 'Festa desta data')) : LX('Saint of the day', 'Santo do dia')) + (S.from === 'v62' ? LX(' · calendar of 1962', ' · calendário de 1962') : S.from === 'mart' ? LX(' · Roman Martyrology', ' · Martirológio Romano') : '') + (n > 1 ? ` · ${LX(`and ${n - 1} more`, `e mais ${n - 1}`)}` : '');
  const o = S.from === 'cal' && S.old[0];
  // a saint shown from 1962 or the Martyrology: his day in the present calendar, when he has one
  const now = S.from === 'cal' || !pg || s.v ? [] : [...new Set((pg.cv || []).filter(z => z[1] === 'ord' || z[1] === 'no').map(z => z[0]))].filter((x, i, L) => { const y = (SOB.days[x] || []).find(q => q.s === s.s), k = y && y.c.filter(q => q[0] === 'ord' || q[0] === 'no'), meu = { US: 'CSP (US)', CA: 'CSP (Can)', BR: 'BR' }[OPT_REGION()]; return L.length < 2 || !k || !k.length || k.some(q => !q[3] || q[3].includes('CSP') || q[3].includes(meu)); });
  const sub = S.uso ? (u => u ? `<div class="saint62"><span>${LX('Today in the calendar in use: ', 'Hoje no calendário em uso: ')}${u.s && u.s !== s.s ? `<button class="lk62" data-sob="${u.s}">${esc(SN(u))}</button>` : u.s ? LX('the same', 'o mesmo') : esc(SN(u))}</span></div>` : '')(S.uso[0]) : S.from !== 'cal' ? (now.length ? `<div class="saint62"><span>${LX('In the present calendar: ', 'No calendário atual: ')}${esc(now.map(PDAY).join(LX(' and ', ' e ')))}</span></div>` : '') : `<div class="saint62"><span>${esc(in62(s.s, d))}</span>${o ? `<span>${LX('Today in 1962: ', 'Hoje em 1962: ')}${o.s ? `<button class="lk62" data-sob="${o.s}">${esc(SN62(o, d))}</button>` : esc(SN62(o, d))}</span>` : ''}</div>`;
  const vai = !aqui && s.s === 'anunciacao-do-senhor' && E.iso(anunciacao(d.getUTCFullYear())) !== E.iso(d) ? `<div class="saint62"><span>${LX('This year it is kept on ', 'Neste ano, celebra-se em ')}${esc(PDAY(E.md(anunciacao(d.getUTCFullYear()))))}</span></div>` : '';
  const pa = REG.patronoDia(d), pat = pa ? `<div class="saint62 patrd"><span>${DWArt.icon('santo', 15)} ${LX('Your patron of ', 'O seu patrono de ')}${d.getUTCFullYear()}${pa.s === s.s ? '' : `: <button class="lk62" data-sob="${pa.s}">${esc(pa.nome)}</button>`}</span></div>` : '';
  const co = pg ? sobColour(pg) : /mártir|martyr|apóstol|apostle/i.test(s.n.join(' ')) ? 'red' : 'white', sig = { red: 'martirologio', whitem: 'lirio', black: 'defuntos' }[co] || (fe ? 'comecar' : 'santo');
  return `<div class="santoc" data-cor="s-${co}"><span class="ic">${DWArt.icon(sig, 28)}</span><div class="saintl"><button class="sn" data-gt="${casa}"><small>${lab}</small><span>${esc(SN(s))}</span></button></div>${pat}${IMG.linha(s)}${vai}${sub}<i class="vai" aria-hidden="true">${SV.arrow}</i></div>`;   // the whole card opens the page
}
// in 1962 St Timothy (24 January) and St Titus (6 February) had each his own day; the page is one
const SN62 = (o, d) => ({ '01-24': LX('St Timothy, Bishop and Martyr', 'São Timóteo, bispo e mártir'), '02-06': LX('St Titus, Bishop', 'São Tito, bispo') }[/timoteo|timothy/i.test(o.s || '') ? E.md(d) : ''] || SN(o));
const PDAY = md => { const [m, d] = md.split('-').map(Number); return isPT() ? `${d} de ${MESES[m - 1]}` : `${MONTHS[m - 1]} ${d}`; };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// the next date on which a month-day falls, from the day shown
function nextMD(md) { const y = state.date.getUTCFullYear(), [m, dd] = md.split('-').map(Number); let x = E.mk(y, m, dd); if (E.diff(x, state.date) < -200) x = E.mk(y + 1, m, dd); return x; }
// the colour of a saint's day, by the use of the calendars: martyrs and Apostles red, Our Lady white with blue, the departed black
// the opening of an inner page: a low cloth in the colour of its subject (--il-*), or of the day (data-lit), with a drawing beside the title
function OART(k) {
  if (k === 'vela') return DWArt.vela();
  if (k === 'anel') return DWArt.ring([0, 1, 2, 3], 4);
  if (k.startsWith('i:')) return `<span class="med">${DWArt.icon(k.slice(2), 56)}</span>`;
  if (k.startsWith('h:')) return DWArt.hour(k.slice(2));
  return DWArt.season(k, k === 'advento' ? { n: 4 } : {});
}
const ACLS = k => /^(vela$|anel$|[ih]:)/.test(k) ? ' a-' + k.split(':')[0] : ''; // the drawings that are not of 200 x 200
// the cloth of a subject of the table: its colour, and a drawing where there is one that fits, else its sign in a medallion
const PART = { lady: 'maria', anthems: 'maria', dead: 'defuntos', advent: 'advento', lent: 'quaresma', eucaristia: 'eucaristia', viasacra: 'paixao', lamentacoes: 'paixao', brigida: 'paixao', auxiliadores: 'santos', 'easter-evening': 'pascoa', tenebrae: 'vela', 'tenebrae-wed': 'vela' };
const PANOK = k => PANO(assunto(k)[0], PART[k] || 'i:' + assunto(k)[1]);
const PANO = (cor, art) => `<div class="ohead pano${firstTime('p' + state.view)}" data-cor="${cor}"><div class="oart${ACLS(art)}" aria-hidden="true">${OART(art)}</div>`;
// the colour and the drawing of each season
const STEMPO = { advento: ['violet', 'advento'], 'tempo-do-natal': ['gold', 'natal'], 'tempo-da-epifania': ['green', 'epifania'], 'pre-quaresma': ['violet', 'quaresma'], quaresma: ['violet', 'quaresma'], 'tempo-da-paixao': ['violet', 'paixao'], 'semana-santa': ['red', 'paixao'], 'triduo-pascal': ['red', 'paixao'], 'tempo-pascal': ['gold', 'pascoa'], 'tempo-da-ascensao': ['gold', 'ascensao'], 'pentecostes-oitava': ['red', 'pentecostes'], 'tempo-da-trindade': ['green', 'comum'] };
// feasts and terms whose cloth or drawing the name alone does not tell
const SOBPANO = { ...STEMPO, 'natal-do-senhor': ['gold', 'natal'], 'circuncisao-do-senhor': ['gold', 'natal'], 'sagrada-familia': ['gold', 'natal'], 'epifania-do-senhor': ['gold', 'epifania'], 'vigilia-da-epifania': ['gold', 'epifania'], 'batismo-do-senhor': ['gold', 'batismo'], 'apresentacao-do-senhor': ['gold', 'candelaria'], 'anunciacao-do-senhor': ['whitem', 'maria'], 'transfiguracao-do-senhor': ['gold', 'transfiguracao'], 'santissimo-nome-de-jesus': ['gold', 'natal'],
  septuagesima: ['violet', 'quaresma'], 'quarta-feira-de-cinzas': ['violet', 'quaresma'], 'domingo-de-ramos': ['red', 'ramos'], 'quinta-feira-santa': ['gold', 'eucaristia'], 'sexta-feira-santa': ['red', 'paixao'], 'sabado-santo-e-vigilia-pascal': ['gold', 'pascoa'], 'domingo-de-pascoa': ['gold', 'pascoa'], 'oitava-da-pascoa': ['gold', 'pascoa'], 'ascensao-do-senhor': ['gold', 'ascensao'], 'domingo-de-pentecostes': ['red', 'pentecostes'],
  'santissima-trindade': ['gold', 'trindade'], 'corpus-christi': ['gold', 'eucaristia'], 'sagrado-coracao-de-jesus': ['gold', 'coracao'], 'cristo-rei': ['gold', 'rei'], 'preciosissimo-sangue': ['red', 'eucaristia'], 'exaltacao-da-santa-cruz': ['red', 'cruz'], 'invencao-da-santa-cruz': ['red', 'cruz'], 'fieis-defuntos': ['black', 'defuntos'],
  temporas: ['violet', 'quaresma'], rogacoes: ['violet', 'comum'], vigilia: ['violet', 'vela'], domingo: ['green', 'pascoa'], oitava: ['gold', 'comum'], 'oficio-dos-defuntos': ['black', 'defuntos'], 'antifonas-de-nossa-senhora': ['whitem', 'maria'],
  matinas: ['', 'h:mattins', 'ouro'], vesperas: ['', 'h:evensong', 'carmim'], completas: ['', 'vela', 'noite'], 'horas-menores': ['', 'h:sext', 'petroleo'], diurno: ['', 'h:terce', 'petroleo'], ladainha: ['', 'i:ladainha', 'roxo'], angelus: ['', 'i:angelus', 'petroleo'],
  'martirologio-romano': ['', 'martires', 'vinho'], 'missal-de-1962': ['', 'eucaristia', 'verde'], lecionario: ['', 'i:livro', 'verde'], salterio: ['', 'i:salterio', 'carmim'], 'cores-liturgicas': ['', 'comum', 'azul'], coleta: ['', 'i:meditacao', 'terra'], 'canticos-evangelicos': ['', 'i:hinos', 'ouro'] };
// [colour of the cloth, drawing, colour of the subject when the page has no liturgical colour]
function sobPano(k, pg, col) {
  if (SOBPANO[k]) return SOBPANO[k];
  if (!col) return ['', 'comum', pg.k === 'rank' ? 'ouro' : 'carmim'];
  const t = pg.n[0].toLowerCase(), all = t + ' ' + pg.e[0].toLowerCase(), great = (pg.cv || []).some(z => /Solemnity/.test(String(z[2])) || (z[1] === 'v62' && z[2] === 1));   // as in the calendar: only the solemn days are adorned
  if (col === 'black') return ['black', 'defuntos'];
  if (col === 'whitem') return ['whitem', 'maria'];
  const own = DWArt.festa(pg.n[1]); if (own) return [col === 'white' && great ? 'gold' : col, own];
  if (/apóstol|evangelista/.test(all)) return [col === 'white' && great ? 'gold' : col, 'apostolos'];
  if (col === 'red') return ['red', 'martires'];
  return [great ? 'gold' : 'white', 'santos'];
}
function sobColour(pg) {
  const t = (pg.n[0] + ' ' + pg.e[0]).toLowerCase();
  if (/fiéis defuntos/.test(t)) return 'black';
  if (/joão, apóstolo e evangelista|joão evangelista/.test(t)) return 'white';
  if (/^cátedra|^conversão de|^dedicação|^todos os santos/.test(t)) return /nossa senhora|santa maria/.test(t) ? 'whitem' : 'white';
  if (/ramos|sexta-feira santa|mártir|apóstol|evangelista|santa cruz|exaltação da cruz|inocentes|pentecostes|preciosíssimo sangue/.test(t)) return 'red';
  if (/^(são josé|santos? joaquim|são joaquim|santa ana)/.test(t)) return 'white';   // "spouse of", "parents of the Virgin Mary": theirs is not her colour
  if (/nossa senhora|virgem maria|maria, mãe|imaculada|assunção|anunciação|natividade de nossa|apresentação de nossa|visitação/.test(t) && !/do senhor/.test(t)) return 'whitem';
  return 'white';
}
const COLNM = { gold: ['white, adorned with gold', 'branco, ornado de ouro'], silver: ['white', 'branco'], rose: ['rose', 'rosa'], red: ['red', 'vermelho'], white: ['white', 'branco'], whitem: ['white, adorned with blue', 'branco, ornado de azul'], black: ['black', 'preto'], violet: ['violet', 'roxo'], green: ['green', 'verde'] };
// the conclusion of a collect of the 1962 Missal
const CONCL = {
  'Per Dominum': ['Through our Lord Jesus Christ, thy Son, who liveth and reigneth with thee in the unity of the Holy Ghost, ever one God, world without end.', 'Por nosso Senhor Jesus Cristo, vosso Filho, que convosco vive e reina na unidade do Espírito Santo, Deus, por todos os séculos dos séculos.'],
  'Per eumdem': ['Through the same Jesus Christ our Lord, thy Son, who liveth and reigneth with thee in the unity of the Holy Ghost, ever one God, world without end.', 'Pelo mesmo nosso Senhor Jesus Cristo, vosso Filho, que convosco vive e reina na unidade do Espírito Santo, Deus, por todos os séculos dos séculos.'],
  'Qui vivis': ['Who livest and reignest with God the Father in the unity of the Holy Ghost, ever one God, world without end.', 'Vós, que viveis e reinais com Deus Pai na unidade do Espírito Santo, Deus, por todos os séculos dos séculos.'],
  'Qui tecum': ['Who liveth and reigneth with thee in the unity of the Holy Ghost, ever one God, world without end.', 'Que convosco vive e reina na unidade do Espírito Santo, Deus, por todos os séculos dos séculos.'] };
function collectHTML(co) {
  const P = isPT(), tx = P ? co.pt || co.en : co.en, end = CONCL[co.end] || CONCL['Per Dominum'];
  return `<p class="rub">${LX('Let us pray.', 'Oremos.')}</p><p class="coll">${esc(tx)} ${esc(P ? end[1] : end[0])}</p><p><span class="r">℟. </span><b>${LX('Amen.', 'Amém.')}</b></p>` + (co.la ? `<details class="lat"><summary>${LX('In Latin', 'Em latim')}</summary><p class="latin">${esc(co.la)}</p></details>` : '');
}
function sobFile(f) { return doLoad('sobre/' + f + '.json'); }
let SOBTAB = 'h';
function sobrePage() {
  const A = $('#app'), k = state.sob, P = isPT(), [bl, bf] = backFrom(LX('Back', 'Voltar'), () => history.length > 1 ? history.back() : go(state.date)), back = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>`;
  A.innerHTML = back + `<div class="loading">${P ? 'Carregando…' : 'Loading…'}</div>`;
  const bind = () => { A.querySelector('[data-back]').onclick = bf; };
  bind();
  Promise.all([sobreLoad(), festLoad(), IMG.carrega()]).then(([I]) => {
    const pg = I && Object.hasOwn(I.pages, k || '') && I.pages[k];
    if (!pg) { A.innerHTML = back + `<p class="note c">${P ? 'Página não encontrada.' : 'Page not found.'}</p>`; bind(); return; }
    return sobFile(pg.f).then(F => {
      if (state.view !== 'sobre' || state.sob !== k) return;
      const x = (F && F[k]) || {}, L = P ? 0 : 1, lg = P ? 'pt' : 'en', saint = pg.k === 'saint' || pg.k === 'feast';
      const temp = /^(septuagesima|quarta-feira-de-cinzas|temporas|rogacoes|vigilia)$/.test(k) ? 'violet' : k === 'domingo' || k === 'oitava' ? null : sobColour(pg), col = saint ? temp : null, [lit, art, cor] = sobPano(k, pg, col), cnm = col === 'white' && lit === 'gold' ? 'gold' : col;
      const CO = { ord: 0, no: 1, v62: 2, mart: 3 }, cv = (pg.cv || []).slice().sort((a, b) => ((b[0] === E.md(state.date)) - (a[0] === E.md(state.date))) || (CO[a[1]] - CO[b[1]]) || (rankW(a[1], a[2]) - rankW(b[1], b[2]))); // the day the reader is on first, then the rank of the Ordinariate's calendar, then the present Roman, then 1962
      const top = cv[0], mov = sobMov(k), mv = movNext(k, mov), o1 = OPR.datas(k)[0], when = mv ? mv.days[0] : top ? nextMD(top[0]) : o1 ? nextMD(o1[0]) : null;   // a saint in no calendar of the site: the day of his Order
      const KIND = { season: ['Liturgical season', 'Tempo litúrgico'], feast: ['Feast', 'Festa'], rank: ['Rank of the day', 'Grau do dia'], office: ['The Office', 'O Ofício'], term: ['Term', 'Termo'], saint: ['Saint', 'Santo'] };
      let o = back + `<header class="sobh ohead pano${firstTime('s' + k)}"${lit ? ` data-lit="${lit}"` : ` data-cor="${cor}"`}><div class="oart${ACLS(art)}" aria-hidden="true">${OART(art)}</div><div class="sobtop"><span class="sobrk">${esc(top ? (top[1] === 'v62' ? calRank([top[1], top[2]]) : rankName(top[1], top[2])).replace(/^./, c => c.toUpperCase()) + (col ? ' · ' + LX(...COLNM[cnm]) : '') : LX(...(KIND[pg.k] || KIND.term)))}</span></div>` +
        `<h1 class="nm">${esc(pg.k === 'saint' && pg.e[L] ? pg.n[L].split(', ')[0] : pg.n[L])}</h1>${pg.e[L] ? `<div class="sobep">${esc(pg.e[L])}</div>` : ''}${x.span || x.places ? `<div class="sobsp">${esc([x.span && x.span[lg], x.places && x.places[lg]].filter(Boolean).join(' · '))}</div>` : ''}${saint && top && top[1] !== 'v62' ? `<div class="sobsp">${esc(in62(k, state.date))}</div>` : ''}${when ? `<button class="chip datec" data-go="${E.iso(when)}">${SV.cal.replace(/22/g, '14')}${esc(PDAY(E.md(when)))} ${SV.arrow}</button>` : ''}</header>`;
      if (lit && saint) o += `<div class="ohctl">${IMG.botao(k, art)}</div>`;
      const tabs = saint ? [['h', LX('Life', 'História')], ['r', COS.tem(k) ? LX('Traditions', 'Tradições') : LX('Other traditions', 'Tradições')], ['f', LX('Facts', 'Ficha')], ['l', LX('Liturgy', 'Liturgia')]].filter(([v]) => v === 'h' || v === 'r' && (COS.tem(k) || FEST && FEST.f[k]) || (v === 'l' ? x.collect || when : v === 'f' && (when || col || x.span || x.places || x.patron || x.attributes))) : null; // a tab with nothing to show is not offered
      const tab = tabs && tabs.some(t => t[0] === SOBTAB) ? SOBTAB : 'h';
      if (tabs && tabs.length > 1) o += `<div class="sobtabs" role="tablist">${tabs.map(([v, l]) => `<button role="tab" data-tab="${v}" class="${v === tab ? 'on' : ''}" aria-selected="${v === tab}">${l}</button>`).join('')}</div>`;
      let b = '';
      if (tab === 'h') {
        if (x.quote) b += `<figure class="sobq"><blockquote>${esc(x.quote[lg])}</blockquote><figcaption>${esc(x.quote.ref)}${IMG.duvida(k) ? ` · <span class="atr">${LX('attributed', 'atribuída')}</span>` : ''}</figcaption></figure>`;
        b += `<p class="sobsum">${esc(pg.m[L])}</p>` + ((x.life && x.life[lg]) || []).map(t => `<p>${esc(t)}</p>`).join('') + (k === 'cores-liturgicas' ? `<button class="lnk" data-colours><span>${LX('The colours of this calendar, and of other rites', 'As cores deste calendário e as de outros ritos')}</span>${SV.arrow}</button>` : '') + (pg.k === 'season' ? REZ.tempo(k) : '');
      } else if (tab === 'r') {
        b += COS.html(k) + (FEST && FEST.f[k] ? (COS.tem(k) ? `<h2 class="label">${LX('In other traditions', 'Em outras tradições')}</h2>` : '') + riqHTML(k) : '');
      } else if (tab === 'f') {
        const row = (h, v) => v ? `<div class="fr"><dt>${h}</dt><dd>${v}</dd></div>` : '';
        b += `<dl class="ficha">` + row(LX('Kept on', 'Celebração'), (mv ? [`<button class="lk" data-go="${E.iso(when)}">${esc(PDAY(E.md(when)))}</button> · ${LX('moveable date: this is that of', 'data móvel: esta é a de')} ${when.getUTCFullYear()}`] : []).concat(cv.map(([md, cal, r]) => `<button class="lk" data-go="${E.iso(nextMD(md))}">${esc(PDAY(md))}</button> · ${esc(calRank([cal, r]))}`), OPR.datas(k).map(([md, n]) => `<button class="lk" data-go="${E.iso(nextMD(md))}">${esc(PDAY(md))}</button> · ${LX('Order of Preachers, old calendar', 'Ordem dos Pregadores, calendário antigo')}${n ? ', ' + LX(...n) : ''}`)).join('<br>')) +
          row(LX('Lived', 'Viveu'), x.span && esc(x.span[lg])) + row(LX('Places', 'Lugares'), x.places && esc(x.places[lg])) + row(LX('Patron', 'Padroeiro'), x.patron && esc(x.patron[lg])) +
          row(LX('In art', 'Na arte'), x.attributes && esc(x.attributes[lg])) + row(LX('Colour', 'Cor'), col && esc(LX(...COLNM[cnm]))) + `</dl>`;
      } else {
        b += REZ.santo(k, when || state.date);
        if (x.collect) b += `<h2 class="sec">${LX('Collect · 1962 Missal', 'Coleta · Missal de 1962')}</h2>` + collectHTML(x.collect);
        const v62 = cv.find(z => z[1] === 'v62' && z[2] >= 1 && z[2] <= 3), d0 = when ? E.iso(when) : null;
        if (mov.length) b += `<h2 class="sec">${LX('Dates', 'Datas')}</h2>` + movHTML(k, mov);
        b += `<h2 class="sec">${LX('In the books of the day', 'Nos livros do dia')}</h2>` + (d0 ? LNK(`#/mart/${v62 ? E.iso(nextMD(v62[0])) : d0}`, LX('The Roman Martyrology of the day', 'O Martirológio Romano do dia')) + LNK(`#/missa/${d0}/no`, LX('The Mass readings of the day', 'As leituras da Missa do dia')) + (v62 ? LNK(`#/missa/${E.iso(nextMD(v62[0]))}/62`, LX('The Mass of 1962', 'A Missa de 1962')) : '') + LNK(`#/${d0}`, LX('The Office of the day', 'O Ofício do dia')) : '');
      }
      if (x.sources && x.sources.length && tab !== 'l' && tab !== 'r') b += `<p class="srcp">${LX('References: ', 'Referências: ')}${esc(x.sources.join('; '))}</p>`;
      const dia = saint ? doDia(k, tab === 'l' && !!when && E.iso(when) === E.iso(state.date)) : null; if (dia && (tab === 'h' || tab === 'l')) b += dia;
      o += `<article class="office sobb" id="officeText">${b}</article>`; if (dia && tab === 'l') o += doneBarHTML();
      A.innerHTML = o; bind(); favMount(); REZ.encher(A); if (dia && tab === 'l') doneBar();
      A.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { SOBTAB = t.dataset.tab; sobrePage(); });
      A.querySelectorAll('[data-go]').forEach(t => t.onclick = () => go(E.parse(t.dataset.go)));
      A.querySelectorAll('[data-gt]').forEach(t => t.onclick = () => { location.hash = t.dataset.gt; });
      setupReading($('#officeText'), pg.n[L]);
    });
  });
}
// at the foot of a saint's page, on his day: the others whom the calendars keep today, and the Martyrology. Null on any other day
function doDia(k, semMart) {   // semMart: the Martyrology of the day is already among the books of the page
  const d = state.date, S = saintsOf(d), T = S.list.concat(S.old, S.uso || []), eu = T.some(x => x.s === k) || S.main && S.main.s === k; if (!eu) return null;
  const vis = new Set([k]), O = T.filter(x => { const id = x.s || x.n[1]; if (vis.has(id)) return false; vis.add(id); return true; });
  if (semMart && !O.length) return ' ';
  return `<h2 class="sec">${LX('On this day', 'Neste dia')} · ${esc(PDAY(E.md(d)))}</h2>` + O.map(x => x.s && SOB.pages[x.s] ? LNK('#/sobre/' + x.s, SN(x) + ' (' + x.c.map(calRank).join('; ') + ')') : `<p>${esc(SN(x))} <small>${esc(x.c.map(calRank).join('; '))}</small></p>`).join('') + (semMart ? '' : LNK(`#/mart/${E.iso(d)}`, LX('The saints of the day in the Martyrology', 'Os santos do dia no Martirológio')));
}
// the devotion "Saint of the day": every saint of the day in the three calendars, with the 1962 collect, and the Martyrology
function santoPage() {
  const A = $('#app'), d = state.date, P = isPT(), di = E.iso(d), [bl, bf] = backFrom(LX('Prayer Book', 'Devocionário'), () => { location.hash = '#/dev'; });
  const head = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANO('ouro', 'santos')}<div class="nm">${LX('Saint of the Day', 'Santo do dia')}</div><div class="dt">${esc(fmt(d))}</div></div>`;
  A.innerHTML = head + `<div class="loading">${P ? 'Carregando…' : 'Loading…'}</div>`;
  const bind = () => { A.querySelector('[data-back]').onclick = bf; };
  bind();
  sobreLoad().then(() => {
    // the saint of the day has one page, his own, with the others of the day at its foot; this one stays for a day whose saint has none, and for the old address
    const um = saintsOf(d).main; if (um && um.s && SOB.pages[um.s]) { SOBTAB = 'l'; location.replace('#/sobre/' + um.s + '/l'); return; }
    const S0 = saintsOf(d), S = S0.uso ? { list: S0.old, old: S0.uso.filter(x => !S0.old.some(y => x.s ? y.s === x.s : y.n[1] === x.n[1])), mart: S0.mart, v62: true } : S0, L0 = S.list.concat(S.old, S.list.length || S.old.length ? [] : S.mart), files = [...new Set(L0.filter(x => x.s && SOB.pages[x.s]).map(x => SOB.pages[x.s].f))];
    return Promise.all(files.map(f => sobFile(f).then(F => [f, F]))).then(FS => {
      if (state.view !== 'dev' || state.dev !== 'santo' || E.iso(state.date) !== di) return;
      const F = Object.fromEntries(FS);
      let b = L0.length ? '' : `<p class="rub">${LX('No saint of the calendars today: the Martyrology gives the saints of the day.', 'Nenhum santo nos calendários hoje: o Martirológio dá os santos do dia.')}</p>`;
      if (!S.list.length && L0.length) b += `<p class="rub">${S.old.length ? LX('The calendar in use has no saint today; that of 1962 has:', 'O calendário em uso não tem santo hoje; o de 1962 tem:') : LX('The calendars have no saint today; the Martyrology gives:', 'Os calendários não têm santo hoje; o Martirológio traz:')}</p>`;
      L0.forEach((x, i) => {
        if (i && i === S.list.length) b += `<h2 class="label">${S.v62 ? LX('Today in the calendar in use', 'Hoje no calendário em uso') : LX('Today in the calendar of 1962', 'Hoje no calendário de 1962')}</h2>`;
        const pg = x.s && SOB.pages[x.s], body = pg && F[pg.f] && F[pg.f][x.s];
        b += `<h2 class="sec">${esc(SN(x))}</h2><p class="rub">${esc(x.c.map(calRank).concat(!S.v62 && S.list.includes(x) && x.s ? [in62(x.s, d)] : []).join(' · '))}</p>`;
        if (pg) b += `<p>${esc(pg.m[P ? 0 : 1])}</p>` + LNK('#/sobre/' + x.s, LX('Read the life', 'Ler a vida'));
        if (body && body.collect) b += collectHTML(body.collect);
      });
      if (L0[0] && L0[0].s) b += REZ.santo(L0[0].s, d);
      b += `<h2 class="sec">${LX('The Roman Martyrology', 'O Martirológio Romano')}</h2>` + LNK(`#/mart/${di}`, LX('The saints of the day in the Martyrology', 'Os santos do dia no Martirológio'));
      A.innerHTML = head + `<div class="ohctl"><button class="btn sm" data-exp>${SV.share} ${t('Export')}</button></div><article class="office" id="officeText">${b}</article>` + doneBarHTML();
      bind(); favMount(); enhance($('#officeText')); REZ.encher(A);
      A.querySelector('[data-exp]').onclick = exportSheet;
      A.querySelectorAll('[data-gt]').forEach(t => t.onclick = () => { location.hash = t.dataset.gt; });
      setupReading($('#officeText'), LX('Saint of the Day', 'Santo do dia')); doneBar();
    });
  });
}

// ---------- the Roman Martyrology and the Mass of the day (1962 Missal), from Divinum Officium ----------
// Data: data/martyr/MM.json (by month) and data/missa/{pt,en,rank}.json, built by tools/build_do.py. They load when asked.
const DOX = {};
function doLoad(path) { if (!DOX[path]) DOX[path] = fetch('data/' + path).then(r => r.ok ? r.json() : null).catch(() => null).then(x => { if (x == null) delete DOX[path]; return x; }); return DOX[path]; }
// the day's Mass in the 1962 Missal: the season's Mass, or the saint's when the saint ranks above the day
function do62(d, R, M) {
  const y = d.getUTCFullYear(), w = d.getUTCDay(), md = E.iso(d).slice(5), { key, sun, cls } = T62(d);
  const has = k => k && M[k] && (M[k][3] || M[k][6]);
  if (key === 'Quad6-5' || key === 'Quad6-6') return null;                             // Good Friday has no Mass, Holy Saturday only that of the night
  if (w === 0 && md >= '10-25' && md <= '10-31' && has('10-DU')) return { k: '10-DU', saint: true };   // Christ the King, last Sunday of October
  const oct = !key && (md >= '12-29' ? '12-25m2' : md >= '01-02' && md <= '01-05' ? '01-01' : md >= '01-07' && md < '01-14' ? '01-06' : null); // the octave of Christmas, and the days after 1 and 6 January
  const dy = fix62(d, R), sk = dy && has(dy[0]) ? dy[0] : null, scl = dy ? dy[1] : 9; // the feast of the 1962 calendar on this date
  const tk = [key, key && key + 'r', sun, sun && sun + 'r'].map(k => k && 'Tempora/' + k).find(has);
  // the same class on both sides: a feast comes before the weekday, but not before a weekday of Lent (III class) nor a Sunday, save a feast of the Lord or the Immaculate Conception
  // two days of the first class: the season keeps its own, and the feast has gone elsewhere (fix62), but for the Immaculate Conception and the Vigil of Christmas on a Sunday of Advent (table of precedence, 1960)
  const LORD = ['02-02', '07-01', '08-06', '09-14', '11-09', '12-08', '12-24'];
  if (sk && (!tk || scl < cls || scl === cls && (w === 0 ? LORD.includes(md) : !(cls === 3 && /^Quad(\d|p3)/.test(key || ''))))) return { k: sk, saint: true };
  return tk ? { k: tk, saint: false } : sk ? { k: sk, saint: true } : has(oct) ? { k: oct, saint: true } : null;
}
// the day of the season in the 1962 Missal: the key of its Mass, that of its Sunday, its class
function T62(d) {
  const y = d.getUTCFullYear(), w = d.getUTCDay(), md = E.iso(d).slice(5), df = (a, b) => E.diff(a, b), pad = n => String(n).padStart(2, '0');
  const adv1 = Y => { const x = E.mk(Y, 12, 25); return E.add(x, -(x.getUTCDay() || 7) - 21); };
  const Ez = E.easter(y), A1 = adv1(y), sept = E.add(Ez, -63), q1 = E.add(Ez, -42), trin = E.add(Ez, 56), j6 = E.mk(y, 1, 6), hf = E.add(j6, 7 - j6.getUTCDay());
  let key = null, sun = null, cls = 4;
  if (d >= A1 && md < '12-25') { const N = Math.floor(df(d, A1) / 7) + 1; key = `Adv${N}-${w}`; sun = `Adv${N}-0`; cls = w === 0 ? 1 : md >= '12-17' || N === 3 && [3, 5, 6].includes(w) ? 2 : 3; }
  else if (md >= '12-25' || d < hf) { if (w === 0) { key = md >= '12-26' ? 'Nat1-0' : md >= '01-02' && md <= '01-05' ? 'Nat2-0' : null; cls = 2; } }
  else if (d < sept) { const N = Math.floor(df(d, hf) / 7) + 1; key = `Epi${N}-${w}`; sun = `Epi${N}-0`; cls = w === 0 ? 2 : 4; }
  else if (d < q1) { const N = Math.floor(df(d, sept) / 7) + 1; key = `Quadp${N}-${w}`; sun = `Quadp${N}-0`; cls = w === 0 ? 2 : key === 'Quadp3-3' ? 1 : N === 3 && w > 3 ? 3 : 4; }
  else if (d < Ez) { const N = Math.floor(df(d, q1) / 7) + 1; key = `Quad${N}-${w}`; sun = `Quad${N}-0`; cls = w === 0 || N === 6 ? 1 : N === 1 && [3, 5, 6].includes(w) ? 2 : 3; }
  else if (d < trin) { const N = Math.floor(df(d, Ez) / 7); key = `Pasc${N}-${w}`; sun = `Pasc${N}-0`; cls = N === 0 || N === 7 || w === 0 && N === 1 || key === 'Pasc5-4' || key === 'Pasc6-6' ? 1 : w === 0 || key === 'Pasc5-3' ? 2 : 4; if (N === 5 && w > 4) sun = 'Pasc5-4'; }
  else {
    const S = Math.floor(df(A1, trin) / 7), N = Math.floor(df(d, trin) / 7) + 1;
    const wk = N <= 23 || N === S ? `Pent${pad(N === S ? 24 : N)}` : `Epi${6 - (S - 1 - N)}`;
    key = `${wk}-${w}`; sun = `${wk}-0`; cls = w === 0 ? 2 : key === 'Pent01-4' || key === 'Pent02-5' ? 1 : 4;
    const s1 = E.mk(y, 9, 1), s3 = E.add(s1, (7 - s1.getUTCDay()) % 7 + 14), ew = df(d, s3);
    if (ew === 3 || ew === 5 || ew === 6) { key = '093-' + ew; cls = 2; }
  }
  if (key === 'Epi1-' + w && w) sun = 'Epi1-0a'; if (key === 'Pent01-' + w && w) sun = 'Pent01-0a';
  return { key, sun, cls };
}
// the feast of the 1962 calendar on a date, [key, class]: in leap years Saint Matthias on 25 February and Saint Gabriel on the 28th; a feast of the first class that a greater day impedes goes
// to the next day that is not of the first or second class, and the Annunciation, when it must go after Easter, to the Monday after Low Sunday; All Souls, on a Sunday, to the Monday (Rubrics of 1960)
const F62 = {};
function fix62(d, R) {
  const y = d.getUTCFullYear(), leap = E.mk(y, 2, 29).getUTCMonth() === 1, L = { '02-24': null, '02-25': '02-24', '02-27': null, '02-28': '02-27' }, own = md => R.day[leap && md in L ? L[md] : md] || null;
  if (!F62[y]) {
    const map = F62[y] = {}, md = x => E.iso(x).slice(5);
    for (const f of ['03-25', '03-19', '05-01', '06-24', '06-29', '07-01', '11-02']) {
      const x = E.mk(y, ...f.split('-').map(Number)), off = E.diff(x, E.easter(y)), e = own(f); if (!e) continue;
      if (f === '11-02' ? x.getUTCDay() !== 0 : T62(x).cls !== 1) continue;
      let z = f === '03-25' && off >= -7 && off <= 7 ? E.add(E.easter(y), 8) : E.add(x, 1);
      while (T62(z).cls <= 2 || map[md(z)] || (own(md(z)) || [0, 9])[1] <= 2) z = E.add(z, 1);
      map[f] = map[f] || 0; map[md(z)] = e;
    }
  }
  const m = F62[y][E.iso(d).slice(5)]; return m === 0 ? null : m || own(E.iso(d).slice(5));
}
const MOBKEY = d => { const y = d.getUTCFullYear(), Ez = E.easter(y), df = E.diff(d, Ez), md = E.iso(d).slice(5); const T = { '-63': 'Quadp1-0', '-46': 'Quadp3-3', '-14': 'Quad5-0', '-9': 'Quad5-5', '-7': 'Quad6-0', '-3': 'Quad6-4', '1': 'Pasc0-1', '7': 'Pasc1-0', '39': 'Pasc5-4', '48': 'Pasc6-6', '49': 'Pasc7-0', '56': 'Pent01-0', '60': 'Pent01-4', '68': 'Pent02-5' }; if (T[df]) return T[df];
  // 1962: the Holy Name on the Sunday from 2 to 5 January, or else on the 2nd; the Holy Family on the Sunday after the Epiphany (keys of the source: a week behind)
  const w = d.getUTCDay(), hn = [2, 3, 4, 5].find(n => E.mk(y, 1, n).getUTCDay() === 0) || 2; if (md === '01-0' + hn) return 'Nat1-0'; if (w === 0 && md >= '01-07' && md <= '01-13') return 'Nat2-0';
  if (md === '11-02') return 'Defuncti'; const x = E.mk(y, 12, 25), a1 = E.add(x, -(x.getUTCDay() || 7) - 21); return E.iso(a1) === E.iso(d) ? 'Adv1-0' : null; };
// the name of a Mass of the season, in Portuguese (the files give it in Latin)
const ORDP = ['', 'Primeiro', 'Segundo', 'Terceiro', 'Quarto', 'Quinto', 'Sexto', 'Sétimo', 'Oitavo', 'Nono', 'Décimo'];
const ordp = n => n <= 10 ? ORDP[n] : n < 20 ? 'Décimo ' + ORDP[n - 10].toLowerCase() : n === 20 ? 'Vigésimo' : 'Vigésimo ' + ORDP[n - 20].toLowerCase();
const WDP = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
function massNamePT(k) {
  const x = k.replace(/^Tempora\//, '').replace(/r$/, ''), m = x.match(/^([A-Za-z]+)(\d+)-(\d)$/), F = { 'Nat1-0': 'Domingo na Oitava do Natal', 'Pasc6-6': 'Vigília de Pentecostes', 'Nat2-0': 'Santíssimo Nome de Jesus', 'Epi1-0': 'Sagrada Família de Jesus, Maria e José', 'Quadp1-0': 'Domingo da Septuagésima', 'Quadp2-0': 'Domingo da Sexagésima', 'Quadp3-0': 'Domingo da Quinquagésima', 'Quadp3-3': 'Quarta-feira de Cinzas', 'Quadp3-4': 'Quinta-feira depois das Cinzas', 'Quadp3-5': 'Sexta-feira depois das Cinzas', 'Quadp3-6': 'Sábado depois das Cinzas', 'Epi1-0a': 'Domingo dentro da Oitava da Epifania', 'Pent01-0a': 'Primeiro Domingo depois de Pentecostes', 'Quad5-0': 'Primeiro Domingo da Paixão', 'Quad6-0': 'Domingo de Ramos', 'Quad6-4': 'Quinta-feira Santa', 'Quad6-5': 'Sexta-feira Santa', 'Quad6-6': 'Sábado Santo', 'Pasc0-0': 'Domingo de Páscoa', 'Pasc1-0': 'Domingo in Albis', 'Pasc5-4': 'Ascensão do Senhor', 'Pasc7-0': 'Domingo de Pentecostes', 'Pent01-0': 'Santíssima Trindade', 'Pent01-4': 'Corpus Christi', 'Pent02-5': 'Sagrado Coração de Jesus', 'Pent24-0': 'Vigésimo quarto e último Domingo depois de Pentecostes', '093-3': 'Quarta-feira das Têmporas de Setembro', '093-5': 'Sexta-feira das Têmporas de Setembro', '093-6': 'Sábado das Têmporas de Setembro' };
  if (F[x]) return F[x]; if (!m) return '';
  const [, s, n, w] = m, N = +n, W = +w, ember = W === 3 || W === 5 || W === 6;
  if (s === 'Adv') return W === 0 ? `${ordp(N)} Domingo do Advento` : `${WDP[W]} ${N === 3 && ember ? 'das Têmporas do Advento' : 'do Advento'}`;
  if (s === 'Epi') return `${ordp(N)} Domingo depois da Epifania`;
  if (s === 'Quad') return W === 0 ? `${ordp(N)} Domingo da Quaresma` : `${WDP[W]} ${N === 1 && ember ? 'das Têmporas da Quaresma' : N === 5 ? 'da Semana da Paixão' : N === 6 ? 'da Semana Santa' : `da ${ordp(N).toLowerCase().replace(/o$/, 'a')} semana da Quaresma`}`;
  if (s === 'Pasc') return N === 0 ? `${WDP[W]} da Oitava da Páscoa` : N === 7 ? `${WDP[W]} ${ember ? 'das Têmporas de Pentecostes' : 'da Oitava de Pentecostes'}` : W === 0 ? `${ordp(N)} Domingo depois da Páscoa` : `${WDP[W]} depois do ${ordp(N).toLowerCase()} Domingo da Páscoa`;
  if (s === 'Pent') return `${ordp(N)} Domingo depois de Pentecostes`;
  return '';
}
// the day's page of the Martyrology. In a leap year the sixth day before the Calends of March is announced twice: on the 24th with the commemoration only, on the 25th with Saint Matthias; and what follows is read a day later (rubric of 23 February)
const MART24 = { pt: 'A comemoração de muitíssimos santos Mártires e Confessores, e de santas Virgens.', en: 'The commemoration of very many holy Martyrs and Confessors, and of holy Virgins.', la: 'Commemorátio plurimórum sanctórum Mártyrum et Confessórum, atque sanctárum Vírginum.' };
function martDia(mo, d) {
  const k = E.iso(d).slice(5), n = d.getUTCDate(), leap = E.mk(d.getUTCFullYear(), 2, 29).getUTCMonth() === 1; if (!mo) return null;
  const sem = x => x && { t: x.t, e: x.e.filter(e => !/^\/:(24 ou 25|No ano bissexto)/.test(e.pt)) };
  if (k < '02-23' || k > '02-29') return mo[k];
  if (!leap || k === '02-23') return leap ? mo[k] : sem(mo[k]);
  if (k === '02-24') return { t: mo[k].t, e: [MART24] };
  const x = sem(mo['02-' + (n - 1)]); return { t: { pt: x.t.pt, la: x.t.la }, e: x.e, bis: 1 };
}
async function litData(d) {
  const P = isPT(), L = P ? 'pt' : 'en', [mo, mob, R, MP, ME] = await Promise.all([doLoad('martyr/' + E.iso(d).slice(5, 7) + '.json'), doLoad('martyr/mobile.json'), doLoad('missa/rank.json'), doLoad('missa/' + L + '.json'), P ? doLoad('missa/en.json') : null]);
  // a Mass not yet translated is given in English, and says so
  const M = P && ME ? Object.assign({}, ME, MP) : MP;
  const day = martDia(mo, d), mk = MOBKEY(d), mass = R && M ? do62(d, R, M) : null;
  if (mass) {
    mass.v = M[mass.k]; mass.r = ((P && ME && ME[mass.k]) || mass.v || []); mass.en = P && MP && !MP[mass.k];
    mass.name = mass.k.startsWith('Tempora/') ? (P ? massNamePT(mass.k) || mass.v[0] : mass.v[0]) : (mass.v[0] || (ME && ME[mass.k] && ME[mass.k][0]) || NM(withOpt(false, () => E.celebration(d))));
    mass.sunday = mass.k.startsWith('Tempora/') && /-0r?$/.test(mass.k) && d.getUTCDay() !== 0;
  }
  const NL = await doLoad('no/lect.json'); let no = null; try { no = NL ? noReadings(d, NL) : null; } catch (e) { no = null; }
  return { day, mobile: mk && mob && mob[mk] ? (mob[mk][L] || mob[mk].la) : '', mass, no, NL };
}
// ---------- the readings of the present Roman Lectionary (the Ordinariate's Mass follows it) ----------
// Data: data/no/lect.json, built by tools/no_lectionary.py (references only; the text comes from the app's Bibles).
// noYear(Y) lays out the civil year Y as the Roman calendar of 1969 does (after jayarathina/Roman-Calendar): a code for each day of the
// season ('AW02-6Sat', 'OW05-0Sun', 'CW03-Epiphany'), then the solemnities, feasts and memorials of the General Calendar by rank.
// Brazil: Epiphany and Ascension on Sunday, Corpus Christi on Thursday; Sts Peter and Paul, the Assumption and All Saints on the following Sunday;
// Our Lady Aparecida (12 October). Elsewhere: Epiphany, Ascension and Corpus Christi on Sunday.
const NOR = [['EW01-0Sun', 1], ['LW06-[456]', 1.1], ['Nativity of the Lord', 2], ['CW03-Epiphany', 2], ['EW07-Ascension', 2], ['EW08-Pentecost', 2],
  ['AW\\d\\d-0Sun', 2.1], ['LW\\d\\d-0Sun', 2.1], ['EW\\d\\d-0Sun', 2.1], ['LW00-3Wed', 2.2], ['LW06', 2.3], ['EW01', 2.4], ['Solemnity', 3.1],
  ['OW00-(Trinity|CorpusChristi|SacredHeart)', 3.1], ['OW34-0Sun', 3.1], ['All Souls', 3.2], ['Feast-Lord', 5], ['CW04-Baptism', 5], ['CW01-HolyFamily', 5],
  ['OW\\d\\d-0Sun', 6], ['CW\\d\\d-0Sun', 6], ['Feast', 7], ['AW05', 9.1], ['CW01', 9.2], ['LW', 9.3], ['Mem-Mary', 10.1], ['Mem', 10.2], ['OpMem', 12],
  ['AW', 13.1], ['CW', 13.2], ['EW', 13.3], ['OW', 13.4]].map(([p, r]) => [new RegExp('^' + p), r]);
const noRank = c => (NOR.find(([re]) => re.test(c)) || [0, 13.4])[1];
const DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const NOY = {};
function noYear(Y, NL) {
  const key = Y + OPT_REGION() + E.OPT.ascension; if (NOY[key]) return NOY[key];
  const BR = OPT_REGION() === 'BR', M = {}, D = (m, d) => E.mk(Y, m, d), I = E.iso, A = E.add, wd = x => x.getUTCDay();
  const next = (x, w) => A(x, ((w - wd(x) + 7) % 7) || 7);       // the next weekday w after x
  const set = (x, code, type) => { M[I(x)] = { code, rank: noRank(type || code), type: type || '', mem: [] }; };
  const fill = (a, b, pre, wk) => { for (let x = a; x < b; x = A(x, 1)) { if (wd(x) === 0) wk++; set(x, `${pre}${String(wk).padStart(2, '0')}-${wd(x)}${DAY3[wd(x)]}`); } };
  const advent = A(D(11, 26), (7 - wd(D(11, 26))) % 7 || 7), xmas = D(12, 25), Ez = E.easter(Y), ash = A(Ez, -46), ot2 = A(Ez, 50);
  const epi = A(D(1, 1), 7 - wd(D(1, 1)) || 7), bap = E.iso(epi).slice(8) > '06' ? A(epi, 1) : A(epi, 7), ot1 = A(bap, 1);
  // the seasons
  for (let x = D(1, 1); x < epi; x = A(x, 1)) set(x, wd(x) === 0 ? 'CW02-0Sun' : `CW02-Jan${x.getUTCDate()}`);
  set(epi, 'CW03-Epiphany'); for (let x = A(epi, 1), n = 1; x < bap; x = A(x, 1)) set(x, 'CW03-Day' + n++); set(bap, 'CW04-Baptism');
  fill(ot1, ash, 'OW', 1); fill(ash, Ez, 'LW', 0); fill(Ez, ot2, 'EW', 0);
  set(A(Ez, E.OPT.ascension === 'thursday' ? 39 : 42), 'EW07-Ascension'); set(A(Ez, 49), 'EW08-Pentecost');
  const s1 = A(ot2, 6), sl = A(advent, -7); fill(ot2, advent, 'OW', 33 - E.diff(sl, s1) / 7);
  const trin = s1, corpus = BR ? A(trin, 4) : A(trin, 7), sh = A(trin, 12);
  set(trin, 'OW00-Trinity'); set(corpus, 'OW00-CorpusChristi'); set(sh, 'OW00-SacredHeart');
  fill(advent, xmas, 'AW', 0); for (let x = D(12, 17); x < xmas; x = A(x, 1)) if (wd(x)) set(x, `AW05-Dec${x.getUTCDate()}`);
  for (let x = xmas; x <= D(12, 31); x = A(x, 1)) set(x, `CW01-Dec${x.getUTCDate()}`);
  set(wd(xmas) === 0 ? D(12, 30) : next(xmas, 0), 'CW01-HolyFamily');
  // the General Calendar: solemnities (moved when impeded), feasts (left out when impeded), memorials
  const cal = NL.cal.filter(c => !c[5] || (c[5] === '!BR' ? !BR : c[5] === OPT_REGION())).map(c => c.slice());
  // the memorials proper to Brazil, as the calendar of the Office has them (sanctorale.json)
  if (BR) E.D.sanct.forEach(s => { if (/^(Optional )?Memorial$/.test(s.rank) && (s.regions || []).includes('BR') && s.added) { const [m, d] = s.date.split('-').map(Number); if (!cal.some(c => c[0] === m && c[1] === d && c[5])) cal.push([m, d, s.rank === 'Memorial' ? 'Mem' : 'OpMem', s.title, '', 'BR']); } });
  if (OPT_REGION() !== 'IN') cal.forEach(c => { if (c[3] === 'Our Lady of Guadalupe') c[2] = 'Feast'; });
  const moveBR = { 'Saints Peter and Paul, Apostles': [6, 28], 'Assumption of the Blessed Virgin Mary': [8, 15], 'All Saints': [11, 1] };
  const at = (m, d) => M[I(D(m, d))];
  for (const [m, d, type, name] of cal) {
    if (!/^Solemnity/.test(type)) continue;
    let x = D(m, d);
    if (BR && moveBR[name]) { const [mm, dd] = moveBR[name]; x = A(D(mm, dd), (7 - wd(D(mm, dd))) % 7); if (name === 'All Saints' && I(x) === I(D(11, 2))) x = D(11, 1); }
    const r = noRank(name === 'All Souls' ? 'All Souls' : type), cur = M[I(x)];
    // in Brazil, by leave of the Holy See (Roman Missal of the CNBB), the Immaculate Conception is kept on the Sunday of Advent it falls on
    if (r < cur.rank || BR && m === 12 && d === 8 && /Immaculate Conception/.test(name)) { M[I(x)] = { code: name, rank: r, type: name === 'All Souls' ? 'All Souls' : 'Solemnity', mem: [] }; continue; }
    if (d === 19 && /^LW06/.test(cur.code)) x = A(next(x, 6), -7);            // St Joseph in Holy Week: the Saturday before
    else if (d === 25 && /^LW06-0Sun/.test(cur.code)) x = A(x, -1);
    else if (d === 25 && /^(LW06|EW01)/.test(cur.code)) x = A(Ez, 8);          // the Annunciation after the Octave of Easter
    else do x = A(x, 1); while (r > M[I(x)].rank);
    M[I(x)] = { code: name, rank: r, type: 'Solemnity', mem: [] };
  }
  for (const [m, d, type, name] of cal) if (/^Feast/.test(type)) { const x = I(D(m, d)), r = noRank(type); if (r < M[x].rank) M[x] = { code: name, rank: r, type, mem: [] }; }
  for (const [m, d, type, name] of cal) if (/^(Op)?Mem/.test(type)) { const c = at(m, d); if (c.rank <= 9) continue; c.mem.push({ name, type: /^(LW|AW05)/.test(c.code) ? 'Commemoration' : type }); }
  // the memorials of Mary, Mother of the Church (Monday after Pentecost) and of the Immaculate Heart (Saturday after the Sacred Heart)
  if (M[I(ot2)].rank > 9) M[I(ot2)].mem.unshift({ name: 'OW00-MaryMotherofChurch', type: 'Mem', required: true });
  if (M[I(A(sh, 1))].rank > 9) M[I(A(sh, 1))].mem.unshift({ name: 'OW00-ImmaculateHeart', type: 'Mem-Mary' });
  return (NOY[key] = M);
}
const OPT_REGION = () => E.OPT.region || 'US';
const noCal = (NL, n) => { const L = NL.cal.filter(c => c[3] === n); return L.find(c => c[5] === OPT_REGION() || c[5] === '!BR' && OPT_REGION() !== 'BR') || L[0]; };
function noReadings(d, NL) {
  const Y = d.getUTCFullYear(), day = noYear(Y, NL)[E.iso(d)]; if (!day) return null;
  const code = day.code, R = NL.r, sun = 'ABC'[(Y - 1) % 3], adv = 'ABC'[Y % 3], ow = Y % 2 ? '1' : '2';
  const a1 = E.add(E.mk(Y, 11, 26), (7 - E.mk(Y, 11, 26).getUTCDay()) % 7 || 7), cyc = d >= a1 ? adv : sun; // from Advent, the next year's cycle
  // All Souls: one set every year, chosen among those of the Lectionary: in Brazil the first Mass, elsewhere what the bishops of the United States give
  const almas = code === 'All Souls', keys = almas ? [OPT_REGION() === 'BR' ? 'All Souls BR' : code] : [code, code + ' ' + cyc, /^OW\d\d-[1-6]/.test(code) ? code + ' ' + ow : null].filter(Boolean);
  let r = {}; keys.forEach(k => (R[k] || []).forEach(([t, ref]) => { r[t] = ref; }));
  let masses = null;
  if (code === 'Nativity of the Lord') masses = [1, 2, 3, 4].map(n => { const o = {}; (R['Nativity of the Lord ' + n] || []).forEach(([t, ref]) => { o[t] = ref; }); return o; });
  if (day.type === 'Feast-Lord' && d.getUTCDay() !== 0 && r['1'] && r['3']) { r['1.1'] = r['1']; r['1.2'] = r['3']; delete r['1']; delete r['3']; }
  // a memorial whose proper readings are prescribed (marked in the source), or Mary Mother of the Church, takes the place of the weekday's
  const opt = [];
  for (const m of day.mem) {
    const L = (R[m.name] || []).concat(R[m.name + ' ' + sun] || []);
    const req = m.required ? L : m.type === 'OpMem' ? [] : L.filter(([t]) => /^\d\.\d\d[19]/.test(t));
    if (req.length) { const n = new Set(req.map(([t]) => Math.floor(+t))); for (const t of Object.keys(r)) if (n.has(Math.floor(+t))) delete r[t]; req.forEach(([t, ref]) => { r[t] = ref; }); m.used = true; }
    else if (L.length && m.type !== 'Commemoration') opt.push({ name: m.name, list: L });
  }
  return { day, code, r, masses, opt, cyc: almas ? '' : day.rank <= 6 || /-0Sun/.test(code) ? cyc : /^OW/.test(code) ? (ow === '1' ? 'I' : 'II') : '' };
}
const ORD_EN = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-first', 'Twenty-second', 'Twenty-third', 'Twenty-fourth', 'Twenty-fifth', 'Twenty-sixth', 'Twenty-seventh', 'Twenty-eighth', 'Twenty-ninth', 'Thirtieth', 'Thirty-first', 'Thirty-second', 'Thirty-third', 'Thirty-fourth'];
const WDE = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function noName(code, d, NL) {
  const P = isPT(), c = noCal(NL, code); if (c) return P ? c[4] : c[3];
  if (E.D.sanct.some(s => s.title === code)) return P ? E.ptTitle(code) : code;
  const F = { 'Nativity of the Lord': ['The Nativity of the Lord', 'Natal do Senhor'], 'CW01-HolyFamily': ['The Holy Family of Jesus, Mary and Joseph', 'Sagrada Família de Jesus, Maria e José'], 'CW02-0Sun': ['The Second Sunday after Christmas', '2º Domingo depois do Natal'],
    'CW03-Epiphany': ['The Epiphany of the Lord', 'Epifania do Senhor'], 'CW04-Baptism': ['The Baptism of the Lord', 'Batismo do Senhor'], 'LW00-3Wed': ['Ash Wednesday', 'Quarta-feira de Cinzas'],
    'LW06-0Sun': ['Palm Sunday of the Passion of the Lord', 'Domingo de Ramos da Paixão do Senhor'], 'LW06-4Thu': ['Thursday of the Lord’s Supper', 'Quinta-feira Santa, Missa da Ceia do Senhor'],
    'LW06-5Fri': ['Friday of the Passion of the Lord', 'Sexta-feira da Paixão do Senhor'], 'LW06-6Sat': ['The Easter Vigil', 'Vigília Pascal'], 'EW01-0Sun': ['Easter Sunday of the Resurrection of the Lord', 'Domingo da Páscoa da Ressurreição do Senhor'],
    'EW02-0Sun': ['The Second Sunday of Easter (Divine Mercy)', '2º Domingo da Páscoa (da Divina Misericórdia)'], 'EW07-Ascension': ['The Ascension of the Lord', 'Ascensão do Senhor'], 'EW08-Pentecost': ['Pentecost Sunday', 'Domingo de Pentecostes'],
    'OW00-Trinity': ['The Most Holy Trinity', 'Santíssima Trindade'], 'OW00-CorpusChristi': ['The Most Holy Body and Blood of Christ', 'Santíssimo Corpo e Sangue de Cristo'], 'OW00-SacredHeart': ['The Most Sacred Heart of Jesus', 'Sagrado Coração de Jesus'],
    'OW34-0Sun': ['Our Lord Jesus Christ, King of the Universe', 'Nosso Senhor Jesus Cristo, Rei do Universo'], 'OW00-MaryMotherofChurch': ['The Blessed Virgin Mary, Mother of the Church', 'Bem-aventurada Virgem Maria, Mãe da Igreja'],
    'OW00-ImmaculateHeart': ['The Immaculate Heart of the Blessed Virgin Mary', 'Imaculado Coração da Virgem Maria'] };
  if (F[code]) return F[code][P ? 1 : 0];
  const m = code.match(/^([A-Z]W)(\d\d)-(\d)/), mo = d.getUTCMonth(), dd = d.getUTCDate();
  if (/^(AW05|CW01|CW02)-[A-Z][a-z]{2}\d/.test(code) || /^CW03-Day/.test(code)) return P ? `${dd} de ${['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][mo]}${/^CW01/.test(code) ? ', na Oitava do Natal' : /^CW03/.test(code) ? ', depois da Epifania' : ''}` : `${dd} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mo]}${/^CW01/.test(code) ? ', within the Octave of Christmas' : /^CW03/.test(code) ? ', after the Epiphany' : ''}`;
  if (!m) return code;
  const [, s, wk, w] = m, n = +wk, W = +w, S = { AW: ['of Advent', 'do Advento'], LW: ['of Lent', 'da Quaresma'], EW: ['of Easter', 'da Páscoa'], OW: ['in Ordinary Time', 'do Tempo Comum'] }[s];
  if (s === 'LW' && n === 0) return P ? `${WDP[W]} depois das Cinzas` : `${WDE[W]} after Ash Wednesday`;
  if (s === 'LW' && n === 6) return P ? `${WDP[W]} da Semana Santa` : `${WDE[W]} of Holy Week`;
  if (s === 'EW' && n === 1) return P ? `${WDP[W]} da Oitava da Páscoa` : `${WDE[W]} within the Octave of Easter`;
  if (W === 0) return P ? `${n}º Domingo ${S[1]}` : `The ${ORD_EN[n]} Sunday ${S[0]}`;
  return P ? `${WDP[W]} da ${n}ª Semana ${S[1]}` : `${WDE[W]} of the ${ORD_EN[n]} Week ${S[0]}`;
}
// the readings of the present Lectionary, as a page body: every alternative is offered as a choice ("Ou:"), a shorter form as "Ou, forma breve:"
const NOHEAD = { 1: ['First Reading', 'Primeira Leitura'], 2: ['Responsorial Psalm', 'Salmo Responsorial'], 3: ['Second Reading', 'Segunda Leitura'], 4: ['Sequence', 'Sequência'], 6: ['Gospel', 'Evangelho'] };
function noRefLabel(ref) { // Portuguese as the Lectionary prints it: "Is 61,1-2a.10-11", "Sl 22(21),8-9.17-18"
  if (!isPT()) return ref;
  const r = /^Ps /.test(ref) ? 'Sl ' + ref.slice(3).replace(/(^|;\s*)(\d+)(?=:)/g, (m, a, n) => a + window.DWOffice.psPT(n)).replace(/:/g, ',') : window.DWOffice.refPT(ref);
  return r.replace(/(\d[a-z]*), (?=\d)/g, '$1.');
}
function noPiece(ref, NL) {
  if (/^SEQ:/.test(ref)) { const s = NL.seq[ref.slice(4)] || []; return `<h3 class="sub">${esc(LX(s[0] || '', s[1] || ''))}</h3><p class="rub">${LX('The Sequence is sung before the Alleluia.', 'A Sequência canta-se antes do Aleluia.')}</p>`; }
  const ps = /^Ps /.test(ref), clean = ref.replace(/(\d)[a-z]+(-[a-z]+)?\b/g, '$1');
  return `<h3 class="sub">${esc(noRefLabel(ref))}</h3>` + (ps ? `<div class="bib" data-k="ps" data-r="${esc(clean.slice(3))}"></div>` : `<div class="bib" data-k="les" data-c="no" data-r="${esc(clean)}"></div>`);
}
function noGroup(r, n, NL, head) {
  const ks = Object.keys(r).filter(t => Math.floor(+t) === n).sort((a, b) => +a - +b); if (!ks.length) return '';
  const OR = `<p class="rub">${LX('Or:', 'Ou:')}</p>`, SH = `<p class="rub">${LX('Or, the shorter form:', 'Ou, forma breve:')}</p>`;
  let o = `<h2 class="sec">${esc(head || LX(...NOHEAD[n]))}</h2>`;
  ks.forEach((t, i) => { if (i) o += /^\d\.\d[1-9]$/.test(t) && ks.includes(t.slice(0, 3)) ? SH : OR; o += noPiece(r[t], NL); });
  return o;
}
function noBody(x, NL) {
  const P = isPT(); let b = '';
  if (x.masses) {
    const T = [['The Vigil Mass', 'Missa da Vigília'], ['The Mass during the Night', 'Missa da Noite'], ['The Mass at Dawn', 'Missa da Aurora'], ['The Mass during the Day', 'Missa do Dia']];
    x.masses.forEach((r, i) => { b += `<h2 class="sec">${LX(...T[i])}</h2>` + [1, 2, 3, 6].map(n => noGroup(r, n, NL, '').replace('<h2 class="sec">', '<h4 class="noh">').replace('</h2>', '</h4>')).join(''); });
  } else if (x.code === 'LW06-6Sat') {
    const r = x.r, pick = p => Object.fromEntries(Object.entries(r).filter(([t]) => t.startsWith(p)));
    for (let i = 1; i <= 7; i++) {
      const R1 = Object.fromEntries(Object.entries(r).filter(([t]) => t === '1.' + i || t === '1.' + i + '1').map(([t, v]) => [t === '1.' + i ? '1' : '1.1', v]));
      const R2 = Object.fromEntries(Object.entries(r).filter(([t]) => t.startsWith('2.' + i)).map(([t, v], j) => [j ? '2.' + j : '2', v]));
      b += noGroup(R1, 1, NL, LX(`Reading ${i}`, `${i}ª Leitura`)).replace(/<p class="rub">(Or:|Ou:)<\/p>/, `<p class="rub">${LX('Or, the shorter form:', 'Ou, forma breve:')}</p>`) + noGroup(R2, 2, NL);
    }
    b += noGroup({ 3: r['1.8'] }, 3, NL, LX('Epistle', 'Epístola')) + noGroup({ 2: r['2.8'] }, 2, NL) + noGroup(pick('6'), 6, NL);
  } else b = [1, 2, 3, 4, 6].map(n => noGroup(x.r, n, NL)).join('');
  if (x.opt.length) b += x.opt.map(m => `<p class="rub">${esc(LX(`On the memorial of ${noName(m.name, state.date, NL)} its own readings may be used: `, `Na memória de ${noName(m.name, state.date, NL)} podem usar-se as leituras próprias: `) + m.list.filter(([t]) => !/^[25]/.test(t)).map(([, r]) => noRefLabel(r)).join('; '))}.</p>`).join('');
  return b;
}
function noSource() {
  const P = isPT();
  return `<p class="note">${P ? 'Lecionário Romano atual (Ordo Lectionum Missae, 1981), que a Missa do Ordinariato segue; referências segundo a base de domínio público de J. Madharasan, texto das Bíblias deste aplicativo (Figueiredo; Coverdale e Douay-Rheims no inglês). A numeração dos versículos pode diferir ligeiramente da do Lecionário impresso.' : 'The present Roman Lectionary (Ordo Lectionum Missae, 1981), which the Ordinariate’s Mass follows; references after the public-domain tables of J. Madharasan, text from this app’s Bibles (Coverdale and Douay-Rheims; Figueiredo in Portuguese). The verse numbers may differ slightly from the printed Lectionary.'}</p>`;
}

const MTX = (e, L) => { const cut = x => (x || '').replace(/^@[^\n]*(\n|$)/gm, '').trim(); return cut(e[L]) || cut(e.la); };   // "@…" is a pointer of the source, not a text
// a reference of the 1962 Missal as the source prints it ('Mt. 11:2-10'), in the reader's language
const refDO = r => { const x = String(r || '').replace(/\b([A-Z][a-z]+)\.(?= \d)/g, '$1'); return isPT() ? window.DWOffice.refPT(x) : x; };
// two cards on the day page, filled when the data has come
function litCardsHTML(after) { return `<div class="devs litcards" id="litcards">${after ? devSet([after], 0) : ''}</div>`; }
function litCards(d) {
  litData(d).then(x => {
    const box = $('#litcards'); if (!box || state.view !== 'home' || E.iso(state.date) !== E.iso(d)) return;
    const L = isPT() ? 'pt' : 'en', di = E.iso(d), o = [];
    const mart = []; if (x.day) { const first = MTX(x.day.e[0] || {}, L).replace(/<[^>]+>/g, ''); mart.push(devRow(`#/mart/${di}`, 'mart', LX('The Roman Martyrology', 'Martirológio Romano'), esc(first.length > 92 ? first.slice(0, 90).replace(/\s+\S*$/, '') + '…' : first))); }
    const v = x.mass && x.mass.v, nr = x.no, g = r => r && ['1', '6'].map(n => r[n] || r[n + '.1'] || r[Object.keys(r).find(k => k.startsWith(n + '.'))])[0] && ['1', '6'].map(n => r[n] || r[n + '.1'] || r[Object.keys(r).sort().find(k => k.startsWith(n + '.'))]).filter(Boolean).map(noRefLabel).join(' · ');
    // Christmas has four Masses: the card names the Mass during the Day
    const nrr = nr && (nr.masses ? nr.masses[nr.masses.length - 1] : nr.r);
    const lines = [nrr && g(nrr) ? `${LX('Current', 'Atual')}: ${g(nrr)}` : '', v && (v[2] || v[5]) ? `1962: ${[v[2], v[5]].filter(Boolean).map(refDO).join(' · ')}` : ''].filter(Boolean);
    if (lines.length) o.push(devRow(`#/missa/${di}/no`, 'missa', LX('Mass readings', 'Leituras da Missa'), lines.map(esc).join('<br>')));
    const med = box.querySelector('[data-gt^="#/med/"]');
    box.innerHTML = devSet(o.concat(mart, med ? [med.outerHTML] : []), o.length); box.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { location.hash = b.dataset.gt; });
  });
}
const V2 = (v, r) => `<p><span class="r">V. </span>${v}<br><span class="r">R. </span><b>${r}</b></p>`;
function pretiosa() {
  const P = isPT();
  return `<div class="iog" data-k="pretiosa" data-def="0" data-l="${P ? 'Ofício do Capítulo (Pretiosa), como na Prima' : 'The Office of Chapter (Pretiosa), as at Prime'}">` +
    (P ? `<p class="rub">Depois do Martirológio, diz-se:</p>${V2('Preciosa é aos olhos do Senhor', 'a morte dos seus Santos.')}<p>Santa Maria e todos os Santos intercedam por nós junto do Senhor, para que mereçamos ser por ele socorridos e salvos, ele que vive e reina pelos séculos dos séculos. <b>Amém.</b></p>${V2('Deus, vinde em nosso auxílio.', 'Senhor, apressai-vos em nos socorrer.')}<p class="rub">Diz-se três vezes; depois:</p><p>Glória ao Pai e ao Filho e ao Espírito Santo. <b>Como era no princípio, agora e sempre, e por todos os séculos dos séculos. Amém.</b></p><p>Senhor, tende piedade de nós. <b>Cristo, tende piedade de nós.</b> Senhor, tende piedade de nós.</p><p class="rub">Pai-Nosso, em silêncio.</p>${V2('Olhai para os vossos servos e para as vossas obras, Senhor, e dirigi os seus filhos.', 'E seja sobre nós a luz do Senhor nosso Deus; dirigi sobre nós as obras das nossas mãos, dirigi a obra das nossas mãos.')}<p>Glória ao Pai. <b>Como era.</b></p><p class="rub">Oremos.</p><p>Dignai-vos, Senhor Deus, Rei do céu e da terra, dirigir e santificar, reger e governar hoje os nossos corações e os nossos corpos, os nossos sentidos, palavras e obras, na vossa lei e nas obras dos vossos mandamentos; para que aqui e na eternidade, com o vosso auxílio, mereçamos ser salvos e livres, ó Salvador do mundo, que viveis e reinais pelos séculos dos séculos. <b>Amém.</b></p>${V2('Dignai-vos, Senhor, abençoar.', 'O Senhor todo-poderoso disponha na sua paz os nossos dias e as nossas obras. Amém.')}<h3 class="sub">Lição breve</h3><p class="ref c">2Ts 3,5</p><p>O Senhor dirija os vossos corações e os vossos corpos no amor de Deus e na paciência de Cristo. Mas vós, Senhor, tende piedade de nós. <b>Graças a Deus.</b></p>${V2('O nosso auxílio está no nome do Senhor.', 'Que fez o céu e a terra.')}${V2('Bendizei.', 'Deus.')}<p>O Senhor nos abençoe, nos defenda de todo o mal e nos conduza à vida eterna. <b>Amém.</b></p>`
       : `<p class="rub">After the Martyrology is said:</p>${V2('Precious in the sight of the Lord', 'is the death of his Saints.')}<p>May holy Mary and all the Saints intercede for us with the Lord, that we may deserve to be helped and saved by him, who liveth and reigneth world without end. <b>Amen.</b></p>${V2('O God, make speed to save us.', 'O Lord, make haste to help us.')}<p class="rub">This is said three times; then:</p><p>Glory be to the Father, and to the Son, and to the Holy Ghost. <b>As it was in the beginning, is now, and ever shall be, world without end. Amen.</b></p><p>Lord, have mercy. <b>Christ, have mercy.</b> Lord, have mercy.</p><p class="rub">Our Father, in silence.</p>${V2('Look upon thy servants and upon thy works, O Lord, and direct their children.', 'And let the beauty of the Lord our God be upon us: prosper thou the work of our hands upon us, O prosper thou our handiwork.')}<p>Glory be. <b>As it was.</b></p><p class="rub">Let us pray.</p><p>Vouchsafe, O Lord God, King of heaven and earth, this day to direct and sanctify, to rule and govern our hearts and bodies, our senses, words and works, in thy law and in the works of thy commandments; that here and for ever, by thy help, we may be saved and free, O Saviour of the world, who livest and reignest world without end. <b>Amen.</b></p>${V2('Vouchsafe, O Lord, to bless us.', 'May the Lord Almighty order our days and our deeds in his peace. Amen.')}<h3 class="sub">The Short Lesson</h3><p class="ref c">2 Thess 3:5</p><p>The Lord direct your hearts and bodies in the love of God and in the patience of Christ. But thou, O Lord, have mercy upon us. <b>Thanks be to God.</b></p>${V2('Our help is in the Name of the Lord.', 'Who hath made heaven and earth.')}${V2('Bless ye.', 'God.')}<p>May the Lord bless us, and defend us from all evil, and bring us to life everlasting. <b>Amen.</b></p>`) +
    `</div>`;
}
// the present Lectionary comes first: the Mass readings open in it from every link; the 1962 Missal is the second tab
const massSeg = () => segHTML('mass', [['no', LX('Present Lectionary', 'Lecionário atual')], ['62', LX('1962 Missal', 'Missal de 1962')]], UI.mass || 'no', 'id="massseg"');
// Directory 28 and 30: the readings of the Mass of the day put into the Office joined to the Mass, in the form chosen (UI.mass)
function massWord(g) {
  const el = g.querySelector('.massword'); if (!el || el.dataset.done) return; el.dataset.done = '1';
  const d0 = E.parse(el.dataset.d), first = state.view === 'office' && state.office === 'evening' && withOpt(false, () => E.plan(d0, 'evening')).firstEvensong, d = first ? E.add(d0, 1) : d0, P = isPT();
  litData(d).then(x => {
    let b = '';
    if ((UI.mass || 'no') === 'no' && x.no) {
      const N = x.no, cy = N.cyc ? (/^[ABC]$/.test(N.cyc) ? LX('Year ', 'Ano ') + N.cyc : LX('Weekday Year ', 'Ano ') + N.cyc) : '';
      b = `<p class="rub">${esc(LX('The present Lectionary: ', 'Lecionário atual: ') + noName(N.code, d, x.NL) + (cy ? ' · ' + cy : ''))}.</p>` + noBody(N, x.NL);
    } else if (x.mass && x.mass.v) {
      const v = x.mass.v, part = (h, ti, rf, tx) => tx ? `<h3 class="sub">${h}</h3>${ti ? `<p class="rub">${esc(ti)}</p>` : ''}${rf ? `<p class="ref c">${esc(refDO(rf))}</p>` : ''}${tx.split('\n').map(l => `<p>${esc(l)}</p>`).join('')}` : '';
      b = `<p class="rub">${esc(LX('The 1962 Missal: ', 'Missal de 1962: ') + x.mass.name)}.</p>` + part(P ? 'Epístola' : 'Epistle', v[1], v[2], v[3]) + part(P ? 'Evangelho' : 'Gospel', v[4], v[5], v[6]);
    } else b = `<p class="rub">${LX('No readings found for this day.', 'Não se acharam leituras para este dia.')}</p>`;
    el.innerHTML = massSeg() + b;
    enhance(el); choices(el, () => {}); thumbs(el);
    el.querySelectorAll('[data-k="mass"]').forEach(bt => bt.onclick = () => { UI.mass = bt.dataset.v; save(); delete el.dataset.done; massWord(g); });
  });
}
// the Gospel of the Mass shown, as it is written in the journal; the day is named when the note goes to another (a Mass still to come is noted today)
function gospelNote(x, d) {
  const no = (UI.mass || 'no') === 'no' && x.no, v = x.mass && x.mass.v, m = no && (no.masses ? no.masses[no.masses.length - 1] : no.r);
  const k = m && Object.keys(m).filter(y => Math.floor(+y) === 6).sort((a, b) => +a - +b)[0], ref = no ? (k ? noRefLabel(m[k]) : '') : v && v[5] ? refDO(v[5]) : '';
  return ref && LX('Gospel', 'Evangelho') + (d > today() ? ` (${fmtS(d)})` : '') + ': ' + ref;
}
// the page "Sobre" of a Mass, by its code (present Lectionary) or its key (1962): a saint or feast of the calendar by its date, or a day or season of the year
const MISSAPG = [[/^(CW01-Dec25|Nativity)/, 'natal-do-senhor'], [/HolyFamily|^Epi1-0$/, 'sagrada-familia'], [/Epiphany/, 'epifania-do-senhor'], [/Baptism/, 'batismo-do-senhor'], [/^Nat2-0/, 'santissimo-nome-de-jesus'], [/Trinity|^Pent01-0$/, 'santissima-trindade'], [/CorpusChristi|^Pent01-4/, 'corpus-christi'], [/SacredHeart|^Pent02-5/, 'sagrado-coracao-de-jesus'], [/ImmaculateHeart/, 'imaculado-coracao-de-maria'], [/^(OW34-0|10-DU)/, 'cristo-rei'], [/^11-02/, 'fieis-defuntos'],
  [/^(Adv3|Quad1|Pasc7|093)-[356]/, 'temporas'], [/^(AW|Adv)/, 'advento'], [/^(LW00-3|Quadp3-3)/, 'quarta-feira-de-cinzas'], [/^Quadp\d-0/, 'septuagesima'], [/^Quadp3-[456]/, 'quaresma'], [/^Quadp/, 'pre-quaresma'], [/^(LW06|Quad6)-0/, 'domingo-de-ramos'], [/^(LW06|Quad6)-4/, 'quinta-feira-santa'], [/^LW06-5/, 'sexta-feira-santa'], [/^LW06-6/, 'sabado-santo-e-vigilia-pascal'], [/^(LW06|Quad6)/, 'semana-santa'], [/^Quad5/, 'tempo-da-paixao'], [/^(LW|Quad)/, 'quaresma'],
  [/^(EW01|Pasc0)-0/, 'domingo-de-pascoa'], [/^(EW01|Pasc0)/, 'oitava-da-pascoa'], [/^(EW07-Asc|Pasc5-4)/, 'ascensao-do-senhor'], [/^(EW08-Pent|Pasc7-0)/, 'domingo-de-pentecostes'], [/^Pasc7/, 'pentecostes-oitava'], [/^(EW07|Pasc6|Pasc5-[56])/, 'tempo-da-ascensao'], [/^(EW|Pasc)/, 'tempo-pascal'], [/^(CW|Nat|12-(2[6-9]|3))/, 'tempo-do-natal'], [/^Epi/, 'tempo-da-epifania']];
function massPg(code, NL) {
  if (!SOB) return null;
  const x = code.replace(/^(Tempora|Sancti)\//, ''), c = NL && noCal(NL, x), md = c ? String(c[0]).padStart(2, '0') + '-' + String(c[1]).padStart(2, '0') : /^\d\d-\d\d/.test(x) ? x.slice(0, 5) : null, cal = c ? 'no' : 'v62';
  if (md) {
    const w = c ? NORM(c[3]).split(/\W+/).filter(y => y.length > 3) : [], n = y => { const m = NORM(y.n[1]); return w.filter(z => m.includes(z)).length; };
    const L = (SOB.days[md] || []).map(y => [y, y.c.find(z => z[0] === cal && (c || z[1] >= 1))]).filter(y => y[1] && sobHas(y[0].s)).sort((a, b) => c ? n(b[0]) - n(a[0]) : a[1][1] - b[1][1]);
    if (L.length) return L[0][0].s;
  }
  const h = MISSAPG.find(([re]) => re.test(x)); return h && sobHas(h[1]) ? h[1] : null;
}
// at the end of the Martyrology: the saints and feasts of the day, in every calendar in use, that have a page of their own
function martPages(d) {
  const L = ((SOB && SOB.days[E.md(d)]) || []).filter((x, i, A) => sobHas(x.s) && x.c.some(z => z[0] !== 'ord' || E.regionOK(z[3] || [])) && A.findIndex(y => y.s === x.s) === i); if (!L.length) return '';
  return `<h2 class="label">${LX('With a page of their own', 'Têm página própria')}</h2><div class="devs" id="martpg">${devSet(L.map(x => { const e = SOB.pages[x.s].e[isPT() ? 0 : 1]; return devRow('#/sobre/' + x.s, 'santo', esc(e ? SN(x).split(', ')[0] : SN(x)), esc(e || calRank(x.c.find(z => z[0] !== 'ord' || E.regionOK(z[3] || []))))); }), 0)}</div>`;
}
function litPage(kind) {
  const d = state.date, A = $('#app'), di = E.iso(d), P = isPT(), [bl, bf] = backFrom(fmtS(d), () => go(d));
  A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div><div class="loading">${P ? 'Carregando…' : 'Loading…'}</div>`;
  A.querySelector('[data-back]').onclick = bf;
  Promise.all([litData(d), sobreLoad(), kind === 'missa' ? festLoad() : null]).then(([x]) => {
    if (state.view !== kind || E.iso(state.date) !== di) return;
    const L = P ? 'pt' : 'en'; let o = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>`, body = '', foot = '';
    if (kind === 'mart') {
      if (!x.day) { A.innerHTML = o + `<p class="note c">${P ? 'Sem texto para este dia.' : 'No text for this day.'}</p>`; A.querySelector('[data-back]').onclick = bf; return; }
      o += `${PANO('vinho', 'martires')}<div class="of">${P ? 'Martirológio Romano' : 'The Roman Martyrology'}</div><div class="nm">${esc((L === 'en' && (x.day.bis || !MTX({ en: x.day.t.en }, 'en')) ? 'Upon the ' + d.getUTCDate() + (n => n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th')(d.getUTCDate()) + ' day of ' + MONTHS[d.getUTCMonth()] : MTX(x.day.t, L)) || fmt(d))}</div><div class="dt">${esc(fmt(d))}</div></div>`;
      body = (x.mobile ? `<p class="mmob">${esc(x.mobile)}</p>` : '') + x.day.e.filter(e => MTX(e, L).trim() !== '_').map(e => `<p class="mart">${esc(MTX(e, L)).replace(/\n_\n/g, '<br>').replace(/\/:(.+?):?:\//g, '<span class="r">($1)</span>')}${!P && e.n ? ' <span class="r" aria-hidden="true">*</span>' : ''}</p>`).join('') +
        `<p>${P ? 'E noutros lugares, muitos outros santos Mártires, Confessores e santas Virgens.' : 'And elsewhere many other holy Martyrs, Confessors, and holy Virgins.'}<br><span class="r">R. </span><b>${P ? 'Graças a Deus.' : 'Thanks be to God.'}</b></p>` + pretiosa() +
        `<p class="srcp">${P ? 'Martirológio Romano (1962), segundo o Divinum Officium. Tradicionalmente, lê-se na Prima da véspera.' : 'The Roman Martyrology (1962), after Divinum Officium. It is traditionally read at Prime on the eve.' + (x.day.e.some(e => e.n) ? ' The entries marked * were translated here from the Latin.' : '')}</p>`;
      foot = martPages(d);
    } else if ((UI.mass || 'no') === 'no' && x.no) {
      const N = x.no, cy = N.cyc ? (/^[ABC]$/.test(N.cyc) ? LX('Year ', 'Ano ') + N.cyc : LX('Weekday Year ', 'Ano ') + N.cyc) : '';
      o += `${PANO('verde', 'eucaristia')}<div class="of">${LX('Mass readings · present Lectionary', 'Leituras da Missa · Lecionário atual')}</div><div class="nm">${sobLink(massPg(N.code, x.NL), esc(noName(N.code, d, x.NL)))}</div><div class="dt">${esc(fmt(d))}${cy ? ' · ' + esc(cy) : ''}</div></div>` + massSeg();
      const mem = N.day.mem.filter(m => m.type !== 'Commemoration').map(m => sobLink(massPg(m.name, x.NL), esc(noName(m.name, d, x.NL))));
      if (mem.length) body += `<p class="rub">${LX('Memorial', 'Memória') + (mem.length > 1 ? 's' : '') + ': ' + mem.join('; ')}.</p>`;
      body += noBody(N, x.NL) + noSource();
    } else {
      const v = x.mass && x.mass.v;
      if (!v) { A.innerHTML = o + massSeg() + `<p class="note c">${P ? 'Sem leituras para este dia.' : 'No readings for this day.'}</p>`; A.querySelector('[data-back]').onclick = bf; return; }
      const nm = x.mass.name;
      o += `${PANO('verde', 'eucaristia')}<div class="of">${P ? 'Leituras da Missa · Missal de 1962' : 'Mass readings · 1962 Missal'}</div><div class="nm">${sobLink(massPg(x.mass.k), esc(nm))}</div><div class="dt">${esc(fmt(d))}</div></div>` + massSeg();
      if (x.mass.sunday) body += `<p class="rub">${P ? 'Dia de semana sem Missa própria: diz-se a Missa do domingo precedente.' : 'A weekday without a Mass of its own: the Mass of the preceding Sunday is said.'}</p>`;
      if (x.mass.en) body += `<p class="rub">${P ? 'Esta Missa ainda não tem tradução portuguesa na fonte: dá-se o texto inglês.' : ''}</p>`;
      const part = (h, ti, rf, tx, en) => tx ? `<h2 class="sec">${h}</h2>${ti ? `<h3 class="sub">${esc(ti)}</h3>` : ''}${rf ? `<p class="ref c" data-ref="${esc(en || rf)}">${esc(refDO(rf))}</p>` : ''}${tx.split('\n').map(l => `<p>${esc(l)}</p>`).join('')}` : '';
      body += part(P ? 'Epístola' : 'Epistle', v[1], v[2], v[3], x.mass.r[2]) + part(P ? 'Evangelho' : 'Gospel', v[4], v[5], v[6], x.mass.r[5]) +
        `<p class="srcp">${P ? 'Missal Romano de 1962, segundo o Divinum Officium. A Missa do Ordinariato segue o Lecionário atual; estas são as leituras da Missa tradicional do dia.' : 'The Roman Missal of 1962, after Divinum Officium. The Ordinariate Mass follows the present Lectionary; these are the readings of the traditional Mass of the day.'}</p>`;
    }
    const DV = kind === 'missa' && E.D.dev && E.D.dev.dev.eucaristia;
    o += `<div class="ohctl">${DV ? `<button class="btn sm" data-gt="#/dev/eucaristia/0">${LX('Before Mass', 'Antes da Missa')}</button>` : ''}<button class="btn sm" data-exp>${SV.share} ${t('Export')}</button></div><article class="office" id="officeText">${body}</article>` +
      doneBarHTML() + (kind === 'missa' && !(UI.mass === '62' && x.mass && divOf(d) && massPg(x.mass.k) === divOf(d)) ? `<div id="riqm">${riqLine(d)}</div>` : '') + foot;
    const near2 = [[-1, LX('Previous day', 'Dia anterior'), ''], [1, LX('Next day', 'Dia seguinte'), 'nx']].map(([k, l, cl]) => { const x2 = E.add(d, k); return `<button class="${cl}" data-gt="#/${kind}/${E.iso(x2)}${kind === 'missa' ? '/' + (UI.mass || 'no') : ''}"><small>${k < 0 ? '‹ ' : ''}${l}${k > 0 ? ' ›' : ''}</small><span>${esc(fmtS(x2))}</span></button>`; }).join('');
    // Directory 27-30: the same readings inside Mattins or Evensong said with the Mass
    if (kind !== 'mart' && !withOpt(false, () => E.celebration(d)).t.triduum) o += `<h2 class="label">${LX('With the Divine Office', 'Com o Ofício Divino')}</h2><div class="withm">${[['morning', LX('Join to Mattins', 'Unir às Matinas')], ['evening', LX('Join to Evensong', 'Unir às Vésperas')]].map(([k, l]) => `<button class="btn" data-withmass="${k}">${l} ${SV.arrow}</button>`).join('')}</div>`;
    o += `<div class="dnav">${near2}</div>`;
    A.innerHTML = o; favMount();
    state.notaMissa = kind === 'missa' ? gospelNote(x, d) : null;
    A.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { location.hash = b.dataset.gt; });
    A.querySelectorAll('[data-withmass]').forEach(b => b.onclick = () => { TMP['io:with-mass'] = true; TMP.withMass = di + b.dataset.withmass; location.hash = `#/${di}/${b.dataset.withmass}`; });
    enhance($('#officeText')); choices($('#officeText'), keepScroll(() => litPage(kind)));
    A.querySelector('[data-back]').onclick = bf; A.querySelector('[data-exp]').onclick = exportSheet;
    A.querySelectorAll('[data-k="mass"]').forEach(b => b.onclick = () => { UI.mass = b.dataset.v; save(); litPage(kind); }); thumbs(A);
    setupReading($('#officeText'), kind === 'mart' ? (P ? 'Martirológio' : 'Martyrology') : (P ? 'Leituras da Missa' : 'Mass readings'));
    doneBar(); wake(true);
  });
}

// ---------- views: the Calendar ----------
const cycleOf = d => { const y = E.litYear(d); return y.abc + ' | ' + y.wk; };   // Mass cycles from the First Sunday of Advent: Sundays A, B, C; weekdays I, II
// the name of the day's colour: a tap on it (or on anything marked data-colours) opens the sheet of the colours
const colBtn = (c, cls) => { const n = LX(...COLNM[colourOf(c)]).replace(/^./, x => x.toUpperCase()); return `<button class="sob ${cls || ''}" data-colours aria-label="${esc(LX('The colour of the day: ', 'A cor do dia: ') + n)}">${esc(n)}</button>`; };
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-colours]')) { e.preventDefault(); coloursSheet(); } });
// a day with prayer in the log: any Hour, prayer or reading marked; the passages read (ref) alone do not make one
const dayPrayed = x => !!x && Object.keys(x).some(k => k !== 'ref' && (k !== 'dev' || Object.keys(x.dev || {}).length));
// in the panel, the way from the day to what surrounds it: the novena under way, the feast in other traditions, a feast of theirs
const calRow = (href, small, b) => `<a class="cpl" href="${href}"><span><small>${esc(small)}</small><b>${esc(b)}</b></span>${SV.arrow}</a>`;
function calLinks(d) {
  const k = divOf(d), pa = REG.patronoDia(d);
  return festaLinhas(festaDe(d)).map(([h, a]) => calRow(h.startsWith('#/dev/rosario/') && CON.hrefDe('rosario', +h.slice(14)) || h, /^#.hymns/.test(h) ? LX('Hymn of the day', 'Hino do dia') : LX('To pray on this day', 'Para rezar neste dia'), a)).join('') + (pa ? calRow('#/sobre/' + pa.s, LX('Your patron of ', 'O seu patrono de ') + d.getUTCFullYear(), pa.nome) : '') + novenasOn(d).filter(n => !n.tomorrow).map(n => calRow('#/dev/novenas/' + n.i, (T => T ? LX(`Novena under way · days prayed: ${serState(T, E.iso(today())).said} of ${T.n}`, `Novena em curso · dias rezados: ${serState(T, E.iso(today())).said} de ${T.n}`) : LX(`Novena · day ${n.day} of ${n.len}`, `Novena · ${n.day}.º dia de ${n.len}`))(tookNow().find(T => T.k === 'novenas/' + n.i)), DX(n.p.t))).join('') +
    (k ? calRow(`#/sobre/${k}/r`, LX('In other traditions', 'Em outras tradições'), FX(FEST.f[k].n)) : '') + refsHTML(d);
}
function calPanel(sel) {
  const mems = optMems(sel);
  const c = withOpt(false, () => E.celebration(sel)), obs = obsDia(sel), com = c.commemorations.filter(x => !x.ember);
  return `<div class="h">${esc(fmt(sel))}</div>${REG.meuCartao(sel)}<div class="nm"><i class="k-${colourOf(c)}"></i><span>${sobLink(celKey(c, sel), esc(NM(c)))}</span></div><div class="sub">${[esc(rankLine(c)), esc(seasonOf(c) || ''), colBtn(c)].filter(Boolean).join(' · ')}</div>${c.cnbb && c.cnbb !== NM(c) ? `<div class="sub cnbbl">CNBB: ${esc(c.cnbb)}</div>` : ''}` +
    (com.length ? `<div class="sub com">${t('Commemoration: ')}${com.map(x => esc(CT(x))).join('; ')}</div>` : '') +
    (obs.length ? `<div class="obsl">${obs.map(x => obsRow(x, sel, 13)).join('')}</div>` : '') + `<div class="sub">${porque(sel)}</div>` + calLinks(sel) +
    `<div class="acts"><button class="btn sm" data-go="morning">${t('Mattins')}</button><button class="btn sm" data-go="evening">${t('Evensong')}</button><button class="btn sm" data-go="compline">${t('Compline')}</button><button class="btn solid sm open" data-open>${t('Open the day')} ${SV.arrow}</button></div>` +
    mems.map((mem, j) => `<div class="memrow"><div class="sub">${esc(t(mem.rank))}: <b>${esc(NM(mem))}</b></div><div class="acts"><button class="btn sm" data-gm="morning" data-gh="${memH(j)}">${t('Mattins')}</button><button class="btn sm" data-gm="evening" data-gh="${memH(j)}">${t('Evensong')}</button></div></div>`).join('');
}
// The liturgical colours of the Western traditions (and a word on the East), from the calendar's key
function coloursSheet() {
  const P = isPT(), sw = k => `<i class="lsw k-${k}"></i>`;   // first the colours the calendar uses, then those of other uses, told for reference and never given to a day
  const R = P ? [
    ['As cores deste calendário, no rito romano', [
      [sw('white'), 'Branco: festas do Senhor, de Nossa Senhora, dos anjos e dos santos que não foram mártires; os tempos do Natal e da Páscoa.'],
      [sw('gold'), 'Branco, ornado de ouro: os dias solenes, isto é, as solenidades com as suas oitavas, as festas do Senhor e os domingos da Páscoa. A Igreja pede para eles paramentos mais preciosos (Instrução Geral do Missal Romano, 346). O pano inteiro de ouro também pode tomar o lugar do branco, do vermelho e do verde, e o de prata, só o do branco.'],
      [sw('whitem'), 'Branco, ornado de azul: os dias de Nossa Senhora. O azul está só no ornato, e isso é livre em toda parte.'],
      [sw('red'), 'Vermelho: Pentecostes, a Paixão, os apóstolos e os mártires.'],
      [sw('green'), 'Verde: os domingos e dias comuns depois da Epifania e da Trindade.'],
      [sw('violet'), 'Roxo: Advento, Pré-Quaresma, Quaresma, Têmporas e vigílias de penitência.'],
      [sw('rose'), 'Rosa: Gaudete (3º domingo do Advento) e Laetare (4º da Quaresma).'],
      [sw('black'), 'Preto: Finados e os ofícios dos defuntos.']]],
    ['Azul puro', [[sw('blue'), 'Paramentos inteiramente azul-celeste são um privilégio da Espanha e das suas antigas terras, para a Imaculada Conceição (Sagrada Congregação dos Ritos, 12 de fevereiro de 1864). O Brasil, terra portuguesa, não estava entre elas. No uso russo do rito bizantino, o azul-claro é a cor das festas da Mãe de Deus.']]],
    ['Na tradição inglesa, patrimônio do Ordinariato', [
      [sw('linho'), 'Linho cru (Lenten array): da Quarta-feira de Cinzas até a véspera do Domingo da Paixão, em vez do roxo, panos de linho não alvejado; a Igreja da Inglaterra ainda o admite como alternativa ao roxo na Quaresma.'],
      ['', 'No uso de Sarum (Salisbury): vermelho em todos os domingos fora da Quaresma e do Tempo Pascal e em todo o Tempo da Paixão, inclusive a Quinta e a Sexta-feira Santa; amarelo nas festas dos confessores; branco para Nossa Senhora, nunca azul. O “azul de Sarum” no Advento é disputado: nas fontes inglesas, o azul aparece só como substituto do roxo.']]],
    ['No rito ambrosiano (Milão)', [
      [sw('morello'), 'Morello, um roxo escuro entre o ameixa e o castanho, onde o rito romano usa o roxo: o Advento de seis semanas, os domingos antes da Quaresma e os domingos da Quaresma. Preto nos dias de semana da Quaresma, como cor da penitência e do jejum. Vermelho do sábado antes de Ramos (in traditione Symboli) até o fim da Semana Autêntica, a Semana Santa, inclusive a Quinta e a Sexta-feira Santa; vermelho também nos domingos e férias depois de Pentecostes. O rosa nunca se usa.']]],
    ['Cinza: no rito de Lyon', [[sw('cinza'), 'Cinza (couleur cendrée) nos dias de semana da Quaresma, além das cinco cores romanas.']]],
    ['Amarelo: na Ordem dominicana', [[sw('amarelo'), 'Amarelo ou verde, à escolha, nas festas simples dos confessores, onde o rito romano usava o branco.']]],
    ['No Oriente', [['', 'O rito bizantino não tem um sistema universal de cores; o uso russo chega a nove (ouro, azul-claro para Nossa Senhora, roxo, vermelho, verde, preto, branco e outras). Os coptas usam só o branco, com o ouro e a prata como variações dele, e o preto na Semana Santa.']]]
  ] : [
    ['In the Roman Rite: the colours of this calendar', [
      [sw('white'), 'White: feasts of the Lord, of Our Lady, of the angels and of saints who were not martyrs; Christmastide and Eastertide.'],
      [sw('gold'), 'White, adorned with gold: the solemn days, that is, the solemnities with their octaves, the feasts of the Lord and the Sundays of Easter. The Church asks more precious vestments for them (General Instruction of the Roman Missal, 346). Cloth wholly of gold may also stand for white, red and green, and cloth of silver only for white.'],
      [sw('whitem'), 'White, adorned with blue: the days of Our Lady. The blue is only in the ornament, which is free everywhere.'],
      [sw('red'), 'Red: Pentecost, the Passion, apostles and martyrs.'],
      [sw('green'), 'Green: the Sundays and weekdays after the Epiphany and after Trinity.'],
      [sw('violet'), 'Violet: Advent, Pre-Lent, Lent, Ember Days and penitential vigils.'],
      [sw('rose'), 'Rose: Gaudete (the Third Sunday of Advent) and Laetare (the Fourth of Lent).'],
      [sw('black'), 'Black: All Souls and the Offices of the dead.']]],
    ['Pure blue', [[sw('blue'), 'Vestments wholly of cerulean blue are a privilege of Spain and its former lands, for the Immaculate Conception (Congregation of Rites, 12 February 1864). In the Russian use of the Byzantine Rite light blue is the colour of the feasts of the Mother of God.']]],
    ['In the English tradition, the Ordinariate’s patrimony', [
      [sw('linho'), 'Lenten array: from Ash Wednesday to the eve of Passion Sunday, in place of violet, hangings and vestments of unbleached linen; the Church of England still allows it as an alternative to violet in Lent.'],
      ['', 'In the Use of Sarum (Salisbury): red on every Sunday outside Lent and Eastertide and through Passiontide, Maundy Thursday and Good Friday included; yellow for confessors; white for Our Lady, never blue. “Sarum blue” in Advent is disputed: in the English sources blue appears only as a substitute for violet.']]],
    ['In the Ambrosian Rite (Milan)', [[sw('morello'), 'Morello, a dark violet between plum and brown, where the Roman Rite uses violet: the six weeks of Advent, the Sundays before Lent and the Sundays of Lent. Black on the weekdays of Lent, as the colour of penance and fasting. Red from the Saturday before Palm Sunday (in traditione Symboli) to the end of the Authentic Week, Holy Week, Maundy Thursday and Good Friday included; red also on the Sundays and weekdays after Pentecost. Rose is never used.']]],
    ['Grey: in the Rite of Lyon', [[sw('cinza'), 'Ash grey (couleur cendrée) on the weekdays of Lent, besides the five Roman colours.']]],
    ['Yellow: in the Dominican Order', [[sw('amarelo'), 'Yellow or green, at choice, on simple feasts of confessors, where the Roman use was white.']]],
    ['In the East', [['', 'The Byzantine Rite has no universal scheme; Russian use has up to nine colours (gold, light blue for Our Lady, purple, red, green, black, white and others). The Copts use white only, with gold and silver as its variations, and black in Holy Week.']]]
  ];
  openSheet(LX('The liturgical colours', 'As cores litúrgicas'), R.map(([h, L]) => `<div class="bslbl">${esc(h)}</div>${L.map(([i, tx]) => `<p class="colp">${i}${esc(tx)}</p>`).join('')}`).join('') +
    `<p class="note">${LX('Sources: Catholic Encyclopedia, “Liturgical Colours” (1908), citing the Decreta authentica 3145 and 3646, and “Sarum Rite” (1912); General Instruction of the Roman Missal, 346; W. H. St John Hope and E. G. C. F. Atchley, English Liturgical Colours (1918); P. Dearmer, The Parson’s Handbook (1899); N. de Grandi on the Ambrosian Lent and A. Thompson OP on the Dominican colours (New Liturgical Movement, 2010 and 2012).', 'Fontes: Catholic Encyclopedia, “Liturgical Colours” (1908), que cita os Decreta authentica 3145 e 3646, e “Sarum Rite” (1912); Instrução Geral do Missal Romano, 346; W. H. St John Hope e E. G. C. F. Atchley, English Liturgical Colours (1918); P. Dearmer, The Parson’s Handbook (1899); N. de Grandi sobre a Quaresma ambrosiana e A. Thompson OP sobre as cores dominicanas (New Liturgical Movement, 2010 e 2012).')}</p>` + (state.view === 'sobre' && state.sob === 'cores-liturgicas' ? '' : glMore({ s: 'cores-liturgicas' })), bindMore);
}
function calBind() {
  const A = $('#calday');
  A.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(state.date, b.dataset.go));
  A.querySelectorAll('[data-gm]').forEach(b => b.onclick = () => go(state.date, b.dataset.gm, b.dataset.gh || 'mem'));
  A.querySelector('[data-open]').onclick = () => go(state.date);
}
// the names with a page and the feasts of other traditions arrive after the first page
function calFill() { const p = $('#calday'); if (p) { p.innerHTML = calPanel(state.date); calBind(); calMarcas(); } }
// a small cross on the days on which other traditions part from the Latin day (divOf, refsOf): put in place without drawing the month again
const OTSVG = s => `<svg class="ot" width="${s}" height="${s}" viewBox="0 0 16 16" aria-label="${LX('Other traditions', 'Outras tradições')}"><title>${LX('Other traditions', 'Outras tradições')}</title><path d="M8 1.5v13M5.6 4h4.8M3.8 7h8.4M5.6 10.4l4.8 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
function calMarcas() {
  $$('#grid [data-day]').forEach(b => { if (!REG.eMeuDia(E.parse(b.dataset.day)) || b.querySelector('.pdr')) return; b.classList.add('padr-d'); (b.querySelector('.ic') || b).insertAdjacentHTML('beforeend', `<i class="pdr">${DWArt.icon('santo', 12)}<span class="sr">${LX('Your patron saint', 'O seu santo padroeiro')}</span></i>`); });
  if (!FEST || !SOB) return; let n = 0;
  $$('#grid [data-day]').forEach(b => { const d = E.parse(b.dataset.day), z = b.querySelector('.ic'); if (!z || !(divOf(d) || refsOf(d).some(r => !r.z))) return; if (!b.classList.contains('out')) n++; if (!z.querySelector('.ot')) z.insertAdjacentHTML('beforeend', OTSVG(11)); });
  const l = $('#otleg'); if (l) l.hidden = !n;
}
function calendar() {
  const ym = state.cal || E.iso(state.date).slice(0, 7);
  const [Y, M] = ym.split('-').map(Number);
  if (E.iso(state.date).slice(0, 7) !== ym) state.date = E.mk(Y, M, 1);
  const first = E.mk(Y, M, 1), start = E.add(first, -first.getUTCDay());
  const sel = state.date, td = E.iso(today());
  const pv = M === 1 ? `${Y - 1}-12` : `${Y}-${String(M - 1).padStart(2, '0')}`, nx = M === 12 ? `${Y + 1}-01` : `${Y}-${String(M + 1).padStart(2, '0')}`;
  const [mlit, mart] = STEMPO[seasonKey(withOpt(false, () => E.celebration(E.mk(Y, M, 15))))] || STEMPO['tempo-da-trindade'];
  const PL = UI.dots === false ? {} : logAll(); let dotted = false;
  let o = `<div class="calhd pano" data-lit="${mlit}"><div class="oart" aria-hidden="true">${DWArt.season(mart, mart === 'advento' ? { n: 4 } : {})}</div><h1><small>${LX('Yr', 'Ano')} ${cycleOf(sel)}</small>${MON[M - 1]} ${Y}</h1><div class="navb"><button class="btn sm" data-m="${pv}" aria-label="${LX('Previous month', 'Mês anterior')}">${SV.left}</button><button class="btn sm" data-tday ${td.slice(0, 7) === ym ? 'disabled' : ''}>${t('Today')}</button><button class="btn sm" data-m="${nx}" aria-label="${LX('Next month', 'Próximo mês')}">${SV.arrow}</button><button class="btn sm" data-ics title="${LX('Download the year as a calendar file', 'Baixar o ano como arquivo de calendário')}">${SV.dl} .ics</button></div></div>`;
  const LI = UI.calv === 'lista';
  o += segHTML('calv', [['grade', LX('Grid', 'Grade')], ['lista', LX('List', 'Lista')]], LI ? 'lista' : 'grade', 'id="calseg"');
  if (LI) { o += `<div class="calbody lis"><div><div id="grid">${CLIS.lista(ym, sel)}`; dotted = UI.dots !== false && Object.keys(PL).some(k => k.slice(0, 7) === ym && dayPrayed(PL[k])); }
  else o += `<div class="calbody"><div><div class="grid" id="grid">${WDS.map((w, i) => `<div class="wd${i ? '' : ' dom'}">${w}</div>`).join('')}`;
  for (let i = 0; !LI && i < 42; i++) {
    const x = E.add(start, i); if (i >= 35 && x.getUTCMonth() !== M - 1) break;
    const c = withOpt(false, () => E.celebration(x)), om = optMem(x), out = x.getUTCMonth() !== M - 1, k = E.iso(x), pr = dayPrayed(PL[k]); if (pr) dotted = true;
    o += `<button class="d ${out ? 'out' : ''} ${k === E.iso(sel) ? 'sel' : ''} ${k === td ? 'today' : ''} ${c.prec <= 7 ? 'fe' : ''}${c.prec <= 5 && !c.t.sunday ? ' sol' : ''}${x.getUTCDay() ? '' : ' dom'}${!c.sanct && !om && c.rank === 'Feria' && !c.t.sunday && !c.t.ember && !c.t.rogation ? ' fr' : ''}" data-day="${k}" data-c="${colourOf(c)}" title="${esc(NM(c) + (om ? ' · ' + t(om.rank) + ': ' + NM(om) : ''))}"><span class="cb k-${colourOf(c)}"></span><span class="n">${x.getUTCDate()}</span><span class="t">${om && !c.sanct ? `<i class="omem">${esc(stripLabel(om))}</i>` : esc(stripLabel(c))}</span><span class="ic">${obsIcons(x, 11)}</span>${pr ? `<span class="pr"><span class="sr">${LX('Day with prayer', 'Dia com oração')}</span></span>` : ''}</button>`;
  }
  o += `</div><div class="legends"><div class="legend">${ICONKEYS.map(k => `<span>${ICON[k](13)} ${ICONNAME[k]}</span>`).join('')}${dotted ? `<span><i class="pr"></i>${LX('Day with prayer', 'Dia com oração')}</span>` : ''}<span id="otleg" hidden>${OTSVG(13)} ${LX('Other traditions', 'Outras tradições')}</span></div><div class="legend" data-colours>${[['violet', LX('Violet', 'Roxo')], ['rose', LX('Rose', 'Rosa')], ['green', LX('Green', 'Verde')], ['red', LX('Red', 'Vermelho')], ['gold', LX('Gold', 'Ouro')], ['white', LX('White', 'Branco')], ['whitem', LX('Our Lady', 'Nossa Senhora')]].map(([k, l]) => `<span><i class="lsw k-${k}"></i>${l}</span>`).join('')}<button class="btn sm ghost" data-colours>${LX('The liturgical colours', 'As cores litúrgicas')}</button></div></div></div><aside class="calday" id="calday">${calPanel(sel)}</aside></div>`;
  o += `<details class="acc"><summary>${t('What the Church asks')}</summary><div class="accb">${asks()}</div></details>`;
  $('#app').innerHTML = o;
  const A = $('#app');
  // on a phone, in the list, the panel of the day opens under its line
  const abre = b => { if (LI && b && innerWidth < 900) b.closest('li').append($('#calday')); };
  calMarcas(); calBind(); abre(A.querySelector('[data-day].sel'));
  if (LI) { const h = A.querySelector('[data-day].today'); if (h && isToday(sel) && innerWidth < 900) requestAnimationFrame(() => h.scrollIntoView({ block: 'center' })); }
  A.querySelectorAll('#calseg button').forEach(b => b.onclick = () => { if (b.classList.contains('on')) return; UI.calv = b.dataset.v; save(); calendar(); afterRender(); });
  A.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { location.hash = '#/cal/' + b.dataset.m; });
  A.querySelector('[data-tday]').onclick = () => { location.hash = calHash(today()); };
  A.querySelector('[data-ics]').onclick = () => { downloadICS(Y); toast(LX(`Calendar for ${Y} downloaded`, `Calendário de ${Y} baixado`)); };
  A.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
    const k = b.dataset.day, x = E.parse(k);
    if (k.slice(0, 7) !== ym) { location.hash = calHash(x); return; }
    state.date = x; history.replaceState(null, '', calHash(x));
    A.querySelectorAll('[data-day]').forEach(z => { z.classList.toggle('sel', z === b); if (LI) z.setAttribute('aria-expanded', z === b); }); abre(b);
    const p = $('#calday'); p.innerHTML = calPanel(x); p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap'); calBind();
    if (innerWidth < 900) p.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest' });
  });
  swipe($('#grid'), () => { location.hash = '#/cal/' + nx; }, () => { location.hash = '#/cal/' + pv; });
}
function downloadICS(Y) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daily Office DW NAE//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + LX('Daily Office ', 'Ofício Divino ') + Y];
  const fold = s => s.replace(/[,;\\]/g, m => '\\' + m);
  for (let d = E.mk(Y, 1, 1); d.getUTCFullYear() === Y; d = E.add(d, 1)) {
    const c = withOpt(false, () => E.celebration(d)), k = E.iso(d).replace(/-/g, ''), n = E.iso(E.add(d, 1)).replace(/-/g, '');
    const obs = E.observances(d).map(x => x.t).concat(REG.eMeuDia(d) ? [LX('The day of your patron saint', 'Dia do seu santo padroeiro')] : []).join(' · ');
    L.push('BEGIN:VEVENT', 'UID:' + k + '@dwdo', 'DTSTAMP:' + k + 'T000000Z', 'DTSTART;VALUE=DATE:' + k, 'DTEND;VALUE=DATE:' + n, 'SUMMARY:' + fold(NM(c) + (c.rank ? ' (' + t(c.rank) + ')' : '')), ...(obs ? ['DESCRIPTION:' + fold(obs)] : []), 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  saveFile(LX('daily-office-', 'oficio-divino-') + Y + '.ics', new Blob([L.join('\r\n')], { type: 'text/calendar' }));
}

// what the Church asks, line by line: [key, title, text]; the page of the Calendar and the sheet of a day's sign read it
const ASKK = ['preceito', 'sextas', 'cinzas', 'pascal', 'domingos', 'comunhao', 'confissao', 'temporas'];
function asksL() {
  if (isPT()) return [
      ['Dias de preceito', 'Todos os domingos; o Natal do Senhor (25 de dezembro); Santa Maria, Mãe de Deus (1.º de janeiro); o Santíssimo Corpo e Sangue de Cristo (na quinta-feira depois da Santíssima Trindade); e a Imaculada Conceição (8 de dezembro). A Epifania, a Ascensão, São Pedro e São Paulo, a Assunção e Todos os Santos celebram-se no domingo, conforme a CNBB. Quando 2 de novembro é domingo, Todos os Santos guarda-se no sábado, dia 1.º.'],
      ['Sextas-feiras', 'Toda sexta-feira do ano é dia de penitência, a não ser que nela caia uma Solenidade: a lei da Igreja pede abstinência de carne a partir dos 14 anos (cân. 1250 a 1252). O Código permite à Conferência dos Bispos admitir outra penitência em seu lugar (cân. 1253); no Brasil, segundo a CNBB, vale praticar outra penitência, sobretudo uma obra de caridade ou de piedade.'],
      ['Quarta-feira de Cinzas e Sexta-feira Santa', 'Jejum (dos 18 aos 59 anos: uma só refeição completa, com algum alimento de manhã e à noite) e abstinência de carne (a partir dos 14 anos). No Brasil, segundo a CNBB, a abstinência pode ser trocada por outra penitência; o jejum, não.'],
      ['Preceito pascal', 'Comungar ao menos uma vez por ano, no Tempo Pascal.'],
      ['Domingos e dias de preceito', 'Participar da Missa, no dia ou na tarde da véspera, e abster-se dos trabalhos e negócios que impeçam o culto, a alegria ou o descanso.'],
      ['Antes da Sagrada Comunhão', 'Jejum de uma hora de todo alimento e bebida, exceto água e remédios; estão dispensados os doentes, os idosos e quem deles cuida.'],
      ['Confissão', 'Confessar os pecados graves ao menos uma vez por ano.'],
      ['Têmporas e Rogações', 'Dias tradicionais de jejum e oração, guardados pelo Ordinariato; no Brasil são de conselho, não de preceito.']
  ].map((x, i) => [ASKK[i], ...x]);
  return [
    [t('Holy days of obligation'), 'Christmas Day; Mary, Mother of God (1 January); the Ascension, on its Thursday (forty days after Easter) by the Ordinariate’s decree of 2016; the Assumption (15 August); All Saints (1 November); the Immaculate Conception (8 December, or Monday 9 December when the 8th is a Sunday); and every Sunday. In the Ordinariate each is kept on its own day, even on a Saturday or a Monday.'],
    [t('Fridays'), 'Every Friday is a day of penance, unless a Solemnity falls on it. Abstinence from meat is especially recommended; another act of penance, prayer or charity may be chosen instead. On the Fridays of Lent abstinence from meat is required (14 and over). The Ember Fridays of September and Advent are days of abstinence by the Bishop’s decree.'],
    [t('Ash Wednesday and Good Friday'), 'Fast (18 to 59: one full meal and two smaller meals that together do not equal a full meal) and abstinence from meat (14 and over).'],
    [t('Easter duty'), 'Holy Communion at least once a year, between the First Sunday of Lent and Trinity Sunday.'],
    [t('Sundays and holy days'), 'Take part in Mass, on the day or on the evening before, and rest from work and business that hinder worship, joy, or rest.'],
    [t('Before Holy Communion'), 'Fast for one hour from all food and drink but water and medicine; the sick, the elderly, and those who care for them are exempt.'],
    ['Confession', t('Confess grave sins at least once a year.')],
    [t('Ember and Rogation Days'), 'Traditional days of fasting and prayer, now of counsel rather than precept, except the Ember Fridays of September and Advent, which are days of abstinence by the Bishop’s decree.']
  ].map((x, i) => [ASKK[i], ...x]);
}
function asks() {
  const L = asksL().map(([, a, b]) => `<li><b>${a}:</b> ${b}</li>`).join('');
  return isPT() ? `<h2 class="label asksh">O que a Igreja pede (Brasil)</h2><ul class="asks">${L}</ul><p class="note asksn">Onde o Ordo do ano ou a CNBB dispuserem de outro modo, vale o que dispuserem.</p>`
    : `<h2 class="label asksh">What the Church asks (United States)</h2><ul class="asks">${L}</ul><p class="note asksn">Where the Ordinariate’s Ordo for the year differs, the Ordo governs.</p>`;
}

// ---------- views: the book's own pages ----------
const TEXTTITLES = () => ({ litany: t('The Litany'), dead: t('The Office of the Dead'), anthems: t('Anthems of the Blessed Virgin Mary'), latin: t('Common Texts in Latin'), angelus: t('The Angelus'), directory: t('Rubrical Directory') });
function textPage() {
  const key = state.text, OD = window.DWOffice.ordLang(), O = key === 'angelus' ? OD.anthems.slice(41, 50) : key === 'anthems' ? OD.anthems.slice(0, 41) : OD[key];
  const titles = TEXTTITLES(), [bl, bf] = voltaFrom() || backFrom(t('Today'), () => go(state.date));
  let o = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANOK(key)}<div class="nm">${titles[key] || esc(key)}</div></div>`;
  let ctl = '';
  if (key === 'dead') ctl = segHTML('dh', [['morning', t('Mattins')], ['evening', t('Evensong')]], UI.deadHour || 'morning', 'id="deadseg"');
  const paschal = key === 'angelus' && (c => c.t && c.t.easter)(withOpt(false, () => E.plan(state.date, 'morning')).c);
  if (paschal) o += `<button class="resume" data-regina><span><small>${LX('In Eastertide, in place of the Angelus', 'No Tempo Pascal, em lugar do Ângelus')}</small><b>Regina Caeli</b></span>${SV.arrow}</button>`;
  o += `<div class="ohctl">${ctl}<button class="btn sm tocbtn" data-toc>${SV.list} ${t('Contents')}</button><button class="btn sm" data-exp>${SV.share} ${t('Export')}</button></div>${key === 'angelus' ? '<div class="tomar" id="tomar"></div>' : ''}`;
  if (key === 'dead' || key === 'litany') {
    const hr = UI.deadHour || 'morning';
    const p = E.plan(state.date, 'morning'); p.office = 'morning';
    let html; try { html = key === 'dead' ? window.DWOffice.dead(p, hr) : window.DWOffice.litanyHTML(p); } catch (e) { console.error(e); html = `<p class="rub">${esc(e.message)}</p>`; }
    $('#app').innerHTML = o + `<article class="office" id="officeText">${html}</article>` + doneBarHTML();
    enhance($('#officeText')); choices($('#officeText'), keepScroll(textPage));
    $$('#deadseg button').forEach(b => b.onclick = () => { if (b.classList.contains('on')) return; UI.deadHour = b.dataset.v; save(); $$('#deadseg button').forEach(x => x.classList.toggle('on', x === b)); thumb($('#deadseg')); setTimeout(() => { document.documentElement.dataset.dir = 'none'; viewTransition(() => { textPage(); afterRender(); window.scrollTo(0, 0); }); }, 160); });
  } else {
    o += `<article class="office" id="officeText">`;
    const CANTO = key === 'anthems' ? { 3: 'alma', 15: 'ave', 23: 'easter', 32: 'salve' } : {};   // after the title of each anthem, its score
    (O || []).forEach((b, i) => {
      if (i === 0 && /^h[12]$/.test(b.k)) return;
      if (/^h[12]$/.test(b.k)) o += `<h2 class="sec">${b.h.replace(/<[^>]+>/g, '')}</h2>`;
      else if (/^h[34]$/.test(b.k)) o += `<h3 class="sub">${b.h}</h3>`;
      else if (b.k === 'rubric') o += `<p class="rub">${b.h}</p>`;
      else { const n = key === 'directory' && /^(\d+)\. /.exec(b.h.replace(/<[^>]+>/g, '').trim()); o += `<p${n ? ` id="dir-${n[1]}"` : ''}>${b.h}</p>`; }
      if (CANTO[i]) o += `<div class="xskip" data-canto="${CANTO[i]}"></div>`;
      if (key === 'latin' && isPT() && D.pt && D.pt.latinTr && D.pt.latinTr[i + 1]) o += `<p class="trad"><span class="r">Tradução: </span>${D.pt.latinTr[i + 1]}</p>`;
    });
    o += `</article>` + doneBarHTML();
    $('#app').innerHTML = o; enhance($('#officeText')); choices($('#officeText'), keepScroll(textPage));
  }
  $('#app').querySelector('[data-back]').onclick = bf;
  const rg = $('#app [data-regina]'); if (rg) rg.onclick = () => { SEEK = 'Regina Cæli'; location.hash = '#/text/anthems'; };
  $('#app').querySelector('[data-toc]').onclick = openContents; $('#app').querySelector('[data-exp]').onclick = exportSheet;
  setupReading($('#officeText'), titles[key] || key);
  doneBar();
  wake(true);
  const dn = state.dirN && $('#dir-' + state.dirN); if (dn) setTimeout(() => { window.scrollTo(0, Math.max(0, dn.getBoundingClientRect().top + window.scrollY - (($('#top') && $('#top').offsetHeight) || 60) - 14)); dn.classList.add('seekhl'); setTimeout(() => dn.classList.remove('seekhl'), 2400); }, 90);
}

// ---------- views: Devotions ----------
const DX = o => o ? (isPT() && o.pt ? o.pt : o.en) : '';
// Novenas: the nine days before a feast (or an explicit span), with notice when each begins
// the day on which the Annunciation is kept: in Holy Week or the Octave it goes to the Monday after the Second Sunday of Easter
function anunciacao(y) { const d = E.mk(y, 3, 25), P = E.easter(y); return d >= E.add(P, -7) && d <= E.add(P, 7) ? E.add(P, 8) : d.getUTCDay() === 0 ? E.add(d, 1) : d; }
function novFeast(r, y) {
  if (r.md) { const [m, dd] = r.md.split('-').map(Number), d = E.mk(y, m, dd); return r.md === '03-25' ? anunciacao(y) : d; }
  const f = E.frame(E.mk(y, 6, 1));
  if (r.rel === 'pent') return E.add(E.easter(y), 49);
  if (r.rel === 'sh') return f.sacred;
  if (r.rel === 'king') return f.ckng;
  return null;
}
function novSpan(r, y) {
  if (r.from) { const [a, b] = r.from.split('-').map(Number), [c, e] = r.to.split('-').map(Number); return [E.mk(y, a, b), E.mk(y, c, e)]; }
  const fe = novFeast(r, y); return fe ? [E.add(fe, -9), E.add(fe, -1)] : null;
}
function novenasOn(d) {
  const N = E.D.dev && E.D.dev.dev.novenas, r = E.diff(E.easter(d.getUTCFullYear()), d); if (!N || r >= 1 && r <= 3) return [];   // the Triduum keeps to its own Office, though the novena of a transferred Annunciation falls in it
  const y = d.getUTCFullYear(), out = [];
  N.parts.forEach((p, i) => {
    if (!p.nov || (p.nov.region && p.nov.region !== E.OPT.region)) return;
    for (const yy of [y, y + 1]) {
      const sp = novSpan(p.nov, yy); if (!sp) continue;
      const [a, b] = sp, day = E.diff(d, a) + 1, len = E.diff(b, a) + 1;
      if (d >= a && d <= b) out.push({ i, p, day, len, start: a, end: b });
      else if (E.iso(E.add(d, 1)) === E.iso(a)) out.push({ i, p, day: 0, len, start: a, end: b, tomorrow: true });
    }
  });
  return out;
}
function novLabel(n) {
  const P = isPT(), T = DX(n.p.t), dm = x => P ? x.getUTCDate() + '/' + (x.getUTCMonth() + 1) : fmtS(x);
  if (n.tomorrow) return P ? `Amanhã começa: ${T}` : `Begins tomorrow: ${T}`;
  if (n.day === 1) return P ? `Começa hoje: ${T} (até ${dm(n.end)})` : `Begins today: ${T} (until ${dm(n.end)})`;
  return P ? `${T}: ${n.day}.º dia de ${n.len}` : `${T}: day ${n.day} of ${n.len}`;
}
// the Dominican weeks: fifteen Tuesdays before 4 August, fifteen Saturdays before 7 October, and the first Sunday of the month
function opDays(d) {
  const y = d.getUTCFullYear(), w = d.getUTCDay(), out = [];
  for (const [i, wd, m, dd] of [[0, 2, 8, 4], [1, 6, 10, 7]]) {
    if (w !== wd) continue;
    const left = E.diff(E.mk(y, m, dd), d), n = 15 - Math.floor((left - 1) / 7);
    if (left > 0 && n >= 1 && n <= 15) out.push({ i, week: n });
  }
  if (w === 0 && d.getUTCDate() <= 7) out.push({ i: 2 });
  return out;
}
// the devotions of the day in four kinds, each with its own colour and sign
const DEVKIND = { diarias: 1, ordens: 1, oratorio: 4, dominicana: 0, metodo: 4, tradicoes: 0, rosario: 3, ladainhas: 2, patrimonio: 1, andrewes: 1, coletanea: 1, aossantos: 0, 'tres-horas': 1, ocidente: 1, oriente: 1, copta: 1, novenas: 0, 'tenebrae-wed': 1, tenebrae: 1, 'easter-evening': 1, ember: 1, lent: 1, viasacra: 1, lamentacoes: 1, horas: 1, advent: 1, oracoes: 2, eucaristia: 4, meses: 2, brigida: 4, psalterio: 4, auxiliadores: 5, week: 2, lady: 3, 'sarum-rosary': 3, chaplet: 3, family: 4, diurnum: 4, completas: 4 };
const devGroup = k => DEVKIND[k] != null ? DEVKIND[k] : 5;
// the mysteries of the Rosary for a day (the parts of 'rosario': 0 joyful, 1 sorrowful, 2 glorious, 3 luminous). By the week, the Sundays by the season, as the custom is; or, when the reader chooses it
// (UI.terco 'tempo'), every day by the feast and the season: Advent to Candlemas joyful, Lent sorrowful, Eastertide glorious; in the rest of the year the week goes on
function misterios(d, c) {
  const tt = c.t || {}, w = d.getUTCDay(), semana = w === 0 ? (tt.season === 'Advent' || tt.season === 'Christmas' ? 0 : tt.lent ? 1 : 2) : [2, 0, 1, 2, 0, 1, 2][w];
  if (UI.terco !== 'tempo') return semana;
  const s = (c.sanct || tt.sanctEntry || {}).title || '', n = (c.prec <= 7 ? s : '') + ' ' + (c.sanct ? '' : tt.name || '');
  if (/baptism of the lord|transfiguration|corpus christi|body and blood/i.test(n)) return 3;
  if (/annunciation|^our lady of walsingham|visitation|nativity of (the lord|the blessed|st\.? john)|presentation of the lord|holy family|mother of god|epiphany of the lord|immaculate conception|joseph/i.test(n)) return 0;
  if (/holy cross|sacred heart|passion of/i.test(n) || /our lady of sorrows/i.test(s)) return 1;
  if (/assumption|all saints|king of the universe|trinity sunday/i.test(n) || /queenship/i.test(s)) return 2;
  if (tt.season === 'Advent' || tt.season === 'Christmas' || !tt.lent && (d.getUTCMonth() === 0 || d.getUTCMonth() === 1 && d.getUTCDate() <= 2)) return 0;
  return tt.lent ? 1 : tt.easter ? 2 : semana;
}
// the prayers of the feast the day keeps (rezar.js); in the Triduum the days are left to their own Office
function festaDe(d) { const c = withOpt(false, () => E.plan(d, 'morning')).c; return c.t && c.t.triduum ? null : REZ.daFesta(celKey(c, d), !!c.sanct && /^(Solemnity|Feast)$/.test(c.rank)); }
// what leads that day, one prayer and the hymn when the feast has its own: [address, name, note, the row of a devotion or null]
function festaLinhas(F) {
  if (!F) return []; const x = F.dev[0], v = x && E.D.dev.dev[x[0]], h = F.hino && [F.hino[0], F.hino[1], F.hino[2], null];
  const L = x ? [[`#/dev/${x[0]}${x[1] != null ? '/' + x[1] : ''}`, DX(x[1] != null && v.parts[x[1]] ? v.parts[x[1]].t : v.title), DX(v.title), x]] : [];
  if (F.dead) L.unshift(['#/text/dead', t('The Office of the Dead'), '', null]);
  return F.antes ? [h, ...L] : h ? [...L, h] : L;
}
function devsFor(d) {
  const c = withOpt(false, () => E.plan(d, "morning")).c, tt = c.t || {}, w = d.getUTCDay(), out = [];
  const m = d.getUTCMonth(), nm = ((c.sanct && c.sanct.title) || '') + ' ' + (c.name || '');
  const marian = /\b(MARY|Mary|LADY|Lady|VIRGIN|Virgin)\b/.test(nm) && !NOTMARIAN.test(nm);
  if (tt.holyweek && w === 3) out.push(['tenebrae-wed', null]);
  if (tt.triduum) out.push(['tenebrae', w === 4 ? 1 : w === 5 ? 3 : 5]);
  if (tt.triduum && w === 5) out.push(['tres-horas', null]);   // from noon to three: tools/prontas_build.py
  if (tt.easter && tt.octave) out.push(['easter-evening', null]);
  // the Way of the Cross on the Fridays of Lent and on Good Friday, before the other devotions of the season
  if (w === 5 && (tt.lent || tt.passiontide || tt.holyweek || tt.triduum)) out.push(['viasacra', null]);
  // the Bitter Lamentations of Poland on the Sundays of Lent and Palm Sunday, one part each, in turn
  { const n = E.diff(d, E.easter(d.getUTCFullYear())); if (w === 0 && n >= -42 && n < 0) out.push(['lamentacoes', (n + 42) / 7 % 3]); }
  if (tt.ember) out.push(['ember', null]);
  if (tt.lent && !tt.triduum) out.push(['lent', null]);
  if ((w === 6 || marian) && !tt.triduum) out.push(['lady', null]);
  if ((marian || m === 9) && !tt.triduum) out.push(['sarum-rosary', null]);
  // the Rosary of the day; the litanies on their days; the prayers of the East in Lent and on the fasting days
  if (!tt.triduum) out.push(['rosario', misterios(d, c)]);
  if (!tt.triduum && (w === 6 || marian)) out.push(['ladainhas', 0]);
  if (!tt.triduum && w === 5 && (d.getUTCDate() <= 7 || m === 5)) out.push(['ladainhas', 1]);
  if (!tt.triduum && (w === 3 && m === 2 || m === 2 && d.getUTCDate() === 19)) out.push(['ladainhas', 2]);
  if (!tt.triduum && m === 0) out.push(['ladainhas', 3]);
  if (!tt.triduum && m === 6) out.push(['ladainhas', 4]);
  if (tt.lent && !tt.triduum && w >= 1 && w <= 5) out.push(['oriente', 2]);
  else if (!tt.triduum && (w === 3 || w === 5)) out.push(['oriente', 1]);
  if (marian && !tt.triduum) out.push(['oriente', 3]);
  // the Akathist on the Fridays of Lent and on the Annunciation; the Paraclesis in the fast before the Dormition (1 to 14 August)
  if (tt.lent && !tt.triduum && w === 5 || E.iso(d) === E.iso(anunciacao(d.getUTCFullYear()))) out.push(['oriente', 4]);
  if (m === 7 && d.getUTCDate() <= 14) out.push(['oriente', 5]);
  if (!tt.triduum) out.push(['week', w]);
  if (tt.season === 'Advent' || (d.getUTCMonth() === 11 && d.getUTCDate() <= 24 && d.getUTCDate() >= 17)) out.push(['advent', d.getUTCMonth() === 11 && d.getUTCDate() >= 17 ? 3 : w === 0 ? 1 : 0]);
  // the customs of the year, on their days
  const md = (m + 1) * 100 + d.getUTCDate(), sn = (c.sanct && c.sanct.title) || '';
  if (tt.name === 'The Epiphany of the Lord' || md === 106) out.push(['tradicoes', 1]);
  if (md === 202) out.push(['tradicoes', 2]);
  if (md === 203 || /St\. Blaise/.test(sn)) out.push(['tradicoes', 3]);
  if (tt.rogation || md === 425) out.push(['tradicoes', 4]);
  if (md === 929) out.push(['tradicoes', 6]);
  if (!tt.triduum && (w === 5 || w === 6) && d.getUTCDate() <= 7) out.push(['tradicoes', 7]);
  opDays(d).forEach(x => out.push(['dominicana', x.i, x]));
  // the Litany of the Saints on the Rogation Days, 25 April and All Saints;
  // the Visit to the Blessed Sacrament on Thursdays and at Corpus Christi; the Chaplet of Saint Michael on Tuesdays, the day of the Angels, and on his days;
  // Saint Joseph on Wednesdays and in March; the faithful departed in November
  if (tt.rogation || md === 425 || md === 1101) out.push(['ladainhas', 5]);
  if (w === 4 || /Corpus Christi/.test(tt.name || '')) out.push(['eucaristia', 2]);
  if (!tt.triduum && (w === 2 || md === 929 || md === 508)) out.push(['saomiguel', null]);
  if (!tt.triduum && (w === 3 || m === 2)) out.push(['oracoes', 2]);
  if (m === 10) out.push(['oracoes', 6]);
  // the devotion of the month (Lings, 1899); the Thirty Days' Prayer every day in Lent and on Fridays (Gahan, 1844);
  // the Fifteen Prayers of Saint Bridget on her days and on the Fridays of Passiontide; the Jesus Psalter on the Holy Name and on 7 August,
  // the Name of Jesus of the Sarum calendar; the Fourteen Holy Helpers: their novena from 30 July and their day on 8 August
  if (!tt.triduum && md < 1225) out.push(['meses', m]); // December is Lings' month of Advent, which ends at Christmas
  if (!tt.triduum && (tt.lent || w === 5)) out.push(['oracoes', 7]);
  if (md === 723 || md === 1008 || w === 5 && tt.passiontide && !tt.triduum) out.push(['brigida', null]);
  if (md === 807 || /Holy Name of Jesus|Most Holy Name/.test(nm)) out.push(['psalterio', null]);
  if (md >= 730 && md <= 807) out.push(['auxiliadores', 2]);
  if (md === 808) out.push(['auxiliadores', 1]);
  // the Eastern Churches on their days: St Maron (9 February), the Holy Family's entry into Egypt kept by the Copts (1 June),
  // St Thomas, apostle of the East (3 July), the Armenian Dormition (15 August) and Exaltation of the Cross (14 September)
  // the traditions of the West on their days (tools/ocidente_build.py): the Via Matris on 15 September, on the Friday of Passion Week and with the Seven Founders (17 February); Saint Benedict; Saint Francis;
  // the Five Wounds of the Portuguese calendar on Fridays and on 7 February, but not on Good Friday, which has the chant of Benevento
  if (md === 915 || md === 217 || w === 5 && tt.passiontide && !tt.holyweek && !tt.triduum) out.push(['ocidente', 0]);
  if (md === 321 || md === 711) out.push(['ocidente', 1]);
  if (md === 1004 || md === 917) out.push(['ocidente', 2]);
  if (!tt.triduum && !tt.octave && (w === 5 || md === 207)) out.push(['ocidente', 3]);
  if (tt.triduum && w === 5) out.push(['ocidente', 4], ['ocidente', 16]);
  // Salisbury on Saint Osmund's day and, for Our Lady, on 5 August; Braga on Candlemas, on 8 December and on the Monday after the Octave of Easter, and on the days of its saints
  if (tt.triduum && w === 4 || md === 712 && !tt.triduum) out.push(['ocidente', 17]);   // Aquileia: the Washing of the Feet, and its patrons; Trier: the Rosary of the life of Christ in October
  if (md === 1007) out.push(['ocidente', 18]);
  if (md === 716) out.push(['ocidente', 12], ['ocidente', 13]);
  if (md === 805) out.push(['ocidente', 13]);
  if (md === 202 || md === 1208 || E.iso(d) === E.iso(E.add(E.easter(d.getUTCFullYear()), 8))) out.push(['ocidente', 14]);
  if ([320, 412, 416, 426, 1019, 1022, 1205].includes(md) && !tt.triduum) out.push(['ocidente', 15]);
  // the prayers of the traditions (tools/prontas_build.py): to the saints on their days, those of repentance on the Wednesdays of Lent, and the Chaldean blessing of the month, which leaves out February
  if (!tt.triduum) { (((E.D.dev && E.D.dev.dev.aossantos) || {}).dias || {})[E.md(d)]?.forEach(i => out.push(['aossantos', i])); if (tt.lent && w === 3) out.push(['coletanea', 5]); if (d.getUTCDate() === 1 && m !== 1) out.push(['coletanea', 8]); }
  if (md === 209) out.push(['oriente', 8]);
  if (md === 926 || md === 1111) out.push(['oriente', 14]);   // Saint Nilus and Saint Bartholomew of Grottaferrata
  // the English patrimony on its days (tools/patrimonio_build.py): the Cathedral of Walsingham, the Chair of Peter and Our Lady of Walsingham; Newman; the Nine Lessons from Christmas Eve to the Epiphany
  if (md === 214 || md === 222 || md === 924) out.push(['patrimonio', 0]);
  if (md === 1009) out.push(['patrimonio', 6]);
  if (md >= 1224 || md <= 105) out.push(['patrimonio', 7]);
  if (tt.easter && w === 0) out.push(['ocidente', 6]);   // Milan: the Cross and the font, on the Sundays of Easter
  if (md === 1218) out.push(['ocidente', 8]);   // Toledo: Our Lady of the O; the Our Father and the prayers of the night on Saint Isidore's day
  if (md === 404 && !tt.triduum) out.push(['ocidente', 7], ['ocidente', 9]);
  if (md === 103 || md === 1111) out.push(['ocidente', 10]);   // Gaul: Saint Genevieve and Saint Martin; Ireland: Saint Patrick and Saint Columbanus
  if (md === 317 || md === 1123) out.push(['ocidente', 11]);
  if (md === 1207) out.push(['ocidente', 5]);   // Saint Ambrose: the light of evening at Milan
  // the religious Orders (tools/ordens_build.py): Camaldoli on Saint Romuald's days, Syon on Saint Bridget's, Rievaulx on Saint Aelred's and on the Sunday of the Good Shepherd, the second after Easter
  if (md === 207 || md === 619) out.push(['ordens', 0]);
  if (md === 723 || md === 1008) out.push(['ordens', 1], ['ordens', 2]);
  if (md === 112 || E.iso(d) === E.iso(E.add(E.easter(d.getUTCFullYear()), 14))) out.push(['ordens', 3]);
  if (md === 601) out.push(['oriente', 10]);
  if (md === 703) out.push(['oriente', 11]);
  if (md === 815 || md === 914) out.push(['oriente', 9]);
  novenasOn(d).forEach(n => out.push(['novenas', n.i, n]));
  // the prayer of the feast first, its others at the head of their kind; the same devotion does not stand twice, and the Rosary of the feast takes the place of that of the week
  const F = ((festaDe(d) || {}).dev || []).map(([k, i]) => [k, k === 'rosario' && i == null ? misterios(d, c) : i]);
  return F.slice(0, 1).concat(F.slice(1).concat(out.filter(([k, i]) => E.D.dev && E.D.dev.dev[k] && !F.some(f => f[0] === k && (k === 'rosario' || i == null || f[1] == null || f[1] === i)))).sort((a, b) => devGroup(a[0]) - devGroup(b[0])));
}
// a day for each point: those past, today in gold, those to come
const dots = (n, len) => `<span class="nove${len > 15 ? ' long' : ''}" role="img" aria-label="${n} ${LX('of', 'de')} ${len}">${Array.from({ length: len }, (_, i) => `<i class="${i < n - 1 ? 'f' : i === n - 1 ? 'h' : ''}"></i>`).join('')}</span>`;
function devCard(k, part, nv, di) {
  const v = E.D.dev.dev[k], P = isPT(), dm = x => P ? x.getUTCDate() + '/' + (x.getUTCMonth() + 1) : fmtS(x);
  const pt = nv && nv.week ? DX(v.parts[part].t) + ' · ' + (P ? `${nv.week}.${part ? 'º' : 'ª'} de 15` : `${nv.week} of 15`) : nv && !nv.p ? DX(v.parts[part].t) : nv ? (nv.tomorrow ? (P ? 'Começa amanhã' : 'Begins tomorrow') : nv.day === 1 ? (P ? `Começa hoje, até ${dm(nv.end)}` : `Begins today, until ${dm(nv.end)}`) : (P ? `${nv.day}.º dia de ${nv.len}` : `Day ${nv.day} of ${nv.len}`)) : part != null && v.parts[part] ? DX(v.parts[part].t) : DX(v.sub);
  const ttl = nv && nv.p ? DX(nv.p.t) : DX(v.title);
  const ser = nv && nv.week ? [nv.week, 15] : nv && nv.p && !nv.tomorrow ? [nv.day, nv.len] : null;
  const card = devRow(`#/dev/${k}${part != null ? '/' + part : ''}`, k, esc(ttl), (di && devFeita(di, k, part) ? FEITA() : '') + esc(pt), ser ? dots(ser[0], ser[1]) : '');
  return di ? CON.cartao(k, part, card) : card;
}
function devDayHTML(d) {
  const di = E.iso(d), SR = isToday(d) ? serDia(di) : [], L = devsFor(d).filter(([k, i]) => !SR.some(x => x.T.k === k + '/' + i)); if (!L.length && !SR.length) return '';
  const w = d.getUTCDay(), first = d.getUTCDate() <= 7 && (w === 5 || w === 6) && L.some(x => x[0] === 'tradicoes' && x[1] === 7)
    ? `<p class="novnote">${SV.star} ${w === 5 ? LX('First Friday of the month: a day of reparation to the Sacred Heart of Jesus.', 'Primeira sexta-feira do mês: dia de reparação ao Sagrado Coração de Jesus.') : LX('First Saturday of the month: a day of reparation to the Immaculate Heart of Mary.', 'Primeiro sábado do mês: dia de reparação ao Imaculado Coração de Maria.')}</p>` : '';
  const nn = first + L.filter(x => x[2] && (x[2].day === 1 || x[2].tomorrow)).map(x => `<p class="novnote">${SV.star} ${esc(novLabel(x[2]))}</p>`).join('');
  // the Office of the Dead on 2 November, and on the day All Souls is moved to
  const c = withOpt(false, () => E.plan(d, 'morning')).c, dead = E.md(d) === '11-02' || /Faithful Departed|All Souls/i.test((c.sanct && c.sanct.title) || '')
    ? [devRow('#/text/dead', 'dead', t('The Office of the Dead'), (logHas(di, 'dev', 'text:dead') ? FEITA() : '') + LX('For the faithful departed', 'Pelos fiéis defuntos'))] : [];
  // on a feast its prayer leads, before a series under way
  const fe = festaLinhas(festaDe(d)).map(([h, a, b, x]) => { if (h === '#/text/dead') return ''; if (!x) return devRow(h, 'hymns', esc(a), (logHas(di, 'dev', 'hymn:' + decodeURIComponent(h.slice(9))) ? FEITA() : '') + esc(b)); const j = L.findIndex(y => y[0] === x[0] && (y[1] === x[1] || x[1] == null)); return j < 0 ? '' : (([k, p, n]) => devCard(k, p, n, di))(L.splice(j, 1)[0]); }).filter(Boolean);
  const nt = Math.max(0, 3 - dead.length - fe.length - SR.length), top = L.slice(0, nt), more = L.slice(nt);
  return `<h2 class="label">${t('Devotions of the day')}</h2>${nn}<div class="devs">${devSet(dead.concat(fe, SR.map(serCard), top.map(([k, p, n]) => devCard(k, p, n, di))), 1)}</div>` +
    (more.length ? `<div class="devs" id="devmore" hidden>${devSet(more.map(([k, p, n]) => devCard(k, p, n, di)), 0)}</div><div class="lact"><button class="btn sm ghost" data-devmore>${SV.list} ${LX(`${more.length} more devotion${more.length > 1 ? 's' : ''}`, `Mais ${more.length} devoç${more.length > 1 ? 'ões' : 'ão'}`)}</button></div>` : '') + TOM.linha(d);
}
// the parts of a devotion that today asks for (devsFor); opened without a part, the page takes the first of them
// of the Agpeya (copta) the Hour of this moment: Midnight until 5, then by HFROM
const devHoje = k => k === 'andrewes' ? [today().getUTCDay()] : k === 'copta' ? [nowHour() < HFROM[0] ? 6 : hourNow()] : devsFor(today()).filter(([x, i, n]) => x === k && i != null && !(n && n.tomorrow)).map(x => x[1]);
// from the Dominican weeks to the Rosary: the mysteries of that Tuesday, Saturday or first Sunday (the day shown, else the next one), whatever day it is read on
function devLink(h) {
  if (h !== '#/dev/rosario' || state.dev !== 'dominicana') return h;
  const i = state.devPart || 0;
  for (let n = 0, d = state.date; n < 60; n++, d = E.add(d, 1)) {
    if (d.getUTCDay() !== [2, 6, 0][i] || i === 2 && d.getUTCDate() > 7) continue;
    const x = devsFor(d).find(y => y[0] === 'rosario'); if (x) return h + '/' + x[1];
  }
  return h;
}
let DEVGP = true;
function devTriduum() { try { const c = withOpt(false, () => E.plan(state.date, 'morning')).c; return !!(c.t && c.t.triduum); } catch (e) { return false; } }
function devCollect() {
  try { const p = E.plan(state.date, 'morning'), c = p.collects && p.collects[0]; if (!c || !c.text) return null; return { title: (p.c.label || p.c.name || ''), text: c.text.replace(/<[^>]+>/g, '') }; } catch (e) { return null; }
}
// today's Anthem of Our Lady, as the Office reckons it; from Maundy Thursday to Easter there is none
const devMarian = () => window.DWOffice.MARIAN[window.DWOffice.marianOf(state.date)] || '';
// a link from one text to another: a full-width row, the same everywhere
const LNK = (href, label) => `<button class="lnk" data-gt="${href}"><span>${esc(label)}</span>${SV.arrow}</button>`;
// a section of another part, from its heading to the next: [DE, 'oriente/10', title in English]
function devDe(k, h) { const [d, i] = k.split('/'), B = E.D.dev.dev[d].parts[i].b, a = B.findIndex(b => b[0] === '###' && b[1] === h), z = B.findIndex((b, j) => j > a && /^###?$/.test(b[0])); return a < 0 ? [] : B.slice(a, z < 0 ? B.length : z); }
function oratHoje() {
  const d = state.date, O = E.D.dev.dev.oratorio, c = E.celebration(d), T = c.t || {}, k = colourOf(c), nu = T.triduum && d.getUTCDay() === 5, i = isToday(d) ? hourNow() : 0;
  const s = O.semana[d.getUTCDay()], m = O.mes[d.getUTCMonth()], N = LX(COLNM[k] ? COLNM[k][0] : k, COLNM[k] ? COLNM[k][1] : k), sem = T.lent && !/^(gold|white|whitem|rose|red)$/.test(k);
  const li = (a, b, h) => `<li>${h ? `<a href="${h}">` : ''}<b>${esc(a)}</b><span>${b}</span>${h ? '</a>' : ''}</li>`;
  const nm = [LX('Mattins', 'Matinas'), LX('Terce', 'Terça'), LX('Sext', 'Sexta'), LX('None', 'Nona'), LX('Evensong', 'Vésperas'), LX('Compline', 'Completas')][i];
  return `<div class="orhj" data-orat><h3>${isToday(d) ? LX('Today at the oratory', 'Hoje no oratório') : LX('At the oratory, ', 'No oratório, ') + esc(fmtS(d))}</h3><ul>` +
    li(LX('Cloth', 'Pano'), nu ? LX('none: only the cross', 'nenhum: só a cruz') : `<i class="lsw k-${k}"></i> ${esc(N)}${T.triduum ? '' : sem ? LX('; no flowers', '; sem flores') : ''}`) +
    li(LX('Office', 'Ofício'), esc(nm), hourHref(E.iso(d), i)) + li(LX('Of the day', 'Do dia'), esc(LX(s[0], s[1])), s[4]) + li(LX('Of the month', 'Do mês'), esc(LX(m[0], m[1])), m[2]) + '</ul></div>';
}
// the two measures of the Method of Prayer, kept on the device: the whole path, or the short
const metModo = () => store.get('metodo', 'inteiro') === 'breve' ? 'breve' : 'inteiro';
const metSeg = () => segHTML('met', [['breve', LX('Short', 'Breve')], ['inteiro', LX('Whole', 'Inteiro')]], metModo(), `id="metseg" role="group" aria-label="${LX('Measure of the Method', 'Medida do Método')}"`);
function devBlocks(B) {
  let md = ''; B = OPR.filtra(B, state.date).flatMap(b => b[0] === 'DE' ? devDe(b[1], b[2]) : [b]).filter(b => b[0] === 'MODO' ? (md = b[1], false) : !md || md === metModo()); // the Method: the short way or the whole
  const L = isPT(), br = x => x.replace(/ \/ /g, '<br>'), tx = b => br(L && b[2] ? b[2] : b[1]);
  let o = '', i = 0;
  while (i < B.length) {
    const b = B[i], k = b[0];
    if (k === 'V' || k === 'R') {
      let h = []; while (i < B.length && (B[i][0] === 'V' || B[i][0] === 'R')) { const x = B[i]; h.push(`<span class="r">${x[0]}. </span>${x[0] === 'R' ? '<b>' + tx(x) + '</b>' : tx(x)}`); i++; }
      o += `<p>${h.join('<br>')}</p>`; continue;
    }
    if (k === 'HY') {
      let h = []; while (i < B.length && B[i][0] === 'HY') { h.push(`<p class="hy">${br(tx(B[i]))}</p>`); i++; }
      o += `<div class="hymn">${h.join('')}</div>`; continue;
    }
    if (k === 'PS') {
      while (i < B.length && B[i][0] === 'PS') { const [n, inc] = [B[i][1], B[i][2]]; o += window.DWOffice.psHead(L ? 'Salmo ' + esc(window.DWOffice.psPT(n)) : 'Psalm ' + esc(n), inc ? esc(inc) : '') + `<div class="bib" data-k="ps" data-r="${esc(n)}"></div>` + (DEVGP && !devTriduum() ? window.DWOffice.gloria() : ''); i++; }
      continue;
    }
    i++;
    if (k === 'GP') { if (DEVGP && !devTriduum()) o += window.DWOffice.gloria(); continue; }
    if (k === 'HDEV') { o += window.DWOffice.hdev(b[1]); if (b[1] === 'hd-contrition' && state.view === 'dev' && state.dev === 'metodo' && state.devPart === 4) o += window.DWOffice.elos([['#/dev/metodo/2', 'The examination of every night', 'O exame de cada noite']]); continue; }
    if (k === 'PRIV') { o += `<p class="rub priv">${L ? 'Aqui podem inserir-se as devoções privadas.' : 'Here private devotions may be inserted.'}</p>`; continue; }
    if (k === 'COLDAY') { const cd = devCollect(); if (cd) o += `<p class="rub">${L ? 'Pode acrescentar-se a Coleta do dia' : 'The Collect of the Day may be added'} (${esc(cd.title)}):</p><p>${cd.text}</p>`; continue; }
    if (k === 'ORAT') { o += oratHoje(); continue; } // the oratory at home, today: the cloth, the Hour, the devotions of the day and of the month
    if (k === 'TOM') { o += TOM.bloco(state.date); continue; } // the tone of the week of the Byzantine rite (tom.js)
    if (k === 'MARIAN' && b[1] === 'texto') { // the Anthem itself, in its place on the path: without the Latin, and with the versicle and Collect of its part of the season
      const m = devMarian(); if (!m) { o += `<p class="rub">${LX('From Maundy Thursday to Easter the Anthem is omitted.', 'Da Quinta-feira Santa à Páscoa omite-se a Antífona.')}</p>`; continue; }
      const d = state.date, adv = d.getUTCMonth() === 10 || d.getUTCMonth() === 11 && d.getUTCDate() < 24; let on = true;
      o += devBlocks(devDe('family/5', m).filter(x => x[0] === '!' ? (/^In Advent/.test(x[1]) ? on = adv : /^From First Evensong of Christmas/.test(x[1]) ? on = !adv : 0, false) : on && !/^<i>/.test(x[1]))); continue;
    }
    if (k === 'MARIAN') { const m = devMarian(); o += m ? LNK('#/dev/family/5', L ? 'Antífona de hoje: ' + m : 'Today’s Anthem: ' + m) : `<p class="rub">${LX('From Maundy Thursday to Easter the Anthem is omitted.', 'Da Quinta-feira Santa à Páscoa omite-se a Antífona.')}</p>`; continue; }
    if (k === '##') o += `<h2 class="sec">${esc(L && b[2] ? b[2] : b[1])}</h2>`;
    else if (k === '###') o += `<h3 class="sub">${esc(L && b[2] ? b[2] : b[1])}</h3>`;
    else if (k === '!') o += `<p class="rub">${tx(b)}</p>`;
    else if (k === 'ANT') o += `<p class="ant"><span class="r">Ant.</span> ${tx(b)}</p>`;
    else if (k === 'SMALL') o += `<p class="small">${tx(b)}</p>`;
    else if (k === 'Q') o += `<p><i>${tx(b)}</i></p>`;
    else if (k === 'VS') o += `<p class="vs">${br(tx(b))}</p>`;
    else if (k === 'DIV') o += `<p class="orn">✠</p>`;
    else if (k === 'LES') { const [en, pt] = (b[2] || '').split(' / '); o += `<h3 class="sub">${esc(L ? (pt || en) : en)}</h3><p class="ref c">${esc(L ? window.DWOffice.refPT(b[1]) : b[1])}</p><div class="bib" data-k="les" data-r="${esc(b[1])}"></div>`; }
    else if (k === 'LINK') { const [en, pt] = (b[2] || '').split(' / '); o += LNK(devLink(b[1]), L ? (pt || en) : en); }
    else o += `<p>${tx(b)}</p>`;
  }
  return o;
}
// on the page of a novena under way, or of the Dominican weeks, which day of it this is
function serieHTML(pi) {
  const S = serOf(state.dev + '/' + pi), T = S && tookOf(S.k), st = T && serState(T, E.iso(today()));
  if (st && T.a <= E.iso(today())) return `<div class="serie">${LX(`Days prayed: ${st.said} of ${T.n}`, `Dias rezados: ${st.said} de ${T.n}`)}${serDots(T, st)}</div>`;
  const d = today(), nv = state.dev === 'novenas' ? novenasOn(d).find(n => n.i === pi && !n.tomorrow) : null, op = state.dev === 'dominicana' ? opDays(d).find(x => x.i === pi && x.week) : null;
  if (!nv && !op) return '';
  const [n, len] = nv ? [nv.day, nv.len] : [op.week, 15];
  return `<div class="serie">${LX(`Today: ${n} of ${len}`, `Hoje: ${n}.º de ${len}`)}${dots(n, len)}</div>`;
}
// by kind, not by tradition: where a text comes from is told in its own heading and notes
const DEVLIB = [['Shorter Offices', 'Ofícios breves', ['family', 'diurnum', 'lady', 'completas']], ['Rosaries and Chaplets', 'Rosários e coroinhas', ['rosario', 'sarum-rosary', 'chaplet', 'saomiguel']], ['Prayers and Litanies', 'Orações e ladainhas', ['patrimonio', 'andrewes', 'diarias', 'oracoes', 'horas', 'ladainhas', 'eucaristia', 'exame', 'viasacra', 'lamentacoes', 'psalterio', 'brigida', 'auxiliadores']], ['Through the Year', 'Ao longo do ano', ['week', 'meses', 'novenas', 'advent', 'lent', 'ember']], ['Holy Week & Easter', 'Semana Santa e Páscoa', ['tenebrae-wed', 'tenebrae', 'tres-horas', 'easter-evening']], ['At Home', 'Em casa', ['oratorio', 'tradicoes']], ['Other Traditions', 'Outras tradições', ['coletanea', 'aossantos', 'ocidente', 'ordens', 'dominicana', 'oriente', 'copta']]];
const DEVSUB = () => LX('Shorter offices, rosaries and chaplets, prayers, litanies, the Jesus Psalter, the Way of the Cross, novenas, the months and the customs of the year', 'Ofícios breves, rosários e coroinhas, orações, ladainhas, o Saltério de Jesus, a Via Sacra, novenas, os meses e as tradições do ano');
// the Method (devotion 'metodo', built by tools/metodo.py): each moment of the day as a card with its steps in order;
// the card opens the whole sequence, a step opens it at that step; the moment of the hour comes first
function methodHTML(DD) {
  const M = DD.dev.metodo; if (!M) return '';
  const hn = hourNow(), now = [0, 1, 1, 1, 2, 2][hn]; // morning, during the day, night: by the Hour of this moment, which the mark names
  const AS = ['morning', 'day', 'night', 'eucharist', 'penance', 'dead', 'sick'];
  const order = [now, ...M.parts.map((_, i) => i).filter(i => i !== now)];
  return `<div class="mths">` + order.map(i => {
    const p = M.parts[i], steps = p.b.filter(b => b[0] === '##');
    return `<section class="mth${i === now ? ' now' : ''}" data-cor="${assunto(AS[i])[0]}"><button class="mhd" data-gt="#/dev/metodo/${i}">${medal(AS[i])}<span class="t">${esc(DX(p.t))}${i === now ? `<span class="ja">${LX('Now', 'Agora')} · ${esc(OTITLE[HRS[hn][1] || HRS[hn][0]])}</span>` : ''}${REG.tempo('d/metodo/' + i)}</span><span class="go">${LX('Pray', 'Rezar')} ${SV.arrow}</span></button>` +
      (steps.length ? `<ol class="mst">${steps.map(b => { const lab = (isPT() ? b[2] : b[1]); return `<li><button data-gt="#/dev/metodo/${i}" data-seek="${esc(lab)}">${esc(lab.replace(/^\d+\.\s*/, ''))}</button></li>`; }).join('')}</ol>` : '') + `</section>`;
  }).join('') + `</div>`;
}
// the Devocionário: the prayers of every devotion, classified by subject (devotions.json 'devoc', built by tools/devocionario.py);
// a subject opens to its prayers, and each opens its page at the prayer (SEEK); a field finds a prayer by its words
const DVOPEN = new Set();
function devocHTML(DD) {
  const G = DD.devoc || [], n = c => c.items.length;
  return REG.filtro() + `<div class="dvf"><input type="search" id="dvq" placeholder="${LX('Find a prayer', 'Procurar uma oração')}" autocomplete="off" enterkeyhint="search"></div>` +
    G.map(g => `<section class="dvg"><h2 class="label">${esc(DX(g.g))}</h2><div class="grupo">${g.cats.map(c => `<details class="dvc" data-c="${c.id}" data-cor="${assunto(c.id)[0]}"${DVOPEN.has(c.id) ? ' open' : ''}><summary>${medal(c.id)}<span class="t">${esc(DX(c.t))}<small>${n(c)} · ${esc(c.items.slice(0, 3).map(it => DX(it.t)).join(', '))}${n(c) > 3 ? '…' : ''}</small></span><span class="ar">${SV.arrow}</span></summary><div class="dvl">${c.items.map(it =>
      `<button class="dvi" data-c="${c.id}" data-gt="${esc(it.r)}"${it.h ? ` data-seek="${esc(DX(it.h))}"` : ''}><span class="t">${esc(DX(it.t))}${it.s ? `<small>${esc(DX(it.s))}</small>` : ''}</span><span class="ar">${SV.arrow}</span></button>`).join('')}</div></details>`).join('')}</div></section>`).join('') +
    `<p class="note c small dvnone" hidden>${LX('No prayer found with these words.', 'Nenhuma oração encontrada com estas palavras.')}</p>`;
}
function devocBind(A) {
  A.querySelectorAll('details.dvc').forEach(d => d.addEventListener('toggle', () => { if (A.querySelector('#dvq').value.trim() || REG.filtrando()) return; d.open ? DVOPEN.add(d.dataset.c) : DVOPEN.delete(d.dataset.c); }));
  const q = A.querySelector('#dvq');
  q.oninput = () => {
    const toks = NORM(q.value).split(' ').filter(Boolean), fil = REG.filtrando(); let any = false;
    A.querySelectorAll('section.dvg').forEach(g => {
      let gv = false;
      g.querySelectorAll('details.dvc').forEach(d => {
        let cv = false;
        d.querySelectorAll('.dvi').forEach(b => { const ok = REG.passa(b.dataset.c, b.dataset.gt) && (!toks.length || toks.every(tk => (' ' + NORM(b.textContent) + ' ').includes(' ' + tk))); b.hidden = !ok; cv = cv || ok; });
        const title = toks.length && toks.every(tk => (' ' + NORM(d.querySelector('summary .t').firstChild.textContent) + ' ').includes(' ' + tk));
        if (title) d.querySelectorAll('.dvi').forEach(b => { b.hidden = !REG.passa(b.dataset.c, b.dataset.gt); cv = cv || !b.hidden; });
        d.hidden = !cv; d.open = toks.length ? cv : fil ? cv && g.closest('#app').querySelectorAll('.dvi:not([hidden])').length < 25 : DVOPEN.has(d.dataset.c); gv = gv || cv;
      });
      g.hidden = !gv; any = any || gv;
    });
    const z = A.querySelector('.dvnone'); z.hidden = any; z.textContent = !any && fil && !toks.length ? LX('Nothing here yet: the star at the top of a prayer keeps it among the favourites.', 'Ainda não há nada aqui: a estrela no alto de uma oração a guarda entre as favoritas.') : LX('No prayer found with these words.', 'Nenhuma oração encontrada com estas palavras.');
  };
  REG.filtroBind(A, q.oninput); if (REG.filtrando()) q.oninput();
}
function devPage() {
  if (state.dev === 'santo') return santoPage();
  const A = $('#app'), DD = E.D.dev;
  if (!DD) { A.innerHTML = `<p class="rub">${t('Devotions')}: data not loaded.</p>`; return; }
  if (!state.dev || !DD.dev[state.dev]) {
    const [bl, bf] = backFrom(t('Today'), () => go(state.date)), mode = UI.devv === 'books' || UI.devv === 'theme' ? UI.devv : 'method';
    let o = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANOK('dev')}<div class="nm">${LX('Prayer Book', 'Devocionário')}</div><div class="rk">${mode === 'method' ? LX('The prayers of the Christian, in order, for each moment', 'As orações do cristão, em ordem, para cada momento') : mode === 'theme' ? LX('Every prayer of this book, by subject', 'Todas as orações deste livro, por assunto') : DEVSUB()}</div></div>`;
    o += segHTML('devv', [['method', LX('Method', 'Método')], ['theme', LX('By subject', 'Por assunto')], ['books', LX('Devotions', 'Devoções')]], mode, 'id="devvseg"');
    if (mode === 'method') o += methodHTML(DD);
    else if (mode === 'books') o += DEVLIB.map(([en, pt, ks]) => { const K = ks.filter(k => DD.dev[k]); return K.length ? `<h2 class="label">${isPT() ? pt : en}</h2><div class="devs">${devSet(K.map(k => devCard(k, null)), 1)}</div>` : ''; }).join('');
    else o += devocHTML(DD);
    o += `<p class="note c small">${t('Devotions proper to the day are also shown on the day’s page.')}</p>`;
    A.innerHTML = o;
    A.querySelector('[data-back]').onclick = bf;
    A.querySelectorAll('[data-k="devv"]').forEach(b => b.onclick = () => { UI.devv = b.dataset.v; save(); devPage(); }); thumbs(A);
    A.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { if (b.dataset.seek) SEEK = b.dataset.seek; location.hash = b.dataset.gt; });
    if (mode === 'theme') devocBind(A);
    A.querySelectorAll('.mths [data-seek]').forEach(b => b.onclick = e => { e.stopPropagation(); SEEK = b.dataset.seek; location.hash = b.dataset.gt; });
    return;
  }
  const v = DD.dev[state.dev], P = v.parts, hoje = P.length > 1 ? devHoje(state.dev).filter(i => P[i]) : []; if (state.devPart == null && hoje.length) state.devPart = hoje[0];
  const pi = state.devPart != null && P[state.devPart] ? state.devPart : 0, part = P[pi], [bl, bf] = voltaFrom() || backFrom(LX('Prayer Book', 'Devocionário'), () => { location.hash = '#/dev'; });
  let o = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANOK(state.dev)}<div class="nm">${esc(DX(v.title))}</div>${v.sub ? `<div class="rk">${esc(DX(v.sub))}</div>` : ''}${serieHTML(pi)}</div>`;
  if (P.length > 1) o += `<div class="devparts" data-cor="${assunto(state.dev)[0]}">${P.map((p, i) => `<button data-dp="${i}" class="${i === pi ? 'on' : ''}">${esc(DX(p.t))}${hoje.includes(i) ? ` <small class="hj">${state.dev === 'copta' ? LX('Now', 'Agora') : t('Today')}</small>` : ''}</button>`).join('')}</div>`;
  o += `<div class="ohctl"><button class="btn sm tocbtn" data-toc>${SV.list} ${t('Contents')}</button><button class="btn sm" data-exp>${SV.share} ${t('Export')}</button></div>`;
  o += `<p class="tpol">${REG.tempo('d/' + state.dev + '/' + pi)}</p><div class="ctbt">${CON.botao(state.dev, pi)}</div><div class="tomar" id="tomar"></div>${state.dev === 'exame' && pi === 1 ? REG.exameSeg() : ''}${part.b.some(b => b[0] === 'MODO') ? metSeg() : ''}`;
  // the part's title heads the text, unless the text opens with that same heading
  const b0 = part.b[0], opens = b0 && b0[0] === '##' && [b0[1], b0[2]].some(x => x && x.trim().toLowerCase() === String(DX(part.t)).trim().toLowerCase());
  o += `<article class="office" id="officeText">${P.length > 1 && DX(part.t) && !opens ? `<h2 class="sec">${esc(DX(part.t))}</h2>` : ''}${(DEVGP = !/^tenebrae/.test(state.dev), devBlocks(part.b))}</article>` + (state.dev === 'oratorio' ? '' : doneBarHTML());
  A.innerHTML = o;
  enhance($('#officeText')); choices($('#officeText'), keepScroll(devPage));
  A.querySelector('[data-back]').onclick = bf;
  A.querySelector('[data-toc]').onclick = openContents; A.querySelector('[data-exp]').onclick = exportSheet;
  A.querySelectorAll('[data-dp]').forEach(b => b.onclick = () => { location.hash = `#/dev/${state.dev}/${b.dataset.dp}`; });
  A.querySelectorAll('[data-contas]').forEach(b => b.onclick = () => { location.hash = b.dataset.contas; });
  A.querySelectorAll('#officeText [data-gt]').forEach(b => b.onclick = () => { location.hash = b.dataset.gt; });
  if (state.dev === 'exame') { REG.exameBind(A); thumbs(A); }
  if (A.querySelector('#metseg')) { A.querySelectorAll('#metseg button').forEach(b => { b.setAttribute('aria-pressed', b.classList.contains('on')); b.onclick = () => { store.set('metodo', b.dataset.v); keepScroll(devPage)(); }; }); thumbs(A); }
  const on = A.querySelector('.devparts .on'); if (on) on.parentElement.scrollLeft = on.offsetLeft - 20;
  setupReading($('#officeText'), DX(v.title));
  doneBar();
  wake(true);
}
// ---------- views: the Hymns ----------
function hymnFirst(h) { const strip = v => v.replace(/<span class="r">.*?<\/span>/g, '').replace(/<[^>]+>/g, '\n'); const v = (h.html || []).map(strip).find(x => /^\s*1\.\s/.test(x)) || (h.html || []).map(strip).find(x => x.trim().length > 20 && !/Vide|or:/.test(x)) || ''; return (v.split('\n').map(x => x.trim()).filter(Boolean)[0] || '').replace(/^\d+\.\s*/, '').replace(/[,;:.!]$/, ''); }

let HL = null;
const HGPT = { '& ITS ANNIVERSARY': 'DEDICAÇÃO DE UMA IGREJA', ADVENT: 'ADVENTO', APRIL: 'ABRIL', AUGUST: 'AGOSTO', CHRISTMASTIDE: 'TEMPO DO NATAL', DECEMBER: 'DEZEMBRO', EASTERTIDE: 'TEMPO PASCAL', FEBRUARY: 'FEVEREIRO', JANUARY: 'JANEIRO', JULY: 'JULHO', JUNE: 'JUNHO', LENT: 'QUARESMA', MARCH: 'MARÇO', MAY: 'MAIO', NOVEMBER: 'NOVEMBRO', OCTOBER: 'OUTUBRO', 'OF APOSTLES': 'COMUM DOS APÓSTOLOS', 'OF CONFESSORS': 'COMUM DOS CONFESSORES', 'OF DOCTORS OF THE CHURCH': 'COMUM DOS DOUTORES', 'OF HOLY MEN & WOMEN': 'COMUM DOS SANTOS E SANTAS', 'OF MARTYRS': 'COMUM DOS MÁRTIRES', 'OF THE BLESSED VIRGIN MARY': 'COMUM DE NOSSA SENHORA', 'OF VIRGINS': 'COMUM DAS VIRGENS', PASSIONTIDE: 'TEMPO DA PAIXÃO', SEPTEMBER: 'SETEMBRO', TRINITYTIDE: 'TEMPO DA TRINDADE' };
const HG = g => isPT() ? (HGPT[g] || g) : g;
const HKEY = s => s.replace(/^(O|Ó|A|À) /, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function hymnList() {
  if (HL) return HL;
  const H = D.hymns.hymns, seen = new Set();
  HL = Object.entries(H).filter(([, h]) => hymnFirst(h)).filter(([, h]) => { const id = h.title + '|' + hymnFirst(h); if (seen.has(id)) return false; seen.add(id); return true; })
    .map(([k, h]) => ({ k, en: hymnFirst(h), la: h.title, g: HG(h.group || ''), m: h.meter || '', tx: (h.title + ' ' + hymnFirst(h) + ' ' + HG(h.group || '') + ' ' + (h.meter || '')).toLowerCase() }))
    .sort((x, y) => HKEY(x.en).localeCompare(HKEY(y.en), LOC()));
  return HL;
}
// ---------- constancy, the rule, favourites ----------
// a day counts for constancy when Mattins or Evensong was prayed (the two principal Offices of the book)
function streaks() {
  const L = logAll(), ok = di => { const x = L[di]; return !!(x && (x.mattins || x.evensong)); }, tdi = E.iso(today());
  let cur = 0; for (let d = today(); ; d = E.add(d, -1)) { const di = E.iso(d); if (ok(di)) cur++; else if (di !== tdi) break; if (cur > 3660) break; }
  return cur;
}
// the rule: what the reader has taken on to pray each day (keys of the log); empty, the Today page counts the six Hours
const ruleAll = () => { const R = store.get('rule', []); return Array.isArray(R) ? R.filter(x => typeof x === 'string') : []; };
const ANGR = 'text:angelus';   // the Angelus, said by itself or inside an Hour
const RULECOLS = () => LOGCOLS().filter(c => c[0] !== 'dev');
const RULEOK = x => typeof x === 'string' && (RULECOLS().some(c => c[0] === x) || /^dev:[a-z][a-z-]{1,30}(\/\d{1,2})?$/.test(x) || x === ANGR);
// beside the columns, a devotion: "dev:key" (whole: the part of the day) or "dev:key/part". Those of the week and of the month follow the calendar
const RULEDAY = { week: d => d.getUTCDay(), andrewes: d => d.getUTCDay(), meses: d => d.getUTCMonth() };
function ruleSet(k, on) { const R = ruleAll().filter(x => x !== k); if (on) R.push(k); const C = RULECOLS().map(c => c[0]); store.set('rule', C.filter(c => R.includes(c)).concat(R.filter(x => !C.includes(x)))); }
function ruleDev(r) { const m = /^dev:([a-z-]+)(?:\/(\d+))?$/.exec(r), v = m && E.D.dev && E.D.dev.dev[m[1]]; return v && (m[2] == null || v.parts[+m[2]]) ? { k: m[1], i: m[2] == null ? null : +m[2], v } : null; }
function ruleName(r) { if (r === ANGR) return t('The Angelus'); const c = RULECOLS().find(x => x[0] === r); if (c) return c[1]; const x = ruleDev(r); return !x ? null : x.i != null && x.v.parts.length > 1 ? DX(x.v.parts[x.i].t) : DX(x.v.title); }
// a part named like an Hour (the Little Office of Our Lady) takes its book's name beside it
const ruleFull = r => { const n = ruleName(r), x = ruleDev(r); return x && Object.values(OTITLE).concat(t('Lauds'), 'Laudes', 'Prima', 'Prime').includes(n) ? `${n} (${DX(x.v.title)})` : n; };
// where it is kept in the log of a day, and whether it was prayed then
function ruleSub(r, di) { const x = ruleDev(r); return x.k + '/' + (x.i != null ? x.i : RULEDAY[x.k] ? RULEDAY[x.k](E.parse(di)) : 0); }
function ruleHas(di, r) { if (r === ANGR) return !!logHas(di, 'dev', ANGR); const x = ruleDev(r); return !x ? !!logHas(di, r) : x.i != null ? !!logHas(di, 'dev', x.k + '/' + x.i) : Object.keys(logDay(di).dev || {}).some(s => s.startsWith(x.k + '/')); }
function ruleHref(r) {
  if (r === 'rosary') return CON.hrefHoje();   // the beads, at the mysteries of the day; the whole text is one tap inside
  if (r === 'bible') return '#/missa/' + E.iso(today());
  if (r === 'meditation') return '#/med';
  if (r === ANGR) return '#/text/angelus';
  const x = ruleDev(r); return x.v.parts.length > 1 ? '#/dev/' + (x.i == null && !RULEDAY[x.k] && devHoje(x.k)[0] != null ? x.k + '/' + devHoje(x.k)[0] : ruleSub(r, E.iso(today()))) : '#/dev/' + x.k;
}
// what the page of a devotion puts in the rule: the Rosaries are the Rosary; Family Prayer and the Diurnum are Hours, which the rule has already
function ruleOfPage(k, i) {
  if (k === 'rosario' || k === 'sarum-rosary' || k === 'chaplet') return 'rosary';
  if (devLog(k, i)[0] !== 'dev' || k === 'family' && !i) return null;
  return 'dev:' + k + (E.D.dev.dev[k].parts.length === 1 || k === 'meses' || k === 'andrewes' || k === 'week' && i < 7 ? '' : '/' + i);
}
// in the Profile, the devotions of the rule and the series under way: only what the reader has taken on
function regraLista() {
  const R = ruleAll().filter(r => r === ANGR || ruleDev(r)), Q = tookNow().filter(T => !serState(T, E.iso(today())).done);
  return (R.length ? `<div class="rdevs">${R.map(r => { const x = ruleDev(r); return `<div class="rdev"><a href="${ruleHref(r)}">${esc(ruleName(r))}${x && x.i != null && x.v.parts.length > 1 ? `<small>${esc(DX(x.v.title))}</small>` : ''}</a><button class="btn sm ghost" data-tira="${esc(r)}">${LX('Take out', 'Tirar')}</button></div>`; }).join('')}</div>` : '') +
    `<p class="note">${LX('To add a devotion, open its page and touch “Put in my rule”.', 'Para acrescentar uma devoção, abra a página dela e toque em “Pôr na minha regra”.')}</p>` +
    (Q.length ? `<h2 class="label">${LX('Taken up', 'Em curso')}</h2><div class="rdevs">${Q.map(T => { const S = serOf(T.k); return `<div class="rdev"><a href="#/dev/${T.k}">${esc(S.nm)}<small>${esc(serSay(S, T, serState(T, E.iso(today()))))}</small></a></div>`; }).join('')}</div>` : '');
}
// ---------- series taken up: a novena, the Dominican weeks, the Thirty Days' Prayer (localStorage['dwdo.took']) ----------
// {k: 'novenas/3', a: first day, n: how many, h: the Hour (log column) at whose end it is offered, i?: the id of its intention}. The days prayed are read from the log, never kept twice:
// a missed day changes nothing, the number goes by the prayers said
const TOOKOK = x => !!x && typeof x === 'object' && /^[a-z][a-z-]{1,30}\/\d{1,2}$/.test(x.k) && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x.a) && Number.isInteger(x.n) && x.n > 0 && x.n <= 60 && HRS.some(h => h[2] === x.h);
const tookAll = () => { const Q = store.get('took', []); return Array.isArray(Q) ? Q.filter(TOOKOK) : []; };
// two takings of one devotion may come together from a copy: the one under way is taken before one completed or still to begin, else the last
const tookOf = k => { const di = E.iso(today()), Q = tookAll().filter(x => x.k === k).sort((x, y) => x.a < y.a ? 1 : -1); const c = Q.find(T => T.a <= di); return (c && (!serState(c, di).done || Q[0] === c) ? c : Q[0]) || null; };
const tookNow = () => [...new Set(tookAll().map(x => x.k))].filter(serOf).map(tookOf);
// what may be taken up: its name, its length, its weekday if it is kept weekly, and its next proper day
function serOf(k) {
  const [key, i] = k.split('/'), v = E.D.dev && E.D.dev.dev[key], p = v && v.parts[+i]; if (!p) return null;
  const S = { k, key, i: +i, nm: DX(p.t), n: 9, take: LX('Begin this novena', 'Começar esta novena'), fim: LX('The novena is complete.', 'A novena está completa.') };
  if (key === 'novenas' && p.nov || k === 'auxiliadores/2') {
    if (k === 'auxiliadores/2') S.nm = LX('Novena of the Fourteen Holy Helpers', 'Novena dos Catorze Santos Auxiliadores');
    S.r = p.nov || { md: '08-08' }; const [a, b] = novSpan(S.r, today().getUTCFullYear()); S.n = E.diff(b, a) + 1; return S;
  }
  if (k === 'dominicana/0') return Object.assign(S, { n: 15, w: 2, take: LX('Begin the fifteen Tuesdays', 'Começar as quinze terças-feiras'), fim: LX('The fifteen Tuesdays are complete.', 'As quinze terças-feiras estão completas.') });
  if (k === 'dominicana/1') return Object.assign(S, { n: 15, w: 6, take: LX('Begin the fifteen Saturdays', 'Começar os quinze sábados'), fim: LX('The fifteen Saturdays are complete.', 'Os quinze sábados estão completos.') });
  if (k === 'oracoes/7') return Object.assign(S, { n: 30, take: LX('Begin the thirty days', 'Começar os trinta dias'), fim: LX('The thirty days are complete.', 'Os trinta dias estão completos.') });
  return null;
}
// the next first day of its own in the calendar, today not counted
function serProprio(S) {
  const h = today();
  if (S.r) return [0, 1].map(j => novSpan(S.r, h.getUTCFullYear() + j)[0]).find(a => a > h) || null;
  if (S.w != null) for (let n = 1, d = E.add(h, 1); n < 400; n++, d = E.add(d, 1)) if (opDays(d).some(x => x.i === S.i && x.week === 1)) return d;
  return null;
}
// how it stands on a day: said (days prayed up to it), num (the number of the day), hoje (prayed that day), done, on (the day it was completed), falha (a day was missed)
function serState(T, di) {
  const L = logAll(), S = serOf(T.k), D0 = Object.keys(L).filter(x => x >= T.a && x <= di && L[x].dev && L[x].dev[T.k] && (!S || S.w == null || E.parse(x).getUTCDay() === S.w)).sort().slice(0, T.n);
  const said = D0.length, hoje = D0.includes(di), last = D0[said - 1], passo = S && S.w != null ? 7 : 1;
  const due = last ? E.iso(E.add(E.parse(last), passo)) : T.a;
  const over = !!(S && S.r && S.r.from && said < T.n && di > T.a.slice(0, 4) + '-' + S.r.to);   // one with fixed dates ends with them
  return { over, said, hoje, num: Math.min(T.n, hoje ? said : said + 1), done: said >= T.n, on: said >= T.n ? last : null, falha: said < T.n && !hoje && due < di };
}
// the series to be prayed (or prayed) on a day
const serDia = di => tookNow().map(T => ({ T, S: serOf(T.k), st: serState(T, di) })).filter(({ T, S, st }) => T.a <= di && (st.hoje || !st.done && !st.over && (S.w == null || E.parse(di).getUTCDay() === S.w)));
const serNum = (S, n) => S.w === 2 ? LX('Tuesday ' + n, n + '.ª terça-feira') : S.w === 6 ? LX('Saturday ' + n, n + '.º sábado') : LX('day ' + n, n + '.º dia');
const noFim = h => { const i = HRS.find(x => x[2] === h), nm = OTITLE[i[1] || i[0]]; return LX('at the end of ' + nm, 'no fim ' + (/s$/.test(nm) ? 'das ' : 'da ') + nm); };
const serDia1 = a => { const d = E.parse(a); return PDAY(E.md(d)) + (d.getUTCFullYear() !== today().getUTCFullYear() ? LX(', ', ' de ') + d.getUTCFullYear() : ''); };
function serSay(S, T, st) {
  if (T.a > E.iso(today())) return LX(`Begins on ${serDia1(T.a)}, ${noFim(T.h)}`, `Começa em ${serDia1(T.a)}, ${noFim(T.h)}`);
  return `${serNum(S, st.num).replace(/^./, x => x.toUpperCase())} ${LX('of', 'de')} ${T.n}, ${noFim(T.h)}`;
}
const serDots = (T, st) => `<span class="nove${T.n > 15 ? ' long' : ''}" role="img" aria-label="${LX(`${st.said} prayed of ${T.n}`, `${st.said} rezados de ${T.n}`)}">${Array.from({ length: T.n }, (_, i) => `<i class="${i < st.said ? 'f' : i === st.said && !st.hoje ? 'h' : ''}"></i>`).join('')}</span>`;
const serCard = ({ T, S, st }) => devRow('#/dev/' + T.k, S.key, esc(S.nm), st.hoje ? FEITA() + esc(st.done ? S.fim : `${serNum(S, st.num)} ${LX('of', 'de')} ${T.n}`) : esc(st.falha ? LX('Go on from where you stopped: ', 'Continuar de onde parou: ') + `${serNum(S, st.num)} ${LX('of', 'de')} ${T.n}` : serSay(S, T, st)), serDots(T, st));
// at the end of the Hour chosen, before "Concluir": a row that opens the prayer of the day and comes back here
// an Hour begun before midnight: until five the series at its end still belongs to that day (SERDI: the devotion opened from there, and its day)
let SERDI = null;
const serDe = k => SERDI && SERDI.k === k && nowHour() < 5 && E.iso(E.add(E.parse(SERDI.di), 1)) === E.iso(today()) ? SERDI.di : E.iso(today());
function serieHora() {
  const N = $('#tomadas'); if (!N) return;
  const h = HOURCOL[state.curHour || state.office], hd = E.iso(state.date), L = isToday(state.date) || nowHour() < 5 && E.iso(E.add(state.date, 1)) === E.iso(today()) ? serDia(hd).filter(x => x.T.h === h) : [];
  N.innerHTML = L.map(({ T, S, st }) => `<a class="lnk" data-volta href="#/dev/${T.k}"><span>${st.hoje ? FEITA() : ''}${esc(S.nm)}, ${esc(serNum(S, st.num))}${GS.on ? '' : INT.linha(T.i)}</span>${SV.arrow}</a>`).join('');
  N.querySelectorAll('a').forEach((a, i) => a.addEventListener('click', () => { SERDI = { k: L[i].T.k, di: hd }; }));
  N.setAttribute('aria-label', LX('Taken up', 'Em curso'));
}
// on the page of a devotion: take it up, how it stands, lay it down; and the rule
function serieDraw() {
  const B = $('#tomar'), txt = state.view === 'text'; if (!B || state.view !== 'dev' && !txt) return;
  const k = txt ? 'text' : state.dev, i = txt ? 0 : state.devPart || 0, S = !txt && serOf(k + '/' + i), T = S && tookOf(S.k), di = serDe(k + '/' + i), st = T && serState(T, di), r = txt ? ANGR : ruleOfPage(k, i), on = r && ruleAll().includes(r);
  let o = '';
  if (T && (st.done || st.over)) o += st.on === di ? '' : `<p>${esc(st.done ? S.fim : LX('The days of this novena are past.', 'Os dias desta novena passaram.'))}</p>` + serBts(S);
  else if (T) {
    const wait = S.w != null && !st.hoje && T.a <= di && today().getUTCDay() !== S.w;
    o += `<p>${st.hoje ? FEITA() + esc(`${serNum(S, st.num)} ${LX('of', 'de')} ${T.n}`) : esc(serSay(S, T, st))}${INT.linha(T.i)}</p>` + (st.falha && !wait ? `<button class="btn sm" data-segue>${LX('Go on from where you stopped', 'Continuar de onde parou')}</button>` : '') +
      `<button class="btn sm ghost" data-toma>${LX('Change the Hour or the intention', 'Mudar a Hora ou a intenção')}</button><button class="btn sm ghost" data-larga>${LX('Lay down', 'Deixar')}</button>`;
  } else if (S) o += `<button class="btn sm" data-toma>${esc(S.take)}</button>`;
  if (r && (!S || on)) o += `<button class="btn sm ghost" data-regra aria-pressed="${!!on}">${on ? SV.check + ' ' + LX('In my rule', 'Na minha regra') : LX('Put in my rule', 'Pôr na minha regra')}</button>`;
  B.innerHTML = o;
  const H = $('#app .ohead'), old = H && H.querySelector('.serie'), novo = txt ? '' : serieHTML(i);
  if (old) old.outerHTML = novo; else if (H && novo) H.insertAdjacentHTML('beforeend', novo);
  if (!S && !r) return;
  const q = (s, f) => { const x = B.querySelector(s); if (x) x.onclick = f; };
  q('[data-toma]', () => tomarSheet(S, T));
  q('[data-segue]', () => { const x = $('#officeText'); x.scrollIntoView({ behavior: RM || UI.mov === false ? 'auto' : 'smooth', block: 'start' }); });
  q('[data-regra]', () => { ruleSet(r, !on); serieDraw(); const x = B.querySelector('[data-regra]'); if (x) x.focus({ preventScroll: true }); toast(on ? LX('Removed from your rule', 'Tirado da sua regra') : LX('Added to your rule', 'Acrescentado à sua regra')); });
  serBind(B, S);
}
const serBts = () => `<button class="btn sm ghost" data-denovo>${LX('Begin again', 'Começar de novo')}</button><button class="btn sm ghost" data-larga>${LX('Lay down', 'Deixar')}</button>`;
function serBind(B, S) {
  const l = B.querySelector('[data-larga]'), n = B.querySelector('[data-denovo]');
  if (l) l.onclick = () => {
    // a second tap confirms, unless it is already complete: the first day is not kept once it is laid down
    if (!n && !l.classList.contains('arm')) { l.classList.add('arm'); l.textContent = LX('Tap again to lay down', 'Toque de novo para deixar'); setTimeout(() => { if (l.isConnected) { l.classList.remove('arm'); l.textContent = LX('Lay down', 'Deixar'); } }, 4000); return; }
    store.set('took', tookAll().filter(x => x.k !== S.k)); doneBar(); toast(LX('Laid down. What was prayed stays in the log.', 'Deixada. O que foi rezado permanece no registro.'));
  };
  if (n) n.onclick = () => tomarSheet(S, null, tookOf(S.k));
}
// at the foot of the page, once the prayer is marked: which day it was, or that the whole is complete
function serieFim(box, done) {
  const { S, T, st } = done && serAqui() || {}; if (!st || !st.done) return;
  box.insertAdjacentHTML('beforeend', `<div class="serfim"><p>${esc(S.fim)}${INT.linha(T.i)}</p>${serBts(S)}</div>`);
  serBind(box, S);
}
// the series of the page open, when it was prayed today
function serAqui() { const S = state.view === 'dev' && E.D.dev && serOf(state.dev + '/' + (state.devPart || 0)), T = S && tookOf(S.k), di = S && serDe(S.k), st = T && T.a <= di && serState(T, di); return st && st.hoje ? { S, T, st } : null; }
const serieDia = () => { const x = serAqui(); return x && !x.st.done ? `${serNum(x.S, x.st.num)} ${LX('of', 'de')} ${x.T.n}` : ''; };
// the sheet: at the end of which Hour, and from which day. With T, only the Hour is changed; after a complete one (antes), it begins anew
function tomarSheet(S, T, antes) {
  const di = E.iso(today()), P = [];
  if (!T) {
    // begun today, unless what was prayed today belongs to the one just completed; a weekly one, on its next day
    let a = today(); if (antes && serState(antes, di).hoje) a = E.add(a, 1); while (S.w != null && a.getUTCDay() !== S.w) a = E.add(a, 1);
    P.push([E.iso(a), E.iso(a) === di ? t('Today') : S.w != null ? fmtS(a) : LX('Tomorrow', 'Amanhã')]);
    // completed and laid down today: what was prayed today belongs to that one
    if (S.w == null && P[0][0] === di && logHas(di, 'dev', S.k)) P.push([E.iso(E.add(a, 1)), LX('Tomorrow', 'Amanhã')]);
    // one with fixed dates is not begun outside them
    if (S.r && S.r.from) P.splice(0, 9, ...P.filter(([x]) => x.slice(5) >= S.r.from && x.slice(5) <= S.r.to));
    const b = serProprio(S); if (b && !P.some(x => x[0] === E.iso(b))) P.push([E.iso(b), LX('On its own day, ', 'No dia próprio, ') + serDia1(E.iso(b))]);
  }
  let h = (T || antes || {}).h || 'evensong', a = T ? T.a : P[0][0];
  const row = (n, L, v) => `<div class="alts escolha" role="group" aria-label="${esc(n)}">${L.map(([x, l]) => `<button class="alt${x === v ? ' on' : ''}" data-${L === P ? 'a' : 'h'}="${x}" aria-pressed="${x === v}">${esc(l)}</button>`).join('')}</div>`;
  const lh = LX('Offered at the end of', 'Aparece no fim de'), la = LX('Starting', 'A partir de');
  openSheet(T ? LX('Change the Hour or the intention', 'Mudar a Hora ou a intenção') : S.take, `<p class="escn">${esc(S.nm)}</p><div class="fldl">${lh}</div>${row(lh, HRS.map(x => [x[2], OTITLE[x[1] || x[0]]]), h)}${T ? '' : `<div class="fldl">${la}</div>${row(la, P, a)}<p class="escn">${LX('If a day is missed, go on from where you stopped.', 'Se faltar um dia, continue de onde parou.')}</p>`}<div class="intq"></div><div class="lact"><button class="btn solid" data-sim>${T ? LX('Keep', 'Guardar') : LX('Begin', 'Começar')}</button></div>`, b => {
    b.querySelectorAll('.escolha .alt').forEach(x => x.onclick = () => { if (x.dataset.h) h = x.dataset.h; else a = x.dataset.a; x.parentElement.querySelectorAll('.alt').forEach(y => { y.classList.toggle('on', y === x); y.setAttribute('aria-pressed', y === x); }); });
    const pega = INT.escolhe(b.querySelector('.intq'), (T || antes || {}).i);
    b.querySelector('[data-sim]').onclick = () => {
      // within the span of one with fixed dates (Saint Andrew's), only the days that are left
      const sp = S.r && S.r.from && !T ? [0, 1].map(j => novSpan(S.r, E.parse(a).getUTCFullYear() + j)).find(([x, y]) => E.parse(a) >= x && E.parse(a) <= y) : null;
      const N = { k: S.k, a, n: T ? T.n : sp ? E.diff(sp[1], E.parse(a)) + 1 : S.n, h }, i = pega(); if (i) N.i = i;
      store.set('took', tookAll().filter(x => x.k !== S.k).concat(N)); closeSheet(); doneBar(); toast(serSay(S, N, serState(N, di)));
    };
  });
}
// ---------- the devotions of a day, in the log: those of the rule, the series under way, and what else was prayed ----------
function logNome(s) {
  if (s === 'manual') return LX('Another devotion', 'Outra devoção');
  if (s === 'mart') return LX('The Roman Martyrology', 'Martirológio Romano');
  if (s.startsWith('text:')) return TEXTTITLES()[s.slice(5)] || s.slice(5);
  if (s.startsWith('contas:')) return CON.nome(s.slice(7));
  if (s.startsWith('hymn:')) { const h = D.hymns.hymns[s.slice(5)]; return h ? hymnFirst(h) : s.slice(5); }
  return ruleName('dev:' + s) || s;
}
// [key in the log, name, its series if it has one]
function diaLista(di) {
  const L = [], X = Object.keys(logDay(di).dev || {}), put = (s, n, x) => { if (!L.some(y => y[0] === s)) L.push([s, n, x || '']); };
  if (ruleAll().includes(ANGR)) put(ANGR, ruleName(ANGR));
  ruleAll().filter(r => ruleDev(r)).forEach(r => { const x = ruleDev(r), s = x.i == null && X.find(y => y.startsWith(x.k + '/')) || ruleSub(r, di); put(s, ruleName(r)); });
  serDia(di).forEach(({ T, S, st }) => put(T.k, S.nm, serNum(S, st.num)));
  X.forEach(s => put(s, logNome(s))); put('manual', logNome('manual'));
  return L;
}
function diaSheet(di) {
  const L = diaLista(di);
  openSheet(LX('Devotions', 'Devoções') + ' · ' + fmtS(E.parse(di)), L.map(([s, n, x]) => `<label class="tg"><span>${esc(n)}${x ? `<small>${esc(x)}</small>` : ''}</span><span class="sw ${logHas(di, 'dev', s) ? 'on' : ''}" data-s="${esc(s)}"></span></label>`).join(''), b => {
    b.querySelectorAll('[data-s]').forEach(x => x.parentElement.onclick = e => {
      e.preventDefault(); const on = !x.classList.contains('on'); logSet(di, 'dev', x.dataset.s, on); x.classList.toggle('on', on);
      const y = window.scrollY; logPage(); window.scrollTo(0, y); sheetBack = $(`.lc[data-d="${di}"][data-k="dev"]`);
    });
  });
}
// favourites: a text, a devotion, a hymn, a passage, or a day of the calendar (a saint, a day of the season), found again in the Library
const favAll = () => store.get('fav', []);
const favHas = k => favAll().some(f => f.k === k);
function favToggle(k) { const F = favAll(), on = !F.some(f => f.k === k); store.set('fav', on ? [{ k, at: Date.now() }, ...F] : F.filter(f => f.k !== k)); return on; }
const favBtn = k => `<button class="fav${favHas(k) ? ' on' : ''}" data-fav="${esc(k)}" aria-pressed="${favHas(k)}" aria-label="${esc(LX('Keep among the favourites', 'Guardar nos favoritos'))}">${SV.star}</button>`;
const dayKey = c => c.sanct ? 'day:S:' + c.sanct.title : 'day:T:' + c.t.name;
function favKey() {
  const v = state.view;
  if (v === 'text' && state.text) return '#/text/' + state.text;
  if (v === 'dev' && state.dev) return '#/dev/' + state.dev + '/' + (state.devPart || 0);
  if (v === 'hymns' && state.hymn) return '#/hymns/' + encodeURIComponent(state.hymn);
  if (v === 'bib' && state.ref) return '#/bib/' + encodeURIComponent(state.ref);
  // a page of the day is kept by its function, not its date: from the Library it opens on today. A meditation chosen in the list is kept itself
  if (v === 'missa' || v === 'mart') return '#/' + v;
  if (v === 'med') return state.medK ? `#/med/${state.medK}/${state.medI || 0}` : '#/med';
  if (v === 'sobre' && state.sob) return '#/sobre/' + state.sob;
  return null;
}
function favMount() { const k = favKey(), sp = $('#app .topbar > span:last-child'); if (k && sp && !sp.querySelector('.fav')) sp.innerHTML = favBtn(k); }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.fav'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const on = favToggle(b.dataset.fav); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  toast(on ? LX('Kept among the favourites, in the Library', 'Guardado nos favoritos, na Biblioteca') : LX('Taken from the favourites', 'Tirado dos favoritos'));
});
function bibLabel(ref) { const ps = /^Ps\s/.test(ref), psr = ref.replace(/^Ps\s+/, ''); return ps ? LX('Psalm ', 'Salmo ') + window.DWOffice.psPT(psr) : (isPT() ? window.DWOffice.refPT(ref) : ref.replace(/-/g, '–')); }
// the favourites as Library cards: [hash, title, sub, icon, colour]; the days are found in the coming year
function favCards(F = favAll()) {
  if (!F.length) return [];
  const dk = F.map(f => f.k).filter(k => k.startsWith('day:')), found = {};
  for (let i = 0, d = today(); dk.length && i < 400 && Object.keys(found).length < dk.length; i++, d = E.add(d, 1)) {
    const c = withOpt(false, () => E.celebration(d));
    [c.sanct ? 'day:S:' + c.sanct.title : null, 'day:T:' + c.t.name].forEach(k => { if (k && dk.includes(k) && !found[k]) found[k] = [d, c]; });
  }
  return F.map(({ k }) => {
    if (k.startsWith('day:')) {
      const x = found[k]; if (!x) return null;
      const [d, c] = x, nm = k.startsWith('day:S:') ? NM(c) : (isPT() ? E.ptTemporal(c.t.name).replace(/^./, s => s.toUpperCase()) : c.t.name);
      return ['#/' + E.iso(d), nm, isToday(d) ? t('Today') : LX('Next: ', 'Próximo: ') + fmtS(d)];
    }
    if (k.startsWith('#/text/')) { const x = k.slice(7), n = TEXTTITLES()[x]; return n ? [k, n, LX('Prayers and texts', 'Orações e textos')] : null; }
    if (k.startsWith('#/dev/')) { const [dk2, i] = k.slice(6).split('/'), DV = E.D.dev && E.D.dev.dev[dk2]; if (!DV) return null; const P = DV.parts[+i || 0] || DV.parts[0], many = DV.parts.length > 1; return [k, many ? DX(P.t) : DX(DV.title), many ? DX(DV.title) : t('Devotions')]; }
    if (k.startsWith('#/hymns/')) { const h = D.hymns.hymns[decodeURIComponent(k.slice(8))]; return h ? [k, hymnFirst(h), t('The Hymns')] : null; }
    if (k.startsWith('#/bib/')) { const r = decodeURIComponent(k.slice(6)); return [k, bibLabel(r), /^Ps\s/.test(r) ? t('The Psalter') : LX('Holy Scripture', 'Sagrada Escritura')]; }
    if (k === '#/missa') return ['#/missa/' + E.iso(today()), LX('Mass readings', 'Leituras da Missa'), LX('Of today', 'De hoje')];
    if (k === '#/mart') return ['#/mart/' + E.iso(today()), LX('The Roman Martyrology', 'Martirológio Romano'), LX('Of today', 'De hoje')];
    if (k === '#/med') return [k, LX('Meditation of the day', 'Meditação do dia'), LX('The Imitation of Christ', 'Imitação de Cristo')];
    // the names of these two come with their own files: until then the card has a plain one, and libPage draws it again
    const md = k.match(/^#\/med\/([a-z]+)\/(\d+)$/), sb = k.match(/^#\/sobre\/([a-z0-9-]+)$/);
    if (md) { const m = MEDS && MEDS.med[md[1]] && MEDS.med[md[1]][md[2]]; return MEDS && !m ? null : [k, m ? esc(LX(m.t[0], m.t[1])) : LX('Meditation', 'Meditação'), m ? medRef(m) : LX('The Imitation of Christ', 'Imitação de Cristo')]; }
    if (sb) { const pg = SOB && SOB.pages[sb[1]], L = isPT() ? 0 : 1; return SOB && !pg ? null : [k, pg ? esc(pg.n[L]) : sb[1].replace(/-/g, ' ').replace(/^./, x => x.toUpperCase()), pg && pg.e[L] ? esc(pg.e[L]) : LX('Saints and topics', 'Santos e temas')]; }
    return null;
  }).filter(Boolean);
}

// ---------- views: Profile and rule ----------
function avatarHTML(P) { return P.photo ? `<img class="pimg" src="${esc(P.photo)}" alt="">` : `<span class="pimg ini">${P.name && P.name.trim() ? esc(P.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()) : SV.user}</span>`; }
// a photo chosen on the device, cut square and made small (it is kept in this browser's storage)
function pickPhoto(cb) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
  i.onchange = () => { const f = i.files && i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const k = Math.max(S / im.width, S / im.height), w = im.width * k, h = im.height * k; c.getContext('2d').drawImage(im, (S - w) / 2, (S - h) / 2, w, h); cb(c.toDataURL('image/jpeg', 0.85)); }; im.onerror = () => toast(LX('This picture could not be read.', 'Não foi possível ler esta imagem.')); im.src = r.result; }; r.readAsDataURL(f); };
  i.click();
}
function mePage() {
  const A = $('#app'), P = store.get('profile', {}), R = ruleAll(), S = { cur: streaks() }, [bl, bf] = backFrom(t('Today'), () => go(today()));
  const ym = E.iso(today()).slice(0, 7), month = Object.entries(logAll()).filter(([k, x]) => k.startsWith(ym) && Object.keys(x).some(c => c !== 'ref')).length, M = +ym.slice(5);
  A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>` +
    `${PANO('terra', 'i:santo')}<div class="nm">${LX('Profile and rule', 'Perfil e regra')}</div><div class="rk">${LX('Kept on this device only', 'Fica guardado só neste aparelho')}</div></div>` +
    `<section class="prof"><button class="pav" data-photo aria-label="${esc(LX('Choose a photo', 'Escolher uma foto'))}">${avatarHTML(P)}</button><div class="pin"><input class="pnm" id="pnm" type="text" maxlength="60" autocomplete="name" aria-label="${esc(LX('Your name', 'Seu nome'))}" placeholder="${esc(LX('Your name', 'Seu nome'))}" value="${esc(P.name || '')}">` +
    `<p class="psub">${LX('The book', 'O livro')}: <i>Divine Worship: Daily Office</i> (NAE), ${LX('with the calendar of the Ordinariate in the United States', 'com o calendário adaptado ao Brasil (CNBB)')}.</p><p class="psub">${LX('The calendar follows the language (PT | EN, at the top).', 'O calendário acompanha o idioma (PT | EN, no alto).')}</p>` +
    `${P.photo ? `<button class="btn sm ghost" data-nophoto>${LX('Remove the photo', 'Tirar a foto')}</button>` : `<button class="btn sm ghost" data-photo>${LX('Choose a photo', 'Escolher uma foto')}</button>`}</div></section>` +
    `<h2 class="label">${LX('Constancy', 'Constância')}</h2>${month ? `<div class="stats"><div class="stat"><b>${month}</b><small>${LX('days with prayer in ', 'dias com oração em ')}${isPT() ? MON[M - 1].toLowerCase() : MON[M - 1]}</small></div>${S.cur > 1 ? `<div class="stat"><b>${S.cur}</b><small>${LX('days in a row, now', 'dias seguidos, agora')}</small></div>` : ''}</div>` : ''}` +
    `<p class="note">${LX('It is a help to memory, not a score. If a day is missed, begin again with the next Hour.', 'É ajuda à memória, não placar. Se faltou um dia, recomece na próxima Hora.')}</p>` +
    `<h2 class="label">${LX('My rule', 'Minha regra')}</h2><p class="note">${LX('Mark what you have taken on to pray each day. The Today page then counts it and reminds you of what is still to pray; with nothing marked, it counts the six Hours.', 'Marque o que você assumiu rezar todos os dias. A tela Hoje passa a contar isso e a lembrar o que ainda falta; sem nada marcado, conta as seis Horas.')}</p>` +
    `<div class="rulel">${RULECOLS().map(([k, l]) => `<label class="tg"><span>${esc(l)}</span><span class="sw ${R.includes(k) ? 'on' : ''}" data-rule="${k}"></span></label>`).join('')}</div>` + regraLista() + REG.perfil() +
    `<div class="lact"><a class="btn sm ghost" href="#/log">${SV.check} ${LX('Prayer log', 'Registro de orações')}</a><a class="btn sm ghost" href="#/journal">${SV.pen} ${LX('Journal', 'Diário')}</a></div>` +
    `<h2 class="label">${LX('Backup copy', 'Cópia de segurança')}</h2><p class="note">${LX('Your journal, prayer log, rule, novenas under way, intentions, favourites and settings live only on this device. Keep a copy in a file, and open it on another device to go on from there.', 'Diário, registro, regra, novenas em curso, intenções, favoritos e ajustes vivem só neste aparelho. Guarde uma cópia em arquivo e abra-a noutro aparelho para continuar de onde estava.')}</p>` +
    `<div class="lact"><button class="btn sm" data-bkout>${SV.share} ${LX('Keep a copy', 'Guardar uma cópia')}</button><button class="btn sm" data-bkin>${LX('Open a copy', 'Abrir uma cópia')}</button><input type="file" id="bkf" accept=".json,application/json" hidden></div>`;
  A.querySelector('[data-bkout]').onclick = () => { const o = {}; BKEYS.forEach(k => { const v = store.get(k, null); if (v != null) o[k] = v; }); saveFile(LX('daily-office-copy-', 'copia-do-oficio-') + E.iso(today()) + '.json', new Blob([JSON.stringify({ app: 'oficio', v: 1, date: E.iso(today()), data: o })], { type: 'application/json' })); };
  A.querySelector('[data-bkin]').onclick = () => $('#bkf').click();
  $('#bkf').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; let j = null; try { j = JSON.parse(await f.text()); } catch (x) {}
    if (!j || j.app !== 'oficio' || !j.data || typeof j.data !== 'object') { toast(LX('This file is not a copy of the Office', 'Este arquivo não é uma cópia do Ofício')); return; }
    bkRestore(j.data); toast(LX('Copy opened', 'Cópia aberta')); setTimeout(() => location.reload(), 900);
  };
  A.querySelector('[data-back]').onclick = bf;
  setTimeout(() => switches(A), 0);
  const nm = $('#pnm'); nm.oninput = () => { const Q = store.get('profile', {}); Q.name = nm.value; store.set('profile', Q); };
  A.querySelectorAll('[data-photo]').forEach(b => b.onclick = () => pickPhoto(url => { const Q = store.get('profile', {}); Q.photo = url; store.set('profile', Q); mePage(); toast(LX('Photo saved', 'Foto salva')); }));
  const np = A.querySelector('[data-nophoto]'); if (np) np.onclick = () => { const Q = store.get('profile', {}); delete Q.photo; store.set('profile', Q); mePage(); };
  A.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { location.hash = b.dataset.gt; }); if (!SOB) sobreLoad().then(x => { if (x && state.view === 'me' && (Object.keys(store.get('patrono', null) || {}).length || store.get('padroeiro', null))) keepScroll(mePage)(); });
  A.querySelectorAll('[data-tira]').forEach(b => b.onclick = () => { ruleSet(b.dataset.tira, false); const y = window.scrollY; mePage(); window.scrollTo(0, y); toast(LX('Removed from your rule', 'Tirado da sua regra')); });
  A.querySelectorAll('[data-rule]').forEach(x => x.parentElement.onclick = e => {
    e.preventDefault(); const k = x.dataset.rule, cur = ruleAll(), on = !cur.includes(k);
    ruleSet(k, on); x.classList.toggle('on', on);
  });
}

// a copy of what is kept on the device. Opening one adds to what is here: no day, note or favourite of this device is lost
const BKEYS = ['profile', 'rule', 'regra', 'patrono', 'padroeiro', 'took', 'intents', 'journal', 'log', 'fav', 'ui', 'opt', 'themeChosen'];
function bkRestore(X) {
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  if (obj(X.journal)) { const J = store.get('journal', {}); for (const k in X.journal) { const a = X.journal[k], b = J[k]; if (!/^\d{4}-\d\d-\d\d$/.test(k) || !a || typeof a.t !== 'string') continue; J[k] = !b || !b.t ? { t: a.t, u: +a.u || 0 } : b.t.includes(a.t) ? b : a.t.includes(b.t) ? { t: a.t, u: +a.u || 0 } : { t: b.t + '\n\n' + a.t, u: Date.now() }; } store.set('journal', J); }
  if (obj(X.log)) { const L = store.get('log', {}); for (const k in X.log) if (/^\d{4}-\d\d-\d\d$/.test(k) && obj(X.log[k])) { const c = L[k] || {}; L[k] = { ...X.log[k], ...c }; if (obj(X.log[k].dev)) L[k].dev = { ...Object.fromEntries(Object.entries(X.log[k].dev).filter(([x, ts]) => x.length <= 80 && !/[<>"]/.test(x) && typeof ts === 'number')), ...(c.dev || {}) };
    delete L[k].ref; const F = { ...(obj(X.log[k].ref) ? Object.fromEntries(Object.entries(X.log[k].ref).filter(([r, ts]) => r.length <= 80 && refKey(r) === r && ts > 0 && typeof ts === 'number')) : {}), ...(c.ref || {}) }; if (Object.keys(F).length) L[k].ref = F; if (!Object.keys(L[k]).length) delete L[k]; } store.set('log', L); }
  if (Array.isArray(X.fav)) { const F = store.get('fav', []); store.set('fav', F.concat(X.fav.filter(f => f && typeof f.k === 'string' && !F.some(g => g.k === f.k)))); }
  if (obj(X.profile)) { const P = store.get('profile', {}), Q = X.profile; if (!P.name && typeof Q.name === 'string') P.name = Q.name.slice(0, 60); if (!P.photo && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(Q.photo || '')) P.photo = Q.photo; store.set('profile', P); }
  // the rule of this device stays; the devotions of the copy's rule are added to it. The series: those not here yet, by devotion and first day
  if (Array.isArray(X.rule)) { const R = ruleAll(), C = X.rule.filter(x => RULEOK(x) && !R.includes(x) && (!R.length || /^(dev|text):/.test(x))); if (C.length) store.set('rule', R.concat([...new Set(C)])); }
  if (Array.isArray(X.took)) { const Q = tookAll(); X.took.filter(TOOKOK).forEach(({ k, a, n, h, i }) => { if (!Q.some(q => q.k === k && q.a === a)) Q.push({ k, a, n, h, ...(typeof i === 'string' && /^[\w-]{1,40}$/.test(i) ? { i } : {}) }); }); store.set('took', Q); }
  if (Array.isArray(X.intents)) INT.restore(X.intents);
  REG.guarda(X);
  const short = v => typeof v === 'boolean' || typeof v === 'string' && v.length <= 80 && !/[<>]/.test(v);
  if (obj(X.ui)) {
    const U = X.ui, o = {}, was = store.get('ui', {});
    if (/^(auto|light|dark|sepia)$/.test(U.theme)) o.theme = U.theme; if (U.fs >= 14 && U.fs <= 28) o.fs = +U.fs; if (U.lh >= 1.2 && U.lh <= 2.2) o.lh = +U.lh; if (/^(pt|en)$/.test(U.lang)) o.lang = U.lang;
    for (const k of ['just', 'wake', 'mov', 'vib']) if (typeof U[k] === 'boolean') o[k] = U[k];
    if (typeof U.dots === 'boolean') o.dots = U.dots; if (/^(semana|tempo)$/.test(U.terco)) o.terco = U.terco; if ([0, 1, 3, 5].includes(U.sil)) o.sil = U.sil; if ([0, 7, 15, 30].includes(U.exa)) o.exa = U.exa; if ([2, 5, 10, 20].includes(U.qt)) o.qt = U.qt; if (/^(62|op|)$/.test(U.pen)) o.pen = U.pen; if (/^(grade|lista)$/.test(U.calv)) o.calv = U.calv; if (/^(uso|62)$/.test(U.santo)) o.santo = U.santo; if (Number.isInteger(U.cantoTom) && Math.abs(U.cantoTom) <= 7) o.cantoTom = U.cantoTom; if ([.6, .75, .9, 1, 1.15, 1.3, 1.5].includes(U.cantoVel)) o.cantoVel = U.cantoVel;
    if ([.75, 1, 1.25, 1.5, 1.75, 2].includes(U.ouvVel)) o.ouvVel = U.ouvVel; if (typeof U.ouvVoz === 'string' && U.ouvVoz.length <= 120) o.ouvVoz = U.ouvVoz;
    if (U.met) o.met = 1; if (/^(62|no)$/.test(U.mass)) o.mass = U.mass; if (/^(method|theme|books)$/.test(U.devv)) o.devv = U.devv; if (/^(morning|evening)$/.test(U.deadHour)) o.deadHour = U.deadHour;
    if (obj(U.v)) o.v = { ...(was.v || {}), ...Object.fromEntries(Object.entries(U.v).filter(([k, v]) => k.length <= 60 && k !== '__proto__' && short(v))) };
    if (obj(U.rem)) o.rem = Object.fromEntries(Object.entries(U.rem).filter(([k, v]) => /^[a-z]{2,12}$/.test(k) && /^\d\d:\d\d$/.test(v)));
    store.set('ui', { ...was, ...o }); if (X.themeChosen) store.set('themeChosen', true);
  }
  if (obj(X.opt)) { const o = store.get('opt', {}); for (const k in OPT0) if (!/^(region|lang)$/.test(k) && typeof X.opt[k] === typeof OPT0[k] && short(X.opt[k])) o[k] = X.opt[k]; store.set('opt', o); }
}

// ---------- views: Journal ----------
// a note of one's prayer for each day, kept on the device (localStorage['dwdo.journal'] = {date: {t, u}})
// JADD: a line that "Anotar" brings to the page. It stands after what is already there, only if it is not there yet, and is kept once something is written
let JADD = null;
function journalPage() {
  const A = $('#app'), tdi = E.iso(today()), di = state.jd && state.jd <= tdi ? state.jd : tdi, d = E.parse(di), J = store.get('journal', {}), [bl, bf] = backFrom(t('Today'), () => go(today()));
  const cur = (J[di] && J[di].t) || '', add = JADD; let pre = add && !cur.includes(add) ? (cur.trim() ? cur.trimEnd() + '\n\n' : '') + add + '\n' : null; JADD = null;
  const others = Object.keys(J).filter(k => k !== di && J[k] && J[k].t).sort().reverse(), pv = E.iso(E.add(d, -1)), nx = di < tdi ? E.iso(E.add(d, 1)) : null;
  const hint = () => LX('It is saved as you write, on this device only.', 'Fica salvo enquanto você escreve, só neste aparelho.');
  A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>` +
    `${PANO('noite', 'i:meditacao')}<div class="nm">${LX('Journal', 'Diário')}</div><div class="rk">${LX('Notes of one’s prayer, day by day', 'Notas da oração, dia a dia')}</div></div>` +
    `<div class="lnav"><button class="btn sm" data-jd="${pv}" aria-label="${esc(LX('Previous day', 'Dia anterior'))}">${SV.left}</button><b>${esc(d.toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }))}</b><button class="btn sm" ${nx ? `data-jd="${nx}"` : 'disabled'} aria-label="${esc(LX('Next day', 'Dia seguinte'))}">${SV.arrow}</button></div>` +
    `<div class="jdia"><b>${esc(NM(withOpt(false, () => E.plan(d, 'morning')).c))}</b><a href="#/${di}">${LX('The Office of the day', 'O Ofício do dia')}</a><a href="#/missa/${di}">${LX('Mass readings', 'Leituras da Missa')}</a></div>` +
    `<textarea class="jtext" id="jtext" rows="8" aria-label="${esc(LX('The note of this day', 'A nota deste dia'))}" placeholder="${esc(di === tdi ? LX('What stayed with you from today’s prayer…', 'O que ficou da oração de hoje…') : LX('What stayed with you from this day’s prayer…', 'O que ficou da oração deste dia…'))}">${esc(pre || cur)}</textarea>` +
    `<p class="jst" id="jst">${J[di] && J[di].u ? LX('Saved', 'Salvo') + ' · ' + hhmm(J[di].u) : hint()}</p>` +
    `<p class="note">${LX('A word on the prayer of the day: a verse that stayed, an intention, a grace asked or received. The notes can be read again here, day by day, or kept as a text file.', 'Uma palavra sobre a oração do dia: um versículo que ficou, uma intenção, uma graça pedida ou recebida. As notas podem ser relidas aqui, dia a dia, ou guardadas num arquivo de texto.')}</p>` +
    (others.length ? `<h2 class="label">${LX('Other days', 'Outros dias')}</h2><div class="jlist">${others.slice(0, 90).map(k => `<a class="jrow" href="#/journal/${k}"><b>${esc(fmtS(E.parse(k)))}</b><span>${esc(J[k].t.replace(/\s+/g, ' ').slice(0, 140))}</span></a>`).join('')}</div>` : '') +
    (Object.keys(J).length ? `<div class="lact"><button class="btn sm ghost" data-jx>${SV.dl} ${LX('The journal as text (.txt)', 'O diário em texto (.txt)')}</button></div>` : '');
  A.querySelector('[data-back]').onclick = bf;
  A.querySelectorAll('[data-jd]').forEach(b => b.onclick = () => { document.documentElement.dataset.dir = b.dataset.jd > di ? 'fwd' : 'back'; location.hash = '#/journal/' + b.dataset.jd; });
  const ta = $('#jtext'); let tm = null;
  const flush = () => { clearTimeout(tm); tm = null; const J2 = store.get('journal', {}), v = ta.value, was = J2[di] ? J2[di].t : ''; if (v === was || v === pre) return; if (v.trim()) J2[di] = { t: v, u: Date.now() }; else delete J2[di]; store.set('journal', J2); const s = $('#jst'); if (s) s.textContent = v.trim() ? LX('Saved', 'Salvo') + ' · ' + hhmm(Date.now()) : hint(); };
  ta.oninput = () => { pre = null; clearTimeout(tm); tm = setTimeout(flush, 500); };
  ta.onblur = flush;
  if (add) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); ta.scrollTop = ta.scrollHeight; }
  const x = A.querySelector('[data-jx]'); if (x) x.onclick = () => { flush(); const J2 = store.get('journal', {}); saveFile(LX('prayer-journal.txt', 'diario-de-oracao.txt'), new Blob([Object.keys(J2).sort().map(k => fmt(E.parse(k)) + '\n' + J2[k].t.trim()).join('\n\n') + '\n'], { type: 'text/plain;charset=utf-8' })); };
}

// ---------- views: My intentions (app/intencoes.js) ----------
const INT = window.DWInt({ E, $, esc, store, LX, LOC, SV, today, toast, backFrom, openSheet, pano: () => PANOK('int'), drawn: () => afterRender() });

// ---------- views: Library ----------
// All that can be opened outside the order of the day, by kind: what is prayed, what is read, what is consulted
const BIBLE = [['Gen', 'Genesis', 'Gênesis', 50], ['Ex', 'Exodus', 'Êxodo', 40], ['Lev', 'Leviticus', 'Levítico', 27], ['Num', 'Numbers', 'Números', 36], ['Deut', 'Deuteronomy', 'Deuteronômio', 34], ['Josh', 'Joshua', 'Josué', 24], ['Judg', 'Judges', 'Juízes', 21], ['Ruth', 'Ruth', 'Rute', 4], ['1 Sam', '1 Samuel', '1 Samuel', 31], ['2 Sam', '2 Samuel', '2 Samuel', 24], ['1 Kings', '1 Kings', '1 Reis', 22], ['2 Kings', '2 Kings', '2 Reis', 25], ['1 Chron', '1 Chronicles', '1 Crônicas', 29], ['2 Chron', '2 Chronicles', '2 Crônicas', 36], ['Ezra', 'Ezra', 'Esdras', 10], ['Neh', 'Nehemiah', 'Neemias', 13], ['Tob', 'Tobit', 'Tobias', 14], ['Jdt', 'Judith', 'Judite', 16], ['Esth', 'Esther', 'Ester', 16], ['Job', 'Job', 'Jó', 42], ['Ps', 'Psalms', 'Salmos', 150], ['Prov', 'Proverbs', 'Provérbios', 31], ['Eccles', 'Ecclesiastes', 'Eclesiastes', 12], ['Song', 'Song of Songs', 'Cântico dos Cânticos', 8], ['Wis', 'Wisdom', 'Sabedoria', 19], ['Sir', 'Sirach', 'Eclesiástico', 51], ['Is', 'Isaiah', 'Isaías', 66], ['Jer', 'Jeremiah', 'Jeremias', 52], ['Lam', 'Lamentations', 'Lamentações', 5], ['Bar', 'Baruch', 'Baruc', 6], ['Ezek', 'Ezekiel', 'Ezequiel', 48], ['Dan', 'Daniel', 'Daniel', 14], ['Hos', 'Hosea', 'Oseias', 14], ['Joel', 'Joel', 'Joel', 3], ['Amos', 'Amos', 'Amós', 9], ['Obad', 'Obadiah', 'Abdias', 1], ['Jon', 'Jonah', 'Jonas', 4], ['Mic', 'Micah', 'Miqueias', 7], ['Nah', 'Nahum', 'Naum', 3], ['Hab', 'Habakkuk', 'Habacuc', 3], ['Zeph', 'Zephaniah', 'Sofonias', 3], ['Hag', 'Haggai', 'Ageu', 2], ['Zech', 'Zechariah', 'Zacarias', 14], ['Mal', 'Malachi', 'Malaquias', 4], ['1 Mac', '1 Maccabees', '1 Macabeus', 16], ['2 Mac', '2 Maccabees', '2 Macabeus', 15],
  ['Mt', 'Matthew', 'Mateus', 28], ['Mk', 'Mark', 'Marcos', 16], ['Lk', 'Luke', 'Lucas', 24], ['Jn', 'John', 'João', 21], ['Acts', 'Acts', 'Atos dos Apóstolos', 28], ['Rom', 'Romans', 'Romanos', 16], ['1 Cor', '1 Corinthians', '1 Coríntios', 16], ['2 Cor', '2 Corinthians', '2 Coríntios', 13], ['Gal', 'Galatians', 'Gálatas', 6], ['Eph', 'Ephesians', 'Efésios', 6], ['Phil', 'Philippians', 'Filipenses', 4], ['Col', 'Colossians', 'Colossenses', 4], ['1 Thes', '1 Thessalonians', '1 Tessalonicenses', 5], ['2 Thes', '2 Thessalonians', '2 Tessalonicenses', 3], ['1 Tim', '1 Timothy', '1 Timóteo', 6], ['2 Tim', '2 Timothy', '2 Timóteo', 4], ['Tit', 'Titus', 'Tito', 3], ['Philem', 'Philemon', 'Filêmon', 1], ['Heb', 'Hebrews', 'Hebreus', 13], ['Jas', 'James', 'Tiago', 5], ['1 Pet', '1 Peter', '1 Pedro', 5], ['2 Pet', '2 Peter', '2 Pedro', 3], ['1 Jn', '1 John', '1 João', 5], ['2 Jn', '2 John', '2 João', 1], ['3 Jn', '3 John', '3 João', 1], ['Jude', 'Jude', 'Judas', 1], ['Rev', 'Revelation', 'Apocalipse', 22]];
// ---------- views: the Meditation of the day ----------
// The Imitation of Christ, a short passage for each season (data/meditations.json, built by tools/meditations_imitatio.py).
// The season decides the theme; the day of the season decides the passage, in turn.
function medKey(d) {
  const t = withOpt(false, () => E.celebration(d)).t, f = t.f;
  if (t.season === 'Advent') return 'advent';
  if (t.season === 'Christmas') return 'christmas';
  if (t.season === 'Epiphany') return 'epiphany';
  if (t.season === 'Pre-Lent') return 'prelent';
  if (t.season === 'Lent') return t.passiontide ? 'passion' : 'lent';
  if (t.season === 'Easter') return d >= f.pent ? 'pentecost' : d >= f.asc ? 'ascension' : 'easter';
  const n = E.diff(d, f.corpus); if (n >= 0 && n < 7) return 'corpus';
  return E.iso(d).slice(5) >= '11-01' ? 'last' : 'trinity';
}
function medPick(d) { // [season, day of the season]: after Trinity the count runs from Trinity Sunday
  const k = medKey(d); let a = d;
  if (k === 'trinity') a = withOpt(false, () => E.celebration(d)).t.f.trin;
  else for (let i = 0; i < 70; i++) { const p = E.add(a, -1); if (medKey(p) !== k) break; a = p; }
  return [k, E.diff(d, a)];
}
let MEDS = null;
// beside it, Dom Guéranger from Septuagesima to Pentecost (data/guer.json, tools/guer_build.py), by the same key of season and day; after Easter the day is counted from Easter (guerKey). The reader chooses
// (UI.v.med); without a choice, or on a day he has no passage for, the Imitation. Either is the one meditation of the day: the log has a single mark for it
let GUER = null;
const MEDLOAD = () => Promise.all([doLoad('meditations.json'), doLoad('guer.json')]).then(([M, G]) => { GUER = G; return MEDS = M; });
// where the Ascension is kept on the Sunday (Brazil): from the Wednesday to the Friday before it, easter/39 to 41; on the Saturday, the Vigil (easter/38); after it, the days of the week as in the octave
function guerKey(d) {
  const F = withOpt(false, () => E.celebration(d)).t.f, n = E.diff(d, F.E), dom = E.diff(F.asc, F.E) === 42;
  if (n < 0) return d < F.sept ? null : medPick(d).join('/');
  if (n > 49) return null;
  if (n === 49) return 'pentecost/0';
  if (dom && n >= 38) return n < 41 ? 'easter/' + (n + 1) : n === 41 ? 'easter/38' : 'ascension/' + (n === 42 ? 0 : n - 39);
  return n < 39 ? 'easter/' + n : 'ascension/' + (n - 39);
}
const guerDe = d => { const k = GUER && guerKey(d); return k ? GUER.d[k] : null; };
const guerN = d => { const F = withOpt(false, () => E.celebration(d)).t.f; return [E.diff(d, F.sept) + 1, E.diff(F.pent, F.sept) + 1]; }; // which of the days it is, and of how many
const medDe = (M, d) => { const [k, n] = medPick(d); return UI.v.med === 'guer' && guerDe(d) || M.med[k][n % M.med[k].length]; };
const medP = m => LX(m.en, m.pt).split('\n\n').map(x => `<p>${esc(x)}</p>`).join('');
function guerEspera(d) { // when his passages are next, in one line
  const f = y => withOpt(false, () => E.celebration(new Date(Date.UTC(y, 0, 20)))).t.f, y = d.getUTCFullYear(); let F = f(y); if (d > F.pent) F = f(y + 1);
  const [a, b] = [F.sept, F.pent].map(x => x.toLocaleDateString(LOC(), { day: 'numeric', month: 'long', timeZone: 'UTC' })), Y = F.E.getUTCFullYear();
  return LX(`Dom Guéranger, with the season: from ${a} to ${b}, ${Y}.`, `Dom Guéranger, conforme o tempo: de ${a} a ${b} de ${Y}.`);
}
const medSeason = (M, k) => M.seasons.find(s => s.k === k);
const medRef = m => m.v ? LX('Dom Guéranger, The Liturgical Year, ', 'Dom Guéranger, O Ano Litúrgico, ') + LX(m.ch[0], m.ch[1]) : isPT() ? `Imitação de Cristo, livro ${['', 'I', 'II', 'III', 'IV'][m.ref[0]]}, cap. ${m.ref[1]}` : `The Imitation of Christ, Book ${['', 'I', 'II', 'III', 'IV'][m.ref[0]]}, ch. ${m.ref[1]}`;
function medHomeHTML(d) {
  const [k] = medPick(d), di = E.iso(d);
  return devRow(`#/med/${di}`, 'med', `<span id="medTitle">${LX('Meditation of the day', 'Meditação do dia')}</span>`, logHas(di, 'meditation') ? LX('Read today', 'Lida hoje') : `<span id="medAutor">${LX('The Imitation of Christ', 'Imitação de Cristo')}</span>`);
}
function medHomeFill(d) { MEDLOAD().then(M => { const el = $('#medTitle'); if (!M || !el) return; const m = medDe(M, d), au = $('#medAutor'); el.textContent = LX(m.t[0], m.t[1]); if (au && m.v) au.textContent = 'Dom Guéranger'; const z = $('#favz'), h = LIG.favHoje(d); if (z && z.innerHTML !== h) { z.innerHTML = h; bindCommon(d, z); } }); }
// the penance of a day: the law, and what may be done by devotion (penitencia.js)
const PEN = window.DWPen(E);
// what is proper to the Order of Preachers (op.js)
const OPR = window.DWOP(E);
// short ways between things that already exist (ligacoes.js): the line of the Psalter's week and the year, favourites on Today, the sheet of a day's sign, the Christian East beside the Hour, the meditation and the prayers of the hours in the fold
const TOM = window.DWTom({ E, LX, esc, SV, doLoad, enhance, refresca: readingRefresh });
const LIG = window.DWLig({ TOM, E, $, esc, LX, SV, OTITLE, OPT, withOpt, isToday, devRow, devSet, assuntoDe, favAll, favCards, asksL, asks, openSheet, enhance, MEDLOAD, medDe, medP, medRef, UI, PEN, setPen, thumb });
// how the day was determined (motivos.js), what to pray in a season or with a saint (rezar.js), the month as a list (callista.js)
const MOT = window.DWMotivos({ E, $, esc, LX, SV, isPT, withOpt, NM, CT, fmtS, PDAY, rankLine, openSheet, optMem });
// the customs of the forgotten feasts of the West (costumes.js)
const COS = window.DWCostumes({ E, LX, FX, esc, SV, doLoad, riqHTML, icon: (k, n) => DWArt.icon(k, n), dia: d => withOpt(false, () => E.plan(d, 'morning')).c });
const REZ = window.DWRezar({ E, $, esc, LX, SV, isPT, DX, HG, withOpt, today, isToday, hymnList, novenasOn, serState, tookNow, FX });
// the beads (contas.js): the prayer cord, the guided Rosary and the other crowns; at its end a crown is marked as the page of its devotion is
const CON = window.DWContas({ E, $, esc, LX, SV, isPT, UI, store, save, today, segHTML, thumbs, devHoje, enhance, devBlocks: B => (DEVGP = true, devBlocks(B)), devLog, devFeita, logHas, doneBar, doneBarHTML, serDe, switches, wake, assunto, devRow, devSet, PANO, FEITA, backFrom, ajustes: readingSheet, devNome: x => { const [k, i] = x.split('/'), v = E.D.dev && E.D.dev.dev[k]; return v ? DX(v.parts[+i || 0].t) || DX(v.title) : ''; },
  refNome: r => isPT() ? window.DWOffice.refPT(r) : r.replace(/-/g, '–'), pronta: () => afterRender(),
  volta: x => backFrom(...x) });
const GUA = window.DWGuardar({ E, $, esc, LX, isPT, withOpt, today, doLoad, openSheet, toast, SITE, optMem, optMems, litData, noBody, refKey, sobreLoad, devsFor, ISAPP: () => ISAPP(), nomeLivro: n => BIBLE[n - 1][isPT() ? 2 : 1], state: () => state,
  // the picture of the day, in the size this screen takes, in each of its formats
  figura: d => { const c = withOpt(false, () => E.plan(d, 'morning')).c, x = pictureFor(c, d, artKey(c)); if (!x) return []; const F = {}, px = (innerWidth < 720 ? 250 : 370) * (window.devicePixelRatio || 1); for (const [, f, e, w] of picHTML(x).matchAll(/(img\/[^\s,"]+\.(\w+)) (\d+)w/g)) (F[e] = F[e] || []).push([+w, f]); return Object.values(F).map(L => { L.sort((a, b) => a[0] - b[0]); return (L.find(y => y[0] >= px) || L[L.length - 1])[1]; }); } });
// a rule of life (regra.js): the rule of Newman, how much time one has, the patron of the year, the quiet after the Lessons, the filters of the Prayer Book
const GRU = window.DWGrupo({ E, $, esc, LX, SV, OPT, UI, state: () => state, OTITLE, FORMNM, openSheet, closeSheet, toast, today, fmtS, FRAMED, redesenha: () => keepScroll(office)() });
const DEP = window.DWDepois({ $, esc, LX, SV, E, today, fmtS, hhmm, toast, logHas, refHas, INT, alvo: logTargets, marcar, desmarcar, segue: oQueSegue, nota: notaDe, anotar,
  chave: () => state.view === 'office' ? posKeyOf(state.date, state.office, state.curHour === state.office ? null : state.curHour) : location.hash, primeira: () => !Object.keys(logAll()).length,
  falta: g => completasNaHora() && logHas(g.di, 'evensong') && !logHas(g.di, 'compline') ? OTITLE.compline : '', nomeTodo: g => g.name + (completasNaHora() ? LX(' and ', ' e ') + OTITLE.compline : ''),
  serie: serieDia, depois: (b, done) => { serieFim(b, done); serieDraw(); serieHora(); } });
const REG = window.DWRegra({ NORM: s => NORM(s), assuntoDe, ruleHas, ruleHref, ruleFull, ruleSet, serDia, serNum, serState, logHas, devFeita, HOURCOL, E, $, esc, LX, LOC, isPT, SV, UI, store, save, today, isToday, openSheet, closeSheet, toast, backFrom, PANO, ruleAll, ruleSet, segHTML, thumb, switches, logAll, sobreLoad, SOBI: () => SOB, HRS, OTITLE, hourNow, hourHref, devsFor, DX, devRow, favAll, withOpt, doLoad, PDAY, state: () => state, dev: () => E.D.dev ? Promise.resolve() : DEVLATE || Promise.resolve() });
// the words of the saint on Today, and the images to share (imagem.js)
const IMG = window.DWImagem({ E, $, esc, LX, isPT, SV, NM, today, doLoad, openSheet, closeSheet, toast, saveFile, plainName, FRAMED, segHTML, thumb, state: () => state, plano: (d, o) => withOpt(false, () => E.plan(d, o)),
  dia: d => { const c = withOpt(false, () => E.plan(d, 'morning')).c, s = saintsOf(d).main; return { nome: NM(c), grau: [rankLine(c), seasonOf(c)].filter(Boolean).join(' · '), data: fmt(d).replace(/^./, x => x.toUpperCase()), lit: colourOf(c), art: artKey(c), n: advWeek(d), pagina: celKey(c, d), santo: s, santoNome: s ? SN(s) : '', santoGrau: s ? calRank(s.c[0]) : '' }; } });
// the chant and the listening (canto.js, ouvir.js). trad: the site's translation of a sung text, by its blocks in the book
const CAN = window.DWCanto({ $, esc, LX, SV, UI, save, segHTML, thumb, backFrom, PANO, trad: ([s, L]) => { const O = window.DWOffice.ordLang()[s]; return L.map(n => `<p>${O[n - 1].h}</p>`).join(''); } });
window.DWOuvir({ $, esc, LX, SV, isPT, openSheet, closeSheet, segHTML, BIBLE, UI, save });
const CAT = window.DWCatec({ $, esc, LX, SV, isPT, NORM: s => NORM(s), backFrom, PANO, GLOSS: window.DWGloss, doLoad, SOBI: () => SOB, calmo: () => RM || UI.mov === false, pronta: () => afterRender(), redraw: () => { if (state.view === 'search' && SDRAW) SDRAW(); } });
// the cards of the traditions (tradicoes.js); the feasts of each, with the next day on which it keeps them, come from the reference feasts
const TRD = window.DWTradicoes({ $, esc, LX, SV, isPT, backFrom, PANO, doLoad, RM: () => RM, prontas: () => !!(FEST && SOB), junto: () => Promise.all([festLoad(), sobreLoad()]), pronta: () => afterRender(), nomeDe: k => sobHas(k) ? ['#/sobre/' + k, FX(SOB.pages[k].n), FX(SOB.pages[k].m)] : null,
  festas: L => { const M = {}, d0 = today(); for (let i = 0; i < 366; i++) { const d = E.add(d0, i); refsOf(d, 1).forEach(r => { if (!M[r.id] && L.includes(r.id)) M[r.id] = [E.md(d), '#/' + E.iso(d), FX(r.n), fmtS(d)]; }); } return Object.values(M).sort((a, b) => a[0] < b[0] ? -1 : 1).map(x => x.slice(1)); } });
const SAN = window.DWSantos({ $, esc, LX, SV, isPT, NORM: s => NORM(s), backFrom, PANO, segHTML, thumb, PDAY, SOBI: () => SOB, sobreLoad, pronta: () => afterRender() });
const CLIS = window.DWCalLista({ E, $, esc, LX, SV, isPT, withOpt, NM, t, today, optMem, colourOf, rankLine, obsIcons, dayPrayed, logAll, UI, LOC });
function medPage() {
  const A = $('#app');
  A.innerHTML = `<p class="note c">${LX('Loading…', 'Carregando…')}</p>`;
  MEDLOAD().then(M => {
    if (state.view !== 'med') return;
    if (!M) { A.innerHTML = `<p class="note c">${LX('The meditations could not be loaded.', 'Não foi possível carregar as meditações.')}</p>`; return; }
    let k, i, d = null;
    if (state.medK && Object.hasOwn(M.med, state.medK)) { k = state.medK; i = Math.min(Math.max(state.medI || 0, 0), M.med[k].length - 1); }
    else { d = state.medD ? E.parse(state.medD) : today(); const [kk, n] = medPick(d); k = kk; i = n % M.med[k].length; }
    const temG = d && guerDe(d), g = UI.v.med === 'guer' && temG, L = M.med[k], m = g || L[i], S = medSeason(M, k), [bl, bf] = voltaFrom() || backFrom(t('Today'), () => go(d || today()));
    state.medLog = d && !isToday(d) && d < today() ? E.iso(d) : E.iso(today());
    state.medName = LX(m.t[0], m.t[1]); state.medRef = medRef(m);
    // on the cover and at the foot of what is exported: the work and the author, not the Office
    state.medCredito = m.v ? LX('Dom Prosper Guéranger, The Liturgical Year', 'Dom Prosper Guéranger, O Ano Litúrgico') : LX('Thomas à Kempis, The Imitation of Christ, tr. William Benham (1874)', 'Tomás de Kempis, Imitação de Cristo, tradução desta edição');
    const nav = j => g ? (x => guerDe(x) ? '#/med/' + E.iso(x) : null)(E.add(d, j - i)) : j >= 0 && j < L.length ? `#/med/${k}/${j}` : null, pv = nav(i - 1), nx = nav(i + 1), GN = g ? guerN(d) : [i + 1, L.length];
    A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>` +
      `${PANO('roxo', 'vela')}<div class="of">${esc(LX(S.n[0], S.n[1]))}${g ? '' : ' · ' + esc(LX(S.th[0], S.th[1]))}</div><div class="nm">${esc(LX(m.t[0], m.t[1]))}</div><div class="rk">${esc(medRef(m))}</div>${d ? `<div class="dt">${esc(fmt(d))}</div>` : ''}</div>` +
      (temG ? segHTML('medautor', [['imit', LX('Imitation', 'Imitação')], ['guer', LX('Dom Guéranger, with the season', 'Dom Guéranger, conforme o tempo')]], g ? 'guer' : 'imit', `id="medautor" role="group" aria-label="${LX('Author of the meditation', 'Autor da meditação')}"`) : '') +
      `<div class="ohctl"><button class="btn sm" data-exp>${SV.share} ${t('Export')}</button></div><article class="office" id="officeText">${isPT() || g ? '' : `<p class="srcp">${esc(m.ch[0])}</p>`}${medP(m)}</article>` +
      doneBarHTML() +
      `<div class="lnav"><button class="btn sm" data-mn="${pv || ''}" ${pv ? '' : 'disabled'} aria-label="${LX('Previous meditation', 'Meditação anterior')}">${SV.left}</button><b>${GN[0]} ${LX('of', 'de')} ${GN[1]}</b><button class="btn sm" data-mn="${nx || ''}" ${nx ? '' : 'disabled'} aria-label="${LX('Next meditation', 'Próxima meditação')}">${SV.arrow}</button></div>` +
      (g ? `<p class="note">${esc(LX(`Dom Prosper Guéranger (1805–1875), L’Année liturgique: ${GUER.vol[m.v][0]}. Translated from the French for this edition; the title is ours. When he speaks of the Office or the Mass of the day, he means the Roman books of his time.`, `Dom Prosper Guéranger (1805 a 1875), L’Année liturgique: ${GUER.vol[m.v][1]}. Traduzido do francês para esta edição; o título é nosso. Quando ele fala do Ofício ou da Missa do dia, trata-se dos livros romanos do seu tempo.`))} <a href="${m.u}" target="_blank" rel="noopener">${LX('The French text', 'O texto francês')}</a></p>` :
      `<div class="lact"><button class="btn sm ghost" data-mall>${SV.list} ${LX('All the meditations of the year', 'Todas as meditações do ano')}</button></div>` +
      (d && GUER && !temG ? `<p class="note">${esc(guerEspera(d))}</p>` : '') +
      `<p class="note">${esc(LX('Thomas à Kempis, The Imitation of Christ, in the translation of William Benham (1874). A passage for each day, by the theme of the season.', 'Tomás de Kempis, Imitação de Cristo, traduzida do latim para esta edição. Um trecho para cada dia, conforme o tema do tempo litúrgico.'))}</p>`);
    A.querySelector('[data-back]').onclick = bf;
    A.querySelector('[data-exp]').onclick = exportSheet;
    A.querySelectorAll('[data-k="medautor"]').forEach(b => { b.setAttribute('aria-pressed', b.classList.contains('on')); b.onclick = () => { if (b.classList.contains('on')) return; UI.v.med = b.dataset.v; save(); medPage(); setTimeout(() => { const x = $('[data-k="medautor"].on'); if (x) x.focus({ preventScroll: true }); }, 60); }; }); thumbs(A);
    A.querySelectorAll('[data-mn]').forEach(b => b.onclick = () => { if (b.dataset.mn) location.hash = b.dataset.mn; });
    if (!g) A.querySelector('[data-mall]').onclick = () => openSheet(LX('The meditations of the year', 'As meditações do ano'), M.seasons.map(s => `<div class="bslbl">${esc(LX(s.n[0], s.n[1]))} · ${esc(LX(s.th[0], s.th[1]))}</div><div class="mlist">${M.med[s.k].map((x, j) => `<button data-mk="${s.k}/${j}" class="${s.k === k && j === i ? 'on' : ''}">${esc(LX(x.t[0], x.t[1]))}</button>`).join('')}</div>`).join(''),
      b => b.querySelectorAll('[data-mk]').forEach(x => x.onclick = () => { location.hash = '#/med/' + x.dataset.mk; }));
    enhance($('#officeText')); doneBar(); afterRender();
  });
}

// ---------- views: the Bible in the Office ----------
// What has been read of Scripture in the Hours marked as prayed in the log (the Lessons of Mattins and Evensong, the Psalms of Mattins,
// Evensong and Compline) and, in a tone of its own, on the pages of the Bible and of the Mass (log[date].ref). Beside it, what the Office reads in its two years.
const BPC = {}, FIXPS = {};
// the Psalms of a Minor Hour or of Compline, taken from the Hour as it is composed, in the choice the reader keeps there
function fixPs(p, hr) {
  const wk = hr !== 'compline' && UI.v['dayps-' + hr] === 'week' && E.D.dev, t = p.c.t, key = [hr, wk ? 1 : OPT.complinePs, p.date.getUTCDay(), !!t.easter, !!t.lent, !!t.ember].join(); if (FIXPS[key]) return FIXPS[key];
  const x = document.createElement('template'), at = (el, v) => el && [...el.children].find(y => y.dataset.v === v); p.office = hr === 'compline' ? hr : 'daytime'; p.form = null;
  x.innerHTML = window.DWOffice.render(p, hr === 'compline' ? null : hr);
  let o = at(x.content.querySelector(hr === 'compline' ? '.vg[data-k="complinePs"]' : `.vg[data-k="dayps-${hr}"]`), hr === 'compline' ? OPT.complinePs : wk ? 'week' : 'book');
  if (o && wk) { const g = o.querySelector('.vg'); o = at(g, g && g.dataset.def); }
  return (FIXPS[key] = [...(o || x.content).querySelectorAll('.bib[data-k="ps"]')].map(b => b.dataset.r));
}
function bpHour(di, off) { // {ch: ['b:c'], ps: [n], sp: [[book, c, v, c, v]]} for an Hour of a day, from the Office as composed; sp has the alternatives too
  const minor = off !== 'morning' && off !== 'evening', key = di + off + (minor ? OPT.complinePs + UI.v['dayps-' + off] + !!E.D.dev : OPT.psalter || ''); if (BPC[key]) return BPC[key];
  const B = window.DWBible, out = { ch: [], ps: [], sp: [] }, run = (x, put) => x.spans.forEach(s => { out.sp.push([x.book, ...s]); if (put) for (let c = s[0]; c <= s[2] && c - s[0] < 200; c++) put(c); });
  try {
    const p = withOpt(false, () => E.plan(E.parse(di), off === 'evening' || off === 'compline' ? off : 'morning'));
    if (!minor) (p.lessons || []).filter(Boolean).forEach(r => String(r).split(/\s+or\s+/).forEach((y, i) => { const x = B.parse(y); if (x) run(x, i ? null : c => out.ch.push(x.book + ':' + c)); }));
    (minor ? fixPs(p, off) : p.psalms || []).forEach(s => String(s).split(/\s+or\s+/).forEach((y, i) => y.split(/,\s*(?=\d)/).reduce((L, z) => { window.DWOffice.psJoin(L, z.trim()); return L; }, []).forEach(z => { const x = B.parse(E.psalmRef(z), 21); if (x) run(x, i ? null : n => out.ps.push(n)); })));
    // the Invitatory: Psalm 95, or Psalm 100 on Feasts and on the Sundays of Eastertide (Directory 13), unless an Anthem takes its place
    if (off === 'morning' && !p.anthem) { const n = p.cel.rank === 'Solemnity' || p.cel.rank === 'Feast' || p.cel.t.easter && p.cel.t.sunday ? 100 : 95; out.sp.push([21, n, 1, n, 999]); }
  } catch (e) { /* a day the engine cannot compose is skipped */ }
  return (BPC[key] = out);
}
// when the Office next says a Psalm or reads a passage, from the Hour of now and within the year: [[iso, i of HRS]]. A Psalm may have two answers,
// the next in the course (Mattins or Evensong) and the next in the Minor Hours or Compline. Reckoned in short runs, so that the page is never held
async function bibNext(P, stale) {
  const at = (c, v) => c * 1000 + Math.min(v, 999), hit = h => h.sp.some(s => s[0] === P.book && P.spans.some(q => at(s[1], s[2]) <= at(q[2], q[3]) && at(q[0], q[1]) <= at(s[3], s[4])));
  const ps = P.book === 21; let big = null, small = null;
  if (ps && DEVLATE && ['terce', 'sext', 'none'].some(h => UI.v['dayps-' + h] === 'week')) await DEVLATE;
  const d0 = today(), now = hourNow();
  for (let i = 0; i <= 731 && !(big && (!ps || small || i > 7)); i++) {
    if (i % 12 === 0) { await new Promise(r => setTimeout(r, 0)); if (stale()) return []; }
    const di = E.iso(E.add(d0, i));
    HRS.forEach(([off, hr], j) => {
      const major = off === 'morning' || off === 'evening'; if (i === 0 && j < now || (major ? big : !ps || small)) return;
      if (hit(bpHour(di, hr || off))) { if (major) big = [di, j]; else small = [di, j]; }
    });
  }
  return [big, small].filter(Boolean).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]);
}
const quandoDia = di => { const n = E.diff(E.parse(di), today()); return n === 0 ? LX('today', 'hoje') : n === 1 ? LX('tomorrow', 'amanhã') : E.parse(di).toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long', ...(n > 300 ? { year: 'numeric' } : {}), timeZone: 'UTC' }); };
function bibNextFill(P) {
  const box = $('#rezase'), gone = () => !box || !box.isConnected; if (gone()) return;
  bibNext(P, gone).then(L => {
    if (gone()) return; if (!L.length) { box.remove(); return; }
    box.innerHTML = `<span>${P.book === 21 ? LX('Said at', 'Reza-se em') : LX('Read at', 'Lê-se em')}</span>` + L.map(([di, j]) => `<a href="${hourHref(di, j)}">${esc(OTITLE[HRS[j][1] || HRS[j][0]])}, ${esc(quandoDia(di))}</a>`).join('');
  }).catch(() => box.remove());
}
// the next day and Hour for which the Office appoints a hymn, within two years, by the Hour as composed (hymnKeys of office.js), in the reader's choice of hymns.
// Reckoned once for all the hymns, in short runs; a hymn the book prints twice under two keys is one
let HNEXT = null;
const hymnId = h => h.title + '|' + hymnFirst(h);
function hinoTabela() {
  const d0 = today(), now = hourNow(), id = [E.iso(d0), now, JSON.stringify(OPT)].join(); if (HNEXT && HNEXT.id === id) return HNEXT.p;
  const p = (async () => {
    const M = {};
    for (let i = 0; i <= 731; i++) {
      if (i % 24 === 0) await new Promise(r => setTimeout(r, 0));
      const d = E.add(d0, i);
      HRS.forEach(([off, hr], j) => {
        if (hr || off !== 'morning' && off !== 'evening' || i === 0 && j < now) return;
        try { window.DWOffice.hymnKeys(withOpt(false, () => E.plan(d, off))).forEach(k => { const x = hymnId(D.hymns.hymns[k]); if (!M[x]) M[x] = [E.iso(d), j]; }); } catch (e) { /* a day the engine cannot compose is skipped */ }
      });
    }
    return M;
  })();
  HNEXT = { id, p }; return p;
}
function hinoFill(h) {
  const box = $('#rezase'); if (!box) return;
  hinoTabela().then(M => {
    const x = M[hymnId(h)]; if (!box.isConnected) return; if (!x) { box.remove(); return; }
    box.innerHTML = `<span>${LX('Next sung at', 'Próxima vez que se canta:')}</span><a href="${hourHref(...x)}">${esc(OTITLE[HRS[x[1]][0]])}, ${esc(quandoDia(x[0]))}</a>`;
  }).catch(() => box.remove());
}
let BPLECT = null;
function bpLect() { // the chapters the Office reads in two years (Years I and II of the lectionary)
  if (BPLECT) return BPLECT;
  const S = new Set(), a = withOpt(false, () => E.celebration(today())).t.f.A1;
  for (let d = a, i = 0; i < 731; i++, d = E.add(d, 1)) for (const off of ['morning', 'evening']) bpHour(E.iso(d), off).ch.forEach(x => S.add(x));
  return (BPLECT = S);
}
function bpRead() {
  const L = logAll(), ch = new Set(), ps = new Set(), out = new Set(); let days = 0; // out: 'b:c' read outside the Office, the Psalms among them
  Object.keys(L).forEach(di => {
    const x = L[di]; let any = false;
    [['mattins', 'morning'], ['evensong', 'evening'], ['compline', 'compline']].forEach(([c, off]) => { if (!x[c]) return; any = true; const h = bpHour(di, off); h.ch.forEach(y => ch.add(y)); h.ps.forEach(n => ps.add(n)); });
    if (any) days++;
    Object.keys(x.ref || {}).forEach(r => { const P = window.DWBible.parse(r); if (P) P.spans.forEach(s => { for (let c = s[0]; c <= s[2] && c - s[0] < 200; c++) out.add(P.book + ':' + c); }); });
  });
  return { ch, ps, out, days };
}
function bprogPage() {
  const A = $('#app'), R = bpRead(), LE = bpLect(), [bl, bf] = backFrom(t('Today'), () => go(today()));
  const PSI = BIBLE.findIndex(b => b[0] === 'Ps'), pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  // the state of a chapter: read in the Office, read only outside it, in the Office and still to come, not in the Office
  const st = (i, c) => { const id = (i + 1) + ':' + c, ps = i === PSI; return (ps ? R.ps.has(c) : R.ch.has(id)) ? 'on' : R.out.has(id) ? 'fora' : ps || LE.has(id) ? 'lx' : ''; };
  const S = BIBLE.map((b, i) => Array.from({ length: b[3] }, (_, j) => st(i, j + 1))), num = (i, k) => S[i].filter(x => x === k).length, sum = k => S.reduce((a, x, i) => a + (i === PSI ? 0 : num(i, k)), 0);
  const tot = BIBLE.reduce((s, b, i) => s + (i === PSI ? 0 : b[3]), 0), inL = [...LE].length, rd = sum('on') + sum('fora'), oc = sum('fora'), op = num(PSI, 'fora');
  const chs = n => n === 1 ? LX('1 chapter', '1 capítulo') : `${n} ${LX('chapters', 'capítulos')}`, pss = n => n === 1 ? LX('1 Psalm', '1 salmo') : `${n} ${LX('Psalms', 'salmos')}`;
  const words = i => `${num(i, 'on') + num(i, 'fora')} ${LX('of', 'de')} ${i === PSI ? pss(150) : chs(BIBLE[i][3])}`;
  const NAME = { on: LX('read in the Office', 'lido no Ofício'), fora: LX('read outside the Office', 'lido fora do Ofício'), lx: LX('in the Office, still to come', 'no Ofício, ainda por vir'), '': LX('not read in the Office', 'não se lê no Ofício') };
  const key = L => `<p class="bpleg">${L.map(k => `<span><i class="bq ${k}"></i>${NAME[k]}</span>`).join('')}</p>`;
  const row = i => `<button class="bpr" data-bpk="${i}"><span class="bpn">${esc(isPT() ? BIBLE[i][2] : BIBLE[i][1])}</span><span class="bpsub">${words(i)}</span><span class="bpg" aria-hidden="true">${S[i].map(k => `<i class="bq ${k}"></i>`).join('')}</span></button>`;
  const list = (a, z) => Array.from({ length: z - a }, (_, j) => row(a + j)).join('');
  const outs = [oc ? chs(oc) : '', op ? pss(op) : ''].filter(Boolean).join(LX(' and ', ' e '));
  A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>` +
    `${PANO('terra', 'i:biblia')}<div class="nm">${LX('The Bible in the Office', 'A Bíblia no Ofício')}</div><div class="rk">${LX('What has been read, in the Hours and outside them', 'O que já se leu, nas Horas e fora delas')}</div></div>` +
    `<div class="stats"><div class="stat"><b>${rd}</b><small>${LX(rd === 1 ? 'chapter read' : 'chapters read', rd === 1 ? 'capítulo lido' : 'capítulos lidos')} (${pct(rd, tot)}%)</small></div><div class="stat"><b>${num(PSI, 'on') + op}</b><small>${LX('of the 150 Psalms', 'dos 150 salmos')}</small></div><div class="stat"><b>${R.days}</b><small>${LX(R.days === 1 ? 'day with the Office' : 'days with the Office', R.days === 1 ? 'dia com o Ofício' : 'dias com o Ofício')}</small></div></div>` +
    (outs ? `<p class="note" id="bpout">${LX(`Of these, read only outside the Office: ${outs}.`, `Destes, só fora do Ofício: ${outs}.`)}</p>` : '') +
    `<p class="note">${LX(`The Lessons of Mattins and Evensong and the Psalms of Mattins, Evensong and Compline count on the days marked as prayed in the prayer log; so do, in a tone of their own, the passages and the Mass readings marked as prayed on their pages. In its two years the Office reads ${inL} of the ${tot} chapters outside the Psalter (${pct(inL, tot)}%). Each square is a chapter; tap a book to open it.`, `Contam as leituras de Matinas e Vésperas e os salmos de Matinas, Vésperas e Completas, nos dias marcados como rezados no registro de orações; contam também, em tom próprio, as passagens e as leituras da Missa concluídas nas suas páginas. Nos seus dois anos, o Ofício lê ${inL} dos ${tot} capítulos fora do Saltério (${pct(inL, tot)}%). Cada quadrado é um capítulo; toque num livro para abri-lo.`)}</p>` +
    (rd + num(PSI, 'on') + op ? '' : `<p class="note">${LX('Nothing yet: mark an Hour or a passage as prayed (the button at the end of the page) and the chapters appear here.', 'Ainda nada: conclua uma Hora ou uma passagem (o botão no fim da página) e os capítulos aparecem aqui.')}</p>`) +
    key(['on', 'fora', 'lx', '']) +
    `<h2 class="label">${LX('The Old Testament', 'Antigo Testamento')}</h2><div class="bpl">${list(0, 46)}</div><h2 class="label">${LX('The New Testament', 'Novo Testamento')}</h2><div class="bpl">${list(46, BIBLE.length)}</div>` +
    `<div class="lact"><a class="btn sm ghost" href="#/log">${SV.check} ${LX('Prayer log', 'Registro de orações')}</a></div>`;
  A.querySelector('[data-back]').onclick = bf;
  A.querySelectorAll('[data-bpk]').forEach(b => b.onclick = () => {
    const i = +b.dataset.bpk, [k, en, pt] = BIBLE[i], ps = i === PSI, PO = window.DWOffice, nm = c => ps && isPT() ? PO.psPT(String(c)) : String(c);
    const cell = (s, j) => `<button data-c="${j + 1}" class="${s}" aria-label="${esc(`${ps ? LX('Psalm', 'Salmo') : isPT() ? pt : en} ${nm(j + 1)}, ${NAME[s]}`)}">${esc(nm(j + 1))}</button>`;
    openSheet(isPT() ? pt : en, `<p class="bpw">${words(i)}</p>${key(['on', 'fora', 'lx', ''].filter(s => S[i].includes(s)))}<div class="pgrid cg${ps && isPT() ? ' dupla' : ''}">${S[i].map(cell).join('')}</div>`,
      x => x.querySelectorAll('[data-c]').forEach(y => y.onclick = () => { location.hash = '#/bib/' + encodeURIComponent(k + ' ' + y.dataset.c); }));
    $('#bsB').scrollTop = 0;
  });
}

// the one table of what the site holds, by kind: the Library and the page "New here?" are both drawn from it
function acervo() {
  const di = E.iso(today());
  // [id, name, pages, how many stand out]: whatever the site holds has its line here, so that nothing is reached only by chance
  return [
    ['rezar', LX('Pray', 'Rezar'), [['#/dev', LX('Prayer Book', 'Devocionário'), LX('Every prayer by subject, and the whole devotions', 'Todas as orações por assunto, e as devoções completas')], ['#/dev/patrimonio', LX('Prayers of the English patrimony', 'Orações do patrimônio inglês'), LX('The tradition of the Ordinariates: the Prayer Book, Andrewes, Ken, Newman', 'A tradição dos Ordinariatos: o Livro de Oração Comum, Andrewes, Ken, Newman')], ['#/contas', LX('Pray with the beads', 'Rezar com as contas'), LX('The Holy Rosary, the prayer cord and other crowns', 'O Santo Rosário, o cordão de oração e outras coroas')], ['#/text/angelus', t('The Angelus'), t('Morning, noon, and evening')], ['#/text/litany', t('The Litany and Supplication'), t('Especially in Advent, Lent, and on Rogation Days')], ['#/dev/ladainhas', LX('Litanies', 'Ladainhas'), LX('Of Our Lady, of the Sacred Heart, of All Saints and others', 'De Nossa Senhora, do Sagrado Coração, de Todos os Santos e outras')], ['#/dev/novenas', LX('Novenas of the year', 'Novenas do ano'), LX('Nine days of prayer before the great feasts', 'Nove dias de oração antes das grandes festas')], ['#/dev/viasacra', LX('The Way of the Cross', 'A Via Sacra'), LX('The fourteen Stations', 'As catorze estações')], ['#/dev/exame', LX('Examination of conscience', 'Exame de consciência'), LX('Each night, and before Confession', 'A cada noite, e antes da Confissão')], ['#/dev/eucaristia', LX('Holy Mass and the Blessed Sacrament', 'Santa Missa e Santíssimo Sacramento'), LX('Before Mass, after Communion, the Visit', 'Antes da Missa, depois da Comunhão, a Visita')], ['#/text/dead', t('The Office of the Dead'), t('Mattins and Evensong')], ['#/lib/tempo', LX('How much time have you?', 'Quanto tempo você tem?'), LX('Whole prayers that fit in it', 'Orações inteiras que cabem nele')]], 2],
    ['palavra', LX('The Word of God', 'A Palavra de Deus'), [['bible', LX('Holy Scripture', 'Sagrada Escritura'), LX('The Old and the New Testament', 'O Antigo e o Novo Testamento')], ['psalter', t('The Psalter'), LX('The 150 Psalms', 'Os 150 salmos')], ['#/missa/' + di + '/no', LX('Mass readings', 'Leituras da Missa'), LX('The Mass of the day: the present Lectionary and the 1962 Missal', 'A Missa do dia: Lecionário atual e Missal de 1962')], ['#/med', LX('Meditation of the day', 'Meditação do dia'), LX('The Imitation of Christ, by the season', 'Imitação de Cristo, conforme o tempo litúrgico')], ['#/bprog', LX('The Bible in the Office', 'A Bíblia no Ofício'), LX('What has been read, in the Hours and outside them', 'O que já se leu, nas Horas e fora delas')]], 2],
    ['santos', LX('Saints and the year', 'Os santos e o ano'), [['#/dev/santo', LX('Saint of the Day', 'Santo do dia'), LX('In the three calendars', 'Nos três calendários')], ['#/santos', LX('Saints and feasts', 'Santos e festas'), LX('The list, by letter, by month or by name', 'A lista, por letra, por mês ou pelo nome')], ['#/mart/' + di, LX('The Roman Martyrology', 'Martirológio Romano'), LX('The saints of each day', 'Os santos de cada dia')], ['#/padroeiro', LX('My patron saint', 'Meu santo padroeiro'), LX('Choose your saint; the feast day is marked', 'Escolha o santo; o dia da festa fica assinalado')], ['#/patrono', LX('Patron of the year', 'Santo patrono do ano'), LX('Drawn by lot at the New Year', 'Tirado à sorte no ano novo')], ['#/dev/meses', LX('The months of the year', 'Os meses do ano'), LX('The devotion of each month, with its prayer', 'A devoção de cada mês, com a sua oração')], ['#/lib/cores', LX('The liturgical colours', 'As cores litúrgicas'), LX('What each colour says, in the Roman Rite and in the others', 'O que diz cada cor, no rito romano e nos outros')]]],
    ['canto', LX('Chant, hymns and Latin', 'Canto, hinos e latim'), [['#/canto', LX('Chant', 'Canto'), LX('The anthems of Our Lady and Compline, in square notation, with sound', 'Antífonas de Nossa Senhora e Completas, em notação quadrada, com som')], ['#/hymns', t('The Hymns'), t('The Office Hymns of the year')], ['#/text/anthems', t('Anthems of the Blessed Virgin Mary'), LX('The text of each season', 'O texto de cada tempo')], ['#/text/latin', t('Common Texts in Latin'), LX('The ordinary prayers in Latin', 'As orações comuns em latim')]]],
    ['casa', LX('At home and together', 'Em casa e em comum'), [['#/dev/oratorio', LX('The oratory at home', 'O oratório em casa'), LX('Or home altar: the place, the prayer, the gestures and the table', 'Ou altar de casa: o lugar, a oração, os gestos e a mesa')], ['#/dev/family', LX('Family Prayer', 'Ofício Familiar'), LX('The Office in a short form, for the household', 'O Ofício em forma breve, para a casa')], ['#/dev/tradicoes', LX('Traditions of the year', 'Tradições do ano'), LX('The Advent wreath, the chalk of the Epiphany, Candlemas and others', 'A Coroa do Advento, o giz da Epifania, a Candelária e outras')], ['#/lib/grupo', LX('Pray as a group', 'Rezar em grupo'), LX('The same Hour on every phone, with the parts divided', 'A mesma Hora em todos os telefones, com as partes divididas')], ['#/lib/exportar', LX('Print the Hour', 'Imprimir a Hora'), LX('The Hour of this moment in PDF, in text or as a booklet to fold', 'A Hora de agora em PDF, em texto ou em livreto para dobrar')]]],
    ['tradicoes', LX('Other traditions', 'Outras tradições'), [['#/tradicoes', LX('The traditions, living and historic', 'As tradições, vivas e históricas'), LX('Fifty-three, each with its card: what it is, how it prays, its year', 'Cinquenta e três, cada uma com o seu cartão: o que é, como reza, o seu ano')], ['#/dev/coletanea', LX('Prayers by their use', 'Orações por uso'), LX('In the morning, at Mass, to Our Lady, for others: from East and West', 'Pela manhã, na Missa, a Nossa Senhora, por outros: do Oriente e do Ocidente')], ['#/dev/aossantos', LX('Prayers to the Saints', 'Orações aos santos'), LX('On their day, from the Orders and the local Churches', 'No seu dia, das Ordens e das Igrejas locais')], ['#/dev/tres-horas', LX('The Three Hours of the Agony', 'As Três Horas da Agonia'), LX('The seven words of Christ, for Good Friday', 'As sete palavras de Cristo, para a Sexta-feira Santa')], ['#/dev/oriente', LX('Prayers of the Christian East', 'Orações do Oriente cristão'), LX('Byzantine, Maronite, Armenian, Coptic, Assyrian and Chaldean', 'Bizantinas, maronitas, armênias, coptas, assírias e caldeias')], ['#/dev/oriente/12', LX('The tone of the week', 'O tom da semana'), LX('Churches of the Byzantine rite', 'Igrejas de rito bizantino')], ['#/dev/copta', LX('Pray with the Coptic Church', 'Rezar com a Igreja copta'), LX('The seven Hours of the Agpeya', 'As sete Horas da Agpeya')], ['#/dev/ocidente', LX('Prayers of the West', 'Orações do Ocidente'), LX('Of the religious Orders and the local Churches', 'Das Ordens religiosas e das Igrejas locais')], ['#/dev/dominicana', LX('Dominican tradition', 'Tradição dominicana'), LX('The Tuesdays of Saint Dominic and the Saturdays of the Rosary', 'As terças-feiras de São Domingos e os sábados do Rosário')], ['#/lib/festas', LX('Feasts and customs', 'Festas e costumes'), LX('What the Churches keep, through the year', 'O que as Igrejas guardam, ao longo do ano')]]],
    ['aprender', LX('Learn', 'Aprender'), [['#/start', LX('New here?', 'Novo aqui?'), LX('What the Office is, how to pray it, and all that is here', 'O que é o Ofício, como rezá-lo e tudo o que há aqui')], ['#/text/directory', t('Rubrical Directory'), LX('The rules for saying the Office', 'As regras para rezar o Ofício')], ['#/lib/preceitos', t('What the Church asks'), LX('Holy days, fasting and abstinence, Confession and Communion', 'Dias de preceito, jejum e abstinência, Confissão e Comunhão')], ...CAT.cartoes()]],
    ['voce', LX('You and this device', 'Você e este aparelho'), [['#/me', LX('Profile and rule', 'Perfil e regra'), LX('Your rule of prayer and the backup copy', 'A sua regra de oração e a cópia de segurança')], ['#/regra', LX('A rule of life', 'Regra de vida'), LX('That of Saint John Henry Newman, to take up and adjust', 'A de São John Henry Newman, para tomar e ajustar')], ['#/int', LX('My intentions', 'Minhas intenções'), LX('What you are praying for', 'Aquilo por que você reza')], ['#/log', LX('Prayer log', 'Registro de orações'), LX('The Hours and devotions prayed, month by month', 'As Horas e devoções rezadas, mês a mês')], ['#/journal', LX('Journal', 'Diário'), LX('A note for each day', 'Uma nota para cada dia')], ['#/lib/ajustes', t('Settings'), LX('Text size, theme, Psalter, Lessons and calendar', 'Tamanho do texto, tema, Saltério e Leituras')], ...(ISAPP() ? [] : [['#/lib/aplicativo', LX('Make it an app', 'Criar aplicativo'), LX('The Office on your home screen, with its icon', 'O Ofício na tela de início, com o seu ícone')]]), ...(SITE ? [['#/lib/guardar', LX('Pray without a connection', 'Rezar sem conexão'), LX('Keeps the coming days on this device', 'Guarda neste aparelho os próximos dias')]] : [])]]
  ];
}
function libPage() {
  const A = $('#app'), S = acervo(), card = ([h, ti, sub]) => devRow(h, assuntoDe(h), ti, sub);
  const FV = favCards(); if (FV.length) S.unshift(['favoritos', LX('Favourites', 'Favoritos'), FV]);
  A.innerHTML = `${PANOK('bible')}<div class="nm">${t('Library')}</div><div class="rk">${LX('All that can be opened outside the order of the day', 'Tudo o que se abre fora da ordem do dia')}</div></div>` +
    `<nav class="dvfil lbnav" aria-label="${LX('Sections of the Library', 'Seções da Biblioteca')}">${S.map(([k, h]) => `<button class="chip" data-sec="${k}">${h}</button>`).join('')}</nav>` +
    S.map(([k, h, L, n]) => `<h2 class="label" id="lb-${k}" tabindex="-1">${h}</h2><div class="devs">${devSet(L.map(card), n || 0)}</div>`).join('');
  A.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { const h = $('#lb-' + b.dataset.sec); h.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); h.focus({ preventScroll: true }); });
  A.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { const g = b.dataset.gt; if (g === 'psalter') psalterSheet(); else if (g === 'bible') bibleSheet(); else if (LIBSHEET[g]) LIBSHEET[g](); else location.hash = g; });
  // an address such as #/lib/cores (from the Search) opens the Library with that sheet over it
  const sh = LIBSHEET['#/lib/' + state.libSheet]; state.libSheet = null; if (sh) sh();
  if (favAll().some(({ k }) => !SOB && k.startsWith('#/sobre/') || !MEDS && k.startsWith('#/med/'))) Promise.all([sobreLoad(), MEDLOAD()]).then(([a, b]) => { if (a && b && state.view === 'lib' && !$('#bs').classList.contains('open')) keepScroll(libPage)(); });
}
const LIBSHEET = { '#/lib/cores': () => coloursSheet(), '#/lib/preceitos': () => { const [h, b] = asks().split('</h2>'); openSheet(h.replace(/<[^>]+>/g, ''), b); },
  '#/lib/tempo': () => REG.quanto(), '#/lib/festas': () => tradSheet(), '#/lib/grupo': () => abreNaHora('[data-grupo]'), '#/lib/exportar': () => abreNaHora('[data-exp]'), '#/lib/ajustes': () => readingSheet(), '#/lib/aplicativo': () => appSheet(), '#/lib/guardar': () => GUA.folha() };
// what is offered inside an Hour (the group, the booklet), from the Library: opens the Hour of this moment and touches that button there
function abreNaHora(sel) {
  const x = HRS[hourNow()], h = `#/${E.iso(today())}/${x[0]}${x[1] ? '/' + x[1] : ""}`, t0 = Date.now();
  if (/^#\/lib\//.test(location.hash)) location.replace(h); else location.hash = h;   // from the Search the address itself is this one: going back must not open it again
  (function toca() { const b = location.hash === h && state.view !== 'lib' && $('#app ' + sel); if (b) b.click(); else if (Date.now() - t0 < 6000) setTimeout(toca, 120); })();
}
// the feasts of the other traditions and the customs of the days, in the order of the coming year: each leads to its page, or to its day
function tradSheet() {
  Promise.all([festLoad(), sobreLoad()]).then(() => {
    if (!FEST || !SOB) return toast(LX('Not available without a connection', 'Indisponível sem conexão'));
    const F = [], C = [], R = [], d0 = today();
    const row = (h, n, s) => `<button class="lnk" data-gt="${h}"><span>${esc(n)}<small>${esc(s)}</small></span>${SV.arrow}</button>`;
    for (let i = 0; i < 366; i++) {
      const d = E.add(d0, i);
      refsOf(d, 1).forEach(r => { if (!R.some(z => z.id === r.id)) R.push({ id: r.id, m: E.iso(d).slice(0, 7), o: row('#/' + E.iso(d), FX(r.n), fmtS(d) + ' · ' + FX(r.c)) }); });
      const k = COS.chave(d); if (k && !C.some(z => z.id === k)) C.push({ id: k, o: row(`#/sobre/${k}/r`, COS.nome(k), fmtS(d)) });
    }
    Object.keys(FEST.f).forEach(k => { if (sobHas(k)) F.push(row(`#/sobre/${k}/r`, FX(FEST.f[k].n), FX(FEST.f[k].m))); });
    openSheet(LX('Feasts and customs', 'Festas e costumes'), `<div class="trl"><div class="bslbl">${LX('Customs of the days', 'Costumes dos dias')}</div>${C.map(z => z.o).join('')}<div class="bslbl">${LX('Feasts this calendar does not have', 'Festas que este calendário não tem')}</div>${[...new Set(R.map(z => z.m))].map((m, i) => { const L = R.filter(z => z.m === m); return `<details class="trm"${i ? '' : ' open'}><summary><b>${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}</b><small>${L.length}</small></summary>${L.map(z => z.o).join('')}</details>`; }).join('')}<div class="bslbl">${LX('The same feasts, in other Churches', 'As mesmas festas, em outras Igrejas')}</div>${F.join('')}</div>`,
      b => b.querySelectorAll('[data-gt]').forEach(x => x.onclick = () => { closeSheet(); location.hash = x.dataset.gt; }));
  });
}
// the Psalter and the books of the Bible open from a sheet: a number is one tap away
function psalterSheet() {
  const PO = window.DWOffice;
  openSheet(t('The Psalter'), `<p class="note">${LX('Numbered as in the Hebrew, like the Prayer Book.', 'Numeração da Vulgata, com a hebraica entre parênteses.')}</p><div class="pgrid">${Array.from({ length: 150 }, (_, i) => `<button data-ps="${i + 1}">${esc(isPT() ? PO.psPT(String(i + 1)) : String(i + 1))}</button>`).join('')}</div>`,
    b => b.querySelectorAll('[data-ps]').forEach(x => x.onclick = () => { location.hash = '#/bib/' + encodeURIComponent('Ps ' + x.dataset.ps); }));
  $('#bsB').scrollTop = 0;
}
function bibleSheet(bk) {
  if (bk == null) {
    const L = (a, z) => BIBLE.slice(a, z).map((x, i) => `<button data-bk="${a + i}">${esc(isPT() ? x[2] : x[1])}<small>${x[0] === 'Ps' ? LX('150 Psalms', '150 salmos') : x[3] === 1 ? LX('1 chapter', '1 capítulo') : x[3] + ' ' + LX('chapters', 'capítulos')}</small></button>`).join('');
    openSheet(LX('Holy Scripture', 'Sagrada Escritura'), `<div class="bslbl">${LX('The Old Testament', 'Antigo Testamento')}</div><div class="bkl">${L(0, 46)}</div><div class="bslbl">${LX('The New Testament', 'Novo Testamento')}</div><div class="bkl">${L(46, 73)}</div>`,
      b => b.querySelectorAll('[data-bk]').forEach(x => x.onclick = () => bibleSheet(+x.dataset.bk)));
    $('#bsB').scrollTop = 0; return;
  }
  const [k, en, pt, n] = BIBLE[bk], open = c => { location.hash = '#/bib/' + encodeURIComponent(k + ' ' + c); };
  if (k === 'Ps') return psalterSheet();
  if (n === 1) return open(1);
  openSheet(isPT() ? pt : en, `<button class="btn ghost sm bkb" data-bks>${SV.left} ${LX('The books', 'Os livros')}</button><div class="pgrid">${Array.from({ length: n }, (_, i) => `<button data-c="${i + 1}">${i + 1}</button>`).join('')}</div>`,
    b => { b.querySelector('[data-bks]').onclick = () => bibleSheet(); b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => open(x.dataset.c)); });
  $('#bsB').scrollTop = 0;
}

// ---------- the technical terms: a short definition one tap away ----------
// the table is app/glossario.js: one definition a term, for the "?" and for Start here
const GLOSS = window.DWGloss, GL = Object.fromEntries(GLOSS.map(g => [g.k, g]));
const glMore = g => g.s ? `<p><button class="btn sm" data-more="${g.s}">${LX('Read more', 'Saiba mais')} ${SV.arrow}</button></p>` : '';
const bindMore = b => b.querySelectorAll('[data-more]').forEach(x => x.onclick = () => { location.hash = '#/sobre/' + x.dataset.more; });
const RANKGL = { Solemnity: 'solemnity', Feast: 'feast', Memorial: 'memorial', 'Optional Memorial': 'optmem', Sunday: 'sunday', Feria: 'feria', Commemoration: 'comm' };
const glBtn = k => k && GL[k] ? `<button class="gl" data-gl="${k}" aria-label="${esc(LX('What is this?', 'O que é isto?'))}"></button>` : '';
function glossKey(text) { const n = NORM(text).replace(/^(o|a|os|as|the)\s+/, ''); const g = GLOSS.find(x => x.re && x.re.test(n)); return g ? g.k : null; }
function glossify(root) {
  if (!root) return;
  root.querySelectorAll('h2.sec').forEach(h => { if (h.querySelector('.gl')) return; const k = glossKey(h.textContent); if (k) h.innerHTML = `<span class="glw">${h.innerHTML}${glBtn(k)}</span>`; });
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.gl'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const g = GL[b.dataset.gl]; if (g) openSheet(LX(g.en, g.pt), `<p class="gldef">${esc(LX(g.den, g.dpt))}</p>${glMore(g)}`, bindMore);
});

function hymnsPage() {
  const H = D.hymns.hymns, A = $('#app'), list = hymnList();
  if (state.hymn && H[state.hymn]) {
    // a hymn that stands twice in the book under two keys has one place in the list
    const h = H[state.hymn], one = x => H[x].title + '|' + hymnFirst(H[x]), i = Math.max(list.findIndex(x => x.k === state.hymn), list.findIndex(x => one(x.k) === one(state.hymn))), pv = list[i - 1], nx = list[i + 1], [bl, bf] = voltaFrom() || backFrom(t('The Hymns'), () => { location.hash = '#/hymns'; });
    A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANO('ouro', 'i:hinos')}<div class="of"><i>${esc(h.title)}</i></div><div class="nm">${esc(hymnFirst(h))}</div><div class="rk">${esc([HG(h.group), h.page ? 'p. ' + h.page : ''].filter(Boolean).join(' · '))}</div></div><div class="ohctl"><button class="btn sm" data-exp>${SV.share} ${t('Export')}</button></div><p class="rezase" id="rezase"></p><article class="office" id="officeText">` +
      (h.context ? `<p class="rub">${esc(isPT() ? ((D.pt && D.pt.hyctx && D.pt.hyctx[h.context]) || h.context) : h.context)}</p>` : '') +
      `<div class="hymn">${(h.html || []).map(v => `<p class="hy">${v}</p>`).join('')}${h.meter ? `<p class="meter">${esc(h.meter)}</p>` : ''}</div></article>` + doneBarHTML() +
      `<div class="dnav">${pv ? `<button data-h="${esc(pv.k)}"><small>‹ ${t('Previous')}</small><span>${esc(pv.en)}</span></button>` : '<span></span>'}${nx ? `<button class="nx" data-h="${esc(nx.k)}"><small>${t('Next')} ›</small><span>${esc(nx.en)}</span></button>` : ''}</div>`;
    enhance($('#officeText')); choices($('#officeText'), keepScroll(hymnsPage)); setupReading($('#officeText'), hymnFirst(h)); doneBar(); hinoFill(h); wake(true);
    A.querySelector('[data-exp]').onclick = exportSheet;
    A.querySelector('[data-back]').onclick = bf;
    A.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { document.documentElement.dataset.dir = b.classList.contains('nx') ? 'fwd' : 'back'; location.hash = '#/hymns/' + encodeURIComponent(b.dataset.h); });
    return;
  }
  const [bl, bf] = backFrom(t('Library'), () => { location.hash = '#/lib'; });
  A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANO('ouro', 'i:hinos')}<div class="nm">${t('The Hymns')}</div><div class="rk">${list.length} ${LX('hymns of the Office', 'hinos do Ofício')}</div></div><div class="hsearch ${state.hq ? 'has' : ''}"><input id="hq" type="search" placeholder="${LX('First line, Latin title, season or metre…', 'Primeiro verso, título latino, tempo ou metro…')}" value="${esc(state.hq || '')}" autocomplete="off"><button class="clr" aria-label="${LX('Clear', 'Limpar')}">${SV.x}</button></div><div class="hcount" id="hc"></div><div id="hl" class="hlist"></div>`;
  A.querySelector('[data-back]').onclick = bf;
  const hi = (s, q) => q ? esc(s).replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>') : esc(s);
  const draw = () => {
    const q = (state.hq || '').toLowerCase().trim(), L = list.filter(x => !q || x.tx.includes(q));
    let o = '', last = '';
    L.forEach(x => { const l = HKEY(x.en)[0].toUpperCase(); if (!q && l !== last) { o += `<div class="lt">${l}</div>`; last = l; } o += `<a href="#/hymns/${encodeURIComponent(x.k)}">${hi(x.en, q)}<span><i>${hi(x.la, q)}</i>${x.g ? ' · <b class="grp">' + hi(x.g, q) + '</b>' : ''}</span></a>`; });
    $('#hl').innerHTML = o || '<p class="hcount">' + t('No hymn found.') + '</p>';
    $('#hc').textContent = q ? `${L.length} ${LX('of', 'de')} ${list.length}` : '';
    $('.hsearch').classList.toggle('has', !!q);
  };
  $('#hq').oninput = e => { state.hq = e.target.value; draw(); };
  A.querySelector('.clr').onclick = () => { state.hq = ''; $('#hq').value = ''; draw(); $('#hq').focus(); };
  draw();
}
// ---------- views: Search ----------
// One index of all the site holds, made when the search first opens: today's Hours and the parts of each, the days and
// feasts of the coming year, prayers and common texts, devotions, novenas, hymns and the Psalms. A Bible reference
// (Jo 3,16; Sl 22; John 3:16) opens the passage; a date (25/12) opens the day.
const NORM = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const SCATS = () => [['hours', LX('Hours', 'Horas')], ['days', LX('Days and feasts', 'Dias e festas')], ['texts', LX('Prayers and texts', 'Orações e textos')], ['dev', LX('Devotions', 'Devoções')], ['pages', LX('Pages', 'Páginas')], ['nov', LX('Novenas', 'Novenas')], ['sobre', LX('Saints and topics', 'Santos e temas')], ['hymns', LX('Hymns', 'Hinos')], ['ps', LX('Psalms', 'Salmos')], ['bible', LX('Bible', 'Bíblia')]];
let SIX = null, SEEK = null;
const PSN = n => window.DWOffice ? window.DWOffice.psPT(String(n)) : String(n);
const ALSO = [[/^#\/dev\/ordens\/0/, 'camaldulense camáldula camaldoli são romualdo eremitas coroa de nosso senhor 33 pai-nossos corona domini'], [/^#\/dev\/ordens\/1/, 'brigidinas syon sion bridgettine myroure cantus sororum semana de nossa senhora'], [/^#\/dev\/ordens\/2/, 'rosário brigidino terço brigidino 63 ave-marias bridgettine brigittine rosary'], [/^#\/dev\/ordens\/3/, 'santo elredo aelred ailred cisterciense cistercian bom pastor pais padres superiores oratio pastoralis good shepherd'], [/^#\/dev\/diarias\/0/, 'acordar vestir persignar pelo-sinal santo do nome onomástico oferecimento jaculatórias waking dressing patron name'], [/^#\/dev\/diarias\/1/, 'estudo estudante estudar prova trabalho almoço jantar crucifixo hora relógio são tomás study exam creator ineffabilis concede mihi'], [/^#\/dev\/diarias\/2/, 'dormir santa mechtildes ação de graças sleep mechtilde'], [/^#\/dev\/diarias\/3/, 'morte súbita repentina agonia bento xiii sudden death'], [/^#\/dev\/lamentacoes/, 'gorzkie zale żale polônia poland polonesa polish varsóvia paixão quaresma bitter lamentations'], [/^#\/dev\/ocidente\/17/, 'ubi caritas aquileia lava-pés washing of the feet mandatum quinta-feira santa maundy thursday paulino hermágoras'], [/^#\/dev\/ocidente\/18/, 'domingos da prússia dominic of prussia cartuxos carthusians tréveris trier rosário rosary cláusulas clauses vida de cristo'], [/^#\/dev\/ocidente\/1[23]/, 'sarum salisbury inglaterra england completas compline medieval nossa senhora osmundo'], [/^#\/dev\/ocidente\/1[456]/, 'braga bracarense portugal português primaz são geraldo martinho de dume frutuoso vítor pedro de rates enterro do senhor morto procissão heu lamentações'], [/^#\/dev\/ocidente\/10/, 'gália galicana gallican gaul missal gótico missale gothicum frança france são martinho'], [/^#\/dev\/ocidente\/11/, 'celta celtic irlanda ireland bangor são patrício patrick columbano columbanus monges monks horas terça sexta'], [/^#\/dev\/ocidente\/[789]/, 'moçárabe mozarabic hispânico hispanic toledo espanha spain visigótico isidoro pai nosso our father nossa senhora do ó expectação expectation'], [/^#\/dev\/ocidente\/[56]/, 'milão ambrosiano ambrosian milan batismo baptism pia batismal font lucernário santo ambrósio cruz cross'], [/^#\/dev\/tres-horas/, 'sete palavras seven last words sermão das sete palavras agonia sexta-feira santa good friday'], [/^#\/dev\/coletanea\/3/, 'elevação consagração elevation consecration'], [/^#\/dev\/andrewes/, 'andrewes preces privatae newman anglicano anglican semana week lancelot'], [/^#\/dev\/patrimonio\/9/, 'saxões saxônicas anglo-saxon saxon winchester gasquet inglaterra antiga medieval santa cruz holy cross'], [/Go forth, Christian soul|^#\/dev\/patrimonio\/5/, 'encomendação da alma agonizante agonia moribundo proficiscere subvenite commendation of the soul dying'], [/^#\/dev\/patrimonio\/8/, 'grávida gravidez gestante parto bebê filho marido esposa casamento noivos infertilidade aborto natimorto pregnancy pregnant childbirth marriage husband wife engaged infertility stillborn miscarriage'], [/^#\/dev\/patrimonio/, 'ordinariato ordinariate anglican anglicano patrimony patrimônio prayer book bcp common prayer humble access andrewes ken keble newman laud carols nove lições nine lessons walsingham'], [/^#\/dev\/oratorio\/4/, 'mesa de casa refeição almoço de domingo jantar em família bênção da mesa table meal'], [/^#\/dev\/oratorio\/6/, 'limpar imagem quebrada enterrar queimar ramo bento amuleto cinzas cremação'], [/^#\/dev\/oratorio/, 'altar em casa altar de casa altar doméstico oratório caseiro oratorio cantinho de oração home altar prayer corner icon corner santuário ícones lamparina incenso'], [/^#\/dev\/rosario/, 'terço rosario rosary misterios contas'], [/Soul of Christ|Anima Christi/i, 'anima christi alma de cristo'], [/Saint Michael the Archangel|^#\/dev\/tradicoes\/6/, 'oração a são miguel arcanjo defendei-nos no combate leão XIII'], [/Memorare/, 'lembrai-vos são bernardo'], [/Salve Regina/, 'salve rainha'], [/^#\/dev\/ladainhas\/0/, 'ladainha lauretana loreto nossa senhora'], [/^#\/dev\/viasacra/, 'via crucis caminho da cruz'], [/Act of Contrition/, 'ato de contrição confissão pecados'], [/Veni, Sancte|Veni Creator/, 'vinde espirito santo'],
  [/eucaristia\/1 After/, 'ação de graças depois de comungar thanksgiving'], [/eucaristia\/0/, 'preparação para a missa preparation'], [/Happy Death/, 'boa morte agonizantes moribundos dying'], [/Trisagion/, 'santo Deus santo forte santo imortal holy mighty immortal'], [/^#\/dev\/chaplet/, 'terço rosário anglicano anglican rosary beads contas'], [/Litany of Humility/, 'humildade merry del val']];
// a word with one letter wrong, missing or too many still finds what was meant, when nothing answers it exactly
function near(a, b) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; }
function searchIndex() {
  const td = today(), key = UI.lang + E.iso(td) + (SOB ? 's' : '') + (E.D.dev ? 'd' : '') + (FEST ? 'f' : '');
  if (SIX && SIX.key === key) return SIX.items;
  const I = [], seenT = new Set();
  const add = (c, ti, sub, h, more, seek, w) => { ti = String(ti || '').replace(/\s+/g, ' ').trim(); if (!ti) return; if (ti === ti.toLowerCase()) ti = ti[0].toUpperCase() + ti.slice(1); more = String(more || '') + ' ' + ti.replace(/\bSts?\.\s/g, m => m[2] === 's' ? 'Saints ' : 'Saint '); I.push({ c, t: ti, s: sub || '', h, seek: seek || null, w: w || 0, n: I.length, x: NORM(ti + ' ' + (sub || '') + ' ' + (more || '')), tt: NORM(ti) }); };
  const tdi = E.iso(td);
  // the Hours of today, and their parts
  [['morning', null], ['daytime', 'terce'], ['daytime', 'sext'], ['daytime', 'none'], ['evening', null], ['compline', null]].forEach(([off, hr]) => {
    const name = OTITLE[hr || off], href = `#/${tdi}/${off}${hr ? '/' + hr : ''}`;
    let p, html = '';
    try { p = withOpt(false, () => E.plan(td, off === 'daytime' ? 'morning' : off)); p.office = off; html = withOpt(false, () => window.DWOffice.render(p, hr)); } catch (e) { return; }
    const c = off === 'evening' || off === 'compline' ? p.cel : p.c;
    add('hours', name, t('Today') + ' · ' + shortName(c), href, { morning: 'Mattins Morning Prayer Laudes Matinas', evening: 'Evensong Evening Prayer Vespers Vésperas', compline: 'Compline Completas', daytime: 'Daytime Prayer Hora média Diurno ' + { terce: 'Terça Tércia Tertia Terce', sext: 'Sexta Sext', none: 'Noa Nona None' }[hr] }[off], null, 3);
    const doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html'), seen = new Set();
    doc.querySelectorAll('h2, h3, .vo[data-l]').forEach(e => {
      if (e.closest('.iog[data-k^="angelus-"]')) return;   // it has its own page among the results
      const tx = (e.matches('.vo') ? e.dataset.l : e.textContent).replace(/\s+/g, ' ').trim().replace(/\s+(?:[A-Z]{1,3}\s*)?\([\d. ]+\)$|\s+Irreg\.?$/, ''), k = NORM(tx);
      if (tx.length < 3 || tx.length > 80 || seen.has(k) || /^(ou|or|english|portugues|latim|latin|\d.*)$/.test(k)) return;
      seen.add(k); add('texts', tx, name + ' · ' + t('Today'), href, '', tx, 1);
    });
  });
  // the common texts and their sections
  const OD = window.DWOffice.ordLang(), TT = TEXTTITLES();
  Object.entries(TT).forEach(([k, ti]) => {
    add('texts', ti, LX('Common texts', 'Textos comuns'), '#/text/' + k, '', null, 2);
    const seen = new Set();
    if (k === 'litany' || k === 'dead') {
      // these two pages are composed for the day: their headings are read from what the page shows
      let html = ''; try { const p = E.plan(td, 'morning'); p.office = 'morning'; html = k === 'dead' ? window.DWOffice.dead(p, 'morning') + window.DWOffice.dead(p, 'evening') : window.DWOffice.litanyHTML(p); } catch (e) {}
      new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html').querySelectorAll('h2, h3').forEach(e => { const tx = e.textContent.replace(/\s+/g, ' ').trim(), nk = NORM(tx); if (tx.length < 3 || tx.length > 80 || seen.has(nk) || /^antiphon|^antifona/.test(nk)) return; seen.add(nk); add('texts', tx, ti, '#/text/' + k, '', tx, 1); });
      return;
    }
    const B = k === 'angelus' ? OD.anthems.slice(41, 50) : k === 'anthems' ? OD.anthems.slice(0, 41) : OD[k] || [];
    B.forEach((b, i) => {
      const plain = String(b.h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const head = /^h[1-4]$/.test(b.k) ? plain : /^\s*<b>[^<]{3,60}<\/b>\s*$/.test(b.h || '') ? plain : '';
      const nk = NORM(head); if (!head || i === 0 || seen.has(nk) || /^antiphon|^antifona/.test(nk) || head.length > 80) return;
      seen.add(nk); add('texts', head !== head.toUpperCase() ? head : head[0] + head.slice(1).toLowerCase().replace(/(^|\s)(deus|senhor|god|lord|maria|mary|cristo|christ|jesus|santa|são|athanasian|atanasiano)\b/g, (m, a, w) => a + w[0].toUpperCase() + w.slice(1)), ti, '#/text/' + k, '', head, 1);
    });
  });
  add('pages', LX('New here?', 'Novo aqui?'), LX('What the Office is, how to pray it, and all that is here', 'O que é o Ofício, como rezá-lo e tudo o que há aqui'), '#/start', 'comece aqui start here ajuda help glossário glossary sobre about tudo índice index', null, 2);
  // the pages that are no prayer nor text of their own, with the names people type
  const pg = (h, en, pt, sen, spt, more) => add('pages', LX(en, pt), LX(sen, spt), h, en + ' ' + pt + ' ' + more, null, 2);
  pg('#/dev', 'Prayer Book', 'Devocionário', 'Every prayer by subject, and the whole devotions', 'Todas as orações por assunto, e as devoções completas', 'orações devotions devoções');
  pg('#/regra', 'The rule of Saint John Henry Newman', 'A regra de São John Henry Newman', 'Eleven counsels for the ordinary day', 'Onze conselhos para o dia comum', 'rule of life regra de vida perfeição perfection');
  pg('#/padroeiro', 'My patron saint', 'Meu santo padroeiro', 'Choose your saint; the feast day is marked in the Calendar', 'Escolha o santo; o dia da festa fica assinalado no Calendário', 'patron saint name baptism confirmation padroeira onomástico crisma batismo nome');
  pg('#/patrono', 'Patron of the year', 'Santo patrono do ano', 'Drawn by lot at the New Year', 'Tirado à sorte no ano novo', 'ano novo sorteio santo do ano new year saint');
  pg('#/contas', 'Pray with the beads', 'Rezar com as contas', 'The Holy Rosary, the prayer cord and other crowns', 'O Santo Rosário, o cordão de oração e outras coroas', 'terço rosário guiado contas beads guided rosary');
  CON.busca().forEach(([h, n, more]) => add('dev', LX(...n), LX('Pray with the beads', 'Rezar com as contas'), h, n.join(' ') + ' ' + more, null, 2));
  pg('#/canto', 'Chant', 'Canto', 'The anthems of Our Lady and Compline, in square notation', 'Antífonas de Nossa Senhora e Completas, em notação quadrada', 'gregoriano gregorian partitura score música music cantar sing salve regina alma redemptoris ave regina caelorum regina caeli te lucis salva nos');
  pg('#/med', 'Meditation of the day', 'Meditação do dia', 'The Imitation of Christ, by the season', 'Imitação de Cristo, conforme o tempo litúrgico', 'meditar oração mental kempis leitura espiritual spiritual reading mental prayer guéranger ano litúrgico liturgical year septuagésima');
  pg('#/mart/' + tdi, 'The Roman Martyrology', 'Martirológio Romano', 'The saints of today', 'Os santos de hoje', 'martirológio de hoje santos do dia mártires martyrs saints of the day prima prime pretiosa');
  pg(`#/missa/${tdi}/no`, 'Mass readings', 'Leituras da Missa', 'Present Lectionary and Missal of 1962', 'Lecionário atual e Missal de 1962', 'epístola evangelho epistle gospel missal lecionário lectionary missa de hoje liturgia diária daily readings');
  pg('#/dev/santo', 'Saint of the Day', 'Santo do dia', 'The saints of the day in the three calendars', 'Os santos do dia nos três calendários', 'santo de hoje saint of today');
  pg('#/journal', 'Journal', 'Diário', 'A note for each day', 'Uma nota para cada dia', 'diário espiritual anotações notas caderno spiritual diary notes notebook');
  pg('#/int', 'My intentions', 'Minhas intenções', 'What you are praying for, kept on this device', 'Aquilo por que você reza, guardado neste aparelho', 'intenção pedidos de oração orações pessoais graça recebida pedir por alguém intention prayer requests list petitions grace received');
  pg('#/me', 'Profile and rule', 'Perfil e regra', 'Your rule of prayer, constancy and the backup copy', 'A sua regra de oração, a constância e a cópia de segurança', 'minha regra de vida my rule of life conta nome foto account name photo dias seguidos backup favoritos');
  pg('#/log', 'Prayer log', 'Registro de orações', 'The Hours and devotions prayed, month by month; reminders', 'As Horas e devoções rezadas, mês a mês; lembretes', 'tesouro espiritual treasury tracker lembretes reminders avisos agenda');
  pg('#/santos', 'Saints and feasts', 'Santos e festas', 'The list, by letter, by month or by name', 'A lista, por letra, por mês ou pelo nome', 'lista dos santos lista de santos todos os santos indice list of saints index');
  pg('#/tradicoes', 'The traditions, living and historic', 'As tradições, vivas e históricas', 'Fifty-three, each with its card', 'Cinquenta e três, cada uma com o seu cartão', 'históricas antigas extintas historic extinct sarum salisbury york hereford celta celtic irlanda ireland moçárabe hispânico mozarabic braga bracarense lyon lionês galicano gallican benevento beneventano aquileia nidaros olavo paris parisiense glagolítico croácia cisterciense trapista cistercian trappist premonstratense norbertino colônia cologne esztergom ritos rites igrejas orientais eastern churches ordens religious orders ambrosiano bizantino copta maronita armênio etíope siríaco caldeu dominicanos franciscanos carmelitas beneditinos jesuítas cartuxa zaire');
  pg('#/catec', 'Roman Catechism', 'Catecismo Romano', 'Sentences from the Catechism of the Council of Trent, 1566', 'Frases do Catecismo do Concílio de Trento, 1566', 'catecismo de trento concílio de trento são pio v doutrina catechism of trent doctrine');
  pg('#/catec/ac', 'Anglicanorum Coetibus', 'Anglicanorum Coetibus', 'What founded the Ordinariates, in brief', 'O que fundou os Ordinariatos, em resumo', 'constituição apostólica bento xvi ordinariato anglicanos apostolic constitution benedict xvi ordinariate anglicans');
  pg('#/bprog', 'The Bible in the Office', 'A Bíblia no Ofício', 'What has been read, in the Hours and outside them', 'O que já se leu, nas Horas e fora delas', 'progresso da leitura plano de leitura reading plan progress capítulos lidos sagrada escritura scripture');
  pg('#/lib/cores', 'The liturgical colours', 'As cores litúrgicas', 'What each colour says, in the Roman Rite and in the others', 'O que diz cada cor, no rito romano e nos outros', 'cor do dia paramentos casula colors vestments roxo rosa verde vermelho branco dourado preto violet rose green red white gold black');
  pg('#/lib/festas', 'Feasts and customs of the traditions', 'Festas e costumes das tradições', 'What the Churches keep, through the year', 'O que as Igrejas guardam, ao longo do ano', 'outras tradições oriente bizantino maronita armênio copta siríaco costumes other traditions east customs');
  pg('#/lib/grupo', 'Pray as a group', 'Rezar em grupo', 'The same Hour on every phone, with the parts divided', 'A mesma Hora em todos os telefones, com as partes divididas', 'comunidade código coro leitor juntos community code choir together');
  pg('#/lib/exportar', 'Print the Hour', 'Imprimir a Hora', 'In PDF, in text or as a booklet to fold', 'Em PDF, em texto ou em livreto para dobrar', 'livreto exportar baixar folheto booklet export download print');
  pg('#/lib/tempo', 'How much time have you?', 'Quanto tempo você tem?', 'Whole prayers that fit in it', 'Orações inteiras que cabem nele', 'minutos pouco tempo rápido breve minutes short quick');
  pg('#/lib/preceitos', 'What the Church asks', 'O que a Igreja pede', 'Holy days, fasting and abstinence, Confession and Communion', 'Dias de preceito, jejum e abstinência, Confissão e Comunhão', 'dias santos de guarda mandamentos da Igreja penitência sexta-feira carne holy days of obligation precepts fast friday penance');
  // devotions, their parts and headings; novenas with their next beginning
  const DD = E.D.dev;
  if (DD) {
    // the Method: the whole and its moments, in the order of tools/metodo.py
    const M = DD.dev.metodo, MX = ['ao acordar levantar oferecimento do dia waking morning prayers orações da manhã', 'meio-dia ângelus trabalho noon work', 'ao deitar dormir bedtime night prayers orações da noite', 'antes da missa depois da comunhão preparação ação de graças before mass after communion thanksgiving', 'confessar roteiro da confissão exame de consciência penitência reconciliação pecados ato de contrição confess examination of conscience penance reconciliation sins', 'almas do purgatório falecidos finados mortos holy souls purgatory dead', 'doentes enfermos unção hospital sick ill'];
    if (M) { const nm = o => o.en + ' ' + o.pt; add('dev', DX(M.title), DX(M.sub), '#/dev/metodo', nm(M.title) + ' método method', null, 2); M.parts.forEach((p, i) => add('dev', DX(p.t), DX(M.title), '#/dev/metodo/' + i, nm(p.t) + ' ' + nm(M.title) + ' ' + (MX[i] || ''), null, 3)); }
    DEVLIB.forEach(([, , ks]) => ks.forEach(k => {
      const v = DD.dev[k]; if (!v) return;
      if (k === 'novenas') {
        v.parts.forEach((p, i) => {
          if (p.nov && p.nov.region && p.nov.region !== E.OPT.region) return;
          let when = '';
          if (p.nov) for (const y of [td.getUTCFullYear(), td.getUTCFullYear() + 1]) { const sp = novSpan(p.nov, y); if (sp && sp[1] >= td) { when = (sp[0] <= td ? LX('Under way, until ', 'Em curso, até ') + fmtS(sp[1]) : LX('Begins ', 'Começa em ') + fmtS(sp[0])); break; } }
          add('nov', DX(p.t), when || DX(v.title), `#/dev/novenas/${i}`, (p.t && (p.t.en + ' ' + p.t.pt)) || '', null, 1);
        });
        return;
      }
      add('dev', DX(v.title), DX(v.sub), `#/dev/${k}`, (v.title && (v.title.en + ' ' + v.title.pt)) || '', null, 2);
      v.parts.forEach((p, i) => {
        if (v.parts.length > 1) add('dev', DX(p.t), DX(v.title), `#/dev/${k}/${i}`, (p.t && (p.t.en + ' ' + p.t.pt)) || '', null, 1);
        (p.b || []).forEach(b => { if (b && b[0] === '##') { const h = (isPT() && b[2]) || b[1]; if (h && NORM(h) !== NORM(DX(p.t))) add('texts', h, DX(v.title), `#/dev/${k}/${i}`, '', h, 0); } });
      });
    }));
  }
  // every prayer of the Prayer Book by its own name, with the names by which people look for it
  if (DD && DD.devoc) { const seen = new Set(); DD.devoc.forEach(g => g.cats.forEach(c => c.items.forEach(it => { const k = it.r + NORM(DX(it.t)); if (seen.has(k)) return; seen.add(k); add('texts', DX(it.t), it.s ? DX(it.s) : DX(c.t), it.r, it.t.en + ' ' + it.t.pt + ' ' + (ALSO.filter(a => a[0].test(it.r + ' ' + it.t.en)).map(a => a[1]).join(' ')), it.h ? DX(it.h) : null, 1); }))); }
  // hymns
  hymnList().forEach(x => add('hymns', x.en, x.la + (x.g ? ' · ' + x.g : ''), '#/hymns/' + encodeURIComponent(x.k), x.tx, null, 0));
  // the Psalms, with their first words once the Psalter has loaded
  const PS = (D.psalter && D.psalter.psalms) || {};
  for (let n = 1; n <= 150; n++) {
    const la = (PS[n] && PS[n].title) || '', g = PS[n] && PS[n].greek;
    add('ps', LX('Psalm ', 'Salmo ') + PSN(n), la, '#/bib/' + encodeURIComponent('Ps ' + n), `${n} ${g || ''} sl ps salmo psalm`, null, 0);
  }
  if (window.DWBible) window.DWBible.load(isPT() ? 'pt' : 'en', 21).then(data => {
    if (!data || !SIX || SIX.key !== key) return;
    SIX.items.filter(x => x.c === 'ps').forEach(x => { const n = +decodeURIComponent(x.h).replace(/\D+/g, ''), v = data.ch[n] && data.ch[n][0]; if (v) { const w0 = v.split(/\s\*\s/)[0], f = w0.length <= 64 ? w0.replace(/[,;:]$/, '') : w0.slice(0, 64).replace(/\s+\S*$/, '') + '…'; x.s = (x.s ? x.s + ' · ' : '') + f; x.x += ' ' + NORM(data.ch[n].slice(0, 3).join(' ')); } });
    if (state.view === 'search' && SDRAW) SDRAW();
  });
  // days and feasts of the coming twelve months
  for (let i = 0; i < 366; i++) {
    const d = E.add(td, i), di = E.iso(d), c = withOpt(false, () => E.celebration(d)), m = optMem(d);
    const fer = c.rank === 'Feria' && c.prec >= 9, sub = fmtS(d) + (c.rank && !fer ? ' · ' + t(c.rank) : '');
    add('days', NM(c), sub, '#/' + di, `${c.name || ''} ${(c.sanct && c.sanct.title) || ''} ${di} ${d.getUTCDate()}/${d.getUTCMonth() + 1} ${MON[d.getUTCMonth()]}`, null, fer ? -1 : c.prec <= 3 ? 3 : c.prec <= 8 ? 2 : 1);
    if (m) add('days', NM(m), fmtS(d) + ' · ' + t(m.rank || 'Optional Memorial'), '#/' + di, `${m.name || ''} ${di}`, null, 0);
  }
  // the pages "Sobre": the saints, by name and epithet in both languages, with their days; the seasons, feasts and terms
  if (SOB) Object.entries(SOB.pages).forEach(([k, pg]) => {
    const L = isPT() ? 0 : 1, ds = (pg.cv || []).map(c => c[0]).filter((x, i, a) => a.indexOf(x) === i);
    add('sobre', pg.n[L], [pg.e[L], ds.map(PDAY).join(', ')].filter(Boolean).join(' · ') || pg.m[L], '#/sobre/' + k, `${pg.n[1 - L]} ${pg.e[1 - L]} ${ds.map(x => `${+x.slice(3)}/${+x.slice(0, 2)}`).join(' ')} ${FEST && FEST.f[k] ? FEST.f[k].n.join(' ') : ''}`, null, pg.k === 'saint' ? 1 : 2);
  });
  // the feasts of the other traditions and of the older calendar, each to its next day
  if (FEST) { const visto = new Set(); for (let i = 0; i < 366; i++) { const d = E.add(td, i); refsOf(d, 1).forEach(r => { if (visto.has(r.id)) return; visto.add(r.id); add('sobre', FX(r.n), fmtS(d) + ' · ' + FX(r.c), '#/' + E.iso(d), r.n.concat(r.c).join(' '), null, 0); }); } }
  SIX = { key, items: I };
  return I;
}
// Portuguese and English book names and abbreviations, to the abbreviations of the Bible module
const BKX = (() => {
  const M = {}, put = (en, ...names) => names.forEach(n => { M[NORM(n).replace(/ /g, '')] = en; });
  put('Gen', 'Gn', 'Genesis', 'Gênesis'); put('Ex', 'Ex', 'Exodus', 'Êxodo'); put('Lev', 'Lv', 'Lev', 'Leviticus', 'Levítico'); put('Num', 'Nm', 'Num', 'Numbers', 'Números'); put('Deut', 'Dt', 'Deut', 'Deuteronomy', 'Deuteronômio');
  put('Josh', 'Js', 'Josh', 'Joshua', 'Josué'); put('Judg', 'Jz', 'Judg', 'Judges', 'Juízes'); put('Ruth', 'Rt', 'Ruth', 'Rute');
  [1, 2].forEach(i => { put(i + ' Sam', i + 'Sm', i + 'Sam', i + 'Samuel'); put(i + ' Kings', i + 'Rs', i + 'Kings', i + 'Reis'); put(i + ' Chron', i + 'Cr', i + 'Chron', i + 'Chronicles', i + 'Crônicas', i + 'Paralipomenos'); put(i + ' Mac', i + 'Mc', i + 'Mac', i + 'Macc', i + 'Maccabees', i + 'Macabeus'); put(i + ' Cor', i + 'Cor', i + 'Corinthians', i + 'Coríntios'); put(i + ' Thes', i + 'Ts', i + 'Thes', i + 'Thess', i + 'Thessalonians', i + 'Tessalonicenses'); put(i + ' Tim', i + 'Tm', i + 'Tim', i + 'Timothy', i + 'Timóteo'); put(i + ' Pet', i + 'Pd', i + 'Pe', i + 'Pet', i + 'Peter', i + 'Pedro'); });
  [1, 2, 3].forEach(i => put(i + ' Jn', i + 'Jo', i + 'Jn', i + 'John', i + 'João'));
  put('Ezra', 'Esd', 'Ezra', 'Esdras'); put('Neh', 'Ne', 'Neh', 'Nehemiah', 'Neemias'); put('Tob', 'Tb', 'Tob', 'Tobit', 'Tobias'); put('Jdt', 'Jt', 'Jdt', 'Judith', 'Judite'); put('Esth', 'Est', 'Esth', 'Esther', 'Ester');
  put('Ps', 'Sl', 'Ps', 'Psalm', 'Psalms', 'Salmo', 'Salmos'); put('Prov', 'Pr', 'Prov', 'Proverbs', 'Provérbios'); put('Eccles', 'Ecl', 'Eccles', 'Eccl', 'Ecclesiastes', 'Eclesiastes', 'Coelet');
  put('Song', 'Ct', 'Song', 'Canticles', 'Cântico dos Cânticos', 'Cânticos', 'Cantares'); put('Wis', 'Sb', 'Wis', 'Wisdom', 'Sabedoria'); put('Sir', 'Eclo', 'Sir', 'Ecclus', 'Sirach', 'Ecclesiasticus', 'Eclesiástico');
  put('Is', 'Is', 'Isa', 'Isaiah', 'Isaías'); put('Jer', 'Jr', 'Jer', 'Jeremiah', 'Jeremias'); put('Lam', 'Lm', 'Lam', 'Lamentations', 'Lamentações'); put('Bar', 'Br', 'Bar', 'Baruch', 'Baruc'); put('Ezek', 'Ez', 'Ezek', 'Ezekiel', 'Ezequiel'); put('Dan', 'Dn', 'Dan', 'Daniel');
  put('Hos', 'Os', 'Hos', 'Hosea', 'Oseias', 'Oséias'); put('Joel', 'Jl', 'Joel'); put('Amos', 'Am', 'Amos', 'Amós'); put('Obad', 'Ab', 'Obad', 'Obadiah', 'Abdias'); put('Jon', 'Jn', 'Jonah', 'Jonas'); put('Mic', 'Mq', 'Mic', 'Micah', 'Miqueias', 'Miquéias'); put('Nah', 'Na', 'Nah', 'Nahum', 'Naum'); put('Hab', 'Hab', 'Habakkuk', 'Habacuc'); put('Zeph', 'Sf', 'Zeph', 'Zephaniah', 'Sofonias'); put('Hag', 'Ag', 'Hag', 'Haggai', 'Ageu'); put('Zech', 'Zc', 'Zech', 'Zechariah', 'Zacarias'); put('Mal', 'Ml', 'Mal', 'Malachi', 'Malaquias');
  put('Mt', 'Mt', 'Matt', 'Matthew', 'Mateus'); put('Mk', 'Mc', 'Mk', 'Mark', 'Marcos'); put('Lk', 'Lc', 'Lk', 'Luke', 'Lucas'); put('Jn', 'Jo', 'John', 'João'); put('Acts', 'At', 'Acts', 'Atos'); put('Rom', 'Rm', 'Rom', 'Romans', 'Romanos');
  put('Gal', 'Gl', 'Gal', 'Galatians', 'Gálatas'); put('Eph', 'Ef', 'Eph', 'Ephesians', 'Efésios'); put('Phil', 'Fl', 'Phil', 'Philippians', 'Filipenses'); put('Col', 'Cl', 'Col', 'Colossians', 'Colossenses'); put('Tit', 'Tt', 'Tit', 'Titus', 'Tito'); put('Philem', 'Fm', 'Philem', 'Philemon', 'Filêmon', 'Filemon');
  put('Heb', 'Hb', 'Heb', 'Hebrews', 'Hebreus'); put('Jas', 'Tg', 'Jas', 'James', 'Tiago'); put('Jude', 'Jd', 'Jude', 'Judas'); put('Rev', 'Ap', 'Rev', 'Revelation', 'Apocalipse');
  M.job = 'Job'; M.jo = 'Jn'; M.jn = isPT => isPT ? 'Jon' : 'Jn';
  return M;
})();
// "Jo 3,16-18", "Sl 22", "1Cor 13", "John 3:16" -> {ref (as the Bible module reads it), label}
function bibleRef(q) {
  const raw = String(q || '').trim(), m = raw.match(/^([1-3]?\s*[A-Za-zÀ-ÿ]+(?:\s+(?:dos|das|de)\s+[A-Za-zÀ-ÿ]+)?)\.?\s*(\d[\d\s,.:;–-]*)?$/);
  if (!m || !m[2]) return null;
  let bk = NORM(m[1]).replace(/ /g, '');
  let en = /^j[oó]$/i.test(m[1].trim()) && /ó/i.test(m[1]) ? 'Job' : BKX[bk];
  if (typeof en === 'function') en = en(isPT());
  if (bk === 'jn' && isPT()) en = 'Jon';
  if (!en) return null;
  let r = m[2].replace(/\s+/g, '').replace(/–/g, '-');
  if (!/:/.test(r) && /,/.test(r) && !(en === 'Ps')) r = r.split(';').map(x => x.replace(/^(\d+),/, '$1:').replace(/\./g, ',')).join('; ');
  if (en === 'Ps') {
    // Portuguese follows the liturgical (Greek) numbering: Sl 22 is Psalm 23 of the Hebrew; the Bible files follow the Hebrew
    let n = parseInt(r, 10); const rest = r.replace(/^\d+/, '').replace(/^,/, ':').replace(/\./g, ',');
    if (isPT()) n = n <= 8 ? n : n <= 112 ? n + 1 : n === 113 ? 114 : n <= 145 ? n + 1 : n === 146 ? 147 : n;
    if (!(n >= 1 && n <= 150)) return null;
    return { ref: 'Ps ' + n + rest, ps: true, label: LX('Psalm ', 'Salmo ') + PSN(n) + (rest ? (isPT() ? rest.replace(':', ',') : rest) : '') };
  }
  const ref = en + ' ' + r;
  if (!window.DWBible || !window.DWBible.parse(ref, null, true)) return null;
  return { ref, label: isPT() ? window.DWOffice.refPT(ref) : ref.replace(/-/g, '–') };
}
function dateQuery(q) {
  const m = String(q).trim().match(/^(\d{1,2})\s*[\/.\-]\s*(\d{1,2})(?:\s*[\/.\-]\s*(\d{2,4}))?$/); if (!m) return null;
  let [dd, mm] = isPT() ? [+m[1], +m[2]] : [+m[2], +m[1]]; let y = m[3] ? +m[3] : null; if (y && y < 100) y += 2000;
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  const td = today(); let d = E.mk(y || td.getUTCFullYear(), mm, dd); if (!y && d < E.add(td, -1)) d = E.mk(td.getUTCFullYear() + 1, mm, dd);
  return d.getUTCMonth() + 1 === mm ? d : null;
}
const AX = { a: 'aàáâãä', e: 'eèéêë', i: 'iìíîï', o: 'oòóôõö', u: 'uùúûü', c: 'cç', n: 'nñ' };
function hiS(s, toks) {
  let o = esc(s); if (!toks.length) return o;
  const re = new RegExp('(' + toks.map(tk => tk.split('').map(ch => AX[ch] ? `[${AX[ch]}${AX[ch].toUpperCase()}]` : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('')).join('|') + ')', 'gi');
  return o.replace(/(<[^>]*>)|([^<]+)/g, (m, tag, txt) => tag || txt.replace(re, '<mark>$1</mark>'));
}
let SDRAW = null;
function searchPage() {
  const A = $('#app');
  state.scat = state.scat || 'all';
  A.innerHTML = `${PANO('petroleo', 'epifania')}<div class="nm">${t('Search')}</div><div class="rk">${LX('Hours, feasts, prayers, devotions, hymns, Psalms and the Bible', 'Horas, festas, orações, devoções, hinos, Salmos e a Bíblia')}</div></div>` +
    `<div class="hsearch ${state.sq ? 'has' : ''}"><input id="sq" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="${esc(LX('Search: Te Deum, Saint Andrew, Ps 23, John 3:16, 25/12…', 'Buscar: Te Deum, Santo André, Sl 22, Jo 3,16, 25/12…'))}" value="${esc(state.sq || '')}" aria-label="${esc(t('Search'))}"><button class="clr" aria-label="${esc(LX('Clear', 'Limpar'))}">${SV.x}</button></div>` +
    `<div class="scats" id="scats" role="tablist"></div><div id="sresp" aria-live="polite"></div><div id="sres" aria-live="polite"></div>`;
  let I = searchIndex(); const cats = SCATS();
  const draw = SDRAW = () => {
    const q = (state.sq || '').trim(), all = NORM(q).split(' ').filter(Boolean), big = all.filter(x => !/^(d[aeo]s?|[aeo]s?|em|n[ao]s?|of|the|to|in)$/.test(x)), toks = big.length ? big : all, cat = state.scat;
    let R = [];
    if (toks.length) {
      const nq = NORM(q);
      // every word typed must begin a word of the entry; the title counts most
      const W = s2 => ' ' + s2, hasAll = (s2, ts) => ts.every(tk => W(s2).includes(' ' + tk));
      R = I.filter(x => hasAll(x.x, toks)).map(x => ({ x, sc: (x.tt === nq ? 6 : x.tt.startsWith(nq) ? 4 : W(x.tt).includes(' ' + nq) ? 3 : hasAll(x.tt, toks) ? 2 : 0) + x.w + (/^(o )?(santo |holy )?(terco|rosario|rosary)$/.test(nq) && /^#\/dev\/rosario/.test(x.h) ? 6 : 0) }));
      if (!R.length && toks.some(x => x.length > 3)) R = I.map(x => { const ws = x.tt.split(' '); return toks.every(tk => ws.some(w => w.startsWith(tk) || tk.length > 3 && near(tk, w))) ? { x, sc: x.w } : null; }).filter(Boolean);
      R.sort((a, b) => b.sc - a.sc || a.x.n - b.x.n); R.forEach(r => { r.x.sc = r.sc; }); R = R.map(r => r.x);
      const br = bibleRef(q); if (br) R = R.filter(x => x.h !== '#/bib/' + encodeURIComponent(br.ref)), R.unshift({ c: br.ps ? 'ps' : 'bible', t: br.label, s: LX('Open the passage', 'Abrir a passagem'), h: '#/bib/' + encodeURIComponent(br.ref), sc: 99 });
      const dq = dateQuery(q); if (dq) { const c = withOpt(false, () => E.celebration(dq)); R.unshift({ c: 'days', t: fmt(dq), s: NM(c), h: '#/' + E.iso(dq), sc: 99 }); }
    } else {
      // nothing typed: what is at hand today
      const td = today(), nov = novenasOn(td).filter(n => !n.tomorrow);
      R = I.filter(x => x.c === 'hours').concat(I.filter(x => x.c === 'days' && x.w > 0).slice(0, 8), I.filter(x => x.c === 'dev' && x.w === 2), I.filter(x => x.c === 'pages'), I.filter(x => x.c === 'nov' && nov.some(n => x.h === `#/dev/novenas/${n.i}`)), I.filter(x => x.c === 'texts' && x.w === 2));
    }
    CAT.responde($('#sresp'), cat === 'all' ? q : '');
    const by = {}; R.forEach(x => (by[x.c] = by[x.c] || []).push(x));
    $('#scats').innerHTML = `<button role="tab" data-c="all" class="${cat === 'all' ? 'on' : ''}">${LX('All', 'Tudo')}</button>` + cats.filter(([k]) => by[k] || cat === k).map(([k, l]) => `<button role="tab" data-c="${k}" class="${cat === k ? 'on' : ''}">${esc(l)}${toks.length ? ` <span>${by[k] ? by[k].length : 0}</span>` : ''}</button>`).join('');
    const row = x => `<a class="srow" href="${esc(x.h)}"${x.seek ? ` data-seek="${esc(x.seek)}"` : ''}><b>${hiS(x.t, toks)}</b>${x.s ? `<small>${hiS(x.s, toks)}</small>` : ''}</a>`;
    let o = '';
    // with words typed, the kind that holds the best answer comes first
    const best = k => toks.length && by[k] ? Math.max(...by[k].map(x => x.sc || 0)) : 0;
    const shown = cat === 'all' ? cats.filter(([k]) => by[k]).map((c2, i) => [c2, i]).sort((a, b) => best(b[0][0]) - best(a[0][0]) || a[1] - b[1]).map(a => a[0]) : cats.filter(([k]) => k === cat);
    shown.forEach(([k, l]) => {
      const L = by[k] || [], lim = cat === 'all' ? 5 : 200;
      o += `<h2 class="label">${esc(l)}</h2><div class="sres">${L.slice(0, lim).map(row).join('')}</div>`;
      if (L.length > lim) o += `<button class="btn sm smore" data-c="${k}">${cat === 'all' ? LX('See all', 'Ver todos') + ` (${L.length})` : LX('Refine the search to see more', 'Refine a busca para ver mais')}</button>`;
    });
    if (!toks.length) o += `<p class="note c shint">${LX('Type a word or a name. A Bible reference (John 3:16, Ps 23) opens the passage; a date (12/25) opens the day.', 'Digite uma palavra ou um nome. Uma referência bíblica (Jo 3,16; Sl 22) abre a passagem; uma data (25/12) abre o dia.')}</p>`;
    else if (!R.length) o = `<p class="note c">${LX('Nothing found. Try fewer words, or another spelling.', 'Nada encontrado. Tente menos palavras ou outra grafia.')}</p>`;
    $('#sres').innerHTML = o;
    $$('#scats button').forEach(b => b.onclick = () => { state.scat = b.dataset.c; draw(); thumbs($('#app')); });
    $$('#sres .smore').forEach(b => b.onclick = () => { state.scat = b.dataset.c; draw(); window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });
    $$('#sres a[data-seek]').forEach(a => a.onclick = () => { SEEK = a.dataset.seek; });
    $('.hsearch').classList.toggle('has', !!q);
  };
  const inp = $('#sq');
  inp.oninput = () => { state.sq = inp.value; if (!inp.value) state.scat = 'all'; draw(); };
  inp.onkeydown = e => { if (e.key === 'Enter') { const a = $('#sres a.srow'); if (a) { a.click(); } } };
  A.querySelector('.clr').onclick = () => { state.sq = ''; state.scat = 'all'; inp.value = ''; draw(); inp.focus(); };
  draw();
  if (!FEST || !SOB) Promise.all([sobreLoad(), festLoad()]).then(([a, b]) => { if (a && b && state.view === 'search' && inp.isConnected) { I = searchIndex(); draw(); } });
  if (!matchMedia('(pointer:coarse)').matches || !state.sq) setTimeout(() => inp.focus({ preventScroll: true }), 60);
}
// find a part of a text the search pointed to: open it if it is shut, and bring it into view
function applySeek(T) {
  const s = NORM(SEEK); SEEK = null; if (!s || !T) return;
  const C = [...T.querySelectorAll('h2, h3, h4, .pslist li, p.ctitle, p > b:only-child, p > i:only-child > b, .vo[data-l]')], lab = e => NORM(e.matches('.vo') ? e.dataset.l : e.matches('li') ? [...e.children].map(x => x.textContent).join(' ') : e.textContent);
  const vis = e => !e.closest('.vo:not(.on)'), toks = s.split(' '), has = e => { const l = ' ' + lab(e) + ' '; return toks.every(tk => l.includes(' ' + tk + ' ')); };
  let el = C.find(e => !e.matches('.vo') && vis(e) && lab(e) === s) || C.find(e => !e.matches('.vo') && vis(e) && has(e));
  let pill = null;
  if (!el) { const v = C.find(e => e.matches('.vo') && lab(e) === s); if (v) { const g = v.closest('.vg'); el = g; pill = g && [...g.querySelectorAll('.pills button')].find(b => NORM(b.textContent) === s); } }
  if (!el) return;
  const shut = el.closest('.iog:not(.in)'); if (shut) { const b = shut.querySelector(':scope > .ioh .opt'); if (b) b.click(); }
  setTimeout(() => {
    const top = el.getBoundingClientRect().top + window.scrollY - (($('#top') && $('#top').offsetHeight) || 60) - 14;
    window.scrollTo({ top: Math.max(0, top), behavior: RM ? 'auto' : 'smooth' });
    (pill || el).classList.add('seekhl'); setTimeout(() => (pill || el).classList.remove('seekhl'), 2400);
  }, shut ? 460 : 30);
}
// ---------- views: a passage of the Bible ----------
function bibPage() {
  const A = $('#app'), ref = state.ref || '', P = window.DWBible && window.DWBible.parse(ref), ps = !!P && P.book === 21;
  if (!P) { A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${t('Search')}</button><span></span></div><p class="note c">${LX('This reference was not understood.', 'Esta referência não foi entendida.')}</p>`; A.querySelector('[data-back]').onclick = () => { location.hash = '#/search'; }; return; }
  const psr = ref.replace(/^Ps\s+/, ''), n = ps ? parseInt(psr, 10) : null, la = ps && D.psalter && D.psalter.psalms[n] ? D.psalter.psalms[n].title : '';
  const label = ps ? LX('Psalm ', 'Salmo ') + window.DWOffice.psPT(psr) : (isPT() ? window.DWOffice.refPT(ref) : ref.replace(/-/g, '–'));
  const sub = ps ? la : (isPT() ? window.DWOffice.lessonPT(ref) : window.DWOffice.bookName(ref));
  const one = P.spans.length === 1 && P.spans[0][0] === P.spans[0][2] ? P.spans[0][0] : null, bk = ref.replace(/\s+\d[\s\S]*$/, '');
  const [bl, bf] = voltaFrom() || backFrom(t('Search'), () => { if (history.length > 1) history.back(); else location.hash = '#/search'; });
  let o = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>${PANOK(ps ? 'psalter' : 'bible')}<div class="of">${ps ? t('The Psalter') : LX('Holy Scripture', 'Sagrada Escritura')}</div><div class="nm">${esc(label)}</div>${sub ? `<div class="rk">${ps ? `<i>${esc(sub)}</i>` : esc(sub)}</div>` : ''}</div>`;
  o += `<div class="ohctl"><button class="btn sm" data-exp>${SV.share} ${t('Export')}</button>${IMG.botao()}</div><p class="rezase" id="rezase"></p>`;
  o += `<article class="office" id="officeText">${ps ? `<div class="bib" data-k="ps" data-r="${esc(psr)}"></div>${window.DWOffice.gloria()}` : `<div class="bib" data-k="les" data-r="${esc(ref)}"></div>`}</article>`;
  o += doneBarHTML() + `<div class="dnav" id="bibnav"></div>`;
  A.innerHTML = o;
  enhance($('#officeText')); choices($('#officeText'), keepScroll(bibPage));
  A.querySelector('[data-back]').onclick = bf;
  A.querySelector('[data-exp]').onclick = exportSheet;
  setupReading($('#officeText'), label);
  doneBar(); bibNextFill(P);
  wake(true);
  // the chapter before and after, when a whole chapter (or a Psalm) is shown
  if (one != null) window.DWBible.load(isPT() ? 'pt' : 'en', P.book).then(data => {
    if (!data || state.view !== 'bib' || state.ref !== ref) return;
    const last = data.ch.length - 1, lab = c => ps ? LX('Psalm ', 'Salmo ') + window.DWOffice.psPT(String(c)) : (isPT() ? window.DWOffice.refPT(bk + ' ' + c) : bk + ' ' + c);
    const btn = (c, cls, sm) => `<button class="${cls}" data-ch="${c}"><small>${sm}</small><span>${esc(lab(c))}</span></button>`;
    $('#bibnav').innerHTML = (one > 1 ? btn(one - 1, '', '‹ ' + (ps ? LX('Previous Psalm', 'Salmo anterior') : LX('Previous chapter', 'Capítulo anterior'))) : '<span></span>') + (one < last ? btn(one + 1, 'nx', (ps ? LX('Next Psalm', 'Próximo Salmo') : LX('Next chapter', 'Próximo capítulo')) + ' ›') : '');
    $$('#bibnav [data-ch]').forEach(b => b.onclick = () => { document.documentElement.dataset.dir = b.classList.contains('nx') ? 'fwd' : 'back'; location.hash = '#/bib/' + encodeURIComponent(bk + ' ' + b.dataset.ch); });
  });
}
// ---------- views: Start here ----------
const STARTW = ['hours', 'feria', 'collect', 'antiphon', 'canticle', 'psalter', 'lessons', 'mattins', 'evensong', 'first', 'compline', 'comm'];
const startWords = () => `<div class="demo"><div class="words">${STARTW.map((k, i) => `<button data-w="${k}" class="${i ? '' : 'on'}">${esc(LX(GL[k].en, GL[k].pt))}</button>`).join('')}</div><div class="wd" id="wd" aria-live="polite"></div></div>`;
function bindWords() {
  const show = k => { const w = $('#wd'), g = GL[k]; w.innerHTML = `<p><b>${esc(LX(g.en, g.pt))}</b> · <i>${esc(LX(g.den, g.dpt))}</i></p>${glMore(g)}`; bindMore(w); w.style.animation = 'none'; void w.offsetWidth; w.style.animation = 'up .35s var(--ease)'; $$('[data-w]').forEach(b => b.classList.toggle('on', b.dataset.w === k)); };
  $$('[data-w]').forEach(b => b.onclick = () => show(b.dataset.w)); show(STARTW[0]);
}
// who begins prays at once: the Hour of this moment, in a short form (not of the book: Family Prayer), or whole. Which is the norm is said beside them
const startMin = () => { const [off, hr] = HRS[hourNow()], m = REG.min('f/' + (hr || off)); return LX('Pray now', 'Rezar agora') + (m ? `, ${m} ${m === 1 ? LX('minute', 'minuto') : LX('minutes', 'minutos')}` : ''); };
const startBts = () => { const nm = OTITLE[HRS[hourNow()][1] || HRS[hourNow()][0]]; return `<div class="center comeca"><button class="btn solid" data-agora="/familia"><span>${startMin()}</span> ${SV.arrow}</button><button class="btn" data-agora="">${LX('The whole Hour', 'A Hora inteira')} ${SV.arrow}</button><p class="note c">${LX(`${nm}, the Hour of this moment. The first button opens Family Prayer, a short form that is not in the book; the Office itself is the whole Hour.`, `${nm}, a Hora deste momento. O primeiro botão abre o Ofício Familiar, forma breve que não está no livro; o Ofício propriamente dito é a Hora inteira.`)}</p></div>`; };
function startBind() {
  $$('#app [data-agora]').forEach(b => b.onclick = () => { location.hash = hourHref(E.iso(today()), hourNow()) + b.dataset.agora; });
  REG.load.then(() => { const x = $('#app [data-agora] span'); if (x) x.textContent = startMin(); });
}
// the first time, and only then, who opens the site by its bare address is brought to "New here?"; a link to a day or a prayer goes where it says.
// Where nothing can be kept on the device it is not done, or it would come back every time
function primeiraVez() {
  if (location.hash.replace(/^#\/?/, '') || GS.on || store.get('visto', 0) || !novato()) return;
  store.set('visto', 1); if (store.get('visto', 0)) history.replaceState(null, '', '#/start');
}
// all that the site holds, section by section, each entry a way into it: the Office first, then the table of the Library (acervo)
function tudoHTML() {
  const di = E.iso(today()), agora = hourHref(di, hourNow());
  const S = [['oficio', LX('The Office of the day', 'O Ofício do dia'), [
    ['#/' + di, t('Today'), LX('The day, its saint, its six Hours, its readings and devotions', 'O dia, o seu santo, as seis Horas, as leituras e as devoções')],
    [`#/${di}/morning`, OTITLE.morning, LX('Morning: Psalms, two Lessons, the Benedictus, the Collects', 'De manhã: Salmos, duas Leituras, o Benedictus, as Coletas')],
    [`#/${di}/daytime/terce`, LX('Terce, Sext and None', 'Terça, Sexta e Noa'), LX('Short Hours for mid-morning, midday and mid-afternoon', 'Horas breves: no meio da manhã, ao meio-dia e no meio da tarde')],
    [`#/${di}/evening`, OTITLE.evening, LX('Evening: Psalms, two Lessons, the Magnificat, the Collects', 'À tarde: Salmos, duas Leituras, o Magnificat, as Coletas')],
    [`#/${di}/compline`, OTITLE.compline, LX('The last prayer, before sleep', 'A última oração, antes de dormir')],
    [agora + '/familia', LX('Family Prayer', 'Ofício Familiar'), LX('A short form of each Hour, for days with little time', 'Uma forma breve de cada Hora, para os dias de pouco tempo')],
    ['#/dev/diurnum', LX('Diurnum', 'Diurno'), LX('One daytime Hour, with the Psalms of the weekday', 'Uma Hora do dia, com os Salmos do dia da semana')],
    [calHash(today()), t('Calendar'), LX('Feasts, seasons, colours, fasts and holy days, month by month', 'Festas, tempos, cores, jejuns e preceitos, mês a mês')],
    ['#/search', t('Search'), LX('Prayers, saints, hymns, Psalms, dates and passages', 'Orações, santos, hinos, Salmos, datas e passagens')]]],
  ...acervo().map(([k, h, L]) => [k, h, L.filter(x => x[0] !== '#/start')])];
  const SIN = { oficio: 'start', rezar: 'dev', palavra: 'bible', santos: 'santo', canto: 'canto', casa: 'family', tradicoes: 'oriente', aprender: 'directory', voce: 'me' };
  return `<div class="grupo tudo">${S.map(([k, h, L]) => `<details class="dvc" data-k="${k}" data-cor="${assunto(SIN[k])[0]}"><summary>${medal(SIN[k])}<span class="t">${h}<small>${L.map(x => x[1]).join(', ')}</small></span><span class="ar">${SV.arrow}</span></summary><div class="dvl">${L.map(([g, ti, sub]) => `<button class="dvi" data-gt="${g}"><span class="t">${ti}<small>${sub}</small></span><span class="ar">${SV.arrow}</span></button>`).join('')}</div></details>`).join('')}</div>`;
}
function startPage() {
  const L = (en, pt) => `<li>${LX(en, pt)}</li>`, H = (id, en, pt) => `<h2 class="sec" id="st-${id}" tabindex="-1">${LX(en, pt)}</h2>`;
  const IND = [['oque', LX('What it is', 'O que é')], ['tudo', LX('All that is here', 'Tudo o que há')], ['hora', LX('In each Hour', 'Em cada Hora')], ['usar', LX('How to use it', 'Como usar')], ['termos', LX('Words', 'Palavras')], ['site', LX('About the site', 'Sobre o site')]];
  $('#app').innerHTML = `${PANO('carmim', 'comum')}<div class="nm">${LX('New here?', 'Novo aqui?')}</div><div class="rk">${LX('What the Office is, how to pray it, and all that is here', 'O que é o Ofício, como rezá-lo e tudo o que há aqui')}</div></div>
  <article class="office start"><p class="lead">${LX('The Office of', 'O Ofício do')} <i>Divine Worship: Daily Office</i>${LX(', set out for each day with its Psalms, Lessons and Collects in full.', ', disposto para cada dia, com os Salmos, as Leituras e as Coletas por extenso.')}</p>
  ${startBts()}</article>
  <nav class="dvfil lbnav" aria-label="${LX('On this page', 'Nesta página')}">${IND.map(([k, n]) => `<button class="chip" data-ir="${k}">${n}</button>`).join('')}</nav>
  <article class="office start">
  ${H('oque', 'What the Office is', 'O que é o Ofício')}
  <p>${LX('From the time of the Apostles the Church has prayed at fixed hours. The Office is that prayer: Psalms, Lessons from Scripture, Canticles and Collects, offered at morning and evening and through the day.', 'Desde o tempo dos Apóstolos, a Igreja reza em horas fixas. O Ofício é essa oração: Salmos, Leituras da Escritura, Cânticos e Coletas, oferecidos de manhã, à tarde e ao longo do dia.')}</p>
  <p>${LX('<i>Divine Worship: Daily Office</i> is its form in the English tradition, approved for the Personal Ordinariates erected under <i>Anglicanorum cœtibus</i>.', 'O <i>Divine Worship: Daily Office</i> é a sua forma na tradição inglesa, aprovada para os Ordinariatos Pessoais erigidos segundo a <i>Anglicanorum cœtibus</i>.')}</p>
  ${H('tudo', 'All that is here', 'Tudo o que há aqui')}
  <p>${LX('Open a section to see what it holds; each line leads to its page. Everything outside the order of the day is also in the Library.', 'Abra uma seção para ver o que contém; cada linha leva à sua página. O que fica fora da ordem do dia está também na Biblioteca.')}</p></article>
  ${tudoHTML()}
  <article class="office start">
  ${H('hora', 'What you can do in each Hour', 'O que se pode fazer em cada Hora')}
  <ul class="pode">
  ${L('<b>Make the choices the book allows</b>, in the text itself: Canticles, Suffrages, Creed, the Litany in place of the Prayers, the Seven-Week or the monthly Psalter, one Lesson or two.', '<b>Fazer as escolhas que o livro permite</b>, no próprio texto: Cânticos, Sufrágios, Credo, a Ladainha em lugar das Orações, o Saltério de sete semanas ou do mês, uma Leitura ou duas.')}
  ${L('<b>Say in Latin</b> the Our Father, the Creed, the Gospel Canticles, the Te Deum and other texts.', '<b>Dizer em latim</b> o Pai-Nosso, o Credo, os Cânticos evangélicos, o Te Deum e outros textos.')}
  ${L('<b>Keep an optional memorial</b> at Mattins and Evensong; when the day has several, choose which.', '<b>Celebrar uma memória facultativa</b> nas Matinas e nas Vésperas; se o dia tem várias, escolher qual.')}
  ${L('<b>Join the Hour to the Mass of the day</b>, with its readings, or say Compline straight after Evensong.', '<b>Unir a Hora à Missa do dia</b>, com as suas leituras, ou rezar as Completas logo depois das Vésperas.')}
  ${L('<b>Add private devotions</b> in their place: the examination of conscience, a meditation, prayers of East and West.', '<b>Acrescentar devoções privadas</b> no seu lugar: o exame de consciência, a meditação, orações do Oriente e do Ocidente.')}
  ${L('<b>Listen</b> to the text read aloud, or keep a silence after each Lesson (turn it on in <b>Aa</b>).', '<b>Ouvir</b> o texto em voz alta, ou guardar silêncio depois de cada Leitura (ativa-se em <b>Aa</b>).')}
  ${L('<b>Pray as a group</b>: a code opens the same Hour on every phone, with the parts divided.', '<b>Rezar em grupo</b>: um código abre a mesma Hora em todos os telefones, com as partes divididas.')}
  ${L('<b>Export</b> the Hour as a PDF, as text, or as a booklet to print and fold.', '<b>Exportar</b> a Hora em PDF, em texto ou em livreto para imprimir e dobrar.')}
  ${L('<b>Mark it as prayed</b>, write a note, and take up again an Hour left unfinished.', '<b>Marcá-la como rezada</b>, escrever uma nota e retomar uma Hora deixada pelo meio.')}
  </ul>
  ${H('usar', 'Reading and using the page', 'Como ler e usar a página')}
  <div class="demo">
    <p class="rub">${LX('Words in red are instructions. They are not said aloud.', 'As palavras em vermelho são instruções. Não se dizem em voz alta.')}</p>
    <p><span class="r">V. </span>${LX('O Lord, open thou our lips.', 'Senhor, abri os nossos lábios.')}<br><span class="r">R. </span><b>${LX('And our mouth shall show forth thy praise.', 'E a nossa boca anunciará o vosso louvor.')}</b></p>
    <p class="small">${LX('℣ is the Versicle, said by the Officiant; ℟ is the Response, said by all, and printed in bold. If you pray alone, say both. In the Psalms, pause at the asterisk.', '℣ é o Versículo, dito pelo Oficiante; ℟ é o Responso, dito por todos e impresso em negrito. Quem reza sozinho diz ambos. Nos Salmos, faz-se pausa no asterisco.')}</p>
  </div>
  <ol class="roman">
  ${L('The button at the top of <b>Today</b> opens the Hour to be prayed now; until a first Hour has been prayed, it opens the short form. In the list, the first tap on an Hour shows the ways to pray it, and the second opens it.', 'O botão no alto de <b>Hoje</b> abre a Hora a rezar agora; enquanto não se rezou a primeira, abre a forma breve. Na lista, o primeiro toque numa Hora mostra os modos de rezá-la, e o segundo a abre.')}
  ${L('To change the day, swipe the panel, tap the row of days or go by the <b>Calendar</b>. On a computer, use the arrow keys.', 'Para mudar de dia, deslize o painel, toque na fileira de dias ou vá pelo <b>Calendário</b>. No computador, use as setas do teclado.')}
  ${L('Where the book gives a choice there is a row of options, or a switch that puts a part in or leaves it out. As a rule the choice is remembered.', 'Onde o livro dá escolha há uma fileira de opções, ou uma chave que inclui ou omite uma parte. Em geral, a escolha fica guardada.')}
  ${L('While you pray, the top bar shows where you are; tap it for the Contents. A <b>?</b> beside a heading explains the term.', 'Enquanto se reza, a barra do alto mostra onde se está; um toque nela abre o Sumário. Um <b>?</b> ao lado de um título explica o termo.')}
  ${L('<b>Aa</b> sets the text size, the theme, the options of the Office, and the calendar (United States or Canada). <b>EN | PT</b> changes the language, and with it the calendar.', '<b>Aa</b> ajusta o tamanho do texto, o tema e as opções do Ofício. <b>EN | PT</b> muda o idioma e, com ele, o calendário.')}
  </ol>
  ${H('termos', 'Words you will meet', 'Palavras que vai encontrar')}
  ${startWords()}
  ${H('site', 'About the site', 'Sobre o site')}
  <p>${LX('It is a private work of devotion, not an official publication of the Ordinariate or of the Holy See. For celebration in church, the printed book is the norm.', 'É obra particular de devoção, não publicação oficial do Ordinariato nem da Santa Sé. Na celebração em igreja, a norma é o livro impresso.')}</p>
  <p>${LX('<b>Calendar.</b> In English, that of the Ordinariate of the Chair of Saint Peter, for the United States or Canada. The Ordinariates of Our Lady of Walsingham and of Our Lady of the Southern Cross pray from another book, the Commonwealth Edition, which this site does not follow. In Portuguese, the same calendar adapted to Brazil.', '<b>Calendário.</b> Em português, o do Ordinariato da Cátedra de São Pedro, adaptado ao Brasil segundo a CNBB. Em inglês, o mesmo Ordinariato, nos Estados Unidos ou no Canadá.')}</p>
  <p>${LX('<b>Texts.</b> <i>Divine Worship: Daily Office</i>, North American Edition (Newman House Press, 2020), with the publisher’s errata; the Coverdale Psalter; the Douay-Rheims Bible (Challoner). The Portuguese is a translation made for this site. The printed book is now published by the Catholic University of America Press; <a href="https://ordinariate.net/divine-worship-daily-office" target="_blank" rel="noopener">the Ordinariate’s page</a> tells how to buy it.', '<b>Textos.</b> <i>Divine Worship: Daily Office</i>, edição norte-americana (Newman House Press, 2020), com as erratas do editor, em tradução feita para este site. O Salmo do Invitatório e os Cânticos seguem, em geral, a Liturgia das Horas da CNBB; os Salmos e as Leituras, a Bíblia do Pe. Antônio Pereira de Figueiredo. O livro impresso, em inglês, é hoje editado pela Catholic University of America Press; <a href="https://ordinariate.net/divine-worship-daily-office" target="_blank" rel="noopener">a página do Ordinariato</a> diz como comprá-lo.')}</p>
  <p>${LX('<b>Other traditions.</b> What comes from other rites and Orders is offered as devotion or reference, and never changes the Office of the day.', '<b>Outras tradições.</b> O que vem de outros ritos e Ordens é oferecido como devoção ou referência, e nunca altera o Ofício do dia.')}</p>
  <p>${LX('<b>Privacy.</b> There is no account. What you mark, write or choose stays on this device; you can save a backup copy from the Profile.', '<b>Privacidade.</b> Não há conta. O que se marca, escreve ou escolhe fica neste aparelho; no Perfil pode-se guardar uma cópia de segurança.')}</p>
  </article>`;
  bindWords();
  $$('#app .start').forEach(x => enhance(x));
  startBind();
  $$('#app [data-ir]').forEach(b => b.onclick = () => { const h = $('#st-' + b.dataset.ir); h.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); h.focus({ preventScroll: true }); });
  $$('#app .tudo [data-gt]').forEach(b => b.onclick = () => { const g = b.dataset.gt; if (g === 'psalter') psalterSheet(); else if (g === 'bible') bibleSheet(); else if (LIBSHEET[g]) LIBSHEET[g](); else location.hash = g; });
}

// ---------- rendering with transitions ----------
function viewTransition(fn) {
  if (document.startViewTransition && !RM && booted) {
    // a transition cut short by the next one rejects its promises: that is expected, not an error
    try { const vt = document.startViewTransition(fn); [vt.ready, vt.finished, vt.updateCallbackDone].forEach(p => p && p.catch(() => {})); return; } catch (e) {}
  }
  fn(); if (booted && !RM) { const a = $('#app'); a.classList.remove('enter'); void a.offsetWidth; a.classList.add('enter'); }
}
function afterRender() {
  const v = state.view;
  const tab = v === 'home' || v === 'office' || v === 'mart' || v === 'missa' ? 'home' : v === 'cal' ? 'cal' : /^(lib|hymns|text|dev|bib|med|bprog|contas|canto|catec|santos|sobre)$/.test(v) ? 'lib' : v === 'start' ? 'start' : v === 'search' ? 'search' : 'more';
  $$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab || (tab === 'start' && b.dataset.tab === 'lib')));
  $$('#hnav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  favMount();
  $$('#tabbar button').forEach(b => b.classList.contains('on') ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  // the page says its name: in the browser's title and, when it was opened from another, to who listens
  const H = $('#app h1') || $('#app .ohead .nm');
  if (H) {
    if (H.tagName !== 'H1') { H.setAttribute('role', 'heading'); H.setAttribute('aria-level', '1'); }
    const nm = H.textContent.trim(); document.title = (nm ? nm + ' · ' : '') + LX('Daily Office', 'Ofício Divino');
    if (booted && !(document.activeElement && document.activeElement.matches('input,textarea'))) { H.tabIndex = -1; H.focus({ preventScroll: true }); }
  }
  thumbs($('#app'));
  onScroll();
  if (SEEK && $('#officeText')) setTimeout(() => applySeek($('#officeText')), 80);
  document.dispatchEvent(new Event('pagina'));
}
const viewFn = v => ({ office, tradicoes: () => TRD.page(state.trad), grupo: GRU.pagina, cal: calendar, text: textPage, hymns: hymnsPage, lib: libPage, me: mePage, med: medPage, bprog: bprogPage, journal: journalPage, int: INT.page, contas: CON.page, catec: () => CAT.page(), santos: () => SAN.page(), canto: () => CAN.page(), regra: () => REG.regraPage(), patrono: () => REG.patronoPage(), padroeiro: () => REG.padroeiroPage(), start: startPage, dev: devPage, search: searchPage, bib: bibPage, log: logPage, mart: () => litPage('mart'), missa: () => litPage('missa'), sobre: sobrePage }[v] || home);
function render() {
  const v = state.view;
  const fn = viewFn(v);
  const run = () => {
    document.body.dataset.view = v;
    RD = null; document.body.classList.remove('has-toc'); $('#side').innerHTML = ''; $('#ctx2').textContent = ''; $('#top').classList.remove('reading');
    if (!/^(office|text|dev|bib|mart|missa|sobre)$/.test(v)) wake(false);
    fn(); afterRender(); window.scrollTo(0, 0); retornar(); voltaGo();
  };
  if (!booted) { run(); booted = true; $('#app').classList.add('enter'); return; }
  viewTransition(run);
}

// ---------- drawer, bottom sheet, reading settings ----------
let lastFocus = null;
function openDrawer() { panel(); lastFocus = document.activeElement; $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false'); requestAnimationFrame(() => { thumbs($('#panel')); if (!matchMedia('(pointer:coarse)').matches) { const b = $('#panel button'); if (b) b.focus({ preventScroll: true }); } }); }
function closeDrawer() { const d = $('#drawer'); if (!d.classList.contains('open')) return; d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); if (lastFocus) lastFocus.focus({ preventScroll: true }); }
let sheetBack = null;
const behind = on => ['#top', '.layout', '#tabbar', '.foot'].forEach(q => { const x = $(q); if (x) x.inert = on; });
// a switch answers to the keyboard and says its state
function switches(root) { root.querySelectorAll('.tg').forEach(l => { const w = l.querySelector('.sw'); if (!w) return; l.tabIndex = 0; l.setAttribute('role', 'switch'); const say = () => l.setAttribute('aria-checked', w.classList.contains('on')); say(); l.addEventListener('click', () => setTimeout(say, 0)); l.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); l.click(); } }); }); }
function openSheet(title, html, bind) { sheetBack = document.activeElement; $('#bsT').textContent = title; $('#bsB').innerHTML = html; $('#bs').classList.add('open'); $('#bs').setAttribute('aria-hidden', 'false'); if (bind) bind($('#bsB')); switches($('#bsB')); behind(true); $('#bsX').focus({ preventScroll: true }); requestAnimationFrame(() => { thumbs($('#bsB')); const on = $('#bsB .on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'center' }); }); }
function closeSheet() { const s = $('#bs'); if (!s.classList.contains('open')) return; s.classList.remove('open'); s.setAttribute('aria-hidden', 'true'); $('.bsp').style.transform = ''; behind(false); if (sheetBack && sheetBack.isConnected) sheetBack.focus({ preventScroll: true }); sheetBack = null; }
$('#bs .shade').onclick = closeSheet; $('#bsX').onclick = closeSheet;
// drag the sheet down to close it
(() => {
  const p = $('.bsp'); let y0 = null, dy = 0;
  p.addEventListener('touchstart', e => { if ($('#bsB').scrollTop > 0 && !e.target.closest('.grab,.bsh')) return; y0 = e.touches[0].clientY; dy = 0; p.style.transition = 'none'; }, { passive: true });
  p.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (innerWidth < 720) p.style.transform = `translateY(${dy}px)`; }, { passive: true });
  p.addEventListener('touchend', () => { if (y0 == null) return; p.style.transition = ''; y0 = null; if (dy > 90 && innerWidth < 720) closeSheet(); else p.style.transform = ''; });
})();
function readingSheet() {
  const TH = [['auto', t('Auto'), 'linear-gradient(135deg,#fffdf9 50%,#1c1916 50%)', '#a54546'], ['light', t('Light'), '#fffdf9', '#241f1d'], ['sepia', t('Sepia'), '#f8eed9', '#3b2e21'], ['dark', t('Dark'), '#1c1916', '#ece5d8']];
  const LH = [[1.4, t('Compact')], [1.55, t('Normal')], [1.75, t('Airy')]];
  // three groups: the reading, the Office, the device
  const html = `<h3 class="ajg">${LX('Reading', 'Leitura')}</h3><div class="bslbl">${t('Theme')}</div><div class="themes">${TH.map(([v, l, bg, fg]) => `<button data-th="${v}" class="${UI.theme === v ? 'on' : ''}"><i style="background:${bg};color:${fg}">Aa</i>${l}</button>`).join('')}</div>
    <div class="bslbl">${t('Text size')}</div><div class="sz"><span class="a1">A</span><input type="range" id="fsr" min="14" max="28" step="1" value="${UI.fs}" aria-label="${LX('Text size', 'Tamanho do texto')}"><span class="a2">A</span></div>
    <div class="bslbl">${t('Line spacing')}</div><div class="fld">${segHTML('lh', LH, UI.lh, 'id="lhseg"')}</div>
    <div class="prev">${LX('<span class="dcx">O</span> LORD, open thou our lips; and our mouth shall show forth thy praise. Glory be to the Father, and to the Son, and to the Holy Ghost.', '<span class="dcx">S</span>ENHOR, abri os nossos lábios; e a nossa boca anunciará o vosso louvor. Glória ao Pai e ao Filho e ao Espírito Santo.')}</div>
    <label class="tg"><span>${t('Justify the text')}<small>${t('Even margins, like the printed book')}</small></span><span class="sw ${UI.just ? 'on' : ''}" data-tg="just"></span></label>
    <h3 class="ajg">${t('The Office')}</h3>
    <div class="fld"><div class="fldl">${t('Officiant')}</div>${segHTML('lay', [[true, t('Lay Officiant')], [false, t('Priest or Deacon')]], OPT.lay, 'data-opt="1"')}</div>
    ${isPT() ? '' : `<div class="fld"><div class="fldl">Calendar</div>${segHTML('pais', [['US', 'United States'], ['CA', 'Canada']], OPT.region, 'id="paisseg"')}<p class="note fldn">The Ordinariate of the Chair of Saint Peter, with the days proper to each country.</p></div>`}
    <div class="fld"><div class="fldl">${t('Psalter')}</div>${segHTML('psalter', [['lectionary', t('Seven-Week')], ['30day', t('Monthly')]], OPT.psalter, 'data-opt="1"')}</div>
    <div class="fld"><div class="fldl">${t('Office Hymn')}</div>${segHTML('hymns', [['festal', t('Feasts & Sundays')], ['always', t('Every day')]], OPT.hymns, 'data-opt="1"')}</div>
    <div class="fld"><div class="fldl">${LX('Lessons', 'Leituras')}</div>${segHTML('licoes', [['2', LX('Both', 'As duas')], ['1', LX('New Testament only', 'Só o Novo Testamento')]], OPT.licoes, 'data-opt="1"')}<p class="note fldn">${LX('If the pastoral situation warrants, one Lesson may be omitted at Mattins and at Evensong, and one Canticle with it. The Benedictus and the Magnificat are always said.', 'Se a situação pastoral o pedir, pode omitir-se uma das Leituras nas Matinas e nas Vésperas, e com ela um dos Cânticos. O Benedictus e o Magnificat dizem-se sempre.')}</p></div>
    ${isPT() ? '' : `<div class="fld"><div class="fldl">The Third Person</div>${segHTML('spirit', [['ghost', 'Holy Ghost'], ['spirit', 'Holy Spirit']], OPT.spirit, 'data-opt="1"')}<p class="note fldn">Either may be said, according to local custom. The hymns keep their words.</p></div>`}
    <div class="fld"><div class="fldl">${LX('Saint of the day', 'Santo do dia')}</div>${segHTML('santo', [['uso', LX('Calendar in use', 'Calendário em uso')], ['62', '1962']], UI.santo === '62' ? '62' : 'uso', 'id="santoseg"')}<p class="note fldn">${LX('It changes only the saint shown. The Office stays the same.', 'Muda só o santo mostrado. O Ofício continua o mesmo.')}</p></div>
    <div class="fld"><div class="fldl">${LX('Silence after the Lessons', 'Silêncio depois das Leituras')}</div>${segHTML('sil', [[0, LX('No', 'Não')], [1, '1 min'], [3, '3 min'], [5, '5 min']], +UI.sil || 0, 'id="silseg"')}<p class="note fldn">${LX('A button after each Lesson; without sound.', 'Um botão depois de cada Leitura; sem som.')}</p></div>
    <h3 class="ajg">${LX('This device', 'Este aparelho')}</h3>
    <label class="tg"><span>${t('Keep the screen awake')}<small>${t('While an Office is open')}</small></span><span class="sw ${UI.wake ? 'on' : ''}" data-tg="wake"></span></label>
    <label class="tg"><span>${LX('Days with prayer in the calendar', 'Dias com oração no calendário')}<small>${LX('A small dot, taken from your prayer log', 'Um ponto pequeno, tirado do seu registro de orações')}</small></span><span class="sw ${UI.dots === false ? '' : 'on'}" data-tg="dots"></span></label>
    <label class="tg"><span>${LX('Animations', 'Animações')}<small>${LX('The ornaments that draw themselves and the passing of pages', 'Os ornamentos que se desenham e a passagem das páginas')}</small></span><span class="sw ${UI.mov === false ? '' : 'on'}" data-tg="mov"></span></label>`;
  openSheet(t('Settings'), html, b => {
    GRU.ajustes(b);
    b.querySelectorAll('[data-th]').forEach(x => x.onclick = () => { UI.theme = x.dataset.th; store.set('themeChosen', true); save(); b.querySelectorAll('[data-th]').forEach(y => y.classList.toggle('on', y === x)); applyUI(); });
    const r = b.querySelector('#fsr'); r.oninput = () => { UI.fs = +r.value; applyUI(); }; r.onchange = () => { save(); thumbs(); };
    b.querySelectorAll('#lhseg button').forEach(x => x.onclick = () => { UI.lh = +x.dataset.v; save(); applyUI(); b.querySelectorAll('#lhseg button').forEach(y => y.classList.toggle('on', y === x)); thumb(b.querySelector('#lhseg')); });
    b.querySelectorAll('#silseg button').forEach(x => x.onclick = () => { if (x.classList.contains('on')) return; UI.sil = +x.dataset.v; save(); b.querySelectorAll('#silseg button').forEach(y => y.classList.toggle('on', y === x)); thumb(b.querySelector('#silseg')); $$('.silen').forEach(z => z.remove()); if (state.view === 'office') REG.silencio($('#officeText')); });
    b.querySelectorAll('#santoseg button').forEach(x => x.onclick = () => { if (x.classList.contains('on')) return; UI.santo = x.dataset.v; save(); b.querySelectorAll('#santoseg button').forEach(y => y.classList.toggle('on', y === x)); thumb(b.querySelector('#santoseg')); if (state.view === 'home') homeFill(state.date); else if (state.view === 'dev' && state.dev === 'santo') santoPage(); });
    b.querySelectorAll('#paisseg button').forEach(x => x.onclick = () => { if (x.classList.contains('on')) return; UI.pais = OPT.region = x.dataset.v; save(); E.reset(); SIX = null; b.querySelectorAll('#paisseg button').forEach(y => y.classList.toggle('on', y === x)); thumb(b.querySelector('#paisseg')); const y = window.scrollY; viewFn(state.view)(); afterRender(); window.scrollTo(0, y); readingRefresh(); requestAnimationFrame(() => window.scrollTo(0, y)); toast('Calendar: ' + x.textContent); });
    b.querySelectorAll('[data-opt] button').forEach(x => x.onclick = () => {
      if (x.classList.contains('on')) return;
      let v = x.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false;
      OPT[x.dataset.k] = v; save(); E.reset();
      x.parentElement.querySelectorAll('button').forEach(y => y.classList.toggle('on', y === x)); thumb(x.parentElement);
      // the page the reader is on is drawn again, whichever it is; some fill themselves a moment later, so the place is set twice
      SIX = null; const y = window.scrollY; viewFn(state.view)(); afterRender(); window.scrollTo(0, y); readingRefresh(); requestAnimationFrame(() => window.scrollTo(0, y));
      toast(x.dataset.k === 'hymns' ? t('Office Hymn') + ': ' + x.textContent : x.dataset.k === 'lay' ? (v ? t('Lay Officiant') : t('Priest or Deacon')) : (v === '30day' ? t('Monthly Psalter') : t('Seven-Week Psalter')));
    });
    b.querySelectorAll('[data-tg]').forEach(x => x.parentElement.onclick = e => { e.preventDefault(); const k = x.dataset.tg; UI[k] = k === 'mov' || k === 'dots' ? UI[k] === false : !UI[k]; x.classList.toggle('on', UI[k]); save(); applyUI(); if (k === 'wake') wake(!!RD && UI.wake); if (k === 'dots' && state.view === 'cal') keepScroll(calendar)(); });
  });
}
// ---------- the page as an app: the browser's own invitation where there is one (Chrome, Edge, Samsung), else the steps for this device ----------
let INSTALL = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL = e; });
window.addEventListener('appinstalled', () => { INSTALL = null; closeSheet(); toast(LX('The Office is on your home screen', 'O Ofício está na tela de início')); });
const ISAPP = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function appSheet() {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, and = /Android/.test(ua), P = isPT();
  const site = 'https://xn--ofciododia-l8a.com.br/';
  const L = FRAMED ? [LX('Open the site of the Office in the browser of your phone:', 'Abra o site do Ofício no navegador do telefone:') + ` <a href="${site}" target="_blank" rel="noopener">ofíciododia.com.br</a>`, LX('There, open More and touch “Make it an app”.', 'Lá, abra Mais e toque em “Criar aplicativo”.')]
    : ios ? [LX('Touch <b>Share</b>, the square with an arrow pointing up. In Safari it may be inside the <b>•••</b> button.', 'Toque em <b>Compartilhar</b>, o quadrado com a seta para cima. No Safari, pode estar dentro do botão <b>•••</b>.'), LX('Choose <b>Add to Home Screen</b>.', 'Escolha <b>Adicionar à Tela de Início</b>.'), LX('Touch <b>Add</b>.', 'Toque em <b>Adicionar</b>.')]
    : and ? [LX('Open the browser’s menu, the three dots.', 'Abra o menu do navegador, os três pontos.'), LX('Choose <b>Install app</b> or <b>Add to home screen</b>.', 'Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.'), LX('Confirm.', 'Confirme.')]
    : [LX('In Chrome or Edge, use the install icon at the end of the address bar. In Safari on a Mac, choose File, then Add to Dock.', 'No Chrome ou no Edge, use o ícone de instalar no fim da barra de endereço. No Safari do Mac, escolha Arquivo e depois Adicionar ao Dock.')];
  openSheet(LX('Make it an app', 'Criar aplicativo'), `<div class="appsh"><img src="icon-512.png" alt="${LX('The icon of the app: a golden cross in the ring of the six Hours, on crimson', 'O ícone do aplicativo: cruz de ouro no anel das seis Horas, sobre carmim')}" width="128" height="128"><b>${LX('Office', 'Ofício')}</b>
    <p>${LX('It opens in full screen from its own icon. What you have opened, or kept here, can also be prayed without a connection.', 'Abre em tela cheia pelo próprio ícone. O que já foi aberto, ou aqui se guardar, pode rezar-se também sem conexão.')}</p>
    ${INSTALL ? `<button class="btn solid" data-inst>${LX('Create now', 'Criar agora')}</button>` : `<ol>${L.map(x => `<li>${x}</li>`).join('')}</ol>`}</div><div data-guarda></div>`, b => {
    GUA.monta(b.querySelector('[data-guarda]'));
    const g = b.querySelector('[data-inst]'); if (g) g.onclick = async () => { const e = INSTALL; INSTALL = null; try { e.prompt(); const c = await e.userChoice; if (c && c.outcome !== 'accepted') appSheet(); else closeSheet(); } catch (x) { appSheet(); } };
  });
}
// the door to the game Sedes: its page in claude.ai plays with the reader's own account; the copy on this site (sedes/, put there by tools/site_sync.sh) with a key of his
function sedesSheet() {
  const site = (SITE && location.hostname.endsWith('com.br') ? '' : 'https://xn--ofciododia-l8a.com.br/') + 'sedes/';
  const op = (h, b, s) => `<a class="hop" href="${h}" target="_blank" rel="noopener"><span><b>${b}</b><small>${s}</small></span>${SV.arrow}</a>`;
  openSheet('Sedes · Sé Apostólica', `<div class="office"><p>${LX('A narrative game, in Portuguese: you are elected Pope in the year you choose, and an artificial intelligence answers to your acts. It is fiction, and no source of doctrine or of history.', 'Jogo narrativo: você é eleito Papa no ano que escolher, e uma inteligência artificial responde aos seus atos. É ficção, e não fonte de doutrina nem de história.')}</p><div class="sedes">` +
    op('https://claude.ai/artifact/3UoAzFhi7FqiZhVAZQTt4b', LX('Play in claude.ai', 'Jogar no claude.ai'), LX('With your account there; nothing to set up', 'Com a sua conta de lá, sem configurar nada')) +
    op(site, LX('Play on this site', 'Jogar neste site'), LX('With a key of ChatGPT, Gemini or Claude', 'Com uma chave do ChatGPT, do Gemini ou do Claude')) + '</div></div>');
}
function panel() {
  const items = (arr) => arr.map(([h, ic, l]) => `<button class="ln" data-gt="${h}">${ic}<span>${l}</span></button>`).join('');
  $('#panel').innerHTML = `<div class="phd"><img src="emblem.svg" alt=""><b>${LX('Divine Office', 'Ofício Divino')}</b><button class="ib" id="closeMenu" aria-label="${LX('Close', 'Fechar')}">${SV.x}</button></div>
  <h3>${LX('You', 'Você')}</h3>${items([['#/me', SV.user, LX('Profile and rule', 'Perfil e regra')], ['#/log', SV.check.replace(/16/g, '20'), LX('Prayer log', 'Registro de orações')], ['#/journal', SV.pen.replace(/16/g, '20'), LX('Journal', 'Diário')], ['#/int', SV.flame, LX('My intentions', 'Minhas intenções')], ['#/bprog', SV.book, LX('The Bible in the Office', 'A Bíblia no Ofício')]])}
  <h3>${t('The Office')}</h3>
  <button class="ln" data-gt="#/start">${DWArt.icon('comecar', 20)}<span><b>${LX('New here?', 'Novo aqui?')}</b><small>${LX('How to pray, and all that is here', 'Como rezar e tudo o que há aqui')}</small></span></button>
  <button class="ln" id="rsBtn">${SV.aa}<span>${t('Settings')}</span></button>
  <p class="note">${LX('The choices the rubrics allow (Suffrages, Canticles, Collects, Psalter, the Litany, the Marian Anthem, English or Latin) are made in the text of the Office itself.', 'As escolhas que as rubricas permitem (Sufrágios, Cânticos, Coletas, Saltério, a Ladainha, a Antífona de Nossa Senhora, português ou latim) fazem-se no próprio texto do Ofício.')}</p>
  ${$('#officeText') ? `<button class="ln" id="printBtn">${SV.pdf}<span>${t('Export this Office (PDF, text)')}</span></button>` : ''}
  ${ISAPP() ? '' : `<button class="ln appln" id="appBtn"><img src="icon-192.png" alt="" width="44" height="44"><span><b>${LX('Make it an app', 'Criar aplicativo')}</b><small>${LX('The Office on your home screen, with its icon', 'O Ofício na tela de início, com o seu ícone')}</small></span></button>`}
  ${SITE ? `<button class="ln" id="guaBtn">${SV.dl.replace(/16/g, '20')}<span>${LX('Keep for prayer without a connection', 'Guardar para rezar sem conexão')}</span></button>` : ''}
  <h3>${t('About')}</h3>
  <p class="note">${LX(`Calendar: the use of the Personal Ordinariate of the Chair of Saint Peter in ${OPT.region === 'CA' ? 'Canada' : 'the United States'} (Epiphany and Corpus Christi on Sunday, the Ascension on Thursday).`, 'Calendário: o do Ordinariato Pessoal da Cátedra de São Pedro, adaptado ao Brasil segundo as normas da CNBB (a Epifania, a Ascensão, São Pedro e São Paulo, a Assunção e Todos os Santos passam para o domingo).')}</p>
  <p class="note">${LX('Texts from <i>Divine Worship: Daily Office</i>, North American Edition (Newman House Press, 2020), with the publisher’s errata; Psalms from the Coverdale Psalter, Lessons from the Douay-Rheims Bible (Challoner).', 'Textos do <i>Divine Worship: Daily Office</i>, edição norte-americana (Newman House Press, 2020), com as erratas do editor; Salmos e Leituras na tradução do Pe. Antônio Pereira de Figueiredo.')} ${LX('Typefaces: Alegreya and Cinzel Decorative (SIL Open Font License). For personal use.', 'Tipos: Alegreya e Cinzel Decorative (SIL Open Font License). Para uso pessoal.')}</p>
  <h3>${LX('From the same house', 'Da mesma casa')}</h3>
  <button class="ln" id="sedesBtn">${DWArt.icon('chave', 20)}<span><b>Sedes · Sé Apostólica</b><small>${LX('A game: govern the Church as Pope (in Portuguese)', 'Jogo: governe a Igreja como Papa')}</small></span></button>`;
  [...$('#panel').children].forEach((x, i) => x.style.setProperty('--i', i));
  $('#closeMenu').onclick = closeDrawer;
  $('#rsBtn').onclick = () => { closeDrawer(); setTimeout(readingSheet, 200); };
  $('#sedesBtn').onclick = () => { closeDrawer(); setTimeout(sedesSheet, 200); };
  const ab = $('#appBtn'); if (ab) ab.onclick = () => { closeDrawer(); setTimeout(appSheet, 200); };
  const gb = $('#guaBtn'); if (gb) gb.onclick = () => { closeDrawer(); setTimeout(GUA.folha, 200); };
  const pb = $('#printBtn'); if (pb) pb.onclick = () => { closeDrawer(); setTimeout(exportSheet, 200); };
  $$('#panel [data-gt]').forEach(b => b.onclick = () => { closeDrawer(); const h = b.dataset.gt === '#/cal/' ? calHash(state.date) : b.dataset.gt === '#/' ? '#/' + E.iso(today()) : b.dataset.gt; if (location.hash === h) render(); else location.hash = h; });
}

// ---------- global controls ----------
$('#menuBtn').onclick = openDrawer;
$('#drawer .shade').onclick = closeDrawer;
$('#aaBtn').onclick = readingSheet;
$$('#lsw button').forEach(b => { b.classList.toggle('on', b.dataset.l === UI.lang); b.onclick = () => { if (b.dataset.l === UI.lang) return; UI.lang = b.dataset.l; save(); $$('#lsw button').forEach(x => x.classList.toggle('on', x === b)); document.body.style.transition = 'opacity .18s'; document.body.style.opacity = '0'; setTimeout(() => location.reload(), 170); }; });
$('#ctx').onclick = openContents;
$('#homeBtn').onclick = e => { e.preventDefault(); state.minor = null; go(today()); };
$('#backtop').onclick = () => window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
$$('#hnav a').forEach(a => a.onclick = e => { e.preventDefault(); const t = a.dataset.tab; location.hash = t === 'home' ? '#/' + E.iso(today()) : t === 'cal' ? calHash(state.date) : t === 'lib' ? '#/lib' : t === 'search' ? '#/search' : '#/start'; });
$$('#tabbar button').forEach(b => b.onclick = () => {
  const t = b.dataset.tab;
  if (t === 'more') return openDrawer();
  const h = t === 'home' ? '#/' + E.iso(today()) : t === 'cal' ? calHash(state.date) : t === 'search' ? '#/search' : '#/lib';
  if (location.hash === h) window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); else location.hash = h;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeDrawer(); closeSheet(); return; }
  if (e.target.closest && e.target.closest('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  if ($('#drawer').classList.contains('open') || $('#bs').classList.contains('open')) return;
  const v = state.view, d = state.date;
  if (e.key === '/' && v === 'hymns' && $('#hq')) { e.preventDefault(); $('#hq').focus(); return; }
  if (e.key === '/') { e.preventDefault(); if (v === 'search' && $('#sq')) $('#sq').focus(); else location.hash = '#/search'; return; }
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const k = e.key === 'ArrowRight' ? 1 : -1;
  if (v === 'home') go(E.add(d, k));
  else if (v === 'office' && !GS.on) go(E.add(d, k), state.office, state.hour);
  else if (v === 'cal') { const bs = $$('#app [data-m]'); (k > 0 ? bs[bs.length - 1] : bs[0]).click(); }
});
load().catch(e => { console.error(e); $('#app').innerHTML = `<div class="loading">Could not load the Office data (${esc(e.message)}).</div>`; });
})();
