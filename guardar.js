// "Guardar para rezar sem conexão": today and the seven days that follow, kept in the copy of the site (sw.js, cache BOOKS).
// window.DWGuardar(X) gives {monta, folha, linha, dias}. The list of files comes from the engine: each Hour of each day is composed as the page composes it,
// and the books of its Psalms and Lessons are read from the text itself. What is kept is read from the cache each time, never from a note of our own:
// a day is said to be kept only when every file it asks for is there.
window.DWGuardar = X => {
  'use strict';
  const { E, $, esc, LX, isPT, withOpt, today, doLoad, openSheet, toast, SITE } = X, O = window.DWOffice, B = window.DWBible;
  const BOOKS = 'oficio-livros', LIST = 'data/livros.json', TAG = 'x-oficio', MAIS = 7;
  const HOURS = [['morning'], ['evening'], ['compline'], ['daytime', 'terce'], ['daytime', 'sext'], ['daytime', 'none']];
  const FORMS = [['morning', , 'familia'], ['daytime', 'sext', 'familia'], ['evening', , 'familia'], ['compline', , 'familia'], ['daytime', 'sext', 'diurno']];
  const lang = () => isPT() ? 'pt' : 'en', dia = d => d.toLocaleDateString(LX('en-US', 'pt-BR'), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const curto = d => d.toLocaleDateString(LX('en-US', 'pt-BR'), { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const lista = () => doLoad('livros.json');
  const pausa = () => new Promise(r => setTimeout(r, 0));

  // ---------- what a day asks for ----------
  // {t: files of the texts, x: files of the presentation}: Maps from the address to the name said to the reader
  const FEITO = {};
  function dias(d) { const k = E.iso(d) + lang() + (E.D.dev ? 1 : 0) + JSON.stringify(E.OPT); return FEITO[k] || (FEITO[k] = doDia(d).then(r => { if (r.falta) delete FEITO[k]; return r; }, e => { delete FEITO[k]; throw e; })); }
  async function doDia(d) {
    const L = lang(), t = new Map(), x = new Map(), mo = E.iso(d).slice(5, 7), falta = [];
    const livro = p => { if (p && !t.has(`data/bible/${L}/${p.book}.js`)) t.set(`data/bible/${L}/${p.book}.js`, LX('Bible: ', 'Bíblia: ') + X.nomeLivro(p.book)); };
    const refs = r => String(r).split(/\s+or\s+/).forEach(y => livro(B.parse(y)));
    const ler = h => { for (const m of String(h).matchAll(/class="bib" data-k="(ps|les)"(?: data-c="\w+")? data-r="([^"]+)"/g)) m[1] === 'ps' ? livro({ book: 21 }) : refs(m[2].replace(/&amp;/g, '&')); for (const m of String(h).matchAll(/href="#\/bib\/([^"]+)"/g)) refs(decodeURIComponent(m[1])); };
    // the six Hours, of the day and of its optional memorial, and the shorter forms; the evening is of the feast that begins, when one begins
    const horas = (o, F, n) => withOpt(o, () => F.forEach(([off, h, form]) => { const p = E.plan(d, off === 'daytime' ? 'morning' : off); p.office = off; p.form = form; ler(O.render(p, h)); }), n);
    horas(false, HOURS); await pausa(); X.optMems(d).forEach((_, i) => horas(true, HOURS, i)); if (E.D.dev) horas(false, FORMS); else falta.push('devotions.json');
    await pausa();
    // the Mass in both forms (with the Hour said with the Mass, which takes the readings of the day that begins), and the Martyrology
    for (const f of ['pt', 'en']) if (f === L || L === 'pt') t.set(`data/missa/${f}.json`, LX('Mass readings', 'Leituras da Missa'));
    t.set('data/missa/rank.json', LX('Mass readings', 'Leituras da Missa'));
    if (!(await Promise.all([...t.keys()].filter(f => /missa/.test(f)).map(f => doLoad(f.slice(5))))).every(Boolean)) falta.push('missa');
    for (const e of withOpt(false, () => E.plan(d, 'evening')).firstEvensong ? [d, E.add(d, 1)] : [d]) {
      const m = await X.litData(e);
      if (m.no) ler(X.noBody(m.no, m.NL)); else falta.push('no/lect.json');
      if (m.mass && m.mass.r) [2, 5].forEach(i => { const r = X.refKey(m.mass.r[i]); if (r) refs(r); });
    }
    t.set(`data/martyr/${mo}.json`, LX('The Martyrology of ', 'Martirológio de ') + d.toLocaleDateString(LX('en-US', 'pt-BR'), { month: 'long', timeZone: 'UTC' })); t.set('data/martyr/mobile.json', LX('The Martyrology', 'Martirológio'));
    // the saints of the day, and the pages of the seasons and of the ranks
    const S = await X.sobreLoad();
    if (S) { t.set('data/sobre/t.json', LX('The pages of the seasons', 'Páginas dos tempos')); for (const s of S.days[E.md(d)] || []) { const p = s.s && S.pages[s.s]; if (p) t.set(`data/sobre/${p.f}.json`, LX('The lives of the saints', 'Vidas dos santos')); } } else falta.push('sobre/index.json');
    // the devotions: those always at hand, and those offered on the day (the Tenebræ)
    if (E.D.dev) {
      const hoje = new Set(X.devsFor(d).map(y => y[0])), D = E.D.dev.dev;
      for (const k in D) if (hoje.has(k) || !/^(tenebrae|easter-evening)/.test(k)) for (const p of D[k].parts) for (const b of p.b) if (b[0] === 'PS') livro({ book: 21 }); else if (b[0] === 'LES') refs(b[1]);
    }
    const LS = await lista() || {};
    if (LS['data/contas.json']) { const C = await doLoad('contas.json'); if (C) for (const k in C.coroas) for (const j of C.coroas[k].conjuntos || []) for (const m of j.misterios || []) if (m.ref) refs(m.ref); }
    // the letters, the picture of the day and what makes the PDF
    for (const f in LS) if (/^fonts\/[^/]+\.woff2$/.test(f)) x.set(f, LX('The letters', 'As letras')); else if (/^fonts\/pdf\/|^vendor\/.*\.js$/.test(f)) x.set(f, LX('What makes the PDF', 'O que faz o PDF'));
    for (const f of X.figura(d)) x.set(f, LX('The picture of the day', 'A pintura do dia'));
    return { t, x, falta: falta.length };
  }

  // ---------- what is kept ----------
  const nome = u => decodeURI(u.split(/[?#]/)[0].slice(new URL('./', location.href).href.length));
  async function guardados() { const c = await caches.open(BOOKS); return new Set((await c.keys()).map(q => nome(q.url))); }
  // the start-up files, whole (sw.js writes its list last)
  async function base() { for (const k of await caches.keys()) if (k !== BOOKS && k.startsWith('oficio-') && await (await caches.open(k)).match(LIST)) return true; return false; }
  // the days to be kept: [today … today + 7], and Holy Week when it is near (its first day within fourteen days) and goes beyond them
  function prazo() {
    const h = today(), y = h.getUTCFullYear(), P = E.easter(y), R = E.add(P, -7), fim = E.add(h, MAIS), L = (a, b) => { const o = []; for (let d = a; d <= b; d = E.add(d, 1)) o.push(d); return o; };
    return { semana: L(h, fim), santa: E.diff(R, h) <= 14 && P > fim ? L(h > R ? h : R, P) : null };
  }
  async function exame(D) {
    const G = await guardados(), LS = await lista() || {}, todos = new Map(), ok = []; let falta = 0;
    for (const d of D) { const r = await dias(d), Q = [...r.t, ...r.x]; falta += r.falta; Q.forEach(([f, n]) => todos.set(f, n)); ok.push(!r.falta && Q.every(([f]) => G.has(f))); await pausa(); }
    const pede = [...todos].filter(([f]) => !G.has(f)).map(([f, n]) => ({ f, n, kb: (LS[f] || [0, 0, 0])[1], z: (LS[f] || [0, 0, 0])[2] }));
    let n = 0; while (ok[n]) n++;
    return { pede, falta, ok, ate: n && await base() ? D[n - 1] : null, inteiro: n === D.length };
  }

  // ---------- keeping ----------
  // one at a time in the whole page, so that the sheet may be closed and opened again: {feito, total (kB), pare, faltou}
  let CORRE = null;
  const avisa = () => document.dispatchEvent(new Event('guardar'));
  async function baixa(p, want, run) {
    for (let v = 0; ; v++) {
      let lido = 0;
      try {
        // no byte for half a minute: the connection is lost
        const ac = new AbortController(); let rel = setTimeout(() => ac.abort(), 30000); run.pare.push(ac);
        const r = await fetch(p.f + (want ? '?v=' + want + (v ? '-' + v : '') : ''), { cache: 'no-cache', headers: { 'x-guardar': '1' }, signal: ac.signal }); if (!r.ok) throw new Error(r.status);
        const L = [], rd = r.body.getReader();
        for (;;) { const { done, value } = await rd.read(); clearTimeout(rel); if (done) break; rel = setTimeout(() => ac.abort(), 30000); L.push(value); lido += value.length; run.feito += value.length / 1024; avisa(); }
        const b = await new Blob(L).arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(y => y.toString(16).padStart(2, '0')).join('').slice(0, 12);
        if (want && h !== want && v < 1) throw new Error('outra');   // a copy on the way answered with an older publication: once more, by another address
        await (await caches.open(BOOKS)).put(p.f, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream', [TAG]: h } }));
        return;
      } catch (e) {
        run.feito -= lido / 1024; if (e && e.name === 'QuotaExceededError') run.cheio = true;
        if (run.cheio || run.parou || v >= 2) throw e; await new Promise(z => setTimeout(z, 600 * (v + 1)));
      }
    }
  }
  async function guarda(D) {
    if (CORRE) return; const run = CORRE = { feito: 0, total: 0, pare: [], faltou: new Set(), parou: false, cheio: false }; avisa();
    try {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
      await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 20000))]);
      const x = await exame(D), LS = await lista() || {}, Q = x.pede.slice().sort((a, b) => a.kb - b.kb); run.total = Q.reduce((s, p) => s + p.kb, 0) || 1; avisa();
      await Promise.all([0, 1, 2].map(async () => { while (Q.length && !run.parou && !run.cheio) { const p = Q.shift(); try { await baixa(p, (LS[p.f] || [])[0], run); } catch (e) { run.faltou.add(p.n); } } }));
      Q.forEach(p => run.faltou.add(p.n));
    } catch (e) { run.faltou.add(LX('the list of the days', 'a lista dos dias')); }
    CORRE = null; ULT = run; const x = await exame(D).catch(() => null);
    if (x && x.inteiro && x.ate) { ULT = null; if (!$('.guarda')) toast(LX('Kept until ', 'Guardado até ') + dia(x.ate)); }
    avisa();
  }
  let ULT = null;   // how the last one ended, when something was missing

  // ---------- the block, in the sheets ----------
  const MB = kb => (Math.max(kb, 103) / 1024).toLocaleString(LX('en-US', 'pt-BR'), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' MB';
  function monta(el) {
    if (!SITE || !('caches' in window)) { el.remove(); return; }
    el.className = 'guarda'; el.innerHTML = `<h3>${LX('Praying without a connection', 'Rezar sem conexão')}</h3><p class="gst" role="status">${LX('Looking at what is kept…', 'Vendo o que está guardado…')}</p><div class="gbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${LX('Progress', 'Andamento')}" hidden><i></i></div><div class="gbt"></div><p class="gnt"></p>`;
    const q = s => el.querySelector(s), { semana, santa } = prazo(); let n = 0;
    const barra = () => { const p = Math.max(0, Math.min(100, Math.round(100 * CORRE.feito / (CORRE.total || 1)))); q('.gbar').hidden = false; q('.gbar').setAttribute('aria-valuenow', p); q('.gbar i').style.setProperty('--p', p + '%'); };
    const corre = () => { barra(); if (q('[data-pare]')) return; q('.gst').textContent = LX('Keeping… You may close this sheet, but not the site.', 'Guardando… Pode fechar este quadro, mas não o site.'); q('.gbt').innerHTML = `<button class="btn" data-pare>${LX('Stop', 'Parar')}</button>`; q('.gnt').textContent = ''; q('[data-pare]').onclick = () => { CORRE.parou = true; CORRE.pare.forEach(a => a.abort()); }; };
    const mostra = async () => {
      if (CORRE) return corre();
      const eu = ++n, [a, b] = await Promise.all([exame(semana), santa ? exame(santa) : null]).catch(() => [null]); if (eu !== n || CORRE || !el.isConnected) return;
      q('.gbar').hidden = true;
      if (!a) { q('.gst').textContent = LX('What is kept could not be read.', 'Não foi possível ver o que está guardado.'); return; }
      const F = ULT && ULT.faltou.size ? [...ULT.faltou].slice(0, 4).join('; ') + (ULT.faltou.size > 4 ? LX(' and others', ' e outros') : '') : '';
      q('.gst').innerHTML = (a.ate ? `<b>${esc(LX('Kept until ', 'Guardado até ') + dia(a.ate))}.</b>` : `<b>${LX('This day is not yet kept.', 'Este dia ainda não está guardado.')}</b>`) + (santa && b && b.inteiro && b.ate ? ` <b>${LX('Holy Week is kept, until Easter Day.', 'A Semana Santa está guardada, até o Domingo de Páscoa.')}</b>` : '') +
        (F ? `<span class="gfal">${esc((ULT.cheio ? LX('There is no room left on the device. ', 'Falta espaço no aparelho. ') : ULT.parou ? LX('Stopped. ', 'Parado. ') : LX('The connection failed. ', 'A conexão falhou. ')) + LX('Missing: ', 'Falta: ') + F + LX('. What has come is kept: go on when you wish.', '. O que chegou está guardado: continue quando quiser.'))}</span>` : a.falta ? `<span class="gfal">${LX('The list of the days could not be made whole without a connection.', 'Sem conexão, não foi possível completar a lista dos dias.')}</span>` : '');
      const bt = (x, D, l, k) => x && (x.pede.length || x.falta) ? `<button class="btn${k ? '' : ' solid'}" data-g="${k}">${l}</button><small>${esc(D)}${x.pede.length ? LX('; to download, about ', '; a baixar, cerca de ') + MB(x.pede.reduce((s, p) => s + p.z, 0)) : ''}.</small>` : '';
      q('.gbt').innerHTML = bt(a, LX('Today and the seven days that follow, until ', 'Hoje e os sete dias seguintes, até ') + curto(semana[semana.length - 1]), F ? LX('Go on', 'Continuar') : LX('Keep for prayer without a connection', 'Guardar para rezar sem conexão'), 0) + bt(b, santa ? LX('From ', 'De ') + curto(santa[0]) + LX(' to ', ' a ') + curto(santa[santa.length - 1]) : '', LX('Keep Holy Week', 'Guardar a Semana Santa'), 1);
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
      q('.gnt').textContent = LX('The six Hours, the Mass in both forms, the Martyrology, the saints, the devotions and the PDF, in English.', 'As seis Horas, a Missa nas duas formas, o Martirológio, os santos, as devoções e o PDF, em português.') + (ios && !X.ISAPP() ? LX(' Safari may clear what a site keeps after seven days without use; with the icon on the home screen it does not.', ' O Safari pode apagar o que um site guarda depois de sete dias sem uso; com o ícone na tela de início, não apaga.') : '');
      el.querySelectorAll('[data-g]').forEach(z => z.onclick = () => guarda(z.dataset.g === '1' ? santa : semana));
    };
    const ouve = () => { if (!el.isConnected) return document.removeEventListener('guardar', ouve); mostra(); };
    document.addEventListener('guardar', ouve); mostra();
  }
  function folha() { openSheet(LX('Praying without a connection', 'Rezar sem conexão'), '<div></div>', b => { monta(b.firstElementChild); const h = b.querySelector('.guarda h3'); if (h) h.remove(); }); }

  // ---------- without a connection: a line on a page of a day that is not kept ----------
  let SEM = false;   // a text of the page did not come (bible.js), whatever the device thinks of its connection
  async function linha(d) {
    const A = $('#app'), h = location.hash; if (!SITE || !('caches' in window)) return;
    if (!SEM && (navigator.onLine !== false || X.state().view === 'office')) return;   // an Hour whose texts all came has nothing to say
    let ok = false; try { const [r, G] = await Promise.all([dias(d), guardados()]); ok = !SEM && !r.falta && [...r.t.keys()].every(f => G.has(f)); } catch (e) {}
    if (ok || location.hash !== h || A.querySelector('.semrede')) return;
    const p = document.createElement('p'); p.className = 'semrede'; p.setAttribute('role', 'status'); p.textContent = LX('Without a connection, and this day is not kept: some Psalms or Lessons may be missing.', 'Sem conexão, e este dia não está guardado: podem faltar salmos ou leituras.');
    const a = A.querySelector('.ohctl, .frontal'); if (a) a.after(p); else A.prepend(p);
  }
  document.addEventListener('bibfalta', () => { SEM = true; if (/^(home|office|missa|mart)$/.test(X.state().view)) linha(X.state().date); });
  addEventListener('offline', () => { if (/^(home|office|missa|mart)$/.test(X.state().view)) linha(X.state().date); });
  addEventListener('online', () => { SEM = false; document.querySelectorAll('.semrede').forEach(x => x.remove()); B.fill($('#app'), lang()); });
  document.addEventListener('pagina', () => { SEM = false; if (/^(home|office|missa|mart)$/.test(X.state().view)) linha(X.state().date); });

  return { monta, folha, linha, dias, prazo, exame, guarda };
};
