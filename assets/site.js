/* Shared behaviour for both pages: themes, header menus, side panel, notes, the Explore index and search. */
const SITE = (() => {
  const $ = id => document.getElementById(id), root = document.documentElement, body = document.body;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const css = n => getComputedStyle(root).getPropertyValue('--' + n).trim();
  const listeners = {skin: [], layout: []}, on = (k, f) => listeners[k].push(f), fire = k => listeners[k].forEach(f => f());

  /* ---- themes (colours are in themes.css) ---- */
  const SKINS = [['daylight', 'Daylight'], ['night', 'Night'], ['parchment', 'Old Atlas'], ['karakoram', 'Karakoram'], ['deosai', 'Deosai'], ['arabian', 'Arabian Sea'], ['multan', 'Multan Blue'], ['truckart', 'Truck Art']];
  const media = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem('atlas-theme'); } catch (e) { return null; } };
  const valid = s => ({light: 'daylight', dark: 'night'}[s] || (SKINS.some(k => k[0] === s) ? s : null));   // light/dark: choices saved by the earlier version
  let choice = valid(saved());
  function applySkin() {
    root.dataset.skin = choice || (media.matches ? 'night' : 'daylight');
    document.querySelectorAll('.skin').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.s === choice)));
    $('skinAuto').setAttribute('aria-pressed', String(!choice));
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = css('pn');
    fire('skin');
  }
  function setSkin(s) { choice = s; try { s ? localStorage.setItem('atlas-theme', s) : localStorage.removeItem('atlas-theme'); } catch (e) {} applySkin(); }
  media.addEventListener('change', () => { if (!choice) applySkin(); });
  $('skinGrid').innerHTML = SKINS.map(([s, n]) => '<button type="button" class="skin" data-s="' + s + '"><i></i><b>' + n + '</b></button>').join('');
  const now = root.dataset.skin;
  document.querySelectorAll('.skin').forEach(b => {   // each card is a small map drawn in that theme's own colours
    root.dataset.skin = b.dataset.s; const c = getComputedStyle(root), v = n => c.getPropertyValue('--' + n);
    b.firstChild.innerHTML = '<svg viewBox="0 0 170 46" preserveAspectRatio="none"><path fill="' + v('sea') + '" d="M0 0h170v46H0z"/><path fill="' + v('land') + '" d="M0 0h170v14l-20 6-10 26h-14l-16-14-30 2-40-6-40 4z"/><path fill="' + v('baloch') + '" d="M36 10h34l4 12-6 9-40-3z"/><path fill="' + v('sindh') + '" d="M74 22l16 1 4 10-26-2z"/><path fill="' + v('punjab') + '" d="M70 10l12-8 20 2-8 19-20-1z"/><path fill="' + v('kpk') + '" d="M82 2l6-2h16l-2 4z"/><path fill="' + v('pn') + '" d="M130 0h40v46h-40z"/><path stroke="' + v('tx') + '" stroke-width="3" d="M138 13h24"/><path stroke="' + v('mut') + '" stroke-width="2" d="M138 22h24M138 28h18"/><path fill="' + v('ac') + '" d="M138 34h16v6h-16z"/></svg>';
    b.onclick = () => setSkin(b.dataset.s);
  });
  if (now) root.dataset.skin = now;
  $('skinAuto').onclick = () => setSkin(null);

  /* ---- pop-ups ---- */
  const pops = [['skinBtn', 'skins'], ['navBtn', 'navDrop']];
  const closePops = () => pops.forEach(([b, p]) => { $(p).hidden = true; $(b).setAttribute('aria-expanded', 'false'); });
  pops.forEach(([b, p]) => $(b).onclick = () => { const open = $(p).hidden; closePops(); if (open) { $(p).hidden = false; $(b).setAttribute('aria-expanded', 'true'); } });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.pop,#skinBtn,#navBtn')) closePops(); }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closePops();
    if (e.key === '/' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); search(); }
  });

  /* ---- panel ---- */
  const phone = () => matchMedia('(max-width:819px) and (orientation:portrait)').matches;
  const tabs = [...document.querySelectorAll('#tabs button')];
  let tab = 'notes';
  function open(t) {
    tab = t; body.classList.remove('shut');
    tabs.forEach(b => { const s = b.dataset.t === t; b.setAttribute('aria-selected', String(s)); $('t-' + b.dataset.t).hidden = !s; });
    $('hidePanel').setAttribute('aria-label', 'Hide panel'); fire('layout');
  }
  function shut() { body.classList.add('shut'); $('hidePanel').setAttribute('aria-label', 'Show panel'); fire('layout'); }
  tabs.forEach(b => b.onclick = () => phone() && tab === b.dataset.t && !body.classList.contains('shut') ? shut() : open(b.dataset.t));
  $('hidePanel').onclick = () => body.classList.contains('shut') ? open(tab) : shut();
  function search() { open('explore'); $('find').focus(); $('find').select(); }
  $('searchBtn').onclick = search;
  /* The part of the window not covered by the header and panel: [left, top, right, bottom]. */
  function free(closed) {
    const W = innerWidth, H = innerHeight, top = $('hdr').offsetHeight, p = $('panel'), s = closed ?? body.classList.contains('shut');
    if (phone()) return [0, top, W, H - (s ? 60 : p.offsetHeight)];
    return [s ? 0 : p.offsetWidth, top, W, H];
  }

  /* ---- names ---- */
  const KEEP = {'LOC': 1, 'U.A.E.': 1, 'CPEC': 1, 'UAE': 'United Arab Emirates'};
  const nice = t => KEEP[t] ? (KEEP[t] === 1 ? t : KEEP[t]) : t === t.toUpperCase() && /[A-Z]{3}/.test(t) ? t.toLowerCase().replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase()).replace(/ Of /g, ' of ') : t;
  const URDU = {Pakistan: 'پاکستان', Punjab: 'پنجاب', Sindh: 'سندھ', Balochistan: 'بلوچستان', 'Khyber Pakhtunkhwa': 'خیبر پختونخوا', 'Gilgit-Baltistan': 'گلگت بلتستان', Kashmir: 'کشمیر', Islamabad: 'اسلام آباد', Karachi: 'کراچی', Lahore: 'لاہور', Quetta: 'کوئٹہ', Peshawar: 'پشاور', Gilgit: 'گلگت', Muzaffarabad: 'مظفر آباد', Hyderabad: 'حیدرآباد', Multan: 'ملتان', Faisalabad: 'فیصل آباد', Gwadar: 'گوادر', Rawalpindi: 'راولپنڈی', Sialkot: 'سیالکوٹ', Sukkur: 'سکھر',
    Indus: 'دریائے سندھ', Jhelum: 'دریائے جہلم', Chenab: 'دریائے چناب', Ravi: 'دریائے راوی', Sutlej: 'دریائے ستلج', Beas: 'دریائے بیاس', 'Swat R.': 'دریائے سوات', 'Kabul R.': 'دریائے کابل', Panjnad: 'پنجند',
    'Arabian Sea': 'بحیرہ عرب', 'Khyber Pass': 'درۂ خیبر', 'Bolan Pass': 'درۂ بولان', 'Khunjerab Pass': 'درۂ خنجراب', 'Thar Desert': 'صحرائے تھر', 'Gwadar Port': 'گوادر بندرگاہ', India: 'بھارت', China: 'چین', Iran: 'ایران', Afghanistan: 'افغانستان'};

  /* ---- notes ----
     n: {title, kind, facts:[[k,v]], lead, sections:[[heading, text]], html, wiki, go(), prev, next, open(item)} */
  function note(n) {
    const t = nice(n.title), u = URDU[t], f = n.facts || [], long = f.some(r => r[1].length > 75);
    $('t-notes').innerHTML = '<article class="note">' + (n.kind ? '<p class="kind">' + esc(n.kind) + '</p>' : '') + '<h2>' + esc(t) + '</h2>' + (u ? '<p class="ur" lang="ur">' + u + '</p>' : '') +
      (n.lead ? '<p class="lead">' + esc(n.lead) + '</p>' : '') +
      (f.length ? '<h3>Key facts</h3><dl' + (long ? ' class="long"' : '') + '>' + f.map(r => '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('') + '</dl>' : '') +
      (n.sections || []).map(s => '<h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p>').join('') + (n.html || '') +
      '<div class="acts">' + (n.go ? '<button type="button" class="b main" id="nGo">Show on map</button>' : '') + (n.wiki ? '<a class="b" href="' + esc(n.wiki) + '" target="_blank" rel="noopener noreferrer">Read more on Wikipedia</a>' : '') + '</div>' +
      (n.prev || n.next ? '<div class="near">' + (n.prev ? '<button type="button" id="nPrev">Previous<b>' + esc(nice(n.prev.t)) + '</b></button>' : '<span></span>') + (n.next ? '<button type="button" id="nNext">Next<b>' + esc(nice(n.next.t)) + '</b></button>' : '') + '</div>' : '') +
      (n.foot ? '<p class="foot">' + n.foot + '</p>' : '') + '</article>';
    $('t-notes').scrollTop = 0;
    if (n.go) $('nGo').onclick = n.go;
    if (n.prev) $('nPrev').onclick = () => n.open(n.prev);
    if (n.next) $('nNext').onclick = () => n.open(n.next);
  }

  /* ---- Explore: an index of everything on the map, with search. groups: [[name, [items]]], item: {t, note} ---- */
  function index(groups, pick) {
    const all = groups.flatMap(([g, items]) => items.map(i => ({i, g, key: (nice(i.t) + ' ' + g + ' ' + (URDU[nice(i.t)] || '')).toLowerCase()})));
    $('groups').innerHTML = groups.map(([g, items], k) => '<details class="grp"' + (k ? '' : ' open') + '><summary>' + esc(g) + '<span>' + items.length + '</span></summary><ul>' + items.map((i, j) => '<li><button type="button" data-k="' + k + ',' + j + '">' + esc(nice(i.t)) + (i.sub ? '<small>' + esc(i.sub) + '</small>' : '') + '</button></li>').join('') + '</ul></details>').join('');
    $('groups').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { const [k, j] = b.dataset.k.split(','); pick(groups[k][1][j]); } };
    const run = () => {
      const q = $('find').value.trim().toLowerCase(); $('groups').hidden = !!q; $('hits').hidden = !q; if (!q) return [];
      const r = all.filter(a => q.split(/\s+/).every(w => a.key.includes(w))).sort((a, b) => b.key.startsWith(q) - a.key.startsWith(q));
      $('hits').innerHTML = r.length ? r.map((a, k) => '<li><button type="button" data-h="' + k + '">' + esc(nice(a.i.t)) + '<small>' + esc(a.g) + '</small></button></li>').join('') : '<li>Nothing on this map matches “' + esc($('find').value.trim()) + '”. Try a city, river, peak or province.</li>';
      $('hits').onclick = e => { const b = e.target.closest('[data-h]'); if (b) pick(r[b.dataset.h].i); };
      return r;
    };
    $('find').oninput = run;
    $('find').onkeydown = e => { if (e.key === 'Enter') { const r = run(); if (r.length) { $('find').blur(); pick(r[0].i); } } };
  }

  /* ---- Layers: rows are {k, label, sw} switches, or plain key entries when k is missing ---- */
  const line = (c, w, dash) => '<svg viewBox="0 0 28 18"><path d="M0 9h28" stroke="' + c + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/></svg>';
  function layers(sections, state, change) {
    $('rows').innerHTML = sections.map(([h, rows]) => '<h3>' + esc(h) + '</h3>' + rows.map(r => {
      const sw = r.line ? '<span class="sw ln" aria-hidden="true">' + r.line + '</span>' : '<span class="sw" aria-hidden="true" style="background:' + r.fill + '"></span>';
      return r.k ? '<button type="button" class="row" data-k="' + r.k + '">' + (r.line || r.fill ? sw : '') + esc(r.label) + '<span class="tg" aria-hidden="true"></span></button>' : '<div class="row">' + sw + esc(r.label) + '</div>';
    }).join('')).join('');
    $('rows').onclick = e => { const b = e.target.closest('button[data-k]'); if (b) { state[b.dataset.k] = state[b.dataset.k] ? 0 : 1; change(); } };
  }
  const syncLayers = state => document.querySelectorAll('#rows button[data-k]').forEach(b => b.setAttribute('aria-pressed', String(!!state[b.dataset.k])));

  /* phones start with the whole map in view; larger screens start with the panel open */
  if (phone()) shut(); else open('notes');
  applySkin();
  return {$, esc, css, on, open, shut, free, phone, nice, note, index, layers, syncLayers, line, tab: () => tab, dark: () => css('dark') === '1'};
})();
