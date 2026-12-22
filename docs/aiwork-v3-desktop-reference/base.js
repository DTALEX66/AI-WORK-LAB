'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
Object.assign(paths,{
 X:'<path d="M6 6l12 12M6 18 18 6"/>', Minus:'<path d="M5 12h14"/>',
 Pin:'<path d="m15 3 6 6-3 1-4 5-1 5-9-9 5-1 5-4zM9 15l-6 6"/>',
 Board:'<rect x="3" y="4" width="7" height="16" rx="1.3"/><rect x="14" y="4" width="7" height="6" rx="1.3"/><rect x="14" y="14" width="7" height="6" rx="1.3"/>',
 Group:'<path d="M8 4h8M8 20h8M4 8v8M20 8v8"/>'+[2,17].flatMap(x=>[2,17].map(y=>`<rect x="${x}" y="${y}" width="5" height="5" rx="1"/>`)).join(''),
})
const ic=(n,z=17)=>`<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n]}</svg>`
const b=(a,label,icon='',cl='',extra='')=>`<button type="button" class="${cl}" data-a="${a}" ${extra}>${icon?ic(icon):''}${label}</button>`
const ib=(a,title,i,cl='')=>b(a,'',i,'icon '+cl,`title="${title}" aria-label="${title}"`)
const tag=(s,c='')=>`<span class="tag ${c}">${s}</span>`
const pair=(k,v)=>`<div class="pair"><span>${k}</span><div>${v}</div></div>`
const title=(s,more='')=>`<div class="sectionHead"><strong>${s}</strong>${more}</div>`
const note=(s,c='',i='Info')=>`<div class="note ${c}">${ic(i,16)}<div>${s}</div></div>`
const row=(a,s,sub,icon='',end='')=>b(a,`<span class="grow"><strong>${s}</strong><small>${sub}</small></span>${end||ic('ChevronRight',15)}`,icon,'row')
const opt=(k,s,v)=>`<option value="${e(k)}" ${String(k)===String(v)?'selected':''}>${e(s)}</option>`
const select=(id,choices,v,label)=>`<label>${label}<select id="${id}">${choices.map(([k,s])=>opt(k,s,v)).join('')}</select></label>`
const tabs=(prefix,options,val)=>`<nav class="tabs">${options.map(([k,t])=>b(prefix+':'+k,t,'',val===k?'active':'',`aria-pressed="${val===k}"`)).join('')}</nav>`
const noData=s=>`<div class="nothing">${s}</div>`
const now=()=>new Date().toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit'})
const stamp=time=>'00:'+String(Math.floor(time)).padStart(2,'0')
const media=[
 {name:'主海报',img:'sea',host:'Photoshop',type:'Ps',source:'Tidal_KV.psd',file:'JPG · 2∶3',deps:'思源黑体、海浪底图',history:['初稿 · 中心构图','放大展名，补充场次'],user:'林夏',time:'15:42'},
 {name:'导视展板',img:'sign',host:'Illustrator',type:'Ai',source:'Wayfinding.ai',file:'PNG · 2∶3',deps:'导视图标组、字形轮廓',history:['入口灯箱与动线'],user:'周扬',time:'14:02'},
 {name:'空间效果图',img:'hall',host:'Blender',type:'Bl',source:'Hall_A.blend',file:'PNG · 16∶9',deps:'地面材质、环境贴图（缺失）',history:['主展厅入口视角'],user:'顾言',time:'14:34'},
 {name:'宣传片',img:'film',host:'Premiere Pro',type:'Pr',source:'Trailer.prproj',file:'MP4 · 00:30 · 静音样片',deps:'镜头代理、标题字库',history:['预剪 · 展厅开场','调整片头，海浪开场'],user:'叶青',time:'15:26'}
]
const layout=()=>[[0,0],[351,0],[702,0],[702,272]]
const sizes=[[319,479],[319,479],[368,207],[368,207]]
const list=[0,1,2,3], current=i=>media[i].history.length, ver=(i,v)=>media[i].name+' V'+v
const key='AIWORK.offline.tidal.1'
function project(name,view,brand='',source=''){
 return {name,view,brand,source,ideas:[],draft:{goal:'',tpl:'',expert:false,extra:'',brand:'',src:'',knowledge:'',target:''},packs:[],logs:[],rule:'详细指令',task:0,scope:'',filter:'全部',gov:'queue',cat:'全部',res:'',decision:'',savedDecision:'',tab:'todo',pinned:true,side:true,screen:'board',pos:layout(),zoom:1,pan:[0,0],groups:[],selected:[0],item:0,v:2,compare:false,focus:false,back:null,clock:{1:9,2:9},reviews:{'0-1':'已归档','0-2':'待审稿','1-1':'已通过','2-1':'已通过','3-1':'已归档','3-2':'待审稿'},remarks:{},comments:{1:[],2:[{t:9,text:'鲸与潜水员同框，标题再晚两秒出现。'}]},check:{'0-1':true,'0-2':true,'1-1':true,'2-1':true,'3-1':true},aaos:'未接入'}
}
function initial(){
 return {id:0,candidates:[],projects:[
  project('潮汐回声 · 海洋艺术展','studio','澜岸美术馆','海洋展策展手册'),
  project('林间来信 · 纸艺展','studio','森屿造物','纸艺展空间简报'),
  project('文档归档与巡检','gov','山石工作室','归档规范')
 ]}
}
let S=initial(),persistent=true
try{const saved=localStorage.getItem(key);if(saved)S=JSON.parse(saved)}catch{persistent=false}
if(location.hash==='#start'){S.id=S.projects.length;S.projects.push(project('未命名项目','studio'));history.replaceState(null,'',location.href.split('#')[0])}
let P=S.projects[S.id]
const mixed=()=>S.id===0
const review=(i,v=current(i))=>P.reviews[i+'-'+v]
const badge=s=>tag(s,({'已通过':'green','待审稿':'yellow','已退回':'red','待授权':'yellow','只读观察':'blue','运行中':'blue','已交件':'green','失败':'red','超出预算':'yellow','待复核':'yellow'})[s])
const approved=()=>list.filter(i=>review(i)==='已通过').length
const log=(s,i,v)=>P.logs.unshift({text:s,i,v,time:now()})
let toastTimer
function toast(s){
 const target=$('#sheet[open] .message')||$('#toast')
 target.textContent=s;target.classList.add('show')
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>target.classList.remove('show'),3200)
}
function save(){
 try {localStorage.setItem(key,JSON.stringify(S));persistent=true}
 catch {persistent=false;toast('本地空间不足或被禁用，当前改动仅在本页保留。')}
}
const modal=$('#sheet')
let layer='',opener
function sheet(id,name,html,foot='',size=''){
 if(!['brief','pack'].includes(id))transientBrief=null
 if(onFilm())pauseMovie()
 const same=modal.open&&layer===id,scroll=same?modal.querySelector('.scroller').scrollTop:0
 if(!modal.open)opener=document.activeElement?.dataset.a
 layer=id;modal.className=size
 modal.innerHTML=`<header><h2 id="title">${name}</h2>${ib('close','关闭','X')}</header><div class="scroller">${html}</div>${foot?`<footer>${foot}</footer>`:''}`
 modal.insertAdjacentHTML('beforeend','<div class="message" role="status"></div>')
 $('#toast').classList.remove('show')
 if(!modal.open)modal.showModal()
 modal.querySelector('.scroller').scrollTop=scroll
}
function closeLayer(){
 transientBrief=null
 if(!modal.open)return
 if(layer==='comment'&&onFilm())cancelDraw();modal.close();layer='';modal.innerHTML=''
 if(opener)document.querySelector('#app [data-a="'+opener+'"]')?.focus({preventScroll:true})
}
modal.addEventListener('cancel',ev=>{ev.preventDefault();closeLayer()})
modal.addEventListener('click',ev=>{if(ev.target===modal){const r=modal.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closeLayer()}})
const commands={}
function route(action){const [name,...args]=action.split(':');if(commands[name])commands[name](...args);else console.warn('Unknown action',action)}
document.addEventListener('click',ev=>{const el=ev.target.closest('[data-a]');if(el)route(el.dataset.a)})
