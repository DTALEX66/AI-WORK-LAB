// SPDX-License-Identifier: MIT
// Isolated real-browser test of the production fixed video player/comparison functions.
// Synthetic FFmpeg media & local HTTP fixture only; not full Workbench/backend acceptance.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { chromium } from 'playwright';

const base = new URL('../', import.meta.url);
const handoffs = readFileSync(new URL('handoffs.ts',base),'utf8');
const primitives = readFileSync(new URL('ui-primitives.ts',base),'utf8');
const vendor = readFileSync(new URL('vendor/freeframe/compare-time.ts',base),'utf8');
const region=(source,a,b)=>{const i=source.indexOf(a);const j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return source.slice(i,j)};
const el = region(primitives,'export function el<','// Machine-state words');
const src = vendor.replaceAll('export ','') + '\n'+el.replace('export function','function')
  + '\n' + region(handoffs,'function videoTime','const videoInspectorKey')
  + '\n' + region(handoffs,'function fixedVideoPlayer','function queueTask');
const work=mkdtempSync(join(process.cwd(),'.review-video-'));
const rows=[];
let server, browser;
try {
  for(const [i, color, hz, duration] of [[0,'red',440,7],[1,'blue',660,3],[2,'green',880,5]]) {
    const file=join(work,'clip'+i+'.mp4');
    const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i',
      'color=c='+color+':s=160x90:r=24:d='+duration,'-f','lavfi','-i',
      'sine=frequency='+hz+':sample_rate=44100:duration='+duration,'-c:v','libx264','-pix_fmt','yuv420p',
      '-c:a','aac','-shortest','-movflags','+faststart','-y',file],{encoding:'utf8'});
    assert.equal(ff.status,0,ff.stderr);
    const bytes=readFileSync(file);
    rows.push({result_id:'R'+i, raw:{filename:'clip'+i+'.mp4',returnedVideo:{role:'returned_video',media_type:'video/mp4',
      sha256:'sha256:'+createHash('sha256').update(bytes).digest('hex'),byte_size:bytes.length,
      duration_ms:duration*1000,width:160,height:90}},content_base64:bytes.toString('base64')});
  }
  assert.equal(new Set(rows.map(r=>r.raw.returnedVideo.sha256)).size,3);
  const calls=[];
  const code=stripTypeScriptTypes(src) + `
const field=(n,input)=>el('label',{},n,input);
const option=(value,n)=>el('option',{value},n);
const fold=(n,...children)=>el('details',{},el('summary',{},n),...children);
const openReviewStage=()=>{throw Error('Focus stage outside this isolated fixture')};
const action=(n,fn)=>el('button',{type:'button',onclick:async()=>{try{await fn()}catch(e){window.testErrors.push(e.message)}}},n);
const api=async path=>{const response=await fetch(path);if(!response.ok)throw Error('fixture read failed');return response.json()};
window.testErrors=[];
window.revoked=[];
const revoke=URL.revokeObjectURL.bind(URL);
URL.revokeObjectURL=url=>{window.revoked.push(url);revoke(url)};
document.body.append(fixedVideoComparison({results:${JSON.stringify(rows.map(({content_base64,...row})=>row))}},action));
`;
  server=createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><meta charset=utf-8><title>Fixed media fixture</title><body><script src="/fixture.js"></script></body>');return;}
    if(url.pathname==='/fixture.js'){res.setHeader('Content-Type','application/javascript; charset=utf-8');res.end(code);return;}
    if(url.searchParams.get('view')==='returned-video'){
      const row=rows.find(r=>url.pathname==='/v1/results/'+r.result_id);
      if(row){calls.push(url.pathname+url.search);res.setHeader('Content-Type','application/json');res.end(JSON.stringify({result_id:row.result_id,video:row.raw.returnedVideo,content_base64:row.content_base64}));return;}
    }
    res.statusCode=404;res.end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const addr=server.address();assert.ok(addr&&typeof addr==='object');
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+addr.port);
  await page.getByText('对比两个固定视频版本',{exact:true}).click();
  const shared=page.getByRole('slider',{name:'两版共同经过时间（毫秒）'});
  const open=page.getByRole('button',{name:'打开两版审片'});
  const grid=page.locator('.handoff-video-compare-grid');
  const readPair=async()=>{
    await grid.getByRole('button',{name:'读取此固定视频'}).nth(0).click();
    await grid.getByRole('button',{name:'读取此固定视频'}).nth(1).click();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.handoff-video-compare-grid video')).length===2
      && Array.from(document.querySelectorAll('.handoff-video-compare-grid video')).every(v=>v.readyState>=1 && v.seekable.length>0)
      && !document.querySelector('input[aria-label="两版共同经过时间（毫秒）"]').disabled);
  };
  await open.click(); assert.equal(await shared.isDisabled(),true);assert.equal(calls.length,0);
  await readPair();assert.deepEqual(calls,['/v1/results/R1?view=returned-video','/v1/results/R2?view=returned-video']);
  assert.ok(Number(await shared.getAttribute('max'))<=3000);
  await shared.evaluate(input=>{input.value='1250';input.dispatchEvent(new Event('input',{bubbles:true}))});
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.handoff-video-compare-grid video')).every(v=>!v.seeking&&v.paused&&Math.abs(v.currentTime-1.25)<.08));
  const observed=await grid.locator('video').evaluateAll(videos=>videos.map(v=>({duration:v.duration,time:v.currentTime,width:v.videoWidth,height:v.videoHeight})));
  assert.ok(observed.every(v=>v.width===160&&v.height===90));
  if(process.env.AIWORK_REVIEW_SCREENSHOT)await page.screenshot({path:process.env.AIWORK_REVIEW_SCREENSHOT});
  await grid.locator('video').evaluateAll(async videos=>{window.oldVideos=videos;await Promise.all(videos.map(v=>{v.muted=true;return v.play()}))});
  await page.waitForFunction(()=>window.oldVideos.every(v=>!v.paused));
  await page.getByRole('combobox',{name:'左侧固定视频'}).selectOption('R0');
  // Chromium may retain currentSrc as historical metadata after load() on a detached media element.
  // Require the actual media resource and network state to be empty, exact URL revocation,
  // no decoded data, and failed fetch of each old blob instead of relying on that string.
  await page.waitForFunction(()=>window.oldVideos.every(v=>v.paused&&!v.getAttribute('src')&&v.readyState===HTMLMediaElement.HAVE_NOTHING&&v.networkState===HTMLMediaElement.NETWORK_EMPTY&&!v.isConnected)&&window.revoked.length===2);
  const released1=await page.evaluate(async()=>Promise.all(window.oldVideos.map(async v=>{const url=v.currentSrc;return {url,revoked:window.revoked.includes(url),unreadable:await fetch(url).then(()=>false,()=>true),time:v.currentTime,paused:v.paused}})));
  assert.ok(released1.every(v=>v.revoked&&v.unreadable&&v.paused));
  assert.equal(await shared.isDisabled(),true);
  await open.click();await readPair();
  assert.deepEqual(calls.slice(2),['/v1/results/R0?view=returned-video','/v1/results/R2?view=returned-video']);
  assert.equal(await shared.isDisabled(),false);
  await grid.locator('video').evaluateAll(async videos=>{window.oldVideos=videos;await Promise.all(videos.map(v=>{v.muted=true;return v.play()}))});
  await page.waitForFunction(()=>window.oldVideos.every(v=>!v.paused));
  await open.click();
  await page.waitForFunction(()=>window.oldVideos.every(v=>v.paused&&!v.getAttribute('src')&&v.readyState===HTMLMediaElement.HAVE_NOTHING&&v.networkState===HTMLMediaElement.NETWORK_EMPTY&&!v.isConnected)&&window.revoked.length===4);
  const released2=await page.evaluate(async()=>Promise.all(window.oldVideos.map(async v=>{const url=v.currentSrc;return {url,revoked:window.revoked.includes(url),unreadable:await fetch(url).then(()=>false,()=>true),time:v.currentTime,paused:v.paused}})));
  assert.ok(released2.every(v=>v.revoked&&v.unreadable&&v.paused));
  assert.equal(await shared.isDisabled(),true);
  assert.deepEqual(errors,[]);
  assert.deepEqual(await page.evaluate(()=>window.testErrors),[]);
  const receipt={status:'PASS',scope:'production functions with local synthetic fixture, real browser video decode, not full app or backend',browser:browser.version(),fixtures:rows.map(r=>({id:r.result_id,sha256:r.raw.returnedVideo.sha256,bytes:r.raw.returnedVideo.byte_size})),calls,observed,released1,released2,revoked:await page.evaluate(()=>window.revoked.length)};
  console.log(JSON.stringify(receipt,null,2));
} finally {
  if(browser)await browser.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  rmSync(work,{recursive:true,force:true});
}
