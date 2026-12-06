// Editor visuale "Modifica pagina" per gli sposi.
// Si carica solo quando gli sposi lo aprono dall'Area Sposi.
(function () {
  const FONTS = [
    ['', 'Predefinito'],
    ["'Cormorant Garamond', serif", 'Cormorant Garamond'],
    ["'Playfair Display', serif", 'Playfair Display'],
    ["'Lora', serif", 'Lora'],
    ["'Cinzel', serif", 'Cinzel'],
    ["'Great Vibes', cursive", 'Great Vibes (corsivo)'],
    ["'Sacramento', cursive", 'Sacramento (corsivo)'],
    ["'Dancing Script', cursive", 'Dancing Script (corsivo)'],
    ["'Montserrat', sans-serif", 'Montserrat'],
    ["'Lato', sans-serif", 'Lato'],
    ["'Josefin Sans', sans-serif", 'Josefin Sans'],
  ];
  const SECTION_NAMES = {
    hero: 'Copertina', dettagli: 'Programma', location: 'Luogo', challenge: 'Sfide', galleria: 'Galleria foto',
    regalo: 'Lista nozze', faq: 'Domande frequenti', contatti: 'Numeri utili', rsvp: 'Conferma presenza',
  };

  let L = null;          // copia di lavoro di layoutConfig
  let current = null;    // elemento selezionato
  let active = false;
  let dirty = false;

  const css = `
    @media (max-width: 640px) { #pageEditorBar .pe-long { display: none; } #pageEditorBar button { padding: 6px 10px; font-size: 11px; } }
    body.pe-editing [data-pe] { outline: 1px dashed rgba(201,162,107,.0); outline-offset: 3px; cursor: text; transition: outline-color .15s; }
    body.pe-editing [data-pe]:hover { outline-color: rgba(201,162,107,.9); }
    body.pe-editing [data-pe].pe-sel { outline: 2px solid #c9a26b; outline-offset: 3px; background: rgba(255,250,240,.35); }
    body.pe-editing .layout-hidden { display: block !important; opacity: .38; }
    body.pe-editing section.pe-rel { position: relative; outline: 1px dashed rgba(57,80,57,.25); outline-offset: -4px; }
    .pe-secbar { position: absolute; top: 6px; right: 8px; z-index: 30; display: flex; gap: 4px; align-items: center;
      background: rgba(40,55,40,.92); color: #fff; border-radius: 999px; padding: 4px 6px 4px 12px; font: 600 11px/1 Montserrat, sans-serif; box-shadow: 0 6px 16px -6px rgba(0,0,0,.4); }
    .pe-secbar button { background: rgba(255,255,255,.15); color: #fff; border-radius: 999px; min-width: 28px; height: 28px; padding: 0 8px; font-size: 13px; }
    .pe-secbar button:hover { background: rgba(255,255,255,.3); }
    #pageEditorBar { position: fixed; top: 0; left: 0; right: 0; z-index: 90; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: space-between;
      padding: 8px 12px; background: #283728; color: #fff; font: 500 12px/1.2 Montserrat, sans-serif; box-shadow: 0 4px 16px rgba(0,0,0,.25); }
    #pageEditorBar button { border-radius: 999px; padding: 7px 12px; font-weight: 600; font-size: 12px; }
    #pageEditorTools { position: fixed; left: 50%; transform: translateX(-50%); bottom: 12px; z-index: 90; width: min(760px, calc(100% - 16px));
      background: #fffdf8; border: 1px solid #e3d3b3; border-radius: 18px; box-shadow: 0 14px 40px -10px rgba(0,0,0,.35); padding: 10px 12px;
      font: 500 12px/1.2 Montserrat, sans-serif; color: #283728; display: none; }
    #pageEditorTools.pe-open { display: block; }
    #pageEditorTools .pe-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    #pageEditorTools select, #pageEditorTools input[type=number] { border: 1px solid #d8cdb6; border-radius: 10px; padding: 6px 8px; background: #fff; font-size: 12px; }
    #pageEditorTools input[type=number] { width: 64px; }
    #pageEditorTools input[type=color] { width: 36px; height: 32px; border: 1px solid #d8cdb6; border-radius: 10px; padding: 2px; background: #fff; }
    #pageEditorTools button { border: 1px solid #d8cdb6; background: #fff; border-radius: 10px; min-width: 32px; height: 32px; padding: 0 8px; font-size: 13px; }
    #pageEditorTools button.pe-on { background: #395039; color: #fff; border-color: #395039; }
    #pageEditorTools .pe-hint { font-size: 11px; color: #6b7d6b; margin-top: 6px; }
  `;

  function el(tag, attrs, html) {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function buildUi() {
    if (document.getElementById('pageEditorBar')) return;
    document.head.appendChild(el('style', { id: 'pageEditorCss' }, css));
    const bar = el('div', { id: 'pageEditorBar' }, `
      <span>🧩 <strong>Modifica pagina</strong><span class="pe-long"> · tocca un testo per cambiarlo, usa i pulsanti sui blocchi per spostarli</span></span>
      <span style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" data-act="save" style="background:#c9a26b;color:#fff">💾 Salva e pubblica</button>
        <button type="button" data-act="exit" style="background:rgba(255,255,255,.15);color:#fff">Esci senza salvare</button>
        <button type="button" data-act="reset" style="background:rgba(255,255,255,.08);color:#f5d0d0">Ripristina tutto</button>
      </span>`);
    document.body.appendChild(bar);
    bar.addEventListener('click', e => {
      const act = e.target.closest('button') && e.target.closest('button').dataset.act;
      if (act === 'save') save();
      else if (act === 'exit') exit();
      else if (act === 'reset') resetAll();
    });

    const tools = el('div', { id: 'pageEditorTools' }, `
      <div class="pe-row">
        <select data-t="font" title="Carattere">${FONTS.map(([v, n]) => `<option value="${v.replace(/"/g, '&quot;')}">${n}</option>`).join('')}</select>
        <button type="button" data-t="smaller" title="Più piccolo">A−</button>
        <input type="number" data-t="size" min="8" max="120" title="Dimensione (px)">
        <button type="button" data-t="bigger" title="Più grande">A+</button>
        <input type="color" data-t="color" title="Colore">
        <button type="button" data-t="bold" title="Grassetto"><b>B</b></button>
        <button type="button" data-t="italic" title="Corsivo"><i>I</i></button>
        <button type="button" data-t="left" title="A sinistra">⟸</button>
        <button type="button" data-t="center" title="Al centro">≡</button>
        <button type="button" data-t="right" title="A destra">⟹</button>
        <button type="button" data-t="restore" title="Torna com'era">↺ Originale</button>
        <button type="button" data-t="done" style="background:#395039;color:#fff;border-color:#395039">Fatto</button>
      </div>
      <div class="pe-hint">Scrivi direttamente nel testo evidenziato. Le modifiche diventano visibili agli invitati solo dopo "Salva e pubblica".</div>`);
    document.body.appendChild(tools);
    tools.addEventListener('mousedown', e => { if (e.target.tagName === 'BUTTON' || e.target.closest('button')) e.preventDefault(); });
    tools.addEventListener('click', onTool);
    tools.querySelector('[data-t=font]').addEventListener('change', e => setStyle({ font: e.target.value }));
    tools.querySelector('[data-t=size]').addEventListener('change', e => setStyle({ size: clampSize(e.target.value) }));
    tools.querySelector('[data-t=color]').addEventListener('input', e => setStyle({ color: e.target.value }));
  }

  function clampSize(v) { v = Math.round(Number(v)); return isNaN(v) ? undefined : Math.min(120, Math.max(8, v)); }

  function keyOf(node) { return node.dataset.peKey; }

  function markEditables() {
    editableElements().forEach(node => {
      node.dataset.pe = '1';
      node.dataset.peKey = layoutKey(node);
    });
  }

  function markSections() {
    document.querySelectorAll('body > section').forEach(sec => {
      if (!sec.id) return;
      sec.classList.add('pe-rel');
      const bar = el('div', { class: 'pe-secbar' }, `
        <span>${SECTION_NAMES[sec.id] || sec.id}</span>
        <button type="button" data-s="up" title="Sposta su">↑</button>
        <button type="button" data-s="down" title="Sposta giù">↓</button>
        <button type="button" data-s="hide" title="Mostra / nascondi">${sec.classList.contains('layout-hidden') ? '🙈 Nascosto' : '👁 Visibile'}</button>`);
      bar.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.s === 'up' || b.dataset.s === 'down') moveSection(sec, b.dataset.s === 'up' ? -1 : 1);
        else toggleSection(sec, b);
      }, true);
      sec.appendChild(bar);
    });
  }

  function sections() { return Array.from(document.querySelectorAll('body > section')).filter(s => s.id); }

  function moveSection(sec, dir) {
    const list = sections();
    const i = list.indexOf(sec);
    const other = list[i + dir];
    if (!other) return;
    if (dir < 0) other.before(sec); else other.after(sec);
    L.order = sections().map(s => s.id);
    dirty = true;
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function toggleSection(sec, btn) {
    const hidden = !sec.classList.contains('layout-hidden');
    sec.classList.toggle('layout-hidden', hidden);
    L.hidden = (L.hidden || []).filter(id => id !== sec.id);
    if (hidden) L.hidden.push(sec.id);
    btn.textContent = hidden ? '🙈 Nascosto' : '👁 Visibile';
    dirty = true;
  }

  function onClickCapture(e) {
    if (!active) return;
    const t = e.target;
    if (t.closest('#pageEditorBar, #pageEditorTools, .pe-secbar')) return;
    if (!t.closest('header, body > section, footer')) return;
    e.preventDefault();
    e.stopPropagation();
    const node = t.closest('[data-pe]');
    if (node) select(node);
  }

  function onSubmitCapture(e) { if (active) { e.preventDefault(); e.stopPropagation(); } }

  function onKey(e) {
    if (!active || !current || e.target !== current) return;
    if (e.key === 'Enter') { e.preventDefault(); document.execCommand('insertLineBreak'); }
    if (e.key === 'Escape') deselect();
  }

  function onInput(e) { if (active && current && e.target === current) dirty = true; }

  function commitText() {
    if (!current) return;
    const k = keyOf(current);
    const orig = layoutOriginals.get(k);
    const html = cleanEditedHtml(current.innerHTML);
    const before = orig ? orig.html : null;
    if (before !== null && html === cleanEditedHtml(before)) delete L.texts[k];
    else if (current.textContent.trim()) L.texts[k] = html;
  }

  function select(node) {
    if (current === node) return;
    deselect();
    current = node;
    const k = keyOf(node);
    if (!layoutOriginals.has(k)) layoutOriginals.set(k, { html: node.innerHTML, style: node.getAttribute('style') || '' });
    node.classList.add('pe-sel');
    node.setAttribute('contenteditable', 'true');
    node.setAttribute('spellcheck', 'true');
    node.focus();
    fillTools();
    document.getElementById('pageEditorTools').classList.add('pe-open');
  }

  function deselect() {
    if (!current) return;
    commitText();
    current.classList.remove('pe-sel');
    current.removeAttribute('contenteditable');
    current.removeAttribute('spellcheck');
    current = null;
    document.getElementById('pageEditorTools').classList.remove('pe-open');
  }

  function rgbToHex(c) {
    const m = c.match(/\d+/g); if (!m) return '#283728';
    return '#' + m.slice(0, 3).map(x => Number(x).toString(16).padStart(2, '0')).join('');
  }

  function fillTools() {
    const st = (L.styles[keyOf(current)] || {});
    const cs = getComputedStyle(current);
    const tools = document.getElementById('pageEditorTools');
    tools.querySelector('[data-t=font]').value = st.font || '';
    tools.querySelector('[data-t=size]').value = st.size || Math.round(parseFloat(cs.fontSize));
    tools.querySelector('[data-t=color]').value = st.color || rgbToHex(cs.color);
    const bold = st.bold !== undefined ? st.bold : Number(cs.fontWeight) >= 600;
    const italic = st.italic !== undefined ? st.italic : cs.fontStyle === 'italic';
    tools.querySelector('[data-t=bold]').classList.toggle('pe-on', bold);
    tools.querySelector('[data-t=italic]').classList.toggle('pe-on', italic);
    ['left', 'center', 'right'].forEach(a => tools.querySelector(`[data-t=${a}]`).classList.toggle('pe-on', (st.align || cs.textAlign) === a));
  }

  function setStyle(patch) {
    if (!current) return;
    const k = keyOf(current);
    const st = Object.assign({}, L.styles[k] || {}, patch);
    Object.keys(st).forEach(x => { if (st[x] === '' || st[x] === undefined) delete st[x]; });
    if (Object.keys(st).length) L.styles[k] = st; else delete L.styles[k];
    const orig = layoutOriginals.get(k);
    if (orig) { if (orig.style) current.setAttribute('style', orig.style); else current.removeAttribute('style'); }
    applyElementStyle(current, st);
    dirty = true;
    fillTools();
  }

  function onTool(e) {
    const b = e.target.closest('button'); if (!b || !current) return;
    const t = b.dataset.t;
    const size = Number(document.querySelector('#pageEditorTools [data-t=size]').value) || 16;
    const cs = getComputedStyle(current);
    if (t === 'smaller') setStyle({ size: clampSize(size - 2) });
    else if (t === 'bigger') setStyle({ size: clampSize(size + 2) });
    else if (t === 'bold') setStyle({ bold: !(Number(cs.fontWeight) >= 600) });
    else if (t === 'italic') setStyle({ italic: cs.fontStyle !== 'italic' });
    else if (['left', 'center', 'right'].includes(t)) setStyle({ align: t });
    else if (t === 'restore') restoreCurrent();
    else if (t === 'done') deselect();
  }

  function restoreCurrent() {
    const k = keyOf(current);
    const orig = layoutOriginals.get(k);
    delete L.texts[k];
    delete L.styles[k];
    if (orig) {
      current.innerHTML = orig.html;
      if (orig.style) current.setAttribute('style', orig.style); else current.removeAttribute('style');
    }
    dirty = true;
    fillTools();
  }

  async function save() {
    deselect();
    const btn = document.querySelector('#pageEditorBar [data-act=save]');
    btn.disabled = true; btn.textContent = 'Salvataggio...';
    L.order = sections().map(s => s.id);
    try {
      await api('/api/admin/settings/layout', { method: 'PUT', json: L });
      layoutConfig = JSON.parse(JSON.stringify(L));
      dirty = false;
      btn.textContent = 'Salvato ✓';
      setTimeout(() => location.reload(), 600);
    } catch (err) {
      alert('Salvataggio non riuscito: ' + err.message);
      btn.disabled = false; btn.textContent = '💾 Salva e pubblica';
    }
  }

  function exit() {
    commitText();
    if (dirty && !confirm('Uscire senza salvare? Le modifiche non salvate andranno perse.')) return;
    dirty = false;
    location.reload();
  }

  async function resetAll() {
    if (!confirm('Riportare tutti i testi, i caratteri e i blocchi com\'erano in origine? Vale per tutti gli invitati.')) return;
    try {
      await api('/api/admin/settings/layout', { method: 'DELETE' });
      location.reload();
    } catch (err) { alert('Non riuscito: ' + err.message); }
  }

  function start() {
    if (active) return;
    active = true;
    L = JSON.parse(JSON.stringify(Object.assign(emptyLayout(), layoutConfig || {})));
    buildUi();
    document.body.classList.add('pe-editing');
    const fitBar = () => {
      const h = document.getElementById('pageEditorBar').offsetHeight;
      document.body.style.paddingTop = h + 'px';
      const header = document.querySelector('header.sticky');
      if (header) header.style.top = h + 'px';
    };
    fitBar();
    window.addEventListener('resize', fitBar);
    markEditables();
    markSections();
    document.addEventListener('click', onClickCapture, true);
    document.addEventListener('submit', onSubmitCapture, true);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('input', onInput, true);
    window.addEventListener('beforeunload', e => { if (active && dirty) { e.preventDefault(); e.returnValue = ''; } });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  window.PageEditor = { start };
})();
