/* Copies the website (the folder above) into www/ and adds the few lines that only the app needs.
   The website's own files are never changed. */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(app, '..');
const www = join(app, 'www');

rmSync(www, { recursive: true, force: true });
mkdirSync(join(www, 'app'), { recursive: true });
for (const f of ['assets', 'data', 'image', 'vendor']) cpSync(join(site, f), join(www, f), { recursive: true });
cpSync(join(site, 'privacy.html'), join(www, 'privacy.html'));
cpSync(join(app, 'node_modules/@capacitor/core/dist/capacitor.js'), join(www, 'app/capacitor.js'));
cpSync(join(app, 'src/shell.js'), join(www, 'app/shell.js'));

/* Replaces exactly one match, so that a change to the website that breaks this step stops the build. */
function one(html, find, put, page) {
  const n = html.split(find).length - 1;
  if (n !== 1) throw new Error(`${page}: expected one match for ${find}, found ${n}`);
  return html.replace(find, () => put);
}

for (const page of ['index.html', 'traderoutes.html']) {
  let html = readFileSync(join(site, page), 'utf8');
  /* The app stores restrict payment links to outside websites, so the chai link stays on the website only.
     They also require a privacy page that can be opened from inside the app, which takes its place in the menu. */
  const chai = html.match(/<a [^>]*id="navChai"[^>]*>.*?<\/a>/s);
  if (!chai) throw new Error(`${page}: chai link not found`);
  html = one(html, chai[0], '<a href="privacy.html"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6z"/></svg>Privacy</a>', page);
  if (page === 'index.html') {
    /* Most of the 3D map's start-up time goes on testing points against every border. Points outside a border's
       bounding box are never inside it, so skip those: the result is the same. */
    html = one(html, 'function inRing(lo, la, ring) {\n', `function inRing(lo, la, ring) {
    let b = ring.box;
    if (!b) {
        b = ring.box = [Infinity, Infinity, -Infinity, -Infinity];
        for (const p of ring) b[0] = Math.min(b[0], p[0]), b[1] = Math.min(b[1], p[1]), b[2] = Math.max(b[2], p[0]), b[3] = Math.max(b[3], p[1]);
    }
    if (lo < b[0] || lo > b[2] || la < b[1] || la > b[3]) return false;
`, page);
    /* The map stops drawing while another page covers it. shell.js starts it again. */
    html = one(html, 'function frame() {\n    requestAnimationFrame(frame);\n', `function frame() {
    if (document.body.classList.contains('covered')) { window.drawMap = frame; return; }
    requestAnimationFrame(frame);
`, page);
    html = one(html, '</body>', '<script src="app/capacitor.js"></script><script src="app/shell.js"></script></body>', page);
  } else {
    /* This page runs in a frame over the 3D map, and shell.js in the 3D map looks after it. */
    html = one(html, '</body>', '<script>window.SITE = SITE</script></body>', page);
  }
  writeFileSync(join(www, page), html);
}
console.log('www/ is ready');
