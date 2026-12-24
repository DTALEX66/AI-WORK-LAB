// SPDX-License-Identifier: MIT
// Drives the exact production renderer with controlled asynchronous replies and a minimal DOM.
// This is a targeted source regression, not browser or live-service acceptance.
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import fs from 'node:fs';

function extract(source) {
  const start=source.indexOf('export async function renderKnowledgeLibrary');
  const end=source.indexOf('// ---------------------------------------------------------------------------', start);
  if(start<0||end<0) throw Error('production renderer not found');
  return source.slice(start,end).trimEnd().replace(/^export /,'');
}
function node(tag, attrs={}, ...children) {
  const n={tag,attrs,children:[],value:typeof attrs.value==='string'?attrs.value:'',hidden:Boolean(attrs.hidden),disabled:Boolean(attrs.disabled),dataset:attrs.dataset??{}};
  n.append=(...xs)=>{n.children.push(...xs);if(tag==='select' && !n.value && n.children[0]?.tag==='option')n.value=n.children[0].value};
  n.replaceChildren=(...xs)=>{n.children=[];n.append(...xs)};
  n.scrollIntoView=()=>{};
  n.setAttribute=(key,value)=>{n.attrs[key]=String(value)};
  n.removeAttribute=key=>{delete n.attrs[key]};
  n.focus=()=>{n.focused=true};
  n.querySelectorAll=selector=>{
    if(selector!=='.kb-open') throw Error('fixture selector unsupported '+selector);
    const selected=[];
    function visit(x){if(!x||typeof x==='string')return;
      if((x.attrs.class??'').split(' ').includes('kb-open'))selected.push(x);
      for(const c of x.children)visit(c)}
    visit(n);return selected;
  };

  Object.defineProperty(n,'options',{get:()=>n.children.filter(x=>x?.tag==='option')});
  for (const [key,val] of Object.entries(attrs)) if(key.startsWith('on'))n[key]=val;
  n.append(...children);
  return n;
}
function descend(n,pred){if(!n||typeof n==='string')return null;if(pred(n))return n;for(const c of n.children){const r=descend(c,pred);if(r)return r}return null}
function txt(n){return typeof n==='string'?n:n?.children?.map(txt).join('')??''}
const tick=()=>new Promise(r=>setImmediate(r));
function row(id){return {knowledge_entry_id:id, entry_type:'PROMPT', title:id,summary:'summary', target_tools:[], matched_fields:[], matched_terms:[], recommended_is_latest:false,recommended_revision:null,revision:1,status:'ACTIVE',source_version:'1',license:'MIT',license_status:'KNOWN'}}
function ans(ids, {next=null,q='',offset=0,total=ids.length}={}){return {entryTypes:[],licenseStates:[],entries:ids.map(row),filters:{type:'',domain:'',task:'',target:''},index:{indexed:total,rows:total},total,strategy:'BROWSE',query:q,next_offset:next,does_not_say:[],offset}}
function detail(id){return {knowledge_entry_id:id,current:{entry_type:'PROMPT',title:id}}}
async function setup(source) {
  const target=node('div'), reqs=[];
  const defer=(kind,path,body)=>new Promise((resolve,reject)=>reqs.push({kind,path,body,resolve,reject}));
  const ctx={
    URLSearchParams, window:{location:{hash:'#/knowledge?scope=prompt'}}, hashCondition:()=> 'prompt',
    el:node,en:(x)=>x,
    apiOrEmpty:(path)=>defer('list',path), api:(path,body)=>defer(body?'write':'detail',path,body),
    OFFLINE:{knowledgeLibrary:{}},shapeNotice:(x)=>x.testMissing?'shape missing':'',disconnectedNotice:(x)=>x.testOffline?'offline':'',errMsg:(e)=>String(e.message??e),
    KB_FIELD_LABELS:{},KB_STRATEGY_MEANING:{},
    relatedViews:()=>node('div'),
    kbDetailPanel:(d,v,actions)=>{const n=node('section',{},'DETAIL:'+d.knowledge_entry_id);n.actions=actions;return n},
    knowledgeFormPanel:()=>node('div')
  };
  vm.createContext(ctx);
  vm.runInContext(stripTypeScriptTypes(extract(source),{mode:'strip'})+'\nthis.render=renderKnowledgeLibrary;',ctx);
  const initial=ctx.render(target);
  assert.equal(reqs.length,1);reqs[0].resolve({...ans(['A','B']),filters:{type:'PROMPT'}});await initial;
  const byId=id=>descend(target,n=>n.attrs.id===id);
  const list=()=>txt(byId('kb-results'));
  const current=()=>txt(byId('kb-detail-content'));
  const detailNode=()=>descend(byId('kb-detail-content'),n=>!!n.actions);
  const clickRow=id=>{let b=descend(byId('kb-results'),n=>n.tag==='button'&&txt(n)===id);assert.ok(b,'missing '+id);b.onclick()};
  const search=q=>{byId('kb-query').value=q;descend(target,n=>n.tag==='form').onsubmit({preventDefault(){}})};
  const more=()=>{const b=descend(byId('kb-more'),n=>n.tag==='button');assert.ok(b);b.onclick()};
  const last=()=>reqs.at(-1);
  const respond=(r,answer)=>r.resolve({...answer,filters:{type:'PROMPT'}});
  return {target,reqs,byId,list,current,detailNode,clickRow,search,more,last,respond,close:()=>descend(target,n=>n.attrs['aria-label']==='关闭条目详情').onclick()};
}
async function run(source) {
 const out=[];
 const cases=[
  ['closed inspector rejects an outstanding detail read and returns list focus',async t=>{
   assert.equal(t.byId('kb-detail').hidden,true);
   t.clickRow('A');const pending=t.last();assert.equal(t.byId('kb-detail').hidden,false);
   t.close();assert.equal(t.byId('kb-detail').hidden,true);
   pending.resolve(detail('A'));await tick();assert.equal(t.current(),'');
   assert.equal(t.byId('kb-detail').hidden,true);
   const focused=descend(t.byId('kb-results'),n=>n.dataset?.knowledgeEntry==='A');
   assert.equal(focused.focused,true);
   t.clickRow('B');t.last().resolve(detail('B'));await tick();assert.equal(t.current(),'DETAIL:B');
   t.close();assert.equal(t.byId('kb-detail').hidden,true);assert.equal(t.current(),'');
  }],
  ['switching knowledge entry resets only its inspector scroll',async t=>{t.clickRow('A');t.last().resolve(detail('A'));await tick();t.byId('kb-detail').scrollTop=650;t.clickRow('B');assert.equal(t.byId('kb-detail').scrollTop,0);t.last().resolve(detail('B'));await tick();assert.equal(t.current(),'DETAIL:B');t.byId('kb-detail').scrollTop=250;t.clickRow('B');t.last().resolve(detail('B'));await tick();assert.equal(t.byId('kb-detail').scrollTop,250);assert.equal(t.reqs.filter(r=>r.kind==='write').length,0)}],
  ['detail: A late success cannot overwrite B',async t=>{
   t.clickRow('A');const a=t.last();t.clickRow('B');const b=t.last();b.resolve(detail('B'));await tick();a.resolve(detail('A'));await tick();assert.equal(t.current(),'DETAIL:B');
  }],
  ['detail: A late failure cannot erase B',async t=>{
   t.clickRow('A');const a=t.last();t.clickRow('B');t.last().resolve(detail('B'));await tick();a.reject(Error('late-A'));await tick();assert.equal(t.current(),'DETAIL:B');
  }],
  ['detail: wrong identity cannot expose wrong write controls',async t=>{
   t.clickRow('A');t.last().resolve(detail('B'));await tick();assert.equal(t.detailNode(),null);assert.match(t.current(),/所选条目/);
  }],
  ['list: older success cannot replace newer search',async t=>{
   t.search('old');const a=t.last();t.search('new');t.respond(t.last(),ans(['NEW'],{q:'new'}));await tick();t.respond(a,ans(['OLD'],{q:'old'}));await tick();assert.match(t.list(),/NEW/);assert.doesNotMatch(t.list(),/OLD/);
  }],
  ['list: older HTTP rejection cannot erase newer search',async t=>{
   t.search('old');const a=t.last();t.search('new');t.respond(t.last(),ans(['NEW'],{q:'new'}));await tick();a.reject(Error('old unavailable'));await tick();assert.match(t.list(),/NEW/);assert.doesNotMatch(txt(t.byId('kb-results')),/old unavailable/);
  }],
  ['pagination: late page cannot contaminate a new search',async t=>{
   t.search('x');t.respond(t.last(),ans(['X'],{q:'x',next:50,total:2}));await tick();t.more();const p=t.last();assert.match(p.path,/offset=50/);t.search('y');t.respond(t.last(),ans(['Y'],{q:'y'}));await tick();t.respond(p,ans(['STALE_PAGE'],{q:'x',offset:50,total:2}));await tick();assert.match(t.list(),/Y/);assert.doesNotMatch(t.list(),/STALE_PAGE/);
  }],
  ['pagination: changed unsubmitted filters start clean first page',async t=>{
   t.search('x');t.respond(t.last(),ans(['X'],{q:'x',next:50,total:2}));await tick();t.byId('kb-query').value='new';t.more();const r=t.last();assert.match(r.path,/q=new/);assert.match(r.path,/offset=0/);t.respond(r,ans(['NEW'],{q:'new'}));await tick();assert.doesNotMatch(t.list(),/X/);
  }],
  ['pagination: double click does not duplicate request',async t=>{
   t.search('x');t.respond(t.last(),ans(['X'],{q:'x',next:50,total:2}));await tick();const count=t.reqs.length;t.more();t.more();assert.equal(t.reqs.length,count+1);t.respond(t.last(),ans(['PAGE2'],{q:'x',offset:50,total:2}));await tick();assert.match(t.list(),/PAGE2/);
  }],
  ['write readback: judgment for A cannot reopen it after B',async t=>{
   t.clickRow('A');t.last().resolve(detail('A'));await tick();const judgement=t.detailNode().actions.judge({kind:'RECOMMENDATION',revision:1});const write=t.last();assert.equal(write.kind,'write');t.clickRow('B');t.last().resolve(detail('B'));await tick();write.resolve({});await tick();const relist=t.last();assert.equal(relist.kind,'list');t.respond(relist,ans(['A','B']));await tick();assert.notEqual(t.last().kind,'detail','stale judgement reopened A');await judgement;assert.equal(t.current(),'DETAIL:B');
  }],
  ['unreadable latest prompt still exposes its verified history only',async t=>{
   t.clickRow('A');t.last().resolve({knowledge_entry_id:'A',current:null,latest_revision:3,revisions:[{revision:3,entry_type:'PROMPT',readable:false}]});await tick();assert.equal(t.current(),'DETAIL:A');
  }],
  ['unreadable non-prompt or duplicate rows cannot open prompt scope',async t=>{
   t.clickRow('A');t.last().resolve({knowledge_entry_id:'A',current:null,latest_revision:3,revisions:[{revision:3,entry_type:'METHOD',readable:false}]});await tick();assert.equal(t.detailNode(),null);
   t.clickRow('B');t.last().resolve({knowledge_entry_id:'B',current:null,latest_revision:3,revisions:[{revision:3,entry_type:'PROMPT',readable:false},{revision:3,entry_type:'PROMPT',readable:false}]});await tick();assert.equal(t.detailNode(),null);
  }],
  ['negative control: ordinary current search/detail/pagination works',async t=>{
   t.search('normal');t.respond(t.last(),ans(['A'],{q:'normal',next:50,total:2}));await tick();t.more();assert.match(t.last().path,/offset=50/);t.respond(t.last(),ans(['B'],{q:'normal',offset:50,total:2}));await tick();assert.match(t.list(),/A/);assert.match(t.list(),/B/);t.clickRow('B');t.last().resolve(detail('B'));await tick();assert.equal(t.current(),'DETAIL:B');
  }],
  ['known empty intrinsic prompt scope offers explicit create/import and does not write',async t=>{
   t.search('');t.respond(t.last(),ans([]));await tick();const area=descend(t.target,n=>(n.attrs.class??'').includes('studio-empty-actions'));assert.match(txt(area),/当前没有已存提示词/);assert.match(txt(area),/新增提示词/);assert.match(txt(area),/导入条目/);assert.equal(t.reqs.filter(r=>r.kind==='write').length,0);assert.match(t.list(),/当前没有条目/);
  }],
  ['empty user query offers clear only; missing shape offers reread only',async t=>{
   t.search('miss');t.respond(t.last(),ans([],{q:'miss'}));await tick();let area=descend(t.target,n=>(n.attrs.class??'').includes('studio-empty-actions'));assert.match(txt(area),/清除筛选/);assert.doesNotMatch(txt(area),/新增提示词/);
   t.search('');t.respond(t.last(),{...ans([]),testMissing:true});await tick();assert.match(txt(area),/清单未完整核对/);assert.match(txt(area),/重新读取/);assert.doesNotMatch(txt(area),/新增提示词/);assert.match(t.list(),/未核对完整清单/);assert.equal(t.reqs.filter(r=>r.kind==='write').length,0);
  }],
  ['offline or failed reply does not promote to an empty library',async t=>{
   t.search('');t.respond(t.last(),{...ans([]),testOffline:true});await tick();let area=descend(t.target,n=>(n.attrs.class??'').includes('studio-empty-actions'));assert.match(txt(area),/重新读取/);assert.doesNotMatch(txt(area),/新增提示词/);
   t.search('');t.last().reject(Error('network unavailable'));await tick();assert.match(txt(area),/检索未完成/);assert.match(txt(area),/重新读取/);assert.doesNotMatch(txt(area),/新增提示词/);assert.equal(t.reqs.filter(r=>r.kind==='write').length,0);
  }],
  ['negative control: latest explicit failure remains visible',async t=>{
   t.clickRow('A');t.last().reject(Error('current fail'));await tick();assert.match(t.current(),/current fail/);
   t.search('unavailable');t.last().reject(Error('current list fail'));await tick();assert.equal(t.list(),'');
  }],
 ];
 for(const [name,test] of cases){
   try{const t=await setup(source);await test(t);out.push({name,pass:true})}
   catch(e){out.push({name,pass:false,why:e.message})}
 }
 return out;
}
const source=fs.readFileSync(process.argv[2]??new URL('../shell.ts',import.meta.url),'utf8');
const out=await run(source);console.log(JSON.stringify(out,null,2));if(out.some(x=>!x.pass))process.exitCode=1;
