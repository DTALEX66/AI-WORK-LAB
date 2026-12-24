// SPDX-License-Identifier: MIT
// Source-level DOM projection only; not a substitute for Chromium or native host evidence.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
const source=readFileSync(process.argv[2]??new URL('../handoffs.ts',import.meta.url),'utf8');
const start=source.indexOf('const observedAttemptStates:'),end=source.indexOf('function downloadFile(',start);
assert.ok(start>=0&&end>start);
const script=stripTypeScriptTypes(source.slice(start,end).replace('export function unifiedObservation','function unifiedObservation')+'\nglobalThis.make=unifiedObservation;');
const project='a'.repeat(32), id1='1'.repeat(32),id2='2'.repeat(32);
const at='2026-12-23T12:00:00Z';
let target;
class N{
 constructor(tag,attrs={},...children){this.tag=tag;this.attrs={...attrs};this.children=children;this.hidden=attrs.hidden===true;this.disabled=!!attrs.disabled;this.value=attrs.value??'';this.onclick=attrs.onclick;this.onchange=attrs.onchange}
 setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]??null}
 replaceChildren(...children){this.children=children}
 append(...children){this.children.push(...children)}
 set textContent(t){this.children=[String(t)]}get textContent(){return this.children.map(c=>c instanceof N?c.textContent:String(c??'')).join(' ')}
 focus(){target=this}
}
const el=(...a)=>new N(...a);
const walk=(n,f)=>[...(f(n)?[n]:[]),...n.children.filter(x=>x instanceof N).flatMap(x=>walk(x,f))];
const find=(n,f)=>walk(n,f)[0];
const cls=(n,c)=>String(n.attrs.class??'').split(' ').includes(c);
const tick=()=>new Promise(r=>setImmediate(r));
const row=(id,updated_at)=>({task_id:id,project_id:project,title:'同名任务',kind:'design',lifecycle:'OPEN',updated_at,current_attempt_id:null});
async function setup(rows,wrong=false,extra={}){
 const requests=[];
 const api=async path=>{requests.push(path);
  if(path==='/v1/projects')return{unified:[{project_id:project,display_name:'合成项目'}]};
  if(path==='/v1/tasks')return{tasks:rows};
  const selected=rows.find(r=>path.endsWith(r.task_id));if(!selected)throw Error(path);
  return{...selected,task_id:wrong?'9'.repeat(32):selected.task_id,attempts:[],results:[],external_observation:null,...extra};
 };
 const ctx=vm.createContext({el,api,field:(label,n)=>el('label',{},label,n),option:(v,t)=>el('option',{value:v},t),taskKinds:{},stageLabels:{draft:'草稿',research:'调研'},lifecycleLabels:{OPEN:'开放'},taskIsClosed:()=>false,isWorkRecord:()=>false,pageLink:(p,t)=>'#/handoff?task='+t,recordLink:()=>'',resultLink:()=>'',errMsg:String,URLSearchParams});
 vm.runInContext(script,ctx);
 const p=ctx.make(false);await tick();await tick();
 return {p,requests,tasks:()=>walk(p,n=>cls(n,'observation-task')),inspect:()=>find(p,n=>cls(n,'observation-inspector')),workspace:()=>find(p,n=>cls(n,'observation-workspace'))};
}
const tests=[
 ['same-title rows expose two real IDs and timestamps',async()=>{let x=await setup([row(id1,at),row(id2,'')]);let t=x.tasks();assert.equal(t.length,2);assert.deepEqual(t.map(n=>n.attrs['data-task-id']),[id2,id1]);assert.ok(t[0].textContent.includes(id2.slice(0,8)+'…'));assert.ok(t[1].textContent.includes(id1.slice(0,8)+'…'));assert.ok(t[0].textContent.includes('时间未核对'));assert.equal(find(t[1],n=>n.tag==='time').attrs.datetime,at);assert.ok(t[1].textContent.includes('账本 · 开放'))}],
 ['selected exact identity and close restores focus, no extra detail request',async()=>{let x=await setup([row(id1,at),row(id2,at)]);let t=x.tasks()[1];await t.onclick();await tick();let v=x.inspect();assert.equal(v.hidden,false);assert.equal(x.workspace().attrs['data-inspecting'],'true');assert.equal(t.attrs['aria-pressed'],'true');assert.ok(v.textContent.includes(id1));assert.ok(!v.textContent.includes(id2));assert.ok(v.textContent.includes('不能据此确认运行'));assert.equal(x.requests.filter(p=>p.endsWith(id1)).length,1);let close=find(v,n=>n.tag==='button'&&n.textContent==='清除选择');close.onclick();assert.equal(v.hidden,true);assert.equal(x.workspace().attrs['data-inspecting'],'false');assert.equal(t.attrs['aria-pressed'],'false');assert.equal(target,t)}],
 ['switching record resets only inspector scroll while selected row and identity remain exact',async()=>{let x=await setup([row(id1,at),row(id2,at)]);await x.tasks()[0].onclick();await tick();x.inspect().scrollTop=650;await x.tasks()[1].onclick();await tick();assert.equal(x.inspect().scrollTop,0);assert.ok(x.inspect().textContent.includes(id1));assert.ok(!x.inspect().textContent.includes(id2));assert.equal(x.tasks()[1].getAttribute('aria-pressed'),'true');x.inspect().scrollTop=250;await x.tasks()[1].onclick();await tick();assert.equal(x.inspect().scrollTop,250)}],
 ['wrong detail identity fails closed before approval',async()=>{let x=await setup([row(id1,at)],true);await x.tasks()[0].onclick();await tick();assert.ok(x.inspect().textContent.includes('任务或当前尝试已变化'));assert.ok(!x.inspect().textContent.includes('当前授权有效'))}],
 ['historical PASS cannot imply current acceptance; only valid timestamp rendered',async()=>{
  const aid='3'.repeat(32),rid='4'.repeat(32),sha='abc';
  const attempts=[{attempt_id:aid,execution_state:'RESULT_RECEIVED',data_origin:'test'}],results=[{attempt_id:aid,result_id:rid,content_sha256:sha,verifications:[{axis:'technical',result_id:rid,subject_fingerprint:sha,outcome:'PASS',current_validity:'CURRENT',evidence_refs:[]},{axis:'professional',result_id:rid,subject_fingerprint:'wrong',outcome:'PASS',current_validity:'CURRENT'},null]}];
  let x=await setup([row(id1,at)],false,{attempts,results,acceptance:{design_project_state:{history:[{at,from_stage:'draft',to_stage:'research',reason:'recorded source'},{at:'unknown',from_stage:'research',to_stage:'draft',reason:'invalid event'}]}}});
  await x.tasks()[0].onclick();await tick();const h=find(x.inspect(),n=>cls(n,'studio-history-section'));assert.ok(h);
  assert.ok(h.textContent.includes('测试记录'));assert.ok(h.textContent.includes('证据引用未读回'));assert.ok(h.textContent.includes('与当前固定成果不符'));assert.ok(h.textContent.includes('历史核验格式未核对'));assert.ok(h.textContent.includes('1 条阶段记录'));assert.ok(!h.textContent.includes('invalid event'));assert.equal(walk(h,n=>n.tag==='time').length,1);assert.equal(find(h,n=>n.tag==='time').attrs.datetime,at);
 }],
 ['honest empty queue has no selected task or invented runtime status',async()=>{let x=await setup([]);assert.equal(x.tasks().length,0);assert.equal(x.inspect().hidden,true);assert.ok(x.p.textContent.includes('当前没有任务记录'));assert.ok(x.p.textContent.includes('已读回：此范围没有任务记录'))}]
];
let failures=0;for(const [name,test]of tests){try{await test();console.log('PASS',name)}catch(e){failures++;console.log('FAIL',name,e.message)}}console.log((tests.length-failures)+'/'+tests.length);if(failures)process.exitCode=1;
