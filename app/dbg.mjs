const t=(await (await fetch('http://localhost:9222/json')).json());const g=t.find(x=>x.type==='page');
const w=new WebSocket(g.webSocketDebuggerUrl);let id=0;const wait=new Map();
w.onmessage=m=>{const d=JSON.parse(m.data);if(d.method==='Debugger.paused'){console.log('PAUSED');for(const f of d.params.callFrames.slice(0,14))console.log('  ',f.functionName,f.url.split('/').pop()||'index',f.location.lineNumber+1,f.location.columnNumber);w.send(JSON.stringify({id:++id,method:'Debugger.resume'}))}if(wait.has(d.id)){wait.get(d.id)(d);wait.delete(d.id)}};
const send=(method,params={})=>new Promise(r=>{const i=++id;wait.set(i,r);w.send(JSON.stringify({id:i,method,params}));setTimeout(()=>r('timeout '+method),6000)});
await new Promise(r=>w.onopen=r);const S=ms=>new Promise(r=>setTimeout(r,ms));
console.log('enable',JSON.stringify(await send('Debugger.enable')).slice(0,120));
for(let i=0;i<4;i++){console.log('pause',JSON.stringify(await send('Debugger.pause')).slice(0,80));await S(2500)}
console.log(JSON.stringify(await send('Runtime.evaluate',{expression:'JSON.stringify([innerWidth,innerHeight,devicePixelRatio,window.__painted,document.readyState,navigator.userAgent,performance.now()])',returnByValue:true})).slice(0,500));
process.exit();
