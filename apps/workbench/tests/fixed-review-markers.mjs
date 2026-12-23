import assert from 'node:assert/strict';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {readFileSync} from 'node:fs';
const source=readFileSync(process.argv[2]??new URL('../handoffs.ts',import.meta.url),'utf8');
const start=source.indexOf('function videoTime'),end=source.indexOf('const videoInspectorKey');
assert.ok(start>=0&&end>start);
const ctx=vm.createContext({});
vm.runInContext(stripTypeScriptTypes(source.slice(start,end)+'\nglobalThis.markers=typeof fixedReviewMarkers==="function"?fixedReviewMarkers:undefined;globalThis.seekable=typeof reviewMarkerSeekable==="function"?reviewMarkerSeekable:undefined;'),ctx);
const result_id='a'.repeat(32),content_sha256='b'.repeat(64),sha256='sha256:'+'c'.repeat(64);
const row=(i,start_ms,end_ms,extra={})=>({verification_id:i.toString(16).padStart(32,'0'),result_id,subject_fingerprint:content_sha256,axis:'professional',outcome:'PENDING',checks:{revision_requested:true,video_range:{start_ms,end_ms,sha256}},...extra});
const result=(verifications=[],extra={})=>({result_id,content_sha256,raw:{returnedVideo:{role:'returned_video',media_type:'video/mp4',duration_ms:30000,sha256}},verifications,...extra});
const get=(rows,extra)=>JSON.parse(JSON.stringify(ctx.markers(result(rows,extra))));
const media=(ranges=[[0,30]],patch={})=>({hidden:false,isConnected:true,readyState:1,duration:30,seekable:{length:ranges.length,start:i=>ranges[i][0],end:i=>ranges[i][1]},...patch});
const checks=[
 ['empty and timeless record do not invent markers',()=>assert.deepEqual(get([row(1,0,0,{checks:{revision_requested:true}})]),{markers:[],rejected:0})],
 ['real source-relative geometry',()=>{const x=get([row(1,2250,5750)]);assert.equal(x.rejected,0);assert.equal(x.markers[0].left,7.5);assert.ok(Math.abs(x.markers[0].width-100*(5750-2250)/30000)<1e-10)}],
 ['zero and end point preserved',()=>{const x=get([row(1,30000,30000),row(2,0,0)]);assert.deepEqual(x.markers.map(y=>[y.start,y.left,y.width]),[[0,0,0],[30000,100,0]])}],
 ['overlap not merged and input sorting stable',()=>{const x=get([row(3,500,600),row(2,100,800),row(1,100,800)]);assert.deepEqual(x.markers.map(y=>y.id.slice(-1)),['1','2','3'])}],
 ['wrong source digest rejected',()=>{const x=get([row(3,1,2,{checks:{revision_requested:true,video_range:{start_ms:1,end_ms:2,sha256:'sha256:'+'d'.repeat(64)}}})]);assert.deepEqual(x,{markers:[],rejected:1})}],
 ['wrong result/subject/outcome/axis rejected',()=>{const x=get([row(1,1,2,{result_id:'e'.repeat(32)}),row(2,1,2,{subject_fingerprint:'f'.repeat(64)}),row(3,1,2,{axis:'technical'}),row(4,1,2,{outcome:'PASS'}),row(5,1,2,{checks:{revision_requested:false,video_range:{start_ms:1,end_ms:2,sha256}}})]);assert.equal(x.markers.length,0);assert.equal(x.rejected,5)}],
 ['invalid number/bounds rejected not clipped',()=>{const x=get([row(1,-1,2),row(2,2,1),row(3,1,30001),row(4,NaN,4),row(5,true,2),row(6,0.5,2)]);assert.equal(x.markers.length,0);assert.equal(x.rejected,6)}],
 ['invalid duration, ref, and duplicate id all refused',()=>{const x=get([row(1,1,2),row(1,3,4)]);assert.equal(x.rejected,2);assert.equal(x.markers.length,0);const a=get([row(1,1,2)],{raw:{returnedVideo:{role:'returned_video',media_type:'video/mp4',sha256,duration_ms:0}}});assert.equal(a.rejected,1);assert.equal(a.markers.length,0)}],
 ['actual media interval containment required',()=>{const m={start:2250,end:5750};assert.equal(ctx.seekable(media(),m),true);assert.equal(ctx.seekable(media([[0,3],[4,30]]),m),false);assert.equal(ctx.seekable(media([[3,30]]),m),false);assert.equal(ctx.seekable(media([[0,5]]),m),false)}],
 ['stale hidden disconnected decoder disabled',()=>{const m={start:2250,end:5750};for(const p of [{hidden:true},{isConnected:false},{readyState:0},{duration:NaN},{duration:5}])assert.equal(ctx.seekable(media([[0,30]],p),m),false)}]
];
let fail=0;for(const [n,t] of checks){try{t();console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.message)}}console.log(checks.length-fail+'/'+checks.length);if(fail)process.exitCode=1;
