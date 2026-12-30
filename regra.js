// Stage 6: a rule of life. The rule of Saint John Henry Newman, ready to be taken up and laid down (#/regra); how much time one has, and what fits in it (sheet); the patron of the year (#/patrono);
// the quiet after the Lessons; the line of the longer examination; the filters of the Prayer Book. Kept on the device: dwdo.regra = {k, d, add} (which lines of the rule it added),
// dwdo.patrono = {year: page of the saint}; the examination keeps nothing but its day, in the prayer log. No reminder, no count of what was left undone.
window.DWRegra = X => {
  'use strict';
  const { E, $, esc, LX, isPT, SV, UI, store, save, today, isToday, openSheet, closeSheet, toast, backFrom, PANO, ruleAll, ruleSet, ruleHas, ruleHref, ruleFull, serDia, serNum, logHas, devFeita, segHTML, thumb, switches, logAll, sobreLoad, SOBI, HRS, OTITLE, hourNow, hourHref, devsFor, DX, assuntoDe, devRow, favAll, withOpt } = X;
  const di0 = () => E.iso(today()), date = di => E.parse(di).toLocaleDateString(X.LOC(), { day: 'numeric', month: 'long', ...(di.slice(0, 4) === di0().slice(0, 4) ? {} : { year: 'numeric' }), timeZone: 'UTC' });
  const top = (b, f) => { const [bl, bf] = backFrom(b, f); return [`<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>`, bf]; };

  // ---------- the time a prayer takes: words read slowly, in a low voice (data/tempos.json, by tools/tempos_build.py) ----------
  let T = null; const WPM = 125;
  const load = X.doLoad('tempos.json').then(x => { T = x; document.querySelectorAll('[data-tempo-de]').forEach(z => { z.textContent = dizer(z.dataset.tempoDe); }); }).catch(() => {});
  const words = k => { const L = T && T[isPT() ? 'pt' : 'en'], b = store.get('metodo', '') === 'breve' && /^d\/metodo\/[012]$/.test(k) ? k + '~' : k; return L && (L[b] || L[k]) || 0; };
  const min = k => { const m = words(k) / WPM; return !m ? 0 : m < 1.5 ? 1 : m < 15 ? Math.round(m) : Math.round(m / 5) * 5; };
  const dizer = k => { const m = min(k); return m ? LX(`about ${m} min`, `cerca de ${m} min`) : ''; };
  // a place for it: filled now, or when the table comes in
  const tempo = k => `<span class="tpo" data-tempo-de="${esc(k)}">${dizer(k)}</span>`;

  // ---------- what the rule and the series still have for today ----------
  // [{href, t, s, r: line of the rule, tk: its key in the table of times, h: the Hour (log column) at whose end a series is offered}], the Hour of now first; what is prayed is not in it, nor the page open (fora). semHoras: only what is besides the Hours. An offer, never a debt: nobody counts it
  const tkDe = r => r === 'rosary' ? 'c/rosario' : r === 'meditation' ? 'm' : r === 'text:angelus' ? 't/angelus' : /^dev:/.test(r) ? 'd/' + ruleHref(r).slice(6) + (/\//.test(ruleHref(r).slice(6)) ? '' : '/0') : '';
  function pendente(fora, semHoras) {
    const di = di0(), R = ruleAll().filter(r => ruleFull(r)), L = [], i = hourNow(), H = HRS[i], put = x => { if (x.href !== fora && !L.some(y => y.href === x.href)) L.push(x); }, A = LX('Next', 'A seguir');
    const regra = HRS.some(h => R.includes(h[2])); if (!semHoras && (!regra || R.includes(H[2])) && !logHas(di, H[2])) put({ href: hourHref(di, i), t: OTITLE[H[1] || H[0]], s: regra ? LX('Of your rule', 'Da sua regra') : A, r: H[2], tk: 'h/' + (H[1] || H[0]) });
    if (E.D.dev) serDia(di).filter(x => !x.st.hoje).forEach(({ T, S, st }) => put({ href: '#/dev/' + T.k, t: S.nm, s: `${serNum(S, st.num)} ${LX('of', 'de')} ${T.n}`.replace(/^./, x => x.toUpperCase()), h: T.h, tk: 'd/' + T.k }));
    R.filter(r => !HRS.some(h => h[2] === r) && !ruleHas(di, r)).forEach(r => put({ href: ruleHref(r), t: ruleFull(r), s: LX('Of your rule', 'Da sua regra'), r, tk: tkDe(r) }));
    return L;
  }

  // ---------- how much time have I? ----------
  const QUANTO = [2, 5, 10, 20];
  function cabem(m) {
    const d = today(), i = hourNow(), [off, hr] = HRS[i], nm = OTITLE[hr || off], di = E.iso(d), L = [], seen = new Set(), feita = (c, s) => !!logHas(di, c, s), tr = !!E.temporal(d).triduum;
    const put = (href, k, t, s, tk) => { const x = min(tk); if (!x || x > m || seen.has(href)) return; seen.add(href); L.push({ href, k, t, s, x }); };
    // first what the rule and the novena under way still have for today; what is prayed is not offered again
    pendente().forEach(x => put(x.href, /^\d/.test(x.href.slice(2)) ? 'horas' : /^#\/contas/.test(x.href) ? 'rosario' : assuntoDe(x.href), x.t, x.s, x.tk)); const nP = L.length, ja = feita(HRS[i][2]);
    if (!ja) put(hourHref(di, i), 'horas', nm, LX('The present Hour', 'A Hora atual'), 'h/' + (hr || off));
    if (!ja) put(hourHref(di, i) + '/familia', 'family', LX('Family Prayer', 'Ofício Familiar'), LX(`In place of ${nm}`, `Em lugar da Hora: ${nm}`), 'f/' + (hr || off));
    const DV = E.D.dev && E.D.dev.dev; if (DV) {
      const dev = (k, p, s) => { const v = DV[k]; if (!v || !v.parts[p || 0] || devFeita(di, k, p || 0)) return; const one = v.parts.length === 1; put('#/dev/' + k + (one ? '' : '/' + (p || 0)), k, one ? DX(v.title) : DX(v.parts[p || 0].t), s || (one ? '' : DX(v.title)), 'd/' + k + '/' + (p || 0)); };
      dev('metodo', [0, 1, 1, 1, 2, 2][i]);
      if ((i === 0 || i === 2 || i === 4) && !feita('dev', 'text:angelus')) put('#/text/angelus', 'angelus', LX('The Angelus', 'O Ângelus'), LX('Morning, noon and evening', 'Manhã, meio-dia e tarde'), 't/angelus');
      if (i > 3) dev('exame', 0);
      const DS = withOpt(false, () => devsFor(d)); DS.forEach(([k, p]) => dev(k, p == null ? 0 : p, LX('Of the day', 'Do dia')));
      if (!tr && !feita('dev', 'contas:corda')) put('#/contas/corda', 'oriente', LX('The prayer cord, 33 knots', 'O cordão de oração, 33 nós'), LX('Byzantine Churches', 'Igrejas bizantinas'), 'c/corda');
      dev('eucaristia', 2); dev('oracoes', 0);
    }
    if (!feita('meditation')) put('#/med', 'med', LX('Meditation of the day', 'Meditação do dia'), LX('The Imitation of Christ', 'Imitação de Cristo'), 'm');
    // whole prayers, the Hour first, then those that fill the time best
    const h = L.slice(0, nP).concat(L.slice(nP).filter(x => x.k === 'horas' || x.k === 'family')), o = L.filter(x => !h.includes(x)).sort((a, b) => b.x - a.x);
    return h.concat(o).slice(0, 6);
  }
  function quanto() {
    const m0 = QUANTO.includes(UI.qt) ? UI.qt : 10;
    openSheet(LX('How much time have you?', 'Quanto tempo você tem?'), `<div class="fld">${segHTML('qt', QUANTO.map(m => [m, m + ' min']), m0, 'id="qtseg"')}</div><div class="devs" id="qtl"></div><p class="note">${LX('Whole prayers that fit in it, read slowly and in a low voice.', 'Orações inteiras que cabem nele, lidas devagar e em voz baixa.')}</p>`, b => {
      const put = m => { const L = cabem(m); b.querySelector('#qtl').innerHTML = L.length ? `<div class="grupo">${L.map(x => devRow(x.href, x.k, esc(x.t), esc([x.x === 1 ? LX('about 1 min', 'cerca de 1 min') : LX(`about ${x.x} min`, `cerca de ${x.x} min`), x.s].filter(Boolean).join(' · ')))).join('')}</div>` : `<p class="note c">${LX('Loading…', 'Carregando…')}</p>`;
        b.querySelectorAll('#qtl [data-gt]').forEach(z => z.onclick = () => { closeSheet(); location.hash = z.dataset.gt; }); };
      b.querySelectorAll('#qtseg button').forEach(x => x.onclick = () => { UI.qt = +x.dataset.v; save(); b.querySelectorAll('#qtseg button').forEach(y => y.classList.toggle('on', y === x)); thumb(b.querySelector('#qtseg')); put(UI.qt); });
      put(m0); Promise.all([load, X.dev()]).then(() => { if (b.isConnected && b.querySelector('#qtl')) put(QUANTO.includes(UI.qt) ? UI.qt : 10); });
    });
  }

  // ---------- the rule of Saint John Henry Newman ----------
  // “A Short Road to Perfection”, 27 September 1856, in Meditations and Devotions (1893), pp. 285-286: the English is his; translated here.
  // [his words, ours, the line of the rule it may become, the page that helps]
  const NEWMAN = [
    ['Do not lie in bed beyond the due time of rising.', 'Não fique na cama além da hora devida de levantar-se.'],
    ['Give your first thoughts to God.', 'Dê a Deus os seus primeiros pensamentos.', 'dev:metodo/0', '#/dev/metodo/0', ['Prayers of the morning', 'Orações da manhã']],
    ['Make a good visit to the Blessed Sacrament.', 'Faça bem uma visita ao Santíssimo Sacramento.', 'dev:eucaristia/2', '#/dev/eucaristia/2', ['Visit to the Blessed Sacrament', 'Visita ao Santíssimo']],
    ['Say the Angelus devoutly.', 'Reze o Ângelus com devoção.', 'text:angelus', '#/text/angelus', ['The Angelus', 'O Ângelus']],
    ['Eat and drink to God’s glory.', 'Coma e beba para a glória de Deus.', null, '#/dev/oracoes/4', ['Grace at meals', 'Orações à mesa']],
    ['Say the Rosary well.', 'Reze bem o Rosário.', 'rosary', '#/contas/rosario', ['Pray with the beads', 'Rezar com as contas']],
    ['Be recollected.', 'Guarde o recolhimento.'],
    ['Keep out bad thoughts.', 'Afaste os maus pensamentos.'],
    ['Make your evening meditation well.', 'Faça bem a sua meditação da noite.', 'meditation', '#/med', ['Meditation of the day', 'Meditação do dia']],
    ['Examine yourself daily.', 'Examine-se todos os dias.', 'dev:exame/0', '#/dev/exame/0', ['Examination of conscience', 'Exame de consciência']],
    ['Go to bed in good time.', 'Deite-se a tempo.']];
  const INICIO = ['dev:metodo/0', 'dev:exame/0']; // few lines at first
  const tomada = () => { const r = store.get('regra', null); return r && r.k === 'newman' && Array.isArray(r.add) ? r : null; };
  const deixar = () => { const r = tomada(); if (r) r.add.forEach(k => ruleSet(k, false)); store.set('regra', null); };
  function regraPage() {
    const A = $('#app'), r = tomada(), R = ruleAll(), [tb, bf] = top(LX('Profile', 'Perfil'), () => { location.hash = '#/me'; });
    const on = k => r ? R.includes(k) : INICIO.includes(k) || R.includes(k);
    A.innerHTML = tb + `${PANO('terra', 'i:regras')}<div class="nm">${LX('The rule of Saint John Henry Newman', 'A regra de São John Henry Newman')}</div><div class="rk">${LX('A short road to perfection', 'Um caminho curto para a perfeição')}</div></div>` +
      `<article class="office" id="officeText"><p>${LX('Newman gave this counsel on 27 September 1856. It is the saying of holy men, he writes, that to be perfect we have nothing more to do than to perform the ordinary duties of the day well: a short road, “not because easy, but because pertinent and intelligible”.', 'Newman deu este conselho em 27 de setembro de 1856. Dizem os homens santos, escreve ele, que para sermos perfeitos basta cumprir bem os deveres ordinários do dia: um caminho curto, não por ser fácil, mas por ser pertinente e inteligível.')}</p>` +
      `<p>${LX('If you ask me what you are to do in order to be perfect, I say:', 'Se me pergunta o que há de fazer para ser perfeito, eu digo:')}</p></article>` +
      `<ol class="newm">${NEWMAN.map(([en, pt, k, h, n]) => `<li><div><b>${LX(en, pt)}</b>${h ? `<a href="${h}">${esc(LX(...n))}</a>` : ''}</div>${k ? `<label class="tg"><span class="sr">${esc(LX('In my rule: ', 'Na minha regra: ') + LX(...n))}</span><span class="sw ${on(k) ? 'on' : ''}" data-nw="${k}"></span></label>` : ''}</li>`).join('')}</ol>` +
      `<p class="newf">${LX('…and you are already perfect.', '…e você já é perfeito.')}</p>` +
      `<div class="lact">${r ? `<span class="note">${esc(LX('Taken up on ', 'Tomada em ') + date(r.d))}</span><button class="btn sm ghost" data-deixa>${LX('Lay down this rule', 'Deixar esta regra')}</button>` : `<button class="btn solid" data-toma>${LX('Take up this rule', 'Tomar esta regra')}</button>`}</div>` +
      `<p class="note">${LX('Each switch puts its line in your rule, which the Today page shows. Begin with few: the others can come later. The rest is counsel for the day, and nothing marks it. It is counsel, not obligation: freely taken up, freely laid down.', 'Cada botão põe a sua linha na regra, que a página de hoje mostra. Comece com poucas: as outras podem vir depois. O resto é conselho para o dia, e nada o marca. É conselho, não obrigação: toma-se e deixa-se livremente.')}</p>` +
      `<p class="note small">${LX('J. H. Newman, “A Short Road to Perfection”, Meditations and Devotions (1893).', 'J. H. Newman, “A Short Road to Perfection”, em Meditations and Devotions (1893). Tradução nossa.')}</p>`;
    A.querySelector('[data-back]').onclick = bf; setTimeout(() => switches(A), 0);
    A.querySelectorAll('[data-nw]').forEach(x => x.parentElement.onclick = e => { e.preventDefault(); const k = x.dataset.nw, v = !x.classList.contains('on'); x.classList.toggle('on', v); const q = tomada();
      if (q) { if (v && !ruleAll().includes(k)) q.add.push(k); if (!v) q.add = q.add.filter(y => y !== k); ruleSet(k, v); store.set('regra', q); } });
    const t = A.querySelector('[data-toma]'), z = A.querySelector('[data-deixa]');
    if (t) t.onclick = () => { const was = ruleAll(), add = [...A.querySelectorAll('[data-nw].on')].map(x => x.dataset.nw).filter(k => !was.includes(k)); add.forEach(k => ruleSet(k, true)); store.set('regra', { k: 'newman', d: di0(), add }); regraPage(); toast(LX('The rule is taken up', 'Regra tomada')); };
    if (z) z.onclick = () => { deixar(); regraPage(); toast(LX('The rule is laid down', 'Regra deixada')); };
  }

  // ---------- the longer examination: only its day is known, from the prayer log ----------
  const EXA = [0, 7, 15, 30], ultimo = () => Object.entries(logAll()).filter(([d, x]) => x.dev && x.dev['exame/1'] && d <= di0()).map(x => x[0]).sort().pop() || null;
  const vencido = () => { const u = ultimo(), n = +UI.exa || 0; return !!(n && u && E.diff(E.parse(di0()), E.parse(u)) >= n); };
  const exameSeg = () => { const u = ultimo(); return `<div class="exl"><p class="note c">${u ? esc(LX('The last was on ', 'O último foi em ') + date(u)) + '. ' : ''}${LX('Offer it again on the Today page after:', 'Oferecê-lo de novo na página de hoje depois de:')}</p>${segHTML('exa', EXA.map(n => [n, n ? n + LX(' days', ' dias') : LX('No', 'Não')]), EXA.includes(+UI.exa) ? +UI.exa : 0, 'id="exaseg"')}</div>`; };
  const exameBind = A => { A.querySelectorAll('#exaseg button').forEach(x => x.onclick = () => { UI.exa = +x.dataset.v; save(); A.querySelectorAll('#exaseg button').forEach(y => y.classList.toggle('on', y === x)); thumb(A.querySelector('#exaseg')); }); };
  const exameHoje = d => isToday(d) && vencido() ? `<span><a href="#/dev/exame/1">${LX('Examination of conscience', 'Exame de consciência')}</a> · ${esc(LX('the last was on ', 'o último foi em ') + date(ultimo()))}</span>` : '';

  // ---------- the patron of the year ----------
  // The custom: Saint Francis Borgia's monthly patrons; and on New Year's Day the lots drawn in the convent of Saint Faustina (Diary, 360). Drawn among the saints of the calendars, once for each civil year; in December for the year to come, unless this year's patron is still kept (to the 25th)
  const patronos = () => { const P = store.get('patrono', {}); return P && typeof P === 'object' && !Array.isArray(P) ? P : {}; };
  const ano = () => { const d = today(); const y = d.getUTCFullYear(); return y + (d.getUTCMonth() === 11 && (d.getUTCDate() >= 26 || !patronos()[y]) ? 1 : 0); };
  const diaDe = pg => { const O = { ord: 0, no: 1, v62: 2, mart: 3 }, c = (pg.cv || []).slice().sort((a, b) => O[a[1]] - O[b[1]])[0]; return c ? c[0] : ''; };
  function patronoHTML(y) { const I = SOBI(), s = patronos()[y], pg = I && s && I.pages[s]; return pg ? { s, pg, nome: pg.n[isPT() ? 0 : 1], md: diaDe(pg), dia: diaDe(pg) && X.PDAY(diaDe(pg)) } : null; }
  // on his own day, and on no other: {s, nome}
  const patronoDia = d => { const p = patronoHTML(d.getUTCFullYear()); return p && p.md === E.md(d) ? p : null; };
  function patronoPage() {
    const A = $('#app'), y = ano(), [tb, bf] = top(LX('Profile', 'Perfil'), () => { location.hash = '#/me'; });
    const draw = novo => { if (X.state().view !== 'patrono') return; const p = patronoHTML(y);
      A.innerHTML = tb + `${PANO('vinho', 'santos')}<div class="nm">${LX('Patron of the year', 'Santo patrono do ano')}</div><div class="rk">${y}</div></div>` +
        (p ? `<section class="patr${novo ? ' novo' : ''}"><small>${LX('For ', 'Para ')}${y}</small><h2>${esc(p.nome)}</h2><p>${esc(p.pg.m[isPT() ? 0 : 1])}</p>${p.dia ? `<p class="note c">${LX('Feast', 'O seu dia')}: ${esc(p.dia)}</p>` : ''}<div class="lact"><a class="btn" href="#/sobre/${p.s}">${LX('Read the life', 'Ler a vida')}</a></div></section>`
          : `<section class="patr"><p>${LX('Before drawing, ask the help of the Holy Ghost:', 'Antes de tirar, peça o auxílio do Espírito Santo:')}</p><p class="reza"><i>${LX('Come, Holy Ghost, fill the hearts of thy faithful, and kindle in them the fire of thy love.', 'Vinde, Espírito Santo, enchei os corações dos vossos fiéis e acendei neles o fogo do vosso amor.')}</i></p><div class="lact"><button class="btn solid" data-tira>${LX('Draw the patron of ', 'Tirar o patrono de ')}${y}</button></div></section>`) +
        `<article class="office sobb" id="officeText"><h3>${LX('The custom', 'O costume')}</h3><p>${LX('In many families and religious houses a saint is drawn by lot at the New Year, to be patron and companion until the next. Saint Faustina tells of it in her Diary, on 1 January 1935: in her convent the patrons of the year were drawn on New Year’s Day. Before her, Saint Francis Borgia is said to have had the saints of each month honoured in his house.', 'Em muitas famílias e casas religiosas tira-se à sorte um santo no ano novo, para ser patrono e companheiro até o seguinte. Santa Faustina fala disso no seu Diário, em 1.º de janeiro de 1935: no convento dela tiravam-se os patronos do ano no dia de Ano-Novo. Antes dela, conta-se que São Francisco de Borja fazia honrar em sua casa os santos de cada mês.')}</p><p>${LX('It is a pious custom, not a rite, nor a sign to be read: the lot foretells nothing. Whoever is drawn, the saint’s life is read, the saint’s prayers are asked, and the saint’s day is kept.', 'É costume piedoso, não rito, nem sinal que se interprete: a sorte não prediz nada. Saia quem sair, lê-se a sua vida, pede-se a sua intercessão e guarda-se o seu dia.')}</p></article>` +
        (p ? `<div class="lact"><button class="btn sm ghost" data-larga>${LX('Undo the drawing', 'Desfazer')}</button></div>` : '');
      A.querySelector('[data-back]').onclick = bf;
      const t = A.querySelector('[data-tira]'), z = A.querySelector('[data-larga]');
      if (t) t.onclick = () => { const I = SOBI(), L = Object.keys(I.pages).filter(k => I.pages[k].k === 'saint' && (I.pages[k].cv || []).length), n = new Uint32Array(1); crypto.getRandomValues(n); const Q = patronos(); Q[y] = L[n[0] % L.length]; store.set('patrono', Q); draw(true); };
      if (z) z.onclick = () => { const Q = patronos(); delete Q[y]; store.set('patrono', Q); draw(); };
    };
    A.innerHTML = tb + `<div class="loading">${LX('Loading…', 'Carregando…')}</div>`; A.querySelector('[data-back]').onclick = bf; sobreLoad().then(() => draw());
  }

  // ---------- the reader's own patron: chosen by him, kept for good (dwdo.padroeiro = {s: page, d: 'MM-DD'}) ----------
  // His day is marked in Today and in the Calendar. The Office does not change: the patrons of the Table of Liturgical Days are those of a place or a church, not of a person
  const diasDe = pg => { const O = { ord: 0, no: 1, v62: 2, mart: 3 }; return [...new Set((pg.cv || []).slice().sort((a, b) => O[a[1]] - O[b[1]]).map(c => c[0]))]; };
  const meuDado = () => { const p = store.get('padroeiro', null); return p && /^[a-z0-9-]{2,80}$/.test(p.s || '') && /^\d\d-\d\d$/.test(p.d || '') ? p : null; };
  const meu = () => { const p = meuDado(), I = SOBI(), pg = p && I && I.pages[p.s]; return pg ? { s: p.s, md: p.d, pg, nome: pg.n[isPT() ? 0 : 1] } : null; };
  // is this his day? It needs no index: the Calendar asks it of each day. 29 February is kept on the 28th in common years
  const eMeuDia = d => { const p = meuDado(); if (!p) return false; const m = E.md(d); return p.d === m || p.d === '02-29' && m === '02-28' && d.getUTCFullYear() % 4 !== 0; };
  const meuDia = d => eMeuDia(d) ? meu() : null;
  const meuCartao = d => { const p = meuDia(d); return p ? `<a class="padr" href="#/sobre/${p.s}">${DWArt.icon('santo', 26)}<span><small>${LX('The day of your patron saint', 'Dia do seu santo padroeiro')}</small><b>${esc(p.nome)}</b></span>${SV.arrow}</a>` : ''; };
  function padroeiroPage() {
    const A = $('#app'), [tb, bf] = top(LX('Profile', 'Perfil'), () => { location.hash = '#/me'; }), l = isPT() ? 0 : 1; let troca = false;
    const guardaEste = (s, d) => store.set('padroeiro', { s, d });
    const draw = () => { if (X.state().view !== 'padroeiro') return; const p = meu(), D = p ? diasDe(p.pg) : [];
      A.innerHTML = tb + `${PANO('ouro', 'santos')}<div class="nm">${LX('My patron saint', 'Meu santo padroeiro')}</div><div class="rk">${LX('Kept on this device only', 'Fica guardado só neste aparelho')}</div></div>` +
        (p && !troca ? `<section class="patr"><h2>${esc(p.nome)}</h2><p>${esc(p.pg.m[l])}</p>` +
            (D.length > 1 ? `<p class="note c">${LX('The calendars give more than one day. Choose the one you keep:', 'Os calendários dão mais de um dia. Escolha o que você guarda:')}</p>${X.segHTML('padd', D.map(x => [x, esc(X.PDAY(x))]), p.md, 'id="paddseg"')}` : `<p class="note c">${LX('Feast day', 'Dia da festa')}: ${esc(X.PDAY(p.md))}</p>`) +
            `<div class="lact"><a class="btn" href="#/sobre/${p.s}">${LX('Life and prayers', 'Vida e orações')}</a><button class="btn ghost" data-troca>${LX('Choose another', 'Escolher outro')}</button></div></section>`
          : `<section class="patr"><p>${LX('The saint of your baptism or confirmation, of your name, or the one to whom you are devoted.', 'O santo do seu batismo ou da sua crisma, do seu nome, ou o da sua devoção.')}</p><input class="padq" id="padq" type="search" autocomplete="off" aria-label="${esc(LX('Name of the saint', 'Nome do santo'))}" placeholder="${esc(LX('Name of the saint', 'Nome do santo'))}"><p class="note c" id="padc" aria-live="polite"></p><div class="hlist" id="padl"></div>${p ? `<div class="lact"><button class="btn sm ghost" data-fica>${LX('Keep ', 'Ficar com ')}${esc(p.nome)}</button></div>` : ''}</section>`) +
        `<article class="office sobb" id="officeText"><h3>${LX('What changes', 'O que muda')}</h3><p>${LX('On that day the Today page and the Calendar mark the feast of your patron, and lead to the saint’s life and prayers.', 'Nesse dia, a página Hoje e o Calendário assinalam a festa do seu padroeiro e levam à vida e às orações do santo.')}</p><p>${LX('The Office of the day stays as the book gives it. If the saint has an optional memorial on that day, the list of the Hours offers it, as it would on any other day.', 'O Ofício do dia continua como o livro o dá. Se o santo tem memória facultativa nesse dia, a lista das Horas a oferece, como em qualquer outro.')}</p></article>` +
        (p && !troca ? `<div class="lact"><button class="btn sm ghost" data-tirap>${LX('Remove', 'Retirar')}</button></div>` : '');
      A.querySelector('[data-back]').onclick = bf;
      A.querySelectorAll('#paddseg button').forEach(b => b.onclick = () => { guardaEste(p.s, b.dataset.v); draw(); }); const sg = A.querySelector('#paddseg'); if (sg) thumb(sg);
      const on = (q, f) => { const b = A.querySelector(q); if (b) b.onclick = f; };
      on('[data-troca]', () => { troca = true; draw(); const q = $('#padq'); if (q) q.focus(); }); on('[data-fica]', () => { troca = false; draw(); }); on('[data-tirap]', () => { store.set('padroeiro', null); draw(); });
      const q = $('#padq'); if (!q) return;
      const N = X.NORM, I = SOBI(), L = Object.keys(I.pages).filter(k => /^(saint|feast)$/.test(I.pages[k].k) && diasDe(I.pages[k]).length).map(k => ({ k, n: I.pages[k].n[l], x: ' ' + N([...I.pages[k].n, ...(I.pages[k].e || [])].join(' ')) })).sort((a, b) => a.n.localeCompare(b.n));
      q.oninput = () => { const T = N(q.value).split(' ').filter(w => w && !/^(sao|santo|santa|santos|santas|st|sts|saint|saints|d[aeo]s?|e|and|of|the)$/.test(w)), F = T.length ? L.filter(x => T.every(w => x.x.includes(' ' + w))) : [];
        $('#padc').textContent = !T.length ? '' : !F.length ? LX('Not found. Try another spelling.', 'Não encontrado. Tente outra grafia.') : F.length > 20 ? LX(`${F.length} found; the first 20 are shown`, `${F.length} encontrados; aqui estão os 20 primeiros`) : '';
        $('#padl').innerHTML = F.slice(0, 20).map(x => `<button type="button" data-s="${x.k}">${esc(x.n)}<span>${esc(diasDe(I.pages[x.k]).map(X.PDAY).join(', '))}</span></button>`).join('');
        $('#padl').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { guardaEste(b.dataset.s, diasDe(I.pages[b.dataset.s])[0]); troca = false; draw(); window.scrollTo(0, 0); }); };
    };
    A.innerHTML = tb + `<div class="loading">${LX('Loading…', 'Carregando…')}</div>`; A.querySelector('[data-back]').onclick = bf; sobreLoad().then(() => draw());
  }

  // in the Profile, beside "My rule"
  function perfil() {
    const r = tomada(), y = ano(), p = patronoHTML(y);
    return `<div class="devs">${`<div class="grupo">${devRow('#/regra', 'metodo', LX('The rule of Saint John Henry Newman', 'A regra de São John Henry Newman'), r ? esc(LX('Taken up on ', 'Tomada em ') + date(r.d)) : LX('Eleven counsels for the ordinary day', 'Onze conselhos para o dia comum'))}${devRow('#/padroeiro', 'padroeiro', LX('My patron saint', 'Meu santo padroeiro'), (z => z ? esc(z.nome) + ' · ' + esc(X.PDAY(z.md)) : LX('Choose your saint; the feast day is marked in the Calendar', 'Escolha o santo; o dia da festa fica assinalado no Calendário'))(meu()))}${devRow('#/patrono', 'santo', LX('Patron of the year', 'Santo patrono do ano') + ' · ' + y, p ? esc(p.nome) : LX('Drawn by lot at the New Year', 'Tirado à sorte no ano novo'))}</div>`}</div>`;
  }

  // ---------- a sacred silence after the Lessons (off unless asked for in "Aa"): 1, 3 or 5 minutes, without sound; it ends by itself, or by a tap ----------
  function silencio(root) {
    const m = +UI.sil || 0; if (!m || !root) return;
    root.querySelectorAll('.bib[data-k="les"]').forEach(b => { if (b.closest('.wmass, .pdv')) return; const x = document.createElement('div'); x.className = 'silen xskip'; x.innerHTML = `<button type="button" class="btn sm ghost">${LX(`Silence, ${m} min`, `Silêncio, ${m} min`)}</button>`; b.after(x);
      let t = 0; const bt = x.firstElementChild, fim = () => { clearInterval(t); t = 0; x.classList.remove('on'); x.style.removeProperty('--p'); bt.textContent = LX(`Silence, ${m} min`, `Silêncio, ${m} min`); };
      bt.onclick = () => { if (t) return fim(); const a = Date.now(); x.classList.add('on'); bt.textContent = LX('In silence', 'Em silêncio');
        t = setInterval(() => { if (!x.isConnected) return clearInterval(t); const p = (Date.now() - a) / (m * 60000); x.style.setProperty('--p', Math.min(1, p)); if (p >= 1) { fim(); if (UI.vib && navigator.vibrate) navigator.vibrate(60); } }, 500); }; });
  }

  // ---------- filters of the Prayer Book, by subject ----------
  const CLASS = ['basic', 'morning', 'night', 'litanies'], CONS = ['sick', 'death', 'dead', 'spirit'], SANT = ['mary', 'joseph', 'angels', 'saints', 'auxiliadores'];
  const FILTROS = () => [['', LX('All', 'Todas')], ['fav', LX('Favourites', 'Favoritas')], ['clas', LX('Classic', 'Clássicas')], ['cons', LX('Consolation', 'Consolo')], ['sant', LX('Saints', 'Santos')]];
  let FIL = '';
  const filtro = () => `<div class="dvfil" role="group" aria-label="${esc(LX('Filter', 'Filtrar'))}">${FILTROS().map(([k, l]) => `<button class="chip${k === FIL ? ' on' : ''}" data-fil="${k}" aria-pressed="${k === FIL}">${esc(l)}</button>`).join('')}</div>`;
  // does this prayer (its subject, its address) pass?
  const passa = (cat, r) => FIL === 'fav' ? favAll().some(f => f.k === r || f.k === r.replace(/\/0$/, '') || r.startsWith(f.k + '/')) : FIL === 'clas' ? CLASS.includes(cat) : FIL === 'cons' ? CONS.includes(cat) : FIL === 'sant' ? SANT.includes(cat) : true;
  const filtroBind = (A, fn) => A.querySelectorAll('[data-fil]').forEach(b => b.onclick = () => { FIL = b.dataset.fil; A.querySelectorAll('[data-fil]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); fn(); });

  const guarda = o => { // the safe copy: only what has the right shape
    if (o.regra && o.regra.k === 'newman' && /^\d{4}-\d\d-\d\d$/.test(o.regra.d) && Array.isArray(o.regra.add) && !tomada()) store.set('regra', { k: 'newman', d: o.regra.d, add: o.regra.add.filter(k => NEWMAN.some(n => n[2] === k)) });
    if (o.patrono && typeof o.patrono === 'object' && !Array.isArray(o.patrono)) { const Q = patronos(); for (const y in o.patrono) if (/^20\d\d$/.test(y) && /^[a-z0-9-]{2,80}$/.test(o.patrono[y]) && !Q[y]) Q[y] = o.patrono[y]; store.set('patrono', Q); }
    if (o.padroeiro && !meuDado() && /^[a-z0-9-]{2,80}$/.test(o.padroeiro.s || '') && /^\d\d-\d\d$/.test(o.padroeiro.d || '')) store.set('padroeiro', { s: o.padroeiro.s, d: o.padroeiro.d });
  };
  return { pendente, patronoDia, eMeuDia, meuCartao, padroeiroPage, tempo, min, quanto, regraPage, patronoPage, perfil, exameSeg, exameBind, exameHoje, silencio, filtro, filtroBind, passa, filtrando: () => !!FIL, guarda, load };
};
