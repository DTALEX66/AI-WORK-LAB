import assert from 'node:assert/strict';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {readFileSync} from 'node:fs';
const s=readFileSync(process.argv[2]??new URL('../shell.ts',import.meta.url),'utf8');
const i=s.indexOf('function kbReadbackVersion'),j=s.indexOf('function kbEntryBlocks',i);
const ctx=vm.createContext({});
if(i>=0)vm.runInContext(stripTypeScriptTypes(s.slice(i,j)+'\nglobalThis.check=kbReadbackVersion;'),ctx);
const hash=x=>'sha256:'+x.repeat(64);
const doc=(rev,byte)=>({knowledge_entry_id:'kentry-a',revision:rev,body:'body '+rev,content_sha256:hash(byte),entry_type:'PROMPT'});
const r1=doc(1,'a'),r2=doc(2,'b');
const rows=[{...r1,readable:true},{...r2,readable:true}],detail={knowledge_entry_id:'kentry-a',revisions:rows};
const cases=[
 ['exact latest and old recommendation',()=>{assert.equal(ctx.check(detail,2,r2),r2);assert.equal(ctx.check(detail,1,r1),r1)}],
 ['wrong ID refused',()=>assert.equal(ctx.check(detail,1,{...r1,knowledge_entry_id:'kentry-b'}),null)],
 ['wrong version never substitutes latest',()=>assert.equal(ctx.check(detail,1,r2),null)],
 ['wrong digest refused',()=>assert.equal(ctx.check(detail,1,{...r1,content_sha256:hash('b')}),null)],
 ['unreadable or duplicate history refused',()=>{assert.equal(ctx.check({...detail,revisions:[{...rows[0],readable:false},rows[1]]},1,r1),null);assert.equal(ctx.check({...detail,revisions:[...rows,rows[0]]},1,r1),null)}],
 ['historical metadata only and null do not invent body',()=>{assert.equal(ctx.check(detail,1,null),null);assert.equal(ctx.check(detail,null,r1),null);assert.equal(ctx.check(detail,1,{...r1,body:undefined}),null)}]
];let fail=0;for(const [name,fn] of cases){try{fn();console.log('PASS',name)}catch(e){fail++;console.log('FAIL',name,e.message)}}if(fail)process.exitCode=1;
