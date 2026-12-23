import assert from 'node:assert/strict';import vm from 'node:vm';import {stripTypeScriptTypes} from 'node:module';import {readFileSync} from 'node:fs';
const src=readFileSync(process.argv[2]??new URL('../handoffs.ts',import.meta.url),'utf8');
const part=src.slice(src.indexOf('let freshRequirement:'),src.indexOf('export function handoffQueue'));
class N{constructor(tag,attrs={},...children){this.tag=tag;Object.assign(this,attrs);this.children=children;this.value='';this.focused=false}focus(){this.focused=true}}
const window={location:{hash:''}},document={documentElement:{getAttribute:()=> 'aiwork-v3'}};
const ctx=vm.createContext({window,document,el:(...args)=>new N(...args),textBox:p=>new N('textarea',{placeholder:p}),field:(n,node)=>new N('label',{},n,node)});
vm.runInContext(stripTypeScriptTypes(part+'\nglobalThis.home=freshStart;globalThis.form=typeof freshDemandForm==="function"?freshDemandForm:undefined;globalThis.bind=typeof bindFreshRequirement==="function"?bindFreshRequirement:undefined;globalThis.text=typeof freshRequirementText==="function"?freshRequirementText:undefined;globalThis.draft=()=>freshRequirement;'),ctx);
function find(n,p){if(!n||typeof n==='string')return;if(p(n))return n;for(const c of n.children){const found=find(c,p);if(found)return found}}
const formOf=()=>find(ctx.home(),x=>x.tag==='form');
const submit=(f,v)=>{find(f,x=>x.tag==='textarea').value=v;f.onsubmit({preventDefault(){}})};
const checks=[
['first use opens fixed prompt library not project-only assemble',()=>{const h=ctx.home();assert.ok(find(h,x=>x.tag==='a'&&x.href==='#/knowledge?scope=prompt'));assert.equal(find(h,x=>x.tag==='a'&&x.href==='#/prompts'),undefined)}],
['tool shortcut is actual directory',()=>assert.ok(find(ctx.home(),x=>x.tag==='a'&&x.href==='#/tools'))],
['empty demand never navigates',()=>{window.location.hash='';const f=formOf();submit(f,'   ');assert.equal(window.location.hash,'');assert.ok(find(f,x=>x.tag==='textarea').focused)}],
['single requirement routes without leaking body',()=>{submit(formOf(),'  合成需求原文  ');assert.equal(window.location.hash,'#/handoffs?create=1&fresh=1');assert.equal(ctx.draft().text,'合成需求原文');assert.equal(ctx.draft().project,null)}],
['reusable compact form and explicit binding to existing exact project',()=>{assert.equal(typeof ctx.form,'function');submit(ctx.form(),'单条需求');assert.equal(ctx.text('A'),'');ctx.bind('A');assert.equal(ctx.text('A'),'单条需求');assert.equal(ctx.text('B'),'');ctx.bind('B');assert.equal(ctx.text('A'),'单条需求');assert.equal(ctx.text('B'),'')}],
['new explicit requirement resets old binding',()=>{submit(ctx.form(),'新的需求');assert.equal(ctx.text('A'),'');ctx.bind('B');assert.equal(ctx.text('B'),'新的需求');assert.equal(ctx.text('A'),'')}]];
let errors=0;for(const [n,fn] of checks){try{fn();console.log('PASS',n)}catch(e){errors++;console.log('FAIL',n,e.message)}}if(errors)process.exitCode=1;
