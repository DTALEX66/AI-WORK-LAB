import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const file=process.argv[2]??new URL('../motion.ts',import.meta.url).pathname;
const s=readFileSync(file,'utf8');const from=s.indexOf('function reducedMotion()'),b=s.indexOf('function move(',from),c=s.indexOf('const PARTICLE_COUNT'),d=s.indexOf('function particleMode()',c);
assert.ok(from>=0&&b>from&&c>b&&d>c);
const js=stripTypeScriptTypes(s.slice(from,b)+'\n'+s.slice(c,d).replace('export function mountAmbientParticles','function mountAmbientParticles')+'\nglobalThis.mount=mountAmbientParticles;');
function setup(){
 let next=1,draws=0;const callbacks=new Map(),events=new Set(),changes=new Set();
 const ctx={clearRect(){draws++},beginPath(){},arc(){},fill(){},globalAlpha:1,fillStyle:''};
 let canvas;
 const app={firstChild:null,getBoundingClientRect(){return{width:100,height:50}},insertBefore(el){canvas=el;el.parentElement=app;el.isConnected=true}};
 const preference={matches:false,addEventListener(t,f){assert.equal(t,'change');changes.add(f)},removeEventListener(t,f){changes.delete(f)}};
 const doc={visibilityState:'visible',querySelector(q){return q==='.app'?app:q==='canvas.motion-particles'?canvas??null:null},createElement(){return{parentElement:null,isConnected:false,setAttribute(){},getContext(){return ctx}}},addEventListener(t,f){assert.equal(t,'visibilitychange');events.add(f)},removeEventListener(t,f){events.delete(f)}};
 const window={devicePixelRatio:1,matchMedia(){return preference}};
 const g=vm.createContext({window,requestAnimationFrame:f=>{let id=next++;callbacks.set(id,f);return id},cancelAnimationFrame:id=>callbacks.delete(id)});
 vm.runInContext(js,g);
 function pump(t=16){const batch=[...callbacks];for(const [id,f]of batch){callbacks.delete(id);f(t)}}
 return{doc,preference,callbacks,events,changes,mount:live=>g.mount(doc,live),canvas:()=>canvas,draws:()=>draws,pump,visibility:v=>{doc.visibilityState=v;for(const f of [...events])f()},reduce:v=>{preference.matches=v;for(const f of [...changes])f()}};
}
const cases=[
 ['opt-in live has one loop and repeat mount cancels old loop',()=>{const t=setup();assert.equal(t.mount(true),'live');assert.equal(t.callbacks.size,1);t.mount(true);assert.equal(t.callbacks.size,1);assert.equal(t.events.size,1);assert.equal(t.changes.size,1);t.pump();assert.equal(t.callbacks.size,1)}],
 ['hidden scene stops CPU callbacks and resumes once',()=>{const t=setup();t.mount(true);t.visibility('hidden');assert.equal(t.callbacks.size,0);let d=t.draws();t.pump();assert.equal(t.draws(),d);t.visibility('visible');assert.equal(t.callbacks.size,1);t.visibility('visible');assert.equal(t.callbacks.size,1)}],
 ['reduced motion live switch stops and draws exactly one static frame',()=>{const t=setup();t.mount(true);let d=t.draws();t.reduce(true);assert.equal(t.callbacks.size,0);assert.equal(t.draws(),d+1);t.reduce(false);assert.equal(t.callbacks.size,1)}],
 ['detached canvas stops and unregisters listeners',()=>{const t=setup();t.mount(true);t.canvas().isConnected=false;t.pump();assert.equal(t.callbacks.size,0);assert.equal(t.events.size,0);assert.equal(t.changes.size,0)}],
 ['explicit static and initial reduced motion never schedule',()=>{const t=setup();t.mount(true);assert.equal(t.mount(false),'static');assert.equal(t.callbacks.size,0);assert.equal(t.events.size,0);t.reduce(true);assert.equal(t.mount(true),'static');assert.equal(t.callbacks.size,0)}]
];
let fail=0;for(const [name,test]of cases){try{test();console.log('PASS',name)}catch(e){fail++;console.log('FAIL',name,e.message)}}console.log((cases.length-fail)+'/'+cases.length);if(fail)process.exitCode=1;
