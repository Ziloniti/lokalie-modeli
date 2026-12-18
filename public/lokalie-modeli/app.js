'use strict';

(() => {
  let D = null;
  const state = { tier: null, filter: null, answers: [] };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Izveido DOM elementu; teksts vienmēr tiek ievietots kā teksts, nevis HTML.
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      node.append(c instanceof Node ? c : String(c));
    }
    return node;
  }

  // Izceļ [JĀPAPILDINA] un [pārbaudīt] atzīmes, lai tās būtu viegli pamanīt.
  const MARK_RE = /(\[(?:JĀPAPILDINA|pārbaudīt)[^\]]*\])/;
  function rich(text) {
    const frag = document.createDocumentFragment();
    String(text ?? '').split(MARK_RE).forEach((part, i) => {
      if (!part) return;
      frag.append(i % 2 ? el('mark', { class: 'todo' }, part) : part);
    });
    return frag;
  }

  const list = (items) => el('ul', { class: 'list' }, (items || []).map(t => el('li', null, rich(t))));
  const tpl = (s, vars) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  const fmt = (n) => n.toLocaleString('lv-LV', { maximumFractionDigits: 1 });

  // Tabula; pirmā kolonna ir rindas virsraksts. Plašas tabulas ritina horizontāli.
  function table(head, rows, label) {
    return el('div', { class: 'table-wrap', role: 'region', 'aria-label': label || null, tabindex: label ? '0' : null },
      el('table', null,
        el('thead', null, el('tr', null, head.map(h => el('th', { scope: 'col' }, rich(h))))),
        el('tbody', null, rows.map(r => el('tr', null, r.map((c, i) =>
          i === 0 ? el('th', { scope: 'row' }, rich(c)) : el('td', null, rich(c))))))
      ));
  }

  // Avotu saraksts vienā rindā: saites, ja ir URL, citādi teksts.
  const sourceLinks = (items) => (items || []).flatMap((a, i) =>
    [i ? ', ' : '', a.url ? el('a', { href: a.url }, a.nosaukums) : rich(a.nosaukums)]);

  function formula(f) {
    return el('div', { class: 'formula' },
      el('span', { class: 'visually-hidden' }, f.teksts),
      el('span', { class: 'formula-visual', 'aria-hidden': 'true' },
        el('span', null, f.kreisa),
        el('span', { class: 'frac' }, el('span', { class: 'num' }, f.skaititajs), el('span', { class: 'den' }, f.saucejs))
      ));
  }

  // Satura bloki: { p }, { saraksts }, { tabula }, { formula }, { piemers: teksts | bloki }.
  function blocks(items) {
    return (items || []).map(b => {
      if (typeof b === 'string') return el('p', null, rich(b));
      if (b.p) return el('p', null, rich(b.p));
      if (b.saraksts) return list(b.saraksts);
      if (b.tabula) return table(b.tabula.galvene, b.tabula.rindas, b.tabula.nosaukums);
      if (b.formula) return formula(b.formula);
      if (b.piemers) return el('div', { class: 'example' },
        el('p', { class: 'example-label' }, D.ui.piemers),
        blocks(Array.isArray(b.piemers) ? b.piemers : [b.piemers]));
      return null;
    });
  }

  function startSection(id, title) {
    const sec = document.getElementById(id);
    sec.setAttribute('aria-labelledby', id + '-h');
    sec.replaceChildren(el('h2', { id: id + '-h' }, rich(title)));
    return sec;
  }

  async function init() {
    try {
      const res = await fetch('saturs.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      D = await res.json();
    } catch (err) {
      console.error(err);
      $('#ieladesanas-kluda').hidden = false;
      return;
    }
    renderMeta();
    renderNav();
    renderIevads();
    renderPlusiMinusi();
    renderLimeni();
    renderKalkulators();
    renderEkosistemas();
    renderRiki();
    renderSakums();
    renderViktorina();
    renderAvoti();
    renderKajene();

    if (location.hash) {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView();
    }
  }

  function renderMeta() {
    const m = D.meta;
    document.documentElement.lang = m.valoda || 'lv';
    document.title = m.virsraksts;
    const desc = $('meta[name="description"]');
    if (desc) desc.setAttribute('content', m.apraksts);
    $('#skip-link').textContent = D.ui.izlaist_uz_saturu;
    $('#brand').textContent = m.virsraksts;
  }

  function renderNav() {
    $('#nav').setAttribute('aria-label', D.ui.navigacija_nosaukums);
    $('#nav-list').replaceChildren(...D.navigacija.map(n => el('li', null, el('a', { href: '#' + n.id }, n.teksts))));
  }

  function renderIevads() {
    const s = D.ievads, m = D.meta;
    const sec = document.getElementById('ievads');
    sec.setAttribute('aria-labelledby', 'ievads-h1');
    sec.replaceChildren(
      el('h1', { id: 'ievads-h1' }, m.virsraksts),
      el('p', { class: 'subtitle' }, rich(m.apakvirsraksts)),
      el('p', null, el('span', { class: 'badge' }, m.stavoklis)),
      el('h2', null, rich(s.virsraksts)),
      el('p', { class: 'lead' }, rich(s.definicija)),
      el('h3', null, s.merki_virsraksts),
      list(s.merki),
      el('h3', null, s.jedzieni_virsraksts),
      el('div', { class: 'concepts' }, s.jedzieni.map(j => el('article', { class: 'concept' },
        el('h4', null, rich(j.termins)),
        blocks(j.bloki)
      )))
    );
  }

  function renderPlusiMinusi() {
    const s = D.plusi_minusi;
    const sec = startSection('plusi-minusi', s.virsraksts);
    const box = (b, cls) => el('div', { class: 'panel ' + cls }, el('h3', null, b.virsraksts), list(b.punkti));
    sec.append(
      el('div', { class: 'grid-2' }, box(s.prieksrocibas, 'plus'), box(s.trukumi, 'minus')),
      el('div', { class: 'grid-2 spaced' }, box(s.specigi, 'plus'), box(s.vaji, 'minus'))
    );
  }

  // ---------- Atmiņas līmeņi ----------
  function renderLimeni() {
    const s = D.limeni_sadala;
    const sec = startSection('limeni', s.virsraksts);
    if (s.ievads) sec.append(el('p', null, rich(s.ievads)));

    const tablist = el('div', { class: 'tabs', role: 'tablist', 'aria-label': s.cilnu_nosaukums });
    D.limeni.forEach(l => tablist.append(el('button', {
      type: 'button', class: 'tab', role: 'tab', id: 'cilne-' + l.id,
      'aria-controls': 'limena-panelis', 'aria-selected': 'false', tabindex: '-1', 'data-id': l.id
    }, l.nosaukums)));

    tablist.addEventListener('click', e => {
      const b = e.target.closest('[role="tab"]');
      if (b) selectTier(b.dataset.id);
    });
    tablist.addEventListener('keydown', e => {
      const tabs = $$('[role="tab"]', tablist);
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      let j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j === null) return;
      e.preventDefault();
      selectTier(tabs[j].dataset.id);
      tabs[j].focus();
    });

    // Ietinam el('div'), jo DOM append() nesaplacina masīvus un null pārvērstu tekstā.
    sec.append(
      tablist,
      el('div', { class: 'tier-panel', role: 'tabpanel', id: 'limena-panelis', tabindex: '0' }),
      el('div', null,
        s.svarigi ? el('p', { class: 'note spaced' }, el('strong', null, s.svarigi.etikete), ' ', rich(s.svarigi.teksts)) : null,
        s.modelu_avoti ? el('p', { class: 'note' }, s.modelu_avoti.etikete, ' ', sourceLinks(s.modelu_avoti.saraksts), '.') : null,
        (D.ierices.piezimes || []).length ? [
          el('h3', null, s.etiketes.piezimes),
          el('ul', { class: 'list note' }, D.ierices.piezimes.map(p => el('li', null, rich(p))))
        ] : null
      )
    );
    if (!s.filtri.some(f => f.id === state.filter)) state.filter = s.noklusejuma_razotajs || s.filtri[0].id;
    selectTier(state.tier || s.noklusejuma_limenis || D.limeni[0].id);
  }

  // Līmeņa robežas GB, ņemtas no kalkulatora robežām: (iepriekšējā robeža; šī robeža].
  function tierBounds(id) {
    const r = D.kalkulators.robezas, i = r.findIndex(x => x.limenis === id);
    return [i > 0 ? r[i - 1].lidz_gb : 0, r[i] ? r[i].lidz_gb : null];
  }

  const vendor = (id) => (D.ierices.razotaji || []).find(r => r.id === id) || {};

  // Ierīce atbilst līmenim, ja tās atmiņas konfigurāciju diapazons pārklājas ar līmeņa diapazonu.
  // Sakārto pēc mazākās atmiņas konfigurācijas.
  function devicesForTier(id) {
    const [lo, hi] = tierBounds(id);
    return D.ierices.saraksts
      .filter(d => Array.isArray(d.atmina_gb) && d.atmina_gb[1] > lo && (hi === null || d.atmina_gb[0] <= hi))
      .sort((a, b) => a.atmina_gb[0] - b.atmina_gb[0]);
  }

  function selectTier(id) {
    state.tier = id;
    $$('#limeni [role="tab"]').forEach(t => {
      const on = t.dataset.id === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    renderTierPanel();
  }

  function renderTierPanel() {
    const s = D.limeni_sadala, e = s.etiketes;
    const L = D.limeni.find(x => x.id === state.tier) || D.limeni[0];
    const panel = $('#limena-panelis');
    panel.setAttribute('aria-labelledby', 'cilne-' + L.id);
    const models = L.modeli || [];
    const hasSize = models.some(m => m.izmers);
    const cols = [e.modelis, ...(hasSize ? [e.izmers] : []), e.prieksrocibas, e.trukumi];
    const rows = models.map(m => [m.nosaukums, ...(hasSize ? [m.izmers || '—'] : []), m.prieksrocibas, m.trukumi]);
    panel.replaceChildren(
      el('h3', null, L.nosaukums + (L.apraksts ? ' — ' + L.apraksts : '')),
      el('dl', { class: 'facts' },
        el('dt', null, e.diapazons), el('dd', null, rich(L.diapazons)),
        el('dt', null, e.ietilpst), el('dd', null, rich(L.ietilpst))
      ),
      el('div', { class: 'grid-2' },
        el('div', { class: 'panel plus' }, el('h4', null, e.der), list(L.der)),
        el('div', { class: 'panel minus' }, el('h4', null, e.neder), list(L.neder))
      ),
      ...(models.length ? [
        el('h4', null, e.modeli),
        table(cols, rows, e.modeli + ': ' + L.nosaukums),
        ...(hasSize ? [el('p', { class: 'note' }, rich(s.izmera_piezime))] : [])
      ] : []),
      el('h4', null, e.ierices),
      el('p', { class: 'note' }, rich(s.ierices_piezime)),
      el('div', { class: 'filters', role: 'group', 'aria-label': s.filtrs_nosaukums },
        s.filtri.map(f => el('button', {
          type: 'button', class: 'chip', 'data-f': f.id,
          'aria-pressed': String(state.filter === f.id),
          onclick: () => setFilter(f.id)
        }, f.teksts, ' ', el('span', { class: 'chip-count' })))
      ),
      el('div', { id: 'limena-ierices' })
    );
    renderDevices();
  }

  function setFilter(id) {
    state.filter = id;
    $$('#limena-panelis .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === id)));
    renderDevices();
  }

  // Rāda izvēlētā ražotāja ierīces šajā līmenī, kā arī ražotāja aprakstu, ekosistēmu un avotus.
  function renderDevices() {
    const s = D.limeni_sadala, e = s.etiketes;
    const tierDevs = devicesForTier(state.tier);
    $$('#limena-panelis .chip').forEach(b => {
      b.querySelector('.chip-count').textContent = '(' + tierDevs.filter(d => d.razotajs === b.dataset.f).length + ')';
    });
    const devs = tierDevs.filter(d => d.razotajs === state.filter);
    const v = vendor(state.filter);
    $('#limena-ierices').replaceChildren(
      v.ievads ? el('p', null, rich(v.ievads)) : '',
      el('p', { class: 'note', 'aria-live': 'polite' }, tpl(s.skaits, { n: devs.length })),
      devs.length ? el('div', { class: 'cards' }, devs.map(deviceCard)) : el('p', { class: 'muted' }, s.tuksi),
      v.ekosistema ? el('p', null, el('strong', null, e.ekosistema + ':'), ' ', rich(v.ekosistema)) : '',
      v.avoti ? el('p', { class: 'note' }, e.avoti, ' ', sourceLinks(v.avoti), '.') : ''
    );
  }

  function deviceCard(d) {
    const e = D.limeni_sadala.etiketes;
    const eco = d.ekosistema_isi || vendor(d.razotajs).ekosistema_isi;
    return el('article', { class: 'card' },
      el('div', { class: 'card-top' }, el('h5', null, rich(d.nosaukums)), el('span', { class: 'tag' }, d.razotajs)),
      el('dl', { class: 'specs' },
        el('dt', null, e.atmina), el('dd', null, rich(d.atmina)),
        el('dt', null, e.joslas_platums), el('dd', null, rich(d.joslas_platums)),
        eco ? [el('dt', null, e.ekosistema), el('dd', null, rich(eco))] : null
      ),
      el('p', null, rich(d.raksturojums)),
      d.piezime ? el('p', { class: 'note' }, rich(d.piezime)) : null
    );
  }

  // ---------- Kalkulators ----------
  function renderKalkulators() {
    const k = D.kalkulators;
    const sec = startSection('kalkulators', k.virsraksts);
    if (k.ievads) sec.append(el('p', null, rich(k.ievads)));

    const input = el('input', {
      id: 'k-param', type: 'text', inputmode: 'decimal', autocomplete: 'off',
      placeholder: k.lauks_piemers, 'aria-describedby': 'k-param-err'
    });
    const err = el('p', { id: 'k-param-err', class: 'field-error', 'aria-live': 'polite' });
    const radios = el('fieldset', { class: 'radios' },
      el('legend', null, k.precizitate),
      k.precizitates.map(p => el('label', { class: 'radio' },
        el('input', { type: 'radio', name: 'biti', value: p.biti, checked: p.biti === k.noklusejuma_biti }),
        p.teksts))
    );
    const out = el('div', { class: 'calc-out', id: 'k-out', 'aria-live': 'polite' });
    const form = el('form', { class: 'calc', novalidate: true },
      el('div', { class: 'field' }, el('label', { for: 'k-param' }, k.lauks_parametri), input, err),
      radios,
      el('button', { type: 'submit', class: 'btn' }, k.poga)
    );

    form.addEventListener('submit', e => { e.preventDefault(); calculate(form, input, err, out, true); });
    radios.addEventListener('change', () => { if (out.childElementCount) calculate(form, input, err, out, false); });
    sec.append(form, out);
  }

  function calculate(form, input, err, out, focusOnError) {
    const k = D.kalkulators;
    const raw = input.value.trim().replace(/\s+/g, '').replace(',', '.').replace(/b$/i, '');
    const params = Number(raw);

    if (raw === '' || !Number.isFinite(params) || params <= 0) {
      err.textContent = k.kluda;
      input.setAttribute('aria-invalid', 'true');
      out.replaceChildren();
      if (focusOnError) input.focus();
      return;
    }
    err.textContent = '';
    input.removeAttribute('aria-invalid');

    const bits = Number(form.elements.biti.value);
    const gb = params * bits / 8;
    const gbRes = gb * (1 + k.rezerve_procenti / 100);
    const r = k.robezas.find(x => x.lidz_gb === null || gbRes <= x.lidz_gb) || k.robezas[k.robezas.length - 1];
    const L = D.limeni.find(l => l.id === r.limenis);

    out.replaceChildren(
      el('p', { class: 'big' }, tpl(k.rezultats_parametri,{ gb: fmt(gb), param: fmt(params), biti: bits })),
      el('p', null, tpl(k.rezultats_rezerve, { gb_rez: fmt(gbRes) })),
      L ? el('p', null, tpl(k.rezultats_limenis, { limenis: L.nosaukums + ' (' + L.diapazons + ')' })) : '',
      el('p', { class: 'note' }, rich(k.atgadinajums)),
      L ? el('button', {
        type: 'button', class: 'btn secondary',
        onclick: () => {
          selectTier(L.id);
          document.getElementById('limeni').scrollIntoView();
          document.getElementById('cilne-' + L.id).focus({ preventScroll: true });
        }
      }, tpl(k.poga_limenis, { limenis: L.nosaukums })) : ''
    );
  }

  // ---------- Ekosistēmas, rīki, sākums ----------
  function renderEkosistemas() {
    const s = D.ekosistemas;
    const sec = startSection('ekosistemas', s.virsraksts);
    if (s.ievads) sec.append(el('p', null, rich(s.ievads)));
    sec.append(el('div', { class: 'cards cards-wide' }, s.saraksts.map(e => el('article', { class: 'card' },
      el('h3', { class: 'card-title' }, e.razotajs),
      el('p', { class: 'tech' }, rich(e.tehnologijas)),
      el('p', null, rich(e.apraksts))
    ))));
    const c = s.salidzinajums;
    if (c) sec.append(el('h3', null, c.virsraksts), table(c.galvene, c.rindas, c.virsraksts));
  }

  function renderRiki() {
    const s = D.riki, e = s.etiketes;
    const sec = startSection('riki', s.virsraksts);
    if (s.ievads) sec.append(el('p', null, rich(s.ievads)));
    sec.append(el('div', { class: 'cards cards-wide' }, s.saraksts.map(r => el('article', { class: 'card tool' },
      el('h3', { class: 'card-title' }, r.nosaukums),
      el('h4', null, e.kam_der), list(r.kam_der),
      el('h4', null, e.prieksrocibas), list(r.prieksrocibas),
      el('h4', null, e.ierobezojumi), list(r.ierobezojumi),
      r.saite ? el('p', { class: 'tool-link' }, e.vairak, ' ', el('a', { href: r.saite.url }, r.saite.teksts)) : null
    ))));
    const c = s.salidzinajums;
    if (c) sec.append(el('h3', null, c.virsraksts), table(c.galvene, c.rindas, c.virsraksts));
  }

  function renderSakums() {
    const s = D.sakums;
    const sec = startSection('sakums', s.virsraksts);
    if (s.ievads) sec.append(el('p', null, rich(s.ievads)));
    sec.append(el('ol', { class: 'steps' }, s.soli.map(st => el('li', null,
      el('h3', null, st.virsraksts),
      el('p', null, rich(st.teksts)),
      st.saite ? el('p', null, el('a', { href: st.saite.url }, st.saite.teksts)) : null,
      (st.komandas || []).map(codeBlock),
      st.piezime ? el('p', { class: 'note' }, rich(st.piezime)) : null
    ))));
  }

  function codeBlock(cmd) {
    const ui = D.ui;
    const btn = el('button', { type: 'button', class: 'copy', 'aria-label': tpl(ui.kopet_aria, { teksts: cmd }) }, ui.kopet);
    btn.addEventListener('click', () => copyText(cmd, btn));
    return el('div', { class: 'code' }, el('pre', null, el('code', null, cmd)), btn);
  }

  async function copyText(text, btn) {
    const ui = D.ui;
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (e) { /* mēģina rezerves variantu */ }
    if (!ok) {
      const ta = el('textarea', { class: 'visually-hidden', readonly: true });
      ta.value = text;
      document.body.append(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      btn.focus();
    }
    btn.textContent = ok ? ui.nokopets : ui.kopesanas_kluda_isa;
    $('#statuss').textContent = ok ? ui.nokopets : ui.kopesanas_kluda;
    clearTimeout(btn._timer);
    btn._timer = setTimeout(() => { btn.textContent = ui.kopet; }, 2000);
  }

  // ---------- Viktorīna ----------
  function renderViktorina() {
    const q = D.viktorina, ui = q.ui;
    const sec = startSection('viktorina', q.virsraksts);
    if (q.ievads) sec.append(el('p', null, rich(q.ievads)));
    state.answers = q.jautajumi.map(() => null);

    const items = q.jautajumi.map((j, qi) => {
      const opts = el('div', { class: 'options', role: 'group', 'aria-labelledby': `q${qi}-t` });
      const fb = el('div', { class: 'feedback', 'aria-live': 'polite' });
      j.varianti.forEach((v, vi) => opts.append(el('button', {
        type: 'button', class: 'option', onclick: () => answer(qi, vi, opts, fb)
      }, rich(v))));
      return el('li', { class: 'question' },
        el('p', { class: 'q-num' }, tpl(ui.jautajums_nr, { n: qi + 1, kopa: q.jautajumi.length })),
        el('p', { class: 'q-text', id: `q${qi}-t` }, rich(j.jautajums)),
        opts, fb);
    });

    sec.append(
      el('p', { class: 'progress', id: 'quiz-progress' }),
      el('ol', { class: 'quiz' }, items),
      el('div', { class: 'quiz-result', id: 'quiz-result', role: 'status' })
    );
    updateProgress();
  }

  function answer(qi, vi, opts, fb) {
    if (state.answers[qi] !== null) return;
    const q = D.viktorina, j = q.jautajumi[qi], ui = q.ui;
    state.answers[qi] = vi;
    const ok = vi === j.pareizais;

    Array.from(opts.children).forEach((b, i) => {
      b.setAttribute('aria-disabled', 'true');
      if (i === j.pareizais) {
        b.classList.add('correct');
        b.prepend(el('span', { class: 'mark-icon', 'aria-hidden': 'true' }, ui.ikona_pareizi + ' '));
      } else if (i === vi) {
        b.classList.add('wrong');
        b.prepend(el('span', { class: 'mark-icon', 'aria-hidden': 'true' }, ui.ikona_nepareizi + ' '));
      }
    });

    fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
    fb.replaceChildren(
      el('strong', null, ok ? ui.pareizi : ui.nepareizi), ' ',
      ok ? '' : tpl(ui.pareiza_atbilde, { atbilde: j.varianti[j.pareizais] }) + ' ',
      rich(j.skaidrojums)
    );
    updateProgress();
  }

  function updateProgress() {
    const q = D.viktorina, ui = q.ui, total = q.jautajumi.length;
    const done = state.answers.filter(a => a !== null).length;
    $('#quiz-progress').textContent = tpl(ui.progress, { n: done, kopa: total });

    const box = $('#quiz-result');
    if (done < total) { box.replaceChildren(); return; }
    const score = state.answers.filter((a, i) => a === q.jautajumi[i].pareizais).length;
    box.replaceChildren(
      el('p', { class: 'score' }, tpl(ui.rezultats, { x: score, kopa: total })),
      el('button', {
        type: 'button', class: 'btn',
        onclick: () => {
          renderViktorina();
          const first = $('#viktorina .option');
          if (first) first.focus();
        }
      }, ui.sakt_no_jauna)
    );
  }

  // ---------- Avoti, kājene ----------
  function renderAvoti() {
    const s = D.avoti;
    const sec = startSection('avoti', s.virsraksts);
    sec.append(el('ul', { class: 'list sources' }, s.saraksts.map(a => el('li', null,
      el('a', { href: a.url }, a.nosaukums), ' — ', el('span', { class: 'muted' }, a.url)
    ))));
    if (s.piezime) sec.append(el('p', { class: 'note' }, rich(s.piezime)));
  }

  function renderKajene() {
    $('#kajene').replaceChildren(el('p', null, rich(D.kajene.teksts)));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
