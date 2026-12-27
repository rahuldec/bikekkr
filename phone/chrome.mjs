// A headless Chrome acting as a phone, on a copy of the site served from this Mac. Pictures go to the folder in OUT, or a new temporary one.
import {spawn} from 'node:child_process';import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {createServer} from 'node:http';import {readFile} from 'node:fs';import {normalize} from 'node:path';import {fileURLToPath} from 'node:url';
const S=process.env.OUT??mkdtempSync(tmpdir()+'/bikekkr-'),SITE=fileURLToPath(new URL('../site/',import.meta.url)),TYPES={html:'text/html',js:'text/javascript',json:'application/json',jpg:'image/jpeg',png:'image/png',webp:'image/webp',mp3:'audio/mpeg'};
const host=()=>new Promise(r=>{const h=createServer((q,a)=>{const f=normalize(SITE+decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));if(!f.startsWith(normalize(SITE)))return a.writeHead(403).end();readFile(f,(e,d)=>e?a.writeHead(404).end():a.writeHead(200,{'content-type':TYPES[f.split('.').pop()]??'application/octet-stream'}).end(d))});h.listen(0,'127.0.0.1',()=>r(`http://127.0.0.1:${h.address().port}/`))});
const zz=ms=>new Promise(r=>setTimeout(r,ms));
export async function open({w=1280,h=720,mobile=false,scale=1,port=9377,limit=110000,url='',query=''}={}){
 url||=await host()+query;console.log('pictures in',S);
 const dir=mkdtempSync(S+'/prof-'),c=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+dir,'--no-first-run','--mute-audio','--autoplay-policy=no-user-gesture-required',`--window-size=${w},${h}`,'about:blank'],{stdio:'ignore'});
 const close=()=>{c.kill();setTimeout(()=>{try{rmSync(dir,{recursive:true,force:true})}catch{}process.exit(0)},700)};setTimeout(()=>{console.log('TIMEOUT');close()},limit).unref();
 let t;for(let i=0;i<50&&!t;i++){await zz(200);try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page')}catch{}}
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const W={};
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id)W[d.id](d);else if(d.method==='Runtime.exceptionThrown')console.log('EXC',d.params.exceptionDetails.exception?.description?.slice(0,500));else if(d.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(d.params.type))console.log('CON',d.params.args.map(a=>a.value??a.description).join(' ').slice(0,700))};
 const s=(method,params={})=>new Promise(r=>{W[++id]=r;ws.send(JSON.stringify({id,method,params}))});
 const js=async e=>{const r=await s('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true,replMode:true});return r.result.exceptionDetails?'ERR '+r.result.exceptionDetails.exception?.description?.slice(0,400):r.result.result.value};
 const shot=async(n,fmt='png')=>writeFileSync(`${S}/${n}.${fmt}`,Buffer.from((await s('Page.captureScreenshot',fmt==='png'?{format:'png'}:{format:'jpeg',quality:93})).result.data,'base64'));
 await s('Runtime.enable');await s('Page.enable');await s('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:scale,mobile});if(mobile)await s('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await s('Page.navigate',{url});
 for(let i=0;i<60;i++){await zz(400);if(await js("!!window.ride"))break}
 return {s,js,shot,close,zz,T:async(l,e)=>console.log(l,JSON.stringify(await js(e)))};
}
