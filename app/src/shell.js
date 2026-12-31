/* Runs only inside the app, in the 3D map's page. It
   - keeps both maps open, so switching between them is instant: Trade Routes and Privacy are frames laid over the 3D map;
   - matches the phone's status bar to the theme;
   - gives the back button its usual behaviour. */
(() => {
  const { registerPlugin, SystemBars, Capacitor } = capacitorExports;
  const App = registerPlugin('App');
  const Shell = registerPlugin('AtlasShell');
  const root = document.documentElement, hdr = document.getElementById('hdr');
  const TRADE = 'traderoutes.html', PRIVACY = 'privacy.html';

  /* keeps the closed panel's text out of the strip under the tab bar, behind the phone's own navigation bar */
  const PANEL = '@media (max-width:819px) and (orientation:portrait){body.shut .pane{visibility:hidden}}';
  document.head.insertAdjacentHTML('beforeend', '<style>' + PANEL +
    '.over{position:fixed;inset:0;z-index:100;width:100%;height:100%;border:0;background:var(--bg);visibility:hidden}.over.on{visibility:visible}' +
    'body.covered>:not(.over){visibility:hidden!important}' +
    '#insets{position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}</style>');
  const probe = document.createElement('div');
  probe.id = 'insets';
  document.body.append(probe);

  /* ---- pages over the 3D map ---- */
  const frames = {};
  let current = null;   // the page on top, or null for the 3D map

  /* A frame is not told where the notch and the phone's bars are, so pass the sizes on. */
  function insets() {
    const c = getComputedStyle(probe);
    for (const p in frames) {
      const d = frames[p].contentDocument;
      if (!d || !d.body) continue;
      for (const [name, side] of [['--st', 'Top'], ['--sr', 'Right'], ['--sb', 'Bottom'], ['--sl', 'Left']]) d.documentElement.style.setProperty(name, c['padding' + side]);
      if (p === PRIVACY) d.body.style.padding = c.padding;
      frames[p].contentWindow.dispatchEvent(new Event('resize'));
    }
  }

  function load(page) {
    if (frames[page]) return;
    const f = frames[page] = document.createElement('iframe');
    f.className = 'over';
    f.title = page === TRADE ? 'Trade routes' : 'Privacy';
    f.onload = () => {
      const d = f.contentDocument;
      d.head.insertAdjacentHTML('beforeend', '<style>' + PANEL + '</style>');
      d.addEventListener('click', links);
      insets();
      theme();
    };
    f.src = page;
    document.body.append(f);
  }

  function show(page) {
    if (page) load(page);
    for (const p in frames) frames[p].classList.toggle('on', p === page);
    for (const e of document.body.children) e.inert = page ? e !== frames[page] : e.classList.contains('over');
    if (current === PRIVACY && page !== PRIVACY) { frames[PRIVACY].remove(); delete frames[PRIVACY]; }
    current = page;
    /* the covered 3D map is hidden and stops drawing, which leaves the phone's full speed to the page on top */
    document.body.classList.toggle('covered', !!page);
    if (!page && window.drawMap) { const draw = window.drawMap; window.drawMap = null; drawn = ''; draw(); }   // an empty `drawn` (in the 3D map's own code) asks for a fresh picture
  }

  /* Links between the app's own pages switch frames. All other links go through the main page, which opens the browser. */
  function links(e) {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href === './' || href === TRADE || href === PRIVACY) {
      e.preventDefault();
      closePops(a.ownerDocument);
      show(href === './' ? null : href);
    } else if (a.ownerDocument !== document && /^https?:/.test(href)) {
      e.preventDefault();
      const out = Object.assign(document.createElement('a'), { href, target: '_blank', rel: 'noopener noreferrer' });
      document.body.append(out);
      out.click();
      out.remove();
    }
  }
  document.addEventListener('click', links);
  const closePops = d => d.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

  /* ---- themes: a choice made on one map is applied to the other ---- */
  function theme() {
    let saved = null;
    try { saved = localStorage.getItem('atlas-theme'); } catch (e) {}
    for (const d of [document, frames[TRADE] && frames[TRADE].contentDocument]) {
      if (!d || !d.getElementById('skinAuto')) continue;
      const auto = d.getElementById('skinAuto');
      if (!saved && auto.getAttribute('aria-pressed') !== 'true') auto.click();
      if (saved && d.documentElement.dataset.skin !== saved) { const b = d.querySelector('.skin[data-skin="' + saved + '"]'); if (b) b.click(); }
    }
  }
  addEventListener('storage', e => { if (e.key === 'atlas-theme') theme(); });

  /* any CSS colour, or the first colour of a gradient, as [r, g, b] */
  const rgb = c => (c.match(/rgba?\(([^)]+)\)/) || [, '255,255,255'])[1].split(/[ ,/]+/).slice(0, 3).map(Number);

  async function bars() {
    const s = getComputedStyle(hdr);
    const c = rgb(s.backgroundImage === 'none' ? s.backgroundColor : s.backgroundImage);
    const dark = c[0] * .299 + c[1] * .587 + c[2] * .114 < 140;
    await SystemBars.setStyle({ style: dark ? 'DARK' : 'LIGHT' });
    /* older Android web views cannot draw behind the bars, so the window behind them takes the header's colour */
    if (Capacitor.getPlatform() === 'android') await Shell.setBackground({ color: '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('') });
  }
  SITE.on('skin', () => { bars(); theme(); });
  bars();

  /* an iPhone reports the size of its notch only after the page is laid out, so lay it out again when the header grows */
  new ResizeObserver(() => { dispatchEvent(new Event('resize')); insets(); }).observe(hdr);
  new ResizeObserver(insets).observe(probe, { box: 'border-box' });

  App.addListener('backButton', () => {
    const w = current ? frames[current].contentWindow : window, d = w.document, site = current ? w.SITE : SITE;
    if (d.querySelector('.pop:not([hidden])')) return closePops(d);
    if (site && site.phone() && !d.body.classList.contains('shut')) return site.shut();
    if (current) return show(null);
    App.minimizeApp();
  });

  /* Trade Routes is prepared in the background, once the 3D map has been drawn. */
  setTimeout(() => load(TRADE), 1000);
})();
