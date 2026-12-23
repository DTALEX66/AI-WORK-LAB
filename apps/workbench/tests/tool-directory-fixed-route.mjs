import vm from 'node:vm';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {stripTypeScriptTypes} from 'node:module';
const src=readFileSync(process.argv[2]??new URL('../shell.ts',import.meta.url),'utf8');const a=src.indexOf('export async function renderCreativeTools'),b=src.indexOf('// 交付中心',a);assert(a>=0&&b>a);
for(const hash of ['#/tools?connection=design-native-hosts','#/tools?tool=quality-gate','#/tools?connection=broken%20id','#/tools?tool=a&connection=b','#/tools']) {
 let dir=0,picker=0,replaced=0;
 const context=vm.createContext({window:{location:{hash}},URLSearchParams,el:()=>({}),toolDirectoryPanel:(read)=>{assert.equal(read,hash);dir++;return {}},projectPickerPanel:async()=>{picker++}});
 vm.runInContext(stripTypeScriptTypes(src.slice(a,b).replace('export async function','async function')+'\nglobalThis.targetFn=renderCreativeTools;'),context);
 await context.targetFn({replaceChildren:()=>{replaced++}});
 assert.equal(dir,1);const fixed=hash.includes('?');assert.equal(picker,fixed?0:1);assert.equal(replaced,fixed?1:0);console.log('PASS',hash);
}
