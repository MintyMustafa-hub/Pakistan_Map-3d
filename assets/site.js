/* Shared behaviour for both pages: themes, header menus, side panel, notes, the Explore index and search. */
const SITE = (() => {
  const $ = id => document.getElementById(id), root = document.documentElement, body = document.body;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const css = n => getComputedStyle(root).getPropertyValue('--' + n).trim();
  const listeners = {skin: [], layout: [], fonts: []}, on = (k, f) => listeners[k].push(f), fire = k => listeners[k].forEach(f => f());

  /* ---- themes (colours are in themes.css) ---- */
  const SKINS = {Light: [['daylight', 'Daylight', 'Clean and official'], ['oldatlas', 'Old Atlas', 'Engraved, on old paper'], ['poster', 'Poster', 'Big, flat and bold'], ['multan', 'Multan Blue', 'Glazed blue tilework'], ['survey', 'Field Survey', 'Contour lines and a grid'], ['blossom', 'Hunza Blossom', 'Soft spring pinks']],
    Dark: [['night', 'Night', 'Moonlight and city lights'], ['truckart', 'Truck Art', 'Loud, painted, hand-lettered'], ['arabian', 'Arabian Sea', 'Deep water, depth lines'], ['neon', 'Neon City', 'Glowing lines on black'], ['blueprint', 'Blueprint', 'White ink, drafting paper'], ['karakoram', 'Karakoram Dusk', 'Last sun on the peaks']]};
  const media = matchMedia('(prefers-color-scheme: dark)');
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  const side = s => Object.keys(SKINS).find(g => SKINS[g].some(k => k[0] === s));
  const valid = s => ({light: 'daylight', dark: 'night'}[s] || (side(s) ? s : null));   // light/dark: choices saved by the earlier version
  /* "Match my device" goes between the last light theme and the last dark theme that were picked. */
  const auto = () => { const g = media.matches ? 'Dark' : 'Light', s = get('atlas-' + g); return side(s) === g ? s : g === 'Dark' ? 'night' : 'daylight'; };
  let choice = valid(get('atlas-theme'));
  const fonts = () => document.fonts ? Promise.all(['sans', 'serif', 'lf', 'wf'].flatMap(n => ['400', '600', '800', 'italic 600'].map(w => document.fonts.load(w + ' 20px ' + getComputedStyle(root).getPropertyValue('--' + n).replace(/var\(--(\w+)\)/, (m, k) => css(k)))))).catch(() => {}) : Promise.resolve();
  function applySkin() {
    root.dataset.skin = choice || auto();
    document.querySelectorAll('.skin').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.skin === root.dataset.skin)));
    $('skinAuto').setAttribute('aria-pressed', String(!choice));
    $('skinAuto').textContent = choice ? 'Match my device’s light or dark mode' : 'Matching your device’s light or dark mode';
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = css('pn');
    fire('skin'); fire('layout');
    const now = root.dataset.skin; fonts().then(() => { if (now === root.dataset.skin) fire('fonts'); });   // label sizes change once the theme's lettering has arrived
  }
  function setSkin(s) { choice = s; put('atlas-theme', s); if (s) put('atlas-' + side(s), s); applySkin(); }
  media.addEventListener('change', () => { if (!choice) applySkin(); });
  /* the theme cards: a small map from the same province outlines, simplified */
  const mini = '<svg viewBox="0 -4 205 78" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path style="fill:var(--sea)" d="M0-4h206v80H0z"/><path style="fill:var(--land);stroke:var(--line-soft);stroke-width:.6" d="M0-5h207v80H106l-6-7-13 3-7-9-21 3-14-2-20-7-25-3z"/><g style="stroke:var(--line);stroke-width:.8;stroke-linejoin:round"><path style="fill:var(--sindh)" d="M84 61L81 65L83 66L84 70L87 71L90 70L90 68L100 68L98 61L96 59L96 56L93 55L96 50L95 47L89 47L84 50L83 56z"/><path style="fill:var(--baloch)" d="M81 65L84 61L83 56L84 50L93 47L94 45L97 34L95 29L90 31L88 29L85 31L86 32L82 32L80 34L80 39L74 41L63 42L55 40L59 45L64 48L64 53L66 53L66 56L60 58L59 64L80 62L80 61L81 64z"/><path style="fill:var(--punjab)" d="M93 47L96 50L103 49L110 39L116 33L115 29L119 27L111 23L111 18L109 21L108 19L106 19L103 23L100 24L101 27L99 32L96 35z"/><path style="fill:var(--kpk)" d="M97 33L99 32L102 23L103 23L106 18L109 19L111 16L113 14L112 11L107 9L109 5L112 4L107 4L103 6L101 8L103 11L100 16L100 18L95 18L97 22L93 23L92 28L93 29L95 29z"/><path style="fill:var(--gb)" d="M120 15L125 14L130 11L122 8L121 5L118 3L112 4L113 5L110 5L107 7L107 9L109 9L112 12z"/><path style="fill:var(--ajk)" d="M114 13L110 17L111 23L114 25L113 20L114 19L112 16L114 14L120 15z"/><path style="fill:var(--kashmir)" d="M119 27L113 22L114 18L113 18L113 15L121 16L136 8L140 10L139 15L137 16L137 18L134 18L135 22L137 22L137 26L132 26L132 25L128 24L125 22L121 24L121 26z"/></g><path d="M119-1l-3 9-9 8-6 12-5 6-7 9-8 3-6 14-8 4" style="fill:none;stroke:var(--cpec);stroke-width:2.2;stroke-dasharray:5 3"/></svg>';
  $('skinGrid').innerHTML = Object.keys(SKINS).map(g => '<h3>' + g + '</h3><div class="skins">' + SKINS[g].map(([s, n, d]) => '<button type="button" class="skin" data-skin="' + s + '"><i>' + mini + '</i><b>' + n + '</b><small>' + d + '</small></button>').join('') + '</div>').join('');
  document.querySelectorAll('.skin').forEach(b => b.onclick = () => setSkin(b.dataset.skin));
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
  function raw(closed) {
    const W = innerWidth, H = innerHeight, top = $('hdr').offsetHeight + +css('strip'), p = $('panel'), s = closed ?? body.classList.contains('shut');
    if (phone()) return [0, top, W, H - (s ? 60 : p.offsetHeight)];
    return [s ? 0 : p.offsetLeft + p.offsetWidth, top, W, H];
  }
  function free(closed) { const f = raw(closed), i = +css('fi'); return [f[0] + i, f[1] + i, f[2] - i, f[3] - i]; }   // less the theme's own border around the map

  /* the decorative frame some themes draw around the map follows the free area */
  const frame = document.createElement('div'); frame.id = 'frame'; body.append(frame);
  on('layout', () => { const f = raw(); [f[0], f[1], innerWidth - f[2], innerHeight - f[3]].forEach((v, i) => frame.style.setProperty('--f' + i, v + 'px')); });
  addEventListener('resize', () => fire('layout'));

  /* ---- names ---- */
  const KEEP = {'LOC': 1, 'QTTA': 1, 'CASA-1000': 1, 'U.A.E.': 1, 'CPEC': 1, 'UAE': 'United Arab Emirates'};
  const nice = t => KEEP[t] ? (KEEP[t] === 1 ? t : KEEP[t]) : t === t.toUpperCase() && /[A-Z]{3}/.test(t) ? t.toLowerCase().replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase()).replace(/ Of /g, ' of ') : t;
  const URDU = {Pakistan: 'پاکستان', Punjab: 'پنجاب', Sindh: 'سندھ', Balochistan: 'بلوچستان', 'Khyber Pakhtunkhwa': 'خیبر پختونخوا', 'Gilgit-Baltistan': 'گلگت بلتستان', Kashmir: 'کشمیر', Islamabad: 'اسلام آباد', Karachi: 'کراچی', Lahore: 'لاہور', Quetta: 'کوئٹہ', Peshawar: 'پشاور', Gilgit: 'گلگت', Muzaffarabad: 'مظفر آباد', Hyderabad: 'حیدرآباد', Multan: 'ملتان', Faisalabad: 'فیصل آباد', Gwadar: 'گوادر', Rawalpindi: 'راولپنڈی', Sialkot: 'سیالکوٹ', Sukkur: 'سکھر',
    Indus: 'دریائے سندھ', Jhelum: 'دریائے جہلم', Chenab: 'دریائے چناب', Ravi: 'دریائے راوی', Sutlej: 'دریائے ستلج', Beas: 'دریائے بیاس', 'Swat R.': 'دریائے سوات', 'Kabul R.': 'دریائے کابل', Panjnad: 'پنجند',
    'Arabian Sea': 'بحیرہ عرب', 'Khyber Pass': 'درۂ خیبر', 'Bolan Pass': 'درۂ بولان', 'Khunjerab Pass': 'درۂ خنجراب', 'Thar Desert': 'صحرائے تھر', 'Gwadar Port': 'گوادر بندرگاہ', India: 'بھارت', China: 'چین', Iran: 'ایران', Afghanistan: 'افغانستان'};

  /* ---- notes ----
     n: {title, kind, facts:[[k,v]], lead, sections:[[heading, text]], html, wiki, go(), prev, next, open(item)} */
  function note(n) {
    const t = nice(n.title), u = URDU[t], f = n.facts || [], long = f.some(r => r[1].length > 75);
    $('t-notes').innerHTML = '<article class="note">' + (n.kind ? '<p class="kind">' + esc(n.kind) + '</p>' : '') + '<h2>' + esc(t).replace(/(\d) m$/, '$1 <span style="text-transform:none">m</span>') + '</h2>' + (u ? '<p class="ur" lang="ur">' + u + '</p>' : '') +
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
    $('rows').innerHTML = sections.map(([h, rows]) => '<h3>' + esc(h) + '</h3><div class="set2">' + rows.map(r => {
      const sw = r.line ? '<span class="sw ln" aria-hidden="true">' + r.line + '</span>' : '<span class="sw" aria-hidden="true" style="background:' + r.fill + '"></span>';
      return r.k ? '<button type="button" class="row" data-k="' + r.k + '">' + (r.line || r.fill ? sw : '') + esc(r.label) + '<span class="tg" aria-hidden="true"></span></button>' : '<div class="row">' + sw + esc(r.label) + '</div>';
    }).join('') + '</div>').join('');
    $('rows').onclick = e => { const b = e.target.closest('button[data-k]'); if (b) { state[b.dataset.k] = state[b.dataset.k] ? 0 : 1; change(); } };
  }
  const syncLayers = state => document.querySelectorAll('#rows button[data-k]').forEach(b => b.setAttribute('aria-pressed', String(!!state[b.dataset.k])));

  /* phones start with the whole map in view; larger screens start with the panel open */
  if (phone()) shut(); else open('notes');
  applySkin();
  return {$, esc, css, on, open, shut, free, phone, nice, note, index, layers, syncLayers, line, tab: () => tab, dark: () => css('dark') === '1'};
})();
