import fs from 'node:fs'
import assert from 'node:assert/strict'
const source=fs.readFileSync(process.argv[2]||new URL('./handoffs.ts',import.meta.url),'utf8')
const start=source.indexOf('async function fixedResultImage(')
const end=source.indexOf('/** Compare persisted results',start)
assert.ok(start>=0&&end>start)
const helper=source.slice(start,end).replace('(result: Delivery): Promise<string>', '(result)')
  .replace('api<AssetContentResponse>', 'api')
const cstart=source.indexOf("history.append(action('查看原件 · '")
const cend=source.indexOf('}), preview);',cstart)
assert.ok(cstart>=0&&cend>cstart)
const body=source.slice(source.indexOf('async () => {',cstart),cend+1)
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV3UAAAAASUVORK5CYII='
const bytes=Uint8Array.from(atob(png),b=>b.charCodeAt(0))
const hash='sha256:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
const asset={id:'fixture-asset',version_id:'fixture-v1',sha256:hash}
const result={result_id:'fixture-result',raw:{filename:'fixture.png',summary:'fixture',returnedAsset:asset}}
const read={asset:{...asset,media_type:'image/png'},content_base64:png}
let next=read
const preview={children:[],replaceChildren(...nodes){this.children=nodes}}
const el=(tag,attrs,...children)=>({tag,attrs,children})
const api=async path=>{assert.equal(path,'/v1/results/fixture-result?view=preview');if(next instanceof Error)throw next;return structuredClone(next)}
const fn=new Function('api','result','preview','el',helper+'return ('+body+')')(api,result,preview,el)
await fn()
assert.equal(preview.children.length,2)
assert.equal(preview.children[1].attrs.href,'data:image/png;base64,'+png)
for(const [candidate,reason] of [
  [{...read,content_base64:btoa('wrong bytes')},/字节核验/],
  [{...read,asset:{...read.asset,media_type:'text/plain'}},/不是 PNG 或 JPEG/],
  [{...read,asset:{...read.asset,version_id:'fixture-v2'}},/版本不符/],
  [new Error('offline'),/offline/],
]){
  next=read;await fn();assert.equal(preview.children.length,2)
  next=candidate
  await assert.rejects(fn(),reason)
  assert.equal(preview.children.length,0,'failed recheck must clear old preview and download')
}
console.log('PASS valid image, wrong bytes, MIME, wrong version, and failed reread (actual shared helper and legacy callback)')
