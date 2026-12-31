const t=(await (await fetch('http://localhost:9222/json')).json());const g=t.find(x=>x.type==='page');
const w=new WebSocket(g.webSocketDebuggerUrl);let id=0;const wait=new Map();w.onmessage=m=>{const d=JSON.parse(m.data);if(wait.has(d.id)){wait.get(d.id)(d);wait.delete(d.id)}};
const send=(method,params={})=>new Promise(r=>{const i=++id;wait.set(i,r);w.send(JSON.stringify({id:i,method,params}));setTimeout(()=>r('timeout'),40000)});
await new Promise(r=>w.onopen=r);const S=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:'(async()=>{const raf=()=>new Promise(r=>requestAnimationFrame(r));'+e+'})()',awaitPromise:true,returnByValue:true});return JSON.stringify(r.result?.result?.value??r.result?.exceptionDetails?.exception?.description??r)};
const PANEL=`const d=DOC,p=d.getElementById('panel');let t=performance.now(),n=0,done=0;d.querySelector('#tabs button[data-t=explore]').click();const goal=()=>new DOMMatrix(d.defaultView.getComputedStyle(p).transform).m42;while(performance.now()-t<20000){await raf();n++;if(n>1&&Math.abs(goal())<1){done=performance.now()-t;break}}let k=0,u=performance.now();while(performance.now()-u<3000){await raf();k++}d.defaultView.SITE?.shut?.();return {panelOpenMs:Math.round(done),framesDuring:n,fpsAfter:Math.round(k/3)}`;
const SW=(sel,doc)=>`const t=performance.now();${doc}.querySelector('${sel}').click();await raf();await raf();await raf();return Math.round(performance.now()-t)`;
const F="document.querySelector('iframe').contentDocument";
await ev("document.getElementById('guideOk').click()");await S(2000);
console.log('PERF atlas panel',await ev(PANEL.replace('DOC','document')));await ev('SITE.shut()');await S(2000);
for(const k of [1,2]){console.log('PERF to trade ms',await ev(SW('#navTrade','document')));await S(2500);
if(k===1)console.log('PERF trade panel, map stopped',await ev(PANEL.replace('DOC',F)));await S(2500);
console.log('PERF to atlas ms',await ev(SW('nav.pages a',F)));await S(2500)}
await ev(SW('#navTrade','document'));await ev("document.body.classList.remove('covered');window.drawMap&&window.drawMap();");await S(2500);
console.log('PERF trade panel, map running under it',await ev(PANEL.replace('DOC',F)));
await send('Page.navigate',{url:'https://localhost/traderoutes.html'});await S(8000);
console.log('PERF trade panel, page on its own as in version 1.0',await ev(PANEL.replace('DOC','document')));
const n=await (async()=>{const a=Date.now();await send('Page.enable');await send('Page.navigate',{url:'https://localhost/'});await S(300);for(;;){if(await ev('return window.__painted===true')==='true')break;await S(200)}return Date.now()-a})();console.log('PERF open atlas ms',n);
process.exit();
