'use strict';
// The board and the list share stable object ids. A review always has a version.
function artwork(i,v=current(i)){
 const m=media[i],photo=`<img draggable="false" src="assets/${m.img}.png" alt="${ver(i,v)} 预览">`
 if(i!==0)return photo+(i===3?`<div class="play">${ic('Play',22)}</div><span class="duration">00:30</span>`:'')
 const wave=Array.from({length:5},(_,j)=>`<path d="M0 ${15+j*10} q30 -24 60 0 t60 0" stroke="currentColor" stroke-width="5" fill="none"/>`).join('')
 return photo+`<svg class="print" viewBox="0 0 1024 1536" fill="currentColor">
 ${v===2?`<g font-family="Arial" font-size="210" font-weight="bold" letter-spacing="-11">
 <text x="46" y="214">TIDAL</text><text x="46" y="396">ECHOES</text></g>
 <g transform="translate(839 93)">${wave}</g>
 <text x="61" y="493" font-size="75" font-weight="600" letter-spacing="16">潮汐回声</text><text x="962" y="489" text-anchor="end" font-size="33" letter-spacing="4">海洋艺术展</text>
 <rect x="0" y="1345" width="1024" height="191" fill="#00242f" opacity=".66"/><g transform="translate(60 1389)"><path d="M0 -19H902" stroke="currentColor" stroke-width="2"/><text y="41" font-family="Arial" font-size="42" font-weight="bold">2026.09.06 — 12.28</text><text x="901" y="39" text-anchor="end" font-size="31" letter-spacing="4">澜岸美术馆  /  A 厅</text><text y="88" font-size="23" letter-spacing="4">OCEAN ART EXHIBITION</text><text y="88" x="901" text-anchor="end" font-size="23" letter-spacing="4">LAN AN MUSEUM</text></g>`:
 `<g text-anchor="middle"><g transform="translate(452 98)">${wave}</g><text x="526" y="325" font-size="136" letter-spacing="28" font-family="SimSun,serif">潮汐回声</text><text x="512" y="413" font-size="53" letter-spacing="17" font-family="Georgia">TIDAL ECHOES</text><rect y="1330" width="1024" height="206" fill="#00242f" opacity=".66"/><text x="512" y="1425" letter-spacing="13" font-size="39">海洋艺术展</text><text x="512" y="1485" letter-spacing="5" font-size="29">2026 / LAN AN MUSEUM</text></g>`}
 </svg>`
}
const thumb=(i,v)=>`<span class="thumb ${i<2?'vertical':''}">${artwork(i,v)}</span>`
const host=i=>`<span class="host h${i}" title="${media[i].host}">${media[i].type}</span>`
const warning=(i,v)=>(i===2?'源工程不可用，贴图缺失。仅保留交件预览。':i===1?'同路径内容已变化，当前原件未核验。保留交件时的预览。':'')
const warnIcon=i=>warning(i)?`<span title="${warning(i)}" class="amber">${ic('TriangleAlert',15)}</span>`:''
const shipSummary=()=>`<span class="progress">${list.map(i=>`<i class="${review(i)==='已通过'?'ok':review(i)==='已退回'?'bad':''}"></i>`).join('')}</span> ${approved()} / 4 已通过`
let hand=false,space=false,drag=null,lastClick=[],scale=1
function stage(){
 const many=P.selected.length>1,hasGroup=P.groups.some(g=>g.includes(P.item))
 return `<div class="stage ${hand?'hand':''}" id="stage">
 <div id="world">${list.map(i=>`<button class="tile ${P.selected.includes(i)?'selected':''}" style="left:${P.pos[i][0]}px;top:${P.pos[i][1]}px;width:${sizes[i][0]}px;height:${sizes[i][1]}px" data-item="${i}" aria-label="${ver(i,current(i))}" aria-pressed="${P.selected.includes(i)}">
 <span class="caption">${host(i)} <b>${media[i].name}</b> <em>V${current(i)}</em> ${warnIcon(i)} ${P.groups.some(g=>g.includes(i))?ic('Group',15):''}<span class="grow"></span>${badge(review(i))}</span>
 ${artwork(i)}${i===3?skimMarkup():''}</button>`).join('')}</div>
 <div class="float tools">${ib('mode:arrow','选择 · Shift 多选','MousePointer2',hand?'':'on')}${ib('mode:hand','平移 · 空格拖动','Hand',hand?'on':'')}<i></i>${ib('group',hasGroup?'解散编组':'编组 · Shift 多选','Group',hasGroup?'on':'')}${ib('tidy','恢复初始排列','Grid2X2')}</div>
 <div class="float zoom">${ib('zoom:out','缩小','Minus')}<button data-a="fit" id="percent" title="适应画布"></button>${ib('zoom:in','放大','Plus')}<i></i>${ib('fit','适应全部成果','Scan')}</div>
 <div class="float context">${many?`<b>已选择 ${P.selected.length} 件</b><i></i>${b('group',hasGroup?'解散编组':'编组','Group')}`:P.selected.length?`<b>${ver(P.item,P.v)}</b><i></i>${b('preview',P.item===3?'进入审片':'预览','Eye')} ${current(P.item)>1?b('compare','对比版本','GitCompareArrows','light'):''}${ib('object','对象详情','PanelRight')}`:'拖动空白处平移 · Shift 多选'}</div>
 <span class="hint">滚轮缩放　·　拖动摆放　·　Shift 多选</span>
 </div>`
}
function fitTransform(){
 const r=$('#stage');if(!r)return
 scale=Math.min((r.clientWidth-86)/1070,(r.clientHeight-193)/479)*P.zoom
 $('#world').style.transform=`translate(${P.pan[0]}px, ${P.pan[1]+6}px) scale(${scale})`
 $('#percent').textContent=Math.round(scale*100)+'%'
 r.style.backgroundPosition=`${P.pan[0]}px ${P.pan[1]}px`
}
function changeZoom(ratio,x=0,y=0){
 const before=P.zoom;P.zoom=Math.max(.32,Math.min(3.5,before*ratio))
 P.pan=P.pan.map((q,i)=>[x,y][i]+(q-[x,y][i])*P.zoom/before)
 fitTransform();save()
}
function groupOf(i){return P.groups.find(g=>g.includes(i))||[i]}
function pick(i,shift=false){
 const g=groupOf(i)
 P.selected=shift?(P.selected.includes(i)?P.selected.filter(n=>!g.includes(n)):[...P.selected,...g]):[...g]
 P.item=P.selected.includes(i)?i:P.selected.at(-1)??P.item;P.v=current(P.item)
}
function bindBoard(){
 const root=$('#stage');if(!root)return
 fitTransform()
 root.onwheel=ev=>{ev.preventDefault();const r=root.getBoundingClientRect();changeZoom(Math.exp(-ev.deltaY*.001),ev.clientX-r.x-r.width/2,ev.clientY-r.y-r.height/2-6)}
 root.onpointerdown=ev=>{
  if(ev.target.closest('.float')||ev.button>1)return
  let tile=ev.target.closest('[data-item]'),i=tile&&!hand&&!space&&ev.button===0?+tile.dataset.item:null
  if(i!==null&&!P.selected.includes(i)&&!ev.shiftKey)pick(i)
  drag={play:i===3&&!!ev.target.closest(".play"),id:ev.pointerId,i,x:ev.clientX,y:ev.clientY,pos:structuredClone(P.pos),pan:[...P.pan]}
  root.setPointerCapture(ev.pointerId)
 }
 root.onpointermove=ev=>{
  if(!drag)return
  let dx=ev.clientX-drag.x,dy=ev.clientY-drag.y
  if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<4)return
  drag.moved=true;root.classList.add('moving')
  if(drag.i===null){P.pan=[drag.pan[0]+dx,drag.pan[1]+dy];fitTransform()}
  else for(const i of P.selected){
   const el=$('[data-item="'+i+'"]');P.pos[i]=[drag.pos[i][0]+dx/scale,drag.pos[i][1]+dy/scale]
   el.style.left=P.pos[i][0]+'px';el.style.top=P.pos[i][1]+'px'
  }
 }
 root.onpointerup=root.onpointercancel=ev=>{
  if(!drag)return
  let {i,moved,play}=drag;drag=null
  if(play&&!moved&&!ev.shiftKey){locate(3,current(3));moviePlay().catch(()=>toast("请使用播放器的播放按钮"));return}
  if(i!==null&&!moved){
   pick(i,ev.shiftKey)
   if(!ev.shiftKey&&lastClick[0]===i&&performance.now()-lastClick[1]<370){lastClick=[];locate(i,current(i));return}
   lastClick=[i,performance.now()]
  }else if(i===null&&!moved&&!hand&&!space)P.selected=[]
  render()
 }
 root.onkeydown=ev=>{
  if(!ev.target.dataset.item)return
  const i=+ev.target.dataset.item
  if(ev.key==='Enter'){ev.preventDefault();locate(i,current(i))}
  if(ev.key===' '){ev.preventDefault();pick(i,ev.shiftKey);render();$('[data-item="'+i+'"]').focus({preventScroll:true})}
 }
}
function assetList(delivery=false){
 return `<div class="scroll listing"><h2>${delivery?'整套交付':'全部成果'} <small>${shipSummary()}</small></h2>
 ${delivery?note((4-approved()?`尚有 ${4-approved()} 件当前稿未通过。`:'所有当前稿已通过。')+'导视原件有变化，空间工程缺件，整套仍待复核。','yellow','TriangleAlert'):''}
 ${list.map(i=>`<div class="fileLine">${b('locate:'+i+':'+current(i),thumb(i)+`<div>${ver(i,current(i))}<small>${media[i].file}</small></div>`,'','grow')}
 <div>${media[i].host}<small>${media[i].user} · ${media[i].time} 交回</small></div>
 <div>${badge(review(i))}<small class="${warning(i)?'amber':''}">${i===1?'原件变化':i===2?'原件不可用':P.check[i+'-'+current(i)]?'技术检查通过':'待技术检查'}</small></div>
 ${b('inspect:'+i,'详情','PanelRight')}${current(i)>1?b('cmp:'+i,'对比','GitCompareArrows','soft'):'<span></span>'}</div>`).join('')}
 ${delivery?title('送审记录')+(P.logs.some(l=>l.text.includes('送审'))?'':noData('尚未发起正式送审。可从单件预览的对象详情发起。'))+P.logs.filter(l=>l.text.includes('送审')).map(l=>row('locate:'+l.i+':'+l.v,e(l.text),l.time,'Send')).join(''):''}
 </div>`
}
function studio(){
 if(!mixed())return ideas()
 const toolbar=onFilm()?filmToolbar():P.focus?`${b('back',P.back?'返回对比':'返回成果','ArrowLeft','soft')}<span class="divider"></span><h3>${media[P.item].name}</h3>${tag(P.compare?'版本对比':'预览 V'+P.v)} ${current(P.item)>1?b('toggleCompare',P.compare?'单版预览':'对比版本','GitCompareArrows'):''}`:
 `<h3>成果画布</h3><span class="divider"></span><div class="segment">${b('screen:board','画布','Board',P.screen==='board'?'on':'')}${b('screen:list','列表','List',P.screen==='list'?'on':'')}</div>${b('screen:ship',shipSummary(),'','quiet')}`
 return `<div class="workspace"><section class="main"><div class="bar">${toolbar}<span class="grow"></span>${!P.focus?b('locate:3:2','视频审片','Clapperboard','soft')+b('ideas','添加灵感','Plus','sub'):''}
 ${ib('side',P.side?'收起项目执行':'打开项目执行','PanelRight',P.side?'on':'')}${!P.side?b('todos','待办 '+todos().length,'Inbox','accent'):''}</div>
 ${P.focus?viewer():P.screen==='board'?stage():assetList(P.screen==='ship')}</section>
 ${P.side?`<aside>${panel()}</aside>`:''}</div>`
}
function viewer(){
 const i=P.item,k=i+'-'+P.v
 return (i===3?filmViewer():`<div class="viewer ${P.compare?'compare':''}">${(P.compare?[1,2]:[P.v]).map(v=>`<article class="version ${v===P.v?'chosen':''}">
 ${b('choose:'+v,`V${v}　${media[i].history[v-1]} <span class="grow"></span>${badge(review(i,v))}`,v===P.v?'CircleDot':'Circle','versionTitle')}
 <div class="imageArea"><button data-a="choose:${v}" aria-label="选中 ${ver(i,v)}" class="frame ${i<2?'tall':''}">${artwork(i,v)}</button></div>
 </article>`).join('')}</div>`)+` ${warning(i)?note(warning(i),'yellow','TriangleAlert'):''}
 <div class="reviewBar"><b>V${P.v}</b>${badge(review(i,P.v))}${P.check[k]?`<span class="sub">${ic('CheckCheck')} 技术检查通过</span>`:b('check','技术检查','ListChecks','soft')}
 <span class="grow"></span>${i===3?b('rework','整理返工单','ClipboardList','soft'):''}${ib('object','版本与证据','FileSearch')}${review(i,P.v)==='已通过'?b('candidate','保存候选','Bookmark','soft'):''}${b('reject','退回 V'+P.v,'Undo2','soft')}${b('approve','批准这版稿','Check','primary')}</div>`
}
function locate(i,v,compare=false){
 i=+i;v=+v
 if(P.focus&&P.compare&&P.item!==i)P.back=[P.item,P.v]
 Object.assign(P,{view:'studio',item:i,v,focus:true,compare,selected:groupOf(i),tab:i===3?'film':'obj'})
 if(i===3){filmData().mode=compare?'split':'one';filmData().sub='notes'}
 if(!P.pinned)P.side=false
 closeLayer();render()
}
function reviewSheet(kind){
 const i=P.item,v=P.v,name=ver(i,v)
 const opts={
 reject:['退回修改','确认退回',`<label>返工意见<textarea id="reason" maxlength="500" placeholder="指出这一版需要调整的地方"></textarea></label>`],
 approve:['批准这版稿','模拟批准',note('只记录此版本的创意审稿决定。技术检查、原件核验与整套交付仍单独记录。')],
 check:['技术检查','记录模拟通过',pair('预览格式',media[i].file)+pair('检查范围','尺寸、时长和预览可读性 · 模拟结果')+note('不校验源工程，不改变审稿状态。')],
 submit:['正式送审','模拟送审',`<label>审稿人<input id="reason" maxlength="64" placeholder="填写演示审稿人"></label>`+note('仅建立本地演示记录，不会发送通知。')]
 }
 const [label,cta,body]=opts[kind]
 sheet(kind,label,`<h3>${name}　${badge(review(i,v))}</h3>${warning(i)?note(warning(i),'yellow'):''}${body}`,b('close','取消')+b('decide:'+kind,cta,'',kind==='reject'?'danger':'primary'))
 $('#reason')?.focus()
}
Object.assign(commands,{
 mode:m=>{hand=m==='hand';render()},
 group:()=>{
  const found=P.groups.some(g=>g.includes(P.item))
  if(P.selected.length<2&&!found)return toast('按住 Shift 依次单击两件以上成果，再编组。')
  P.groups=P.groups.filter(g=>!g.some(i=>P.selected.includes(i)))
  if(!found)P.groups.push([...P.selected])
  render();toast(found?'已解散编组':'已编组，可一起拖动')
 },
 tidy:()=>{P.pos=layout();commands.fit()},
 fit:()=>{
  const left=Math.min(...P.pos.map(p=>p[0])),top=Math.min(...P.pos.map(p=>p[1]))
  const w=Math.max(...P.pos.map((p,i)=>p[0]+sizes[i][0]))-left,h=Math.max(...P.pos.map((p,i)=>p[1]+sizes[i][1]))-top
  P.zoom=1;fitTransform();const base=scale,root=$('#stage')
  P.zoom=Math.min((root.clientWidth-86)/w,(root.clientHeight-193)/h)/base
  P.pan=[(535-left-w/2)*base*P.zoom,(239.5-top-h/2)*base*P.zoom];render()
 },
 zoom:d=>changeZoom(d==='in'?1.15:1/1.15),
 locate,cmp:i=>locate(i,current(i),true),preview:()=>locate(P.item,P.v),compare:()=>locate(P.item,P.v,true),
 inspect:i=>{P.item=+i;P.v=current(i);P.selected=groupOf(+i);commands.object()},
 choose:v=>{P.v=+v;P.tab='obj';render()},
 toggleCompare:()=>{P.compare=!P.compare;render()},
 back:()=>{
  if(P.back){let [i,v]=P.back;P.back=null;P.focus=false;locate(i,v,true);return}
  P.focus=P.compare=false;if(P.tab==='film')P.tab='obj';P.v=current(P.item);render()
 },
 screen:s=>{P.focus=P.compare=false;P.back=null;P.v=current(P.item);P.screen=s;P.view='studio';if(P.tab==='film')P.tab='obj';render()},
 check:()=>reviewSheet('check'),reject:()=>reviewSheet('reject'),approve:()=>reviewSheet('approve'),submit:()=>reviewSheet('submit'),
 decide:kind=>{
  const i=P.item,v=P.v,k=i+'-'+v,reason=$('#reason')?.value.trim()
  if($('#reason')&&!reason){$('#reason').focus();return toast('请先填入'+(kind==='reject'?'返工意见':'审稿人'))}
  if(kind==='check')P.check[k]=true
  else P.reviews[k]={reject:'已退回',approve:'已通过',submit:'待审稿'}[kind]
  if(kind==='reject')P.remarks[k]=reason
  const action={reject:'退回修改',approve:'审稿通过',check:'技术检查通过',submit:'正式送审'}[kind]
  log(ver(i,v)+' · '+action+(reason?' · '+reason:''),i,v)
  closeLayer();render();toast(ver(i,v)+' · '+action+'（演示）')
 },
})
