import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const oldMode = process.argv.includes('--old');
const handoffs = readFileSync(new URL('../handoffs.ts', import.meta.url),'utf8');
const vendor = oldMode ? '' : readFileSync(new URL('../vendor/open-design/project-split-layout.ts', import.meta.url),'utf8');
const source = handoffs.slice(handoffs.indexOf('const videoInspectorKey'), handoffs.indexOf('function fixedVideoPlayer'));
const compiled = stripTypeScriptTypes(vendor.replaceAll('export ', '') + '\n' + source + '\nglobalThis.render=videoInspectorLayout;');
function setup({ width=1200, focused=true, saved, throws=false }={}) {
  const storage=new Map(saved ? [['aiwork:video-inspector-width:v1',saved]] : []);
  const observers=[], mutations=[], raf=[];
  class N {
    constructor(tag, attrs={}, ...children) { Object.assign(this,attrs); this.tag=tag; this.children=children; this.attrs={}; this.dataset={}; this.props=new Map(); this.style={setProperty:(k,v)=>this.props.set(k,v),removeProperty:k=>this.props.delete(k)}; }
    prepend(n){this.children.unshift(n)}; setAttribute(k,v){this.attrs[k]=v}
    contains(x){return x===this}; focus(){document.activeElement=this};
    closest(){return this.focused?this:null};
  }
  const document={activeElement:null,body:{}};
  const localStorage={getItem:k=>{if(throws)throw Error(); return storage.get(k)??null},setItem:(k,v)=>{if(throws)throw Error();storage.set(k,v)}, removeItem:k=>{if(throws)throw Error();storage.delete(k)}};
  const el=(...args)=>new N(...args);
  class RO{constructor(fn){this.fn=fn;observers.push(this)} observe(){} disconnect(){this.dead=true}}
  class MO{constructor(fn){this.fn=fn;mutations.push(this)} observe(){} disconnect(){this.dead=true}}
  const context=vm.createContext({el,document,localStorage,ResizeObserver:RO,MutationObserver:MO,
    requestAnimationFrame:fn=>raf.push(fn),getComputedStyle:()=>({display:'grid',columnGap:'16px',paddingLeft:'0px',paddingRight:'0px'})});
  vm.runInContext(compiled,context);
  const content=new N('div'), inspector=new N('div');
  content.clientWidth=width;content.isConnected=true;content.focused=focused;content.dataset.reviewResult='fixed-result';
  context.render(content,inspector,'v1'); raf.forEach(x=>x());
  const toolbar=content.children[0],toggle=toolbar.children.at(-1),controls=toolbar.children.find(x=>x.class==='handoff-review-width');
  const slider=controls?.children[1], reset=controls?.children[2];
  const resize=w=>{content.clientWidth=w;observers.forEach(x=>x.fn())};
  const pixel=()=>Number.parseInt(content.props.get('--aiwork-review-inspector-width'),10);
  const change=w=>{slider.value=String(w);slider.oninput()};
  return {storage,observers,mutations,content,inspector,document,toggle,controls,slider,reset,resize,pixel,change};
}
const tests=[
 ['existing toggle/identity',()=>{const x=setup();assert.equal(x.inspector.id,'handoff-video-inspector-fixed-result');x.document.activeElement=x.inspector;x.toggle.onclick();assert.equal(x.inspector.hidden,true);assert.equal(x.document.activeElement,x.toggle);x.toggle.onclick();assert.equal(x.inspector.hidden,false)}],
 ['default width/label',()=>{const x=setup();assert.equal(x.pixel(),460);assert.equal(x.slider.attrs['aria-valuetext'],'460 像素');assert.equal(x.controls.hidden,false)}],
 ['resize preserves 400px media minimum',()=>{const x=setup({width:850,saved:'900'});assert.equal(x.pixel(),434);assert.equal(x.slider.max,'434');assert.equal(x.storage.get('aiwork:video-inspector-width:v1'),'900')}],
 ['wider host restores previous preference',()=>{const x=setup({width:850,saved:'900'});x.resize(2000);assert.equal(x.pixel(),900)}],
 ['width persistence and reset',()=>{const x=setup();x.change(600);assert.equal(x.pixel(),600);assert.equal(x.storage.get('aiwork:video-inspector-width:v1'),'600');x.reset.onclick();assert.equal(x.pixel(),460);assert.equal(x.storage.size,0)}],
 ['stack without hiding review controls',()=>{const x=setup({width:700});assert.equal(x.content.dataset.inspectorLayout,'stacked');assert.equal(x.controls.hidden,true);assert.equal(x.inspector.hidden,false);x.resize(1200);assert.equal(x.content.dataset.inspectorLayout,'split');assert.equal(x.controls.hidden,false)}],
 ['invalid storage ignored',()=>{for(const val of ['Infinity','500oops','-1','100000000000000000000'])assert.equal(setup({saved:val}).pixel(),460)}],
 ['storage blocked session-only',()=>{const x=setup({throws:true});x.change(600);assert.equal(x.pixel(),600);x.reset.onclick();assert.equal(x.pixel(),460)}],
 ['inline route stays unchanged until focused',()=>{const x=setup({focused:false});assert.equal(x.controls.hidden,true);x.content.focused=true;x.mutations[0].fn();assert.equal(x.pixel(),460);assert.equal(x.controls.hidden,false)}],
 ['collapse hides slider and keeps width',()=>{const x=setup({saved:'600'});x.toggle.onclick();assert.equal(x.controls.hidden,true);x.toggle.onclick();assert.equal(x.controls.hidden,false);assert.equal(x.pixel(),600)}],
 ['navigation removes observers',()=>{const x=setup();x.content.isConnected=false;x.mutations[0].fn();assert.equal(x.observers[0].dead,true);assert.equal(x.mutations[0].dead,true)}],
 ['bad input cannot rewrite preference',()=>{const x=setup({saved:'600'});for(const w of [1,9999,NaN,345.5])x.change(w);assert.equal(x.storage.get('aiwork:video-inspector-width:v1'),'600')}],
];
let failed=0;for(const [label,test] of tests){try{test();console.log('PASS',label)}catch(e){failed++;console.log('FAIL',label,e.message)}}console.log(tests.length-failed+'/'+tests.length);if(failed)process.exitCode=1;
