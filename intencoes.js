// My intentions: the page #/int, the closed fold in the Hours, and their part of the safe copy.
// localStorage['dwdo.intents'] = [{id, t, since, last, n, end?, g?}] (CONTRATO-ETAPA2.md): the text, the day it was added, the day last prayed for,
// how many times (kept, never shown), and, once closed, the day; g: 1 when it was closed as a grace received, absent when it was laid down.
// app.js hands over its own helpers, so this file repeats none of them: window.DWInt(X) gives {page, fold, folha, restore, escolhe, linha}.
// For what is begun with an intention (a novena in tomarSheet, app.js; the Rosary of the beads, contas.js), two functions, given
// also as window.DWInt.escolhe and window.DWInt.linha once app.js has started, so that contas.js needs no line of app.js:
//   const pega = DWInt.escolhe(box, id)   fills the element `box` with the choice (the open intentions, or a new one written there), `id` chosen if still open;
//                                         pega() gives the id chosen, or null; only then is a new one written among the intentions, so a sheet closed leaves nothing.
//   DWInt.linha(id)                       the line "Intention: ..." in HTML, or '' when it was deleted or closed: nothing else has to be done for those.
// Keep the id alone, beside what was begun (took: {.., i: id}; in localStorage['dwdo.contas'], a field i), never the text. Put the line outside #officeText,
// and not at all when praying as a group: so it is never in the image, the link, the group, the voice or the exported text; .pori is not printed.
window.DWInt = X => {
  'use strict';
  const { E, $, esc, store, LX, LOC, SV, today, toast, backFrom, pano } = X;
  const MAX = 200, ISO = /^\d{4}-\d\d-\d\d$/, now = () => E.iso(today());
  const clean = s => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX);
  const all = () => { const L = store.get('intents', []); return Array.isArray(L) ? L.filter(x => x && typeof x.t === 'string' && x.t) : []; };
  const put = L => store.set('intents', L), open = () => all().filter(x => !x.end);
  const nova = t => { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); put(all().concat({ id, t, since: now(), last: null, n: 0 })); return id; };
  const edit = (id, f) => put(all().map(x => x.id === id ? f({ ...x }) : x));
  const date = di => { const d = E.parse(di); return d.toLocaleDateString(LOC(), { day: 'numeric', month: 'long', ...(di.slice(0, 4) === now().slice(0, 4) ? {} : { year: 'numeric' }), timeZone: 'UTC' }); };
  const plain = di => di === now() ? LX('today', 'hoje') : date(di), on = di => di === now() ? LX('today', 'hoje') : LX('on ', 'em ') + date(di);

  // ---------- the page ----------
  const about = x => x.end ? (x.g ? LX('Grace received ', 'Graça recebida ') : LX('Laid down ', 'Encerrada ')) + on(x.end)
    : [x.since && LX('Since ', 'Desde ') + plain(x.since), x.last && LX('last prayed for ', 'última oração ') + on(x.last)].filter(Boolean).join(' · ');
  const row = x => `<details class="inti" data-id="${esc(x.id)}"><summary><span><b>${esc(x.t)}</b><small>${esc(about(x))}</small></span></summary><div class="intb">` + (x.end
    ? `<button class="btn sm" data-again>${LX('Take up again', 'Retomar')}</button><button class="btn sm ghost" data-del>${LX('Delete', 'Apagar')}</button>`
    : `<input class="intx" type="text" maxlength="${MAX}" autocomplete="off" value="${esc(x.t)}" aria-label="${esc(LX('Change the text', 'Mudar o texto'))}"><button class="btn sm" data-grace>${LX('Grace received', 'Graça recebida')}</button><button class="btn sm ghost" data-lay>${LX('Lay down', 'Encerrar')}</button>`) + `</div></details>`;
  function page() {
    const A = $('#app'), L = all(), O = L.filter(x => !x.end), C = L.filter(x => x.end).sort((a, b) => a.end < b.end ? 1 : a.end > b.end ? -1 : 0), [bl, bf] = backFrom(LX('Today', 'Hoje'), () => { location.hash = '#/' + now(); });
    A.innerHTML = `<div class="topbar"><button class="back" data-back>${SV.left} ${esc(bl)}</button><span></span></div>` +
      `${pano()}<div class="nm">${LX('My intentions', 'Minhas intenções')}</div><div class="rk">${LX('Kept on this device only', 'Ficam guardadas só neste aparelho')}</div></div>` +
      `<form class="intf"><input class="intx" id="intn" type="text" maxlength="${MAX}" autocomplete="off" enterkeyhint="done" aria-label="${esc(LX('A new intention', 'Nova intenção'))}" placeholder="${esc(LX('For whom or for what need', 'Por quem ou por qual necessidade'))}"><button class="btn solid" type="submit">${LX('Add', 'Acrescentar')}</button></form>` +
      `<p class="note">${LX('While they are open, you find them in the Hours, beside the private devotions and, in the Litany, before its conclusion.', 'Enquanto estão abertas, você as encontra nas Horas, junto às devoções privadas e, na Ladainha, antes da conclusão.')}</p>` +
      (O.length ? `<div class="intl">${O.map(row).join('')}</div>` : '') +
      (C.length ? `<h2 class="label" id="intc">${LX('Closed', 'Encerradas')}</h2><div class="intl">${C.map(row).join('')}</div>` : '');
    A.querySelector('[data-back]').onclick = bf;
    // drawn again after each change: the place is kept, and the keyboard goes to the field
    const again = msg => { const y = window.scrollY; page(); X.drawn(); window.scrollTo(0, y); $('#intn').focus({ preventScroll: true }); if (msg) toast(msg); };
    A.querySelector('.intf').onsubmit = e => {
      e.preventDefault(); const t = clean($('#intn').value); if (!t) return;
      nova(t); again();
    };
    A.querySelectorAll('.inti').forEach(d => {
      const id = d.dataset.id, q = s => d.querySelector(s), act = (s, f, msg) => { const b = q(s); if (b) b.onclick = () => { f(); again(msg); }; };
      const f = q('.intx');
      if (f) {
        f.onchange = () => { const t = clean(f.value); if (t) { edit(id, x => ({ ...x, t })); q('summary b').textContent = t; } f.value = t || q('summary b').textContent; };
        f.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); f.onchange(); d.open = false; q('summary').focus({ preventScroll: true }); } };
      }
      act('[data-grace]', () => edit(id, x => ({ ...x, end: now(), g: 1 })), LX('Thanks be to God', 'Graças a Deus'));
      act('[data-lay]', () => edit(id, x => ({ ...x, end: now() })));
      act('[data-again]', () => edit(id, x => { delete x.end; delete x.g; return x; }));
      const x = q('[data-del]'); if (x) x.onclick = () => {
        if (x.classList.contains('arm')) { put(all().filter(z => z.id !== id)); again(); return; }
        x.classList.add('arm'); x.textContent = LX('Tap again to delete', 'Toque de novo para apagar');
        setTimeout(() => { if (x.isConnected) { x.classList.remove('arm'); x.textContent = LX('Delete', 'Apagar'); } }, 4000);
      };
    });
  }

  // ---------- the fold in an Hour ----------
  // In the whole Hours after "Here private devotions may be inserted"; in Family Prayer after its own rubric, "Prayers may be offered for ourselves and
  // others, in our own words", which the whole Hours borrow to head the list; when the Litany takes the place of the Prayers, before its conclusion,
  // which asks God to fulfil "the desires and petitions of thy servants". The page calls it between enhance() and choices(): what the reader wrote is
  // never read as text of the book, and the fold is one like the others (.iog.fold1), shut at first, so left out of the PDF, the text and the print.
  const SAID = {};   // what "I have prayed for these" changed in each Hour, so that it can be undone
  function fold(root, key, family) {
    const L = open(); if (!L.length) return;
    const html = `<div class="iog fold1 ints" data-k="ints-${esc(key)}" data-def="0" data-np="1" data-l="${esc(LX('My intentions', 'Minhas intenções'))}">` +
      
      `<ul class="intp">${L.map(x => `<li>${esc(x.t)}</li>`).join('')}</ul><div class="inta" role="status"></div></div>`;
    const pr = root.querySelector('.rub.priv'), le = root.querySelector('.vg[data-k="lit-end"]'), lr = le && le.previousElementSibling;
    if (pr) pr.insertAdjacentHTML(family ? 'beforebegin' : 'afterend', html);
    if (le) (lr && lr.matches('.rub') ? lr : le).insertAdjacentHTML('beforebegin', html);
    const B = [...root.querySelectorAll('.inta')];
    dizer(B, key, L);
  }
  // "I have prayed for these", with its undoing, in each of the places B
  function dizer(B, key, L) {
    const say = () => B.forEach(b => {
      b.innerHTML = SAID[key] ? `<span class="dn">${SV.check} ${LX('Prayed for', 'Rezado')}</span><button class="btn sm ghost">${LX('Undo', 'Desfazer')}</button>` : `<button class="btn sm">${LX('I have prayed for these', 'Rezei por estas')}</button>`;
      b.lastElementChild.onclick = () => {
        const was = SAID[key];
        if (was) { put(all().map(x => was[x.id] ? { ...x, last: was[x.id][0], n: was[x.id][1] } : x)); delete SAID[key]; }
        else { const ids = L.map(x => x.id), S = SAID[key] = {}; put(all().map(x => { if (!ids.includes(x.id)) return x; S[x.id] = [x.last || null, +x.n || 0]; return { ...x, last: now(), n: (+x.n || 0) + 1 }; })); }
        say(); b.lastElementChild.focus({ preventScroll: true });
      };
    });
    say();
  }

  // ---------- the sheet, from the end of any prayer (depois.js): the open ones, and "I have prayed for these" ----------
  function folha(key) {
    const L = open(); if (!L.length) { location.hash = '#/int'; return; }
    X.openSheet(LX('My intentions', 'Minhas intenções'), `<ul class="intp">${L.map(x => `<li>${esc(x.t)}</li>`).join('')}</ul><div class="inta" role="status"></div><div class="lact"><a class="btn sm ghost" href="#/int">${LX('Add or change', 'Acrescentar ou mudar')}</a></div>`, b => dizer([b.querySelector('.inta')], key, L));
  }

  // ---------- the intention of something begun ----------
  const aberta = id => (id && open().find(x => x.id === id)) || null;
  const linha = id => { const x = aberta(id); return x ? `<span class="pori">${LX('Intention', 'Intenção')}: <b>${esc(x.t)}</b></span>` : ''; };
  let nEsc = 0;
  function escolhe(box, id) {
    const L = open(), n = 'inte' + ++nEsc, at = aberta(id), l = LX('Intention, if you wish', 'Intenção, se quiser');
    box.innerHTML = `<label class="fldl" for="${n}${L.length ? 's' : ''}">${l}</label>` +
      (L.length ? `<select class="intx" id="${n}s"><option value="">${LX('None', 'Nenhuma')}</option>${L.map(x => `<option value="${esc(x.id)}"${x === at || at && x.id === at.id ? ' selected' : ''}>${esc(x.t)}</option>`).join('')}<option value="+">${LX('Write another', 'Escrever outra')}</option></select>` : '') +
      `<input class="intx" id="${n}" type="text" maxlength="${MAX}" autocomplete="off" enterkeyhint="done"${L.length ? ` hidden aria-label="${esc(LX('A new intention', 'Nova intenção'))}"` : ''} placeholder="${esc(LX('For whom or for what need', 'Por quem ou por qual necessidade'))}">`;
    const s = box.querySelector('select'), f = box.querySelector('input');
    if (s) s.onchange = () => { f.hidden = s.value !== '+'; if (!f.hidden) f.focus(); };
    return () => {
      if (s && s.value !== '+') return aberta(s.value) ? s.value : null;
      const t = clean(f.value); if (!t) return null;
      const ja = open().find(x => x.t === t); return ja ? ja.id : nova(t);
    };
  }

  // ---------- the safe copy ----------
  // Joined by id: what the device has stays as it is; one closed in the copy is closed here, and the later prayer counts
  function restore(R) {
    const L = all(), at = Object.fromEntries(L.map((x, i) => [x.id, i])), day = v => typeof v === 'string' && ISO.test(v) && !isNaN(Date.parse(v)) ? v : null;
    R.forEach(r => {
      if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !/^[\w-]{1,40}$/.test(r.id) || typeof r.t !== 'string') return;
      const t = clean(r.t), end = day(r.end), x = { id: r.id, t, since: day(r.since), last: day(r.last), n: Number.isFinite(r.n) && r.n > 0 ? Math.floor(r.n) : 0, ...(end ? { end } : {}), ...(end && r.g === 1 ? { g: 1 } : {}) };
      if (!t) return;
      if (!Object.hasOwn(at, r.id)) { at[r.id] = L.length; L.push(x); return; }
      const h = L[at[r.id]]; h.n = Math.max(+h.n || 0, x.n); if (x.last && (!h.last || x.last > h.last)) h.last = x.last; if (end && !h.end) { h.end = end; if (x.g) h.g = 1; }
    });
    put(L);
  }
  Object.assign(window.DWInt, { escolhe, linha });
  return { page, fold, folha, restore, escolhe, linha };
};
