/* Runs only inside the app: matches the phone's status bar to the theme, and gives the back button its usual behaviour. */
(() => {
  const { registerPlugin, SystemBars, Capacitor } = capacitorExports;
  const App = registerPlugin('App');
  const Shell = registerPlugin('AtlasShell');
  const root = document.documentElement;

  /* keeps the closed panel's text out of the strip under the tab bar, behind the phone's own navigation bar */
  document.head.insertAdjacentHTML('beforeend', '<style>@media (max-width:819px) and (orientation:portrait){body.shut .pane{visibility:hidden}}</style>');

  /* an iPhone reports the size of its notch only after the page is laid out, so lay it out again when the header grows */
  new ResizeObserver(() => dispatchEvent(new Event('resize'))).observe(document.getElementById('hdr'));

  /* any CSS colour, or the first colour of a gradient, as [r, g, b] */
  const rgb = c => (c.match(/rgba?\(([^)]+)\)/) || [, '255,255,255'])[1].split(/[ ,/]+/).slice(0, 3).map(Number);

  async function bars() {
    const s = getComputedStyle(document.getElementById('hdr'));
    const c = rgb(s.backgroundImage === 'none' ? s.backgroundColor : s.backgroundImage);
    const dark = c[0] * .299 + c[1] * .587 + c[2] * .114 < 140;
    await SystemBars.setStyle({ style: dark ? 'DARK' : 'LIGHT' });
    /* older Android web views cannot draw behind the bars, so the window behind them takes the header's colour */
    if (Capacitor.getPlatform() === 'android') await Shell.setBackground({ color: '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('') });
  }
  bars();
  SITE.on('skin', bars);

  App.addListener('backButton', () => {
    const pop = document.querySelector('.pop:not([hidden])');
    if (pop) return document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    if (SITE.phone() && !document.body.classList.contains('shut')) return SITE.shut();
    if (/traderoutes/.test(location.pathname)) return location.replace('./');
    App.minimizeApp();
  });
})();
