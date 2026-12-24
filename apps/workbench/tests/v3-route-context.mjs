// SPDX-License-Identifier: MIT
// V3 rail/breadcrumb source projection tests; real screenshot and navigation tests are separate.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
const shell=readFileSync(new URL('../shell.ts',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{let i=shell.indexOf(a),j=shell.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return shell.slice(i,j)};
const routeTable=cut('export const ROUTE_VIEWS =','export type RouteView').replace('export const','const');
const labels=cut('export function viewLabel','// ---------------------------------------------------------------------------').replace('export function','function');
const details=cut('const DETAIL_NAV_OWNER:','/**\n * One search group');
const area=cut('  const v3Area =','  const v3Tabs =');
// Extract the pure route map only; mounted SVG and DOM construction are browser tests.
const railLinks=cut('  const v3RailLinks =','  // Original, consistent outline glyphs.');
const realHelper=shell.includes('function syncV3RouteLocation(');
const sync=realHelper?'':`function syncV3RouteLocation(view,selectedArea,v3Rail,breadcrumb){${cut('    for (const item of v3Rail) {','    offlineNotice.hidden') }}`;
class Node {
  constructor(tag,attrs={},...children){this.tag=tag;this.attrs={...attrs};this.dataset=attrs.dataset?{...attrs.dataset}:{};this.children=children;this.hidden=false}
  getAttribute(k){if(k==='data-v3-route')return this.dataset.v3Route??null;return this.attrs[k]??null}
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k]}
  replaceChildren(...nodes){this.children=nodes}
  append(...nodes){this.children.push(...nodes)}
}
const el=(...args)=>new Node(...args);
const ctx=vm.createContext({el});
vm.runInContext(stripTypeScriptTypes(routeTable+'\n'+labels+'\n'+details+'\n'+area+'\n'+railLinks+'\n'+sync+'\nglobalThis.context={ROUTE_VIEWS,v3Area,v3RailLinks,syncV3RouteLocation,viewLabel};'),ctx);
const {ROUTE_VIEWS,v3Area,v3RailLinks,syncV3RouteLocation,viewLabel}=ctx.context;
const setup=()=>{
  const rail=Object.entries(v3RailLinks).flatMap(([a,links])=>links.map(([view,icon,label,href])=>el('a',{href,dataset:{v3Route:view,v3RailArea:a}},label)));
  const crumb=el('nav');crumb.hidden=true;
  const route=(v,a=v3Area(v))=>syncV3RouteLocation(v,a,rail,crumb);
  const current=()=>rail.filter(n=>!n.hidden&&n.getAttribute('aria-current')!==null);
  const exact=()=>[...current(),...(!crumb.hidden?crumb.children.filter(x=>typeof x!=='string'):[])].filter(n=>n.getAttribute('aria-current')==='page');
  const owner=()=>current().find(n=>n.getAttribute('aria-current')==='location');
  return {rail,crumb,route,current,exact,owner};
};
const historical={'workbench':'projects','design-domains':'capabilities','model-selection':'creative-tools','target-profiles':'creative-tools','plan':'handoffs','deliverables':'result-canvas','preflight-qa':'result-canvas','assistant':'intake','analysis':'intake','research':'knowledge','collaboration':'current-work','ui-states':'settings','ui-components':'settings','domain-detail':'capabilities'};
const detail={'workbench':['projects','项目与参考工作台'],'project-detail':['projects','项目详情'],'project-material':['projects','项目资料'],'capability-detail':['capabilities','能力详情'],'domain-detail':['capabilities','设计领域详情']};
const tests=[
 ['all existing direct rail routes retain exact page',()=>{const x=setup();for(const view of Object.values(v3RailLinks).flatMap(links=>Array.from(links,z=>z[0]))){x.route(view);assert.equal(x.current().length,1,view);assert.equal(x.exact().length,1,view);assert.equal(x.exact()[0].dataset.v3Route,view);assert.equal(x.crumb.hidden,false);assert.equal(x.crumb.children.length,1);assert.equal(x.crumb.children[0].children[0],v3Area(view)==='governance'?'Agent 治理':v3Area(view)==='resources'?'资源库':'创意制作');assert.equal(x.crumb.children[0].getAttribute('aria-current'),null)}}],
 ['historical routes use visible correct owner in same area',()=>{const x=setup();for(const [v,owner] of Object.entries(historical)){x.route(v);assert.equal(x.owner()?.dataset.v3Route,owner,v);assert.equal(x.current().length,1,v);assert.ok(x.owner().dataset.v3RailArea===v3Area(v)||x.owner().dataset.v3RailArea==='common',v)}}],
 ['history gets exact breadcrumb Chinese label',()=>{const x=setup();for(const [v,own] of Object.entries(historical)){x.route(v);assert.equal(x.crumb.hidden,false,v);assert.equal(x.exact().length,1,v);assert.equal(x.exact()[0].children[0],detail[v]?.[1]??viewLabel(v),v)}}],
 ['detail addresses preserve owner and explicit detail labels',()=>{const x=setup();for(const [v,[o,label]] of Object.entries(detail)){x.route(v);assert.equal(x.owner()?.dataset.v3Route,o,v);assert.equal(x.exact()[0]?.children[0],label,v);assert.equal(x.crumb.hidden,false,v)}}],
 ['owner href is original rail link, not a fabricated address',()=>{const x=setup();for(const [v,o] of Object.entries(historical)){x.route(v);assert.equal(x.crumb.children[0].tag,'a',v);assert.equal(x.crumb.children[0].getAttribute('href'),x.owner().getAttribute('href'),v);assert.equal(x.crumb.children[0].children[0],viewLabel(o),v)}}],
 ['all valid view IDs have visible exact page marker',()=>{const x=setup();const views=[...Array.from(ROUTE_VIEWS,r=>r.view),...Object.keys(detail),'result-canvas'];assert.equal(new Set(views).size,33);for(const v of views){x.route(v);assert.equal(x.exact().length,1,v)}}],
 ['unknown route gets honest current label with no pretend parent',()=>{const x=setup();x.route('unknown-route');assert.equal(x.current().length,0);assert.equal(x.crumb.hidden,false);assert.equal(x.crumb.children.length,1);assert.equal(x.exact()[0].children[0],'找不到此页')}],
 ['switching routes clears stale location and crumb',()=>{const x=setup();x.route('research');x.route('dashboard');assert.equal(x.owner(),undefined);assert.equal(x.crumb.hidden,false);assert.equal(x.crumb.children.length,1);assert.equal(x.crumb.children[0].children[0],'创意制作');assert.equal(x.exact()[0].dataset.v3Route,'dashboard');x.route('workbench');assert.equal(x.crumb.hidden,false);assert.equal(x.current().length,1);assert.equal(x.owner().dataset.v3Route,'projects');assert.equal(x.exact()[0].children[0],'项目与参考工作台');x.route('current-work');assert.equal(x.owner(),undefined);assert.equal(x.crumb.children.length,1);assert.equal(x.crumb.children[0].children[0],'Agent 治理')}],
 ['mismatched area fails closed, never highlights hidden owner',()=>{const x=setup();x.route('design-domains','creative');assert.equal(x.current().length,0);assert.equal(x.crumb.children.length,1);assert.equal(x.exact()[0].children[0],'设计领域')}],
];
let failures=0;for(const [name,fn] of tests){try{fn();console.log('PASS',name)}catch(e){failures++;console.log('FAIL',name,e.message)}}console.log(tests.length-failures+'/'+tests.length);if(failures)process.exitCode=1;
