import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import { webcrypto, createHash } from 'node:crypto';
import vm from 'node:vm';
const old = process.argv.includes('--old');
const handoffs = readFileSync(new URL('../handoffs.ts', import.meta.url),'utf8');
const vendor = old ? '' : readFileSync(new URL('../vendor/freeframe/compare-time.ts',import.meta.url),'utf8');
const src = handoffs.slice(handoffs.indexOf('function videoTime'),handoffs.indexOf('const videoInspectorKey'))
 + handoffs.slice(handoffs.indexOf('function fixedVideoPlayer'),handoffs.indexOf('function queueTask'));
const code = stripTypeScriptTypes(vendor.replaceAll('export ','')+'\n'+src+'\nglobalThis.single=fixedVideoPlayer;globalThis.compare=typeof fixedVideoComparison==="function"?fixedVideoComparison:undefined;');
function setup() {
  const calls=[], urls=[], revoked=[], observers=[];
  let badSha=false;
  class N {
    constructor(tag,attrs={},...children){Object.assign(this,attrs);this.tag=tag;this.children=children;this.attrs={};this.dataset=Object.fromEntries(Object.entries(attrs).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),v]));this.style={setProperty:(k,v)=>{this.style[k]=v}};this.listeners={};this.isConnected=true;this.hidden=false;
      if(tag==='video'){this.readyState=0;this.currentTime=0;this.duration=NaN;this.paused=true;this.seekable={length:0};}}
    append(...n){this.children.push(...n)}
    replaceChildren(...n){const detach=node=>{if(typeof node==='string')return;node.isConnected=false;node.children.forEach(detach)};for(const old of this.children)detach(old);this.children=n}
    setAttribute(k,v){this.attrs[k]=v}
    removeAttribute(k){delete this[k]}
    addEventListener(e,fn){(this.listeners[e]??=[]).push(fn)}
    emit(e){this['on'+e]?.();for(const fn of this.listeners[e]??[])fn()}
    pause(){this.paused=true;this.emit('pause')}
    load(){this.loadCalls=(this.loadCalls??0)+1;this.readyState=0;this.emit('emptied')}
    focus(){}
  }
  const el=(...args)=>new N(...args);
  const field=(n,input)=>el('label',{},n,input),option=(value,n)=>el('option',{value},n),fold=(n,...children)=>el('details',{},n,...children);
  const action=(n,fn)=>el('button',{onclick:fn},n);
  const rows=[7000,3000,5000].map((d,i)=>{const data=Buffer.from('synthetic bytes '+i);return {result_id:'R'+i,raw:{filename:'clip'+i+'.mp4',returnedVideo:{role:'returned_video',media_type:'video/mp4',sha256:'sha256:'+createHash('sha256').update(data).digest('hex'),byte_size:data.length,duration_ms:d,width:100,height:100}},data};});
  const api=async path=>{calls.push(path);const row=rows.find(x=>path.includes('/'+x.result_id+'?'));assert.ok(row);return {result_id:row.result_id,video:{...row.raw.returnedVideo},content_base64:badSha?Buffer.alloc(row.data.length).toString('base64'):row.data.toString('base64')}};
  class MO {constructor(fn){this.fn=fn;observers.push(this)}observe(){}disconnect(){}}
  const document={body:{},activeElement:null};
  const context=vm.createContext({el,field,option,fold,action,api,document,crypto:webcrypto,Blob,atob,URL:{createObjectURL:()=>{const v='blob:'+urls.length;urls.push(v);return v},revokeObjectURL:v=>revoked.push(v)},MutationObserver:MO,requestAnimationFrame:()=>{},openReviewStage:()=>{}});
  vm.runInContext(code,context);
  const walk=(n,fn)=>{if(typeof n==='string')return undefined;if(fn(n))return n;for(const child of n.children){const hit=walk(child,fn);if(hit)return hit}};
  const byText=(n,t)=>walk(n,x=>x.tag==='button'&&x.children.includes(t));
  const compare=()=>{assert.equal(typeof context.compare,'function');const root=context.compare({results:rows},action);
    const left=walk(root,x=>x['aria-label']==='左侧固定视频'),right=walk(root,x=>x['aria-label']==='右侧固定视频');
    const shared=walk(root,x=>x['aria-label']==='两版共同经过时间（毫秒）'),output=walk(root,x=>x.class==='handoff-video-compare-grid');
    const actual=walk(root,x=>x.class==='handoff-compare-hint'),requested=walk(root,x=>x.tag==='output');
    const open=()=>byText(root,'打开两版审片').onclick();
    const players=()=>output.children.map(p=>walk(p,x=>x.tag==='video'));
    const load=async i=>byText(output.children[i],'读取此固定视频').onclick();
    const metadata=(i,d,end=d,start=0)=>{const p=players()[i];p.duration=d;p.readyState=1;p.seekable={length:1,start:()=>start,end:()=>end};p.emit('loadedmetadata');};
    const seek=ms=>{shared.value=String(ms);shared.oninput()};
    return {root,left,right,shared,output,actual,requested,open,players,load,metadata,seek};};
  return {context,rows,action,compare,calls,urls,revoked,byText,walk,corrupt:()=>{badSha=true}};
}
const tests=[
 ['existing single fixed reader validates bytes',async()=>{const x=setup(),v=x.context.single(x.rows[0],x.action);await x.byText(v.panel,'读取此固定视频').onclick();assert.deepEqual(x.calls,['/v1/results/R0?view=returned-video']);assert.equal(x.urls.length,1)}],
 ['explicit distinct fixed pair, no auto-read',()=>{const x=setup(),c=x.compare();assert.equal(c.left.value,'R1');assert.equal(c.right.value,'R2');c.open();assert.equal(c.players().length,2);assert.equal(x.calls.length,0);assert.equal(c.shared.disabled,true)}],
 ['same version refused without fallback',()=>{const x=setup(),c=x.compare();c.left.value='R2';c.open();assert.equal(c.players().length,0);assert.equal(c.shared.disabled,true)}],
 ['exact read paths, metadata and seekable overlap',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);c.metadata(0,2.9,2.8);assert.equal(c.shared.disabled,true);await c.load(1);c.metadata(1,5.1,4.6);assert.deepEqual(x.calls,['/v1/results/R1?view=returned-video','/v1/results/R2?view=returned-video']);assert.equal(c.shared.disabled,false);assert.equal(c.shared.max,'2800');c.seek(1250);assert.deepEqual(c.players().map(p=>p.currentTime),[1.25,1.25]);assert.match(c.actual.textContent,/不证明画面或帧同步/)}],
 ['digest mismatch never grants readiness',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);c.metadata(0,3);x.corrupt();await assert.rejects(c.load(1),/字节核验/);c.metadata(1,5);assert.equal(c.shared.disabled,true)}],
 ['declared duration remains upper bound',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);await c.load(1);c.metadata(0,10);c.metadata(1,12);assert.equal(c.shared.max,'3000');c.seek(3001);assert.deepEqual(c.players().map(p=>p.currentTime),[0,0])}],
 ['nonzero seekable start is blocked',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);await c.load(1);c.metadata(0,3,3,.3);c.metadata(1,5);assert.equal(c.shared.disabled,true)}],
 ['changing pair invalidates old callbacks',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);await c.load(1);c.metadata(0,3);c.metadata(1,5);const former=c.players();c.left.value='R0';c.left.onchange();assert.equal(c.shared.disabled,true);former[0].emit('timeupdate');assert.equal(c.shared.disabled,true);c.open();assert.equal(c.players().length,2);assert.equal(c.shared.disabled,true)}],
 ['independent playback stated and common seek pauses',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);await c.load(1);c.metadata(0,3);c.metadata(1,5);c.players()[0].paused=false;c.players()[0].emit('play');assert.match(c.actual.textContent,/独立播放中/);c.seek(1000);assert.ok(c.players().every(p=>p.paused));assert.match(c.actual.textContent,/不证明画面或帧同步/)}],
 ['decode failure revokes shared availability',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);await c.load(1);c.metadata(0,3);c.metadata(1,5);c.players()[0].emit('error');assert.equal(c.shared.disabled,true)}],
 ['switch releases old playing pair synchronously',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);await c.load(1);c.metadata(0,3);c.metadata(1,5);const old=c.players();old.forEach(p=>{p.paused=false;p.emit('play')});c.left.value='R0';c.left.onchange();assert.ok(old.every(p=>p.paused));assert.ok(old.every(p=>!p.src&&p.loadCalls===1));assert.equal(x.revoked.length,2);assert.equal(c.shared.disabled,true)}],
 ['reopening the same pair releases old decoders',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);c.metadata(0,3);const former=c.players();former[0].paused=false;c.open();assert.ok(former.every(p=>p.paused));assert.equal(former[0].loadCalls,1);assert.equal(x.revoked.length,1);assert.equal(c.shared.disabled,true);assert.notEqual(c.players()[0],former[0])}],
 ['old in-flight fixed read cannot recreate source after switching',async()=>{const x=setup(),c=x.compare();c.open();const old=c.players();const pending=c.load(0);c.left.value='R0';c.left.onchange();await pending;assert.equal(x.urls.length,0);assert.equal(old[0].src,undefined);assert.ok(old[0].paused);assert.equal(c.shared.disabled,true)}],
 ['rejected seek is disclosed',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);await c.load(1);c.metadata(0,3);c.metadata(1,5);Object.defineProperty(c.players()[1],'currentTime',{get:()=>0,set:()=>{throw Error('seek rejected')}});c.seek(1500);assert.match(c.actual.textContent,/至少一侧没有接受定位请求/)}],
];
tests.push(
 ['unsupported callback is honest',async()=>{const x=setup(),c=x.compare();c.open();await c.load(0);const frame=x.walk(c.output.children[0],n=>n.class==='handoff-video-frame-proof');assert.equal(frame.dataset.frameState,'unsupported');assert.equal(frame.dataset.frameMs,undefined)}],
 ['disclosure retains precise SHA and zoom preserves nodes',()=>{const x=setup(),c=x.compare();c.open();const old=c.players();const checksum=x.walk(c.output.children[0],n=>n.class==='handoff-video-checksum');assert.ok(checksum.children[0].children[0].length<30);assert.equal(checksum.children[1].children[0],x.rows[1].raw.returnedVideo.sha256);const zoom=x.walk(c.root,n=>n['aria-label']==='双版预览缩放');zoom.value='150';zoom.onchange();assert.equal(c.output.dataset.zoom,'150');assert.deepEqual(c.players(),old)}],
 ['presented timestamp and invalidated callback after switching',async()=>{const x=setup(),c=x.compare();c.open();const v=c.players()[0];let next=0, callbacks=new Map(),canceled=[];v.requestVideoFrameCallback=cb=>{callbacks.set(++next,cb);return next};v.cancelVideoFrameCallback=id=>{canceled.push(id);callbacks.delete(id)};await c.load(0);c.metadata(0,3);v.readyState=2;const frame=x.walk(c.output.children[0],n=>n.class==='handoff-video-frame-proof');v.currentTime=1.25;const cb=callbacks.get(next);cb(300,{mediaTime:1.2});assert.equal(frame.dataset.frameMs,'1200');assert.equal(frame.dataset.frameState,'presented');const stale=callbacks.get(next);c.left.value='R0';c.left.onchange();assert.ok(canceled.length>=1);stale(600,{mediaTime:2});assert.equal(frame.dataset.frameState,'unavailable');assert.equal(frame.dataset.frameMs,undefined)}]
);
tests.push(
 ['marker remains disabled until verified source and continuous seekable range, then seeks only same player',async()=>{const x=setup();const r=x.rows[0];r.result_id='a'.repeat(32);r.content_sha256='b'.repeat(64);r.verifications=[{verification_id:'1'.repeat(32),result_id:r.result_id,subject_fingerprint:r.content_sha256,axis:'professional',outcome:'PENDING',checks:{revision_requested:true,video_range:{start_ms:2250,end_ms:5750,sha256:r.raw.returnedVideo.sha256}}}];const v=x.context.single(r,x.action);const m=x.walk(v.panel,n=>n['data-review-marker']);assert.equal(m.disabled,true);const p=v.previewPlayer;await x.byText(v.panel,'读取此固定视频').onclick();p.duration=7;p.readyState=1;p.seekable={length:1,start:()=>0,end:()=>3};p.emit('loadedmetadata');assert.equal(m.disabled,true);p.seekable={length:1,start:()=>0,end:()=>7};p.emit('progress');assert.equal(m.disabled,false);p.paused=false;p.currentTime=1.2;m.onclick();assert.equal(p.paused,true);assert.equal(p.currentTime,2.25);assert.deepEqual(x.calls,['/v1/results/'+r.result_id+'?view=returned-video']);v.disposePreview();assert.equal(m.disabled,true);const before=p.currentTime;m.onclick();assert.equal(p.currentTime,before);assert.equal(x.revoked.length,1)}],
 ['wrong marker source does not expose navigation button although history is counted',()=>{const x=setup();const r=x.rows[0];r.result_id='a'.repeat(32);r.content_sha256='b'.repeat(64);r.verifications=[{verification_id:'1'.repeat(32),result_id:'d'.repeat(32),subject_fingerprint:r.content_sha256,axis:'professional',outcome:'PENDING',checks:{revision_requested:true,video_range:{start_ms:2250,end_ms:5750,sha256:r.raw.returnedVideo.sha256}}}];const v=x.context.single(r,x.action);assert.equal(x.walk(v.panel,n=>n['data-review-marker']),undefined);const panel=x.walk(v.panel,n=>n.class==='review-marker-panel');assert.ok(panel);assert.ok(panel.children.some(n=>n.children?.includes('有 1 条时码未核对，未提供定位。')))}]
);
let failures=0;for(const [name,fn] of tests){try{await fn();console.log('PASS',name)}catch(e){failures++;console.log('FAIL',name,e.message)}}console.log(tests.length-failures+'/'+tests.length);if(failures)process.exitCode=1;
