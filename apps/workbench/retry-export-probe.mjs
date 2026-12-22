import fs from 'node:fs';import assert from 'node:assert/strict';
const source=fs.readFileSync(process.argv[2]||new URL('./handoffs.ts',import.meta.url),'utf8');
const start=source.indexOf('async function downloadDesignTaskPack(');
const end=source.indexOf('\nfunction workTaskForm(',start);
assert.ok(start>=0&&end>start,'function must be present');
let code=source.slice(start,end).replace('task: Task, attempt: Attempt, pack: Pack): Promise<void>','task, attempt, pack)').replace('api<{document: unknown; content_sha256: string}>','api');
const plan={document:{title:'fixture'},content_sha256:'sha256:fixture'};
let files=[];
const fn=new Function('api','downloadFile','Blob', code+'\nreturn downloadDesignTaskPack;')(async()=>plan,(blob,name)=>files.push({blob,name}),Blob);
const pack={plan_id:'p',plan_revision:1,plan_content_sha256:'sha256:fixture'};
const valid={verification_id:'r',axis:'professional',checks:{revision_requested:true},detail:'修正标题'};
const task=(reviews)=>({title:'fixture',acceptance:{},results:[{verifications:reviews}]});
const attempt=(base)=>({attempt_id:'a',base_fingerprint:base});
await fn(task([]),attempt(''),pack);assert.equal(files.length,1);
await fn(task([valid]),attempt('r'),pack);assert.equal(JSON.parse(await files.at(-1).blob.text()).requested_changes,valid.detail);
for(const reviews of [[],[{...valid,checks:{},detail:'not return'}],[{...valid,detail:'  '}]]){const n=files.length;await assert.rejects(fn(task(reviews),attempt('r'),pack),/未能从任务历史核对/);assert.equal(files.length,n);}
console.log('PASS one initial, one valid retry, three rejected invalid retries (isolated actual source function, synthetic IO)');
