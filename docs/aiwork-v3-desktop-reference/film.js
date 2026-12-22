'use strict';
// The two bundled preview copies have 720 frames each at a constant 24 fps.
// All editorial positions are integers. A range includes its last frame.
const FPS=24,LAST=719,SHOT=144
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
const two=n=>String(n).padStart(2,'0')
const tc=f=>'00:'+two(Math.floor(f/FPS))+':'+two(f%FPS)
const shots={1:['hall','film','sea','sign','hall'],2:['sea','film','hall','sign','film']}
const sceneName={hall:'沉浸展厅',film:'深海相遇',sea:'浪潮',sign:'导视细节'}
const shotName=(v,s)=>two(s+1)+'  '+sceneName[shots[v][s]]+(s===4?' · 片尾':'')
const onFilm=()=>mixed()&&P.view==='studio'&&P.focus&&P.item===3
const frame=()=>clamp(Math.floor(P.clock[P.v]*FPS+.0001),0,LAST)
const clipAt=(v,s)=>`<img class="shotThumb" alt="" src="assets/${shots[v][s]}.png">`
const noteFrame=m=>Math.min(LAST,Math.floor(m.t*FPS+.0001))
const noteTime=m=>tc(noteFrame(m))+(m.end>noteFrame(m)?' – '+tc(m.end):'')
const noteState=m=>m.status||'待修改'
const statuses=['待修改','已解决','已通过']
const shotStates=['未审',...statuses]
const noteClass=m=>noteState(m)==='待修改'?'yellow':'green'
const shotState=(v,s)=>filmData().states[v+'-'+s]||'未审'
let transientBrief=null
function filmData(){
 if(!P.film){
  P.film={mode:P.compare?'split':'one',wipe:50,sub:'notes',speed:1,states:{'2-1':'待修改','2-0':'已通过'},ranges:{1:{},2:{}}}
  P.comments[1].push({t:2,end:99,text:'开场先看海浪，再进入展厅。请核对新版的前四秒。',author:'林禾'})
  P.comments[2].push({t:14,end:396,text:'核对展墙亮度，保留地面反射层次。',author:'周扬',box:[32,20,47,41]})
  P.comments[2].push({t:21,text:'导视箭头需要清晰可辨。',author:'林禾',status:'已通过'})
 }
 return P.film
}
const range=()=>filmData().ranges[P.v]
const ranged=()=>range().a!=null&&range().b!=null
const rangeLabel=()=>range().a==null?'':tc(range().a)+' – '+(ranged()?tc(range().b):'…')
function skimMarkup(){
 return `<span class="skim"><video muted playsinline preload="metadata" src="assets/cut2.mp4"></video><span class="skimTime"></span><i></i></span><small class="spec">720p　24 fps</small>`
}
function bindSkim(){
 const tile=$('.tile[data-item="3"]'),v=$('.skim video')
 if(!v||!tile)return
 tile.addEventListener('pointermove',ev=>{
  if(drag||hand||space)return
  const rect=tile.getBoundingClientRect()
  const p=clamp((ev.clientX-rect.left)/rect.width,0,1)
  const f=Math.round(p*LAST)
  v.currentTime=(f+.25)/FPS
  $('.skimTime').textContent=tc(f)
  $('.skim i').style.width=p*100+'%'
  tile.classList.add('skimming')
 })
 tile.onpointerleave=()=>tile.classList.remove('skimming')
}
function filmToolbar(){
 const f=filmData()
 return `${b('back',P.back?'返回对比':'返回成果','ArrowLeft','soft')}<span class="divider"></span>
 <h3>宣传片</h3><select class="verSelect" aria-label="正在审阅的版本">${[2,1].map(n=>opt(n,'V'+n,P.v)).join('')}</select>
 <div class="segment">${[['one','单版','Video'],['split','并排','GitCompareArrows'],['wipe','划线','MoveHorizontal']].map(([m,t,i])=>b('layout:'+m,t,i,f.mode===m?'on':'')).join('')}</div>
 ${b('production','制作与交付','Files','sub')}`
}
function filmViewer(){
 const f=filmData(),v=P.v,mode=f.mode
 const player=n=>`<video data-cut="${n}" preload="auto" muted playsinline src="assets/cut${n}.mp4"></video>`
 const label=n=>`<span class="cutLabel">V${n}　${n===1?'展厅开场':'海浪开场'}</span>`
 const picture=n=>`<div class="monitor"><div class="picture" data-camera="${n}">${player(n)}${mode==='split'?label(n):''}<div class="ink"></div></div></div>`
 const split=mode==='split'
 const wipe=`<div class="monitor"><div class="picture wipe" data-camera="${v}" style="--split:${f.wipe}%">${player(2)}${player(1)}
 <span class="cutLabel">V1</span><span class="cutLabel right">V2</span><div class="wipeLine">${ic('MoveHorizontal',18)}</div>
 <input type="range" id="wipe" aria-label="划线对比位置" value="${f.wipe}" min="0" max="100"></div></div>`
 return `<section class="movie">
 <div class="movieInfo"><span class="versionTitle">${host(3)} Trailer_V${v}.mp4</span><span>代理预览　1280 × 720　24 fps　静音</span><span class="grow"></span>
 ${P.compare?tag('同步播放 · 审阅 V'+v,'blue'):''}${ib('filmHelp','审片快捷键','CircleHelp')}</div>
 <div class="screens ${mode}">${mode==='wipe'?wipe:split?picture(1)+picture(2):picture(v)}</div>
 <div class="transport">
 ${ib('step:-1','上一帧 ←','ChevronLeft')}${ib('playFilm','播放 / 暂停 · 空格','Play','playKey')}${ib('step:1','下一帧 →','ChevronRight')}
 <span class="clockRead"><b id="time${v}">${tc(frame())}</b> / 00:30:00</span>
 <select id="rate" aria-label="播放速度">${[.5,1,1.5,2].map(r=>opt(r,r+'×',f.speed)).join('')}</select>
 <span class="grow"></span>
 ${b('point:a','入点 I','','setPoint','title="设入点 I"')}${b('point:b','出点 O','','setPoint','title="设出点 O"')}
 ${ib('rangeLoop','循环区间','Repeat2')}${ib('clearRange','清除区间','X')}
 <span class="divider"></span>${b('drawBox','圈选','Group','drawKey')}${b('comment:'+v,'写批注','MessageSquare','light')}
 </div>
 <div class="track"><div class="ruler">${[0,6,12,18,24,30].map(s=>`<time>00:${two(s)}</time>`).join('')}</div>
 <div class="strip">${shots[v].map((im,i)=>`<div class="stripShot" style="background-image:url(assets/${im}.png)"><span>${shotName(v,i)}</span></div>`).join('')}
 <div class="selectedRange"></div><div class="needle"></div>
 <input id="scrub" type="range" min="0" max="719" value="${frame()}" aria-label="按帧定位"></div>
 <div class="markers">${P.comments[v].map((m,j)=>`<button class="${noteClass(m)}" title="${noteTime(m)} · ${e(m.text)}" aria-label="定位批注 ${j+1}" data-a="seek:${v}:${j}" style="left:${noteFrame(m)/720*100}%;width:${Math.max(0,(m.end??0)-noteFrame(m)+1)/720*100}%"></button>`).join('')}</div>
 </div></section>`
}
function filmPanel(){
 const f=filmData(),v=P.v,notes=P.comments[v]
 const cards=notes.map((m,i)=>`<div class="opinion" data-note="${i}">
 ${b('seek:'+v+':'+i,`<span class="noteTop"><time>${noteTime(m)}</time>${m.box?ic('Group',14):''}</span><span>${e(m.text)}</span>`,'','noteLink')}
 <div class="noteBy"><small>${e(m.author||'林禾')} · V${v}</small>${stateSelect('note',i,noteState(m))}</div></div>`).join('')
 const reel=shots[v].map((id,i)=>`<div class="shotRow">${b('cue:'+i,clipAt(v,i)+`<span>${shotName(v,i)}<small>${tc(i*SHOT)}</small></span>`)}${stateSelect('shot',i,shotState(v,i))}</div>`).join('')
 const previous=P.comments[1].map((m,j)=>`<div class="opinion">${b('retest:'+j,`<time>V1　${noteTime(m)}</time><span>${e(m.text)}</span><small>${ic('GitCompareArrows',14)} 同步定位两版</small>`,'','noteLink')}<div class="noteBy"><small>V2 复核</small>${stateSelect('retest',j,m.retest||'未审')}</div></div>`).join('')
 return `<div class="filmSummary"><b>V${v}　${badge(review(3,v))}</b><small>${P.check['3-'+v]?'技术检查通过':'待检查'} · 模拟</small></div>
 <div class="segment filmTabs">${[['notes','批注 '+notes.length],['shots','镜头'],['previous','上版复核']].map(([k,t])=>b('filmSub:'+k,t,'',f.sub===k?'on':'')).join('')}</div>
 ${f.sub==='notes'?cards||noData('按 C 记录第一条意见'):f.sub==='shots'?reel+note('逐镜头意见与整版审稿分别记录。'):previous+note('按相同时间码回看 V1 意见，镜头重排后请人工复核。')}
 ${b('production','素材、源工程与交付','Files','soft wide')}`
}
function stateSelect(kind,id,value){
 return `<select class="stateSelect ${value==='待修改'?'amber':value==='未审'?'':'pass'}" data-state="${kind}" data-idx="${id}" aria-label="${kind==='shot'?'镜头':kind==='note'?'意见':'复核'} ${id+1} 状态">${(kind==='note'?statuses:shotStates).map(s=>opt(s,s,value)).join('')}</select>`
}
function boxMarkup(box){
 if(!box)return ''
 const [x,y,w,h]=box
 return `<i class="inkBox" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></i>`
}
let drawing=false, pendingBox=null, movieTick=0
const movies=()=>all('.movie video')
const leader=()=>$('video[data-cut="'+P.v+'"]')
function pauseMovie(){movies().forEach(v=>v.pause());cancelAnimationFrame(movieTick);const key=$('.playKey');if(key)key.innerHTML=ic('Play')}
function seekFrame(n,pause=true){
 if(pause)pauseMovie()
 const f=clamp(n,0,LAST)
 P.clock[P.v]=f/FPS
 movies().forEach(el=>{el.currentTime=(f+.15)/FPS})
 updatePlayhead()
 if(pause)save()
}
function updatePlayhead(){
 const n=frame(),v=P.v,a=range().a,z=range().b
 $('#time'+v).textContent=tc(n)
 $('#scrub').value=n;$('#scrub').setAttribute('aria-valuetext',tc(n))
 $('.needle').style.left=n/720*100+'%'
 const band=$('.selectedRange')
 band.hidden=a==null
 if(a!=null){band.style.left=a/720*100+'%';band.style.width=(Math.max(a,z??n)-a+1)/720*100+'%'}
 all('.opinion[data-note]').forEach(el=>el.classList.toggle('live',inNote(n,P.comments[v][el.dataset.note])))
 all('.stripShot').forEach((el,i)=>el.classList.toggle('here',Math.floor(n/SHOT)===i))
 for(const ink of all('.ink')){
  const cut=+ink.parentNode.dataset.camera
  const boxes=cut===v&&pendingBox?boxMarkup(pendingBox):P.comments[cut].filter(m=>inNote(n,m)&&m.box).map(m=>boxMarkup(m.box)).join('')
  if(ink.dataset.geometry!==boxes&&!drawing){ink.innerHTML=boxes;ink.dataset.geometry=boxes}
 }
}
function inNote(n,m){return n>=noteFrame(m)&&n<=(m.end??noteFrame(m)+11)}
function refreshMarks(){
 all('.setPoint').forEach((el,i)=>{
  const value=i?range().b:range().a
  el.classList.toggle('on',value!=null);el.textContent=(i?'出点 ':'入点 ')+(value==null?(i?'O':'I'):tc(value))
 })
 $('[data-a="rangeLoop"]').classList.toggle('on',!!range().loop)
 updatePlayhead()
}
async function moviePlay(){
 if(drawing)return
 if(range().loop&&(frame()<range().a||frame()>=range().b))seekFrame(range().a)
 else if(frame()>=LAST)seekFrame(0)
 const main=leader()
 const players=movies()
 await Promise.all(players.map(player=>player.play()))
 if(!main.isConnected||main.paused)return
 $('.playKey').innerHTML=ic('Pause')
 const tick=()=>{
  if(!main.isConnected)return
  const n=Math.floor(main.currentTime*FPS)
  if(range().loop&&n>range().b){seekFrame(range().a,false);if(main.ended)moviePlay();else movieTick=requestAnimationFrame(tick);return}
  P.clock[P.v]=Math.min(n,LAST)/FPS
  if(main.ended||main.paused){pauseMovie();updatePlayhead();save();return}
  players.forEach(p=>{if(p!==main&&!p.seeking&&Math.abs(p.currentTime-main.currentTime)>1/FPS)p.currentTime=main.currentTime})
  updatePlayhead()
  movieTick=requestAnimationFrame(tick)
 }
 cancelAnimationFrame(movieTick);tick()
}
function bindMovies(){
 cancelAnimationFrame(movieTick);pendingBox=null;drawing=false;bindSkim()
 if(!onFilm())return
 const f=filmData()
 for(const el of movies()){
  el.playbackRate=f.speed
  el.currentTime=(frame()+.15)/FPS
  el.onclick=()=>commands.playFilm()
  el.onerror=()=>{if(el.isConnected)toast('样片不可用。请检查解压后的 assets 目录。')}
 }
 $('#scrub').oninput=ev=>seekFrame(+ev.target.value)
 $('#rate').onchange=ev=>{f.speed=+ev.target.value;movies().forEach(el=>el.playbackRate=f.speed);save()}
 $('.verSelect').onchange=ev=>{const n=frame();P.v=+ev.target.value;P.clock[P.v]=n/FPS;P.tab='film';render()}
 if($('#wipe'))$('#wipe').oninput=ev=>{f.wipe=+ev.target.value;$('.wipe').style.setProperty('--split',f.wipe+'%');save()}
 refreshMarks()
}

function drawRegion(){
 if(drawing){cancelDraw();return}
 if(ranged()&&(frame()<range().a||frame()>range().b))return toast('当前帧不在已选区间内，请先清除区间或定位到区间内。')
 if(filmData().mode==='wipe'){commands.layout('split')}
 pauseMovie()
 const ink=$('[data-camera="'+P.v+'"] .ink')
 drawing=true;ink.classList.add('drawing');$('.drawKey').classList.add('on')
 toast('在 V'+P.v+' 画面拖出方框，Esc 取消')
 const point=ev=>{
  const r=ink.getBoundingClientRect()
  return [clamp((ev.clientX-r.left)/r.width*100,0,100),clamp((ev.clientY-r.top)/r.height*100,0,100)]
 }
 let origin
 ink.onpointerdown=ev=>{origin=point(ev);ink.setPointerCapture(ev.pointerId)}
 ink.onpointermove=ev=>{
  if(!origin)return
  const [x,y]=point(ev),[a,b]=origin
  pendingBox=[Math.min(x,a),Math.min(y,b),Math.abs(x-a),Math.abs(y-b)].map(t=>Math.round(t*10)/10)
  ink.dataset.geometry='pending';ink.innerHTML=boxMarkup(pendingBox)
 }
 ink.onpointerup=()=>{
  origin=null
  if(!pendingBox||pendingBox[2]<1||pendingBox[3]<1){pendingBox=null;return toast('请拖出一个更大的选区')}
  cancelDraw(true);commands.comment(P.v)
 }
 ink.onpointercancel=()=>cancelDraw()
}
function cancelDraw(retain=false){
 drawing=false;$('.drawKey')?.classList.remove('on')
 const ink=$('.drawing')
 if(ink){ink.classList.remove('drawing');ink.dataset.geometry='pending';ink.onpointerdown=ink.onpointerup=ink.onpointermove=ink.onpointercancel=null}
 if(!retain){pendingBox=null;if(onFilm())updatePlayhead()}
}
function noteDialog(v){
 pauseMovie()
 const n=pendingBox?frame():(ranged()?range().a:frame())
 sheet('comment','V'+v+' 批注 · '+(ranged()?rangeLabel():tc(n)),
 `<div class="referenceFrame"><video muted preload="auto" poster="assets/${shots[v][Math.floor(n/SHOT)]}.png" src="assets/cut${v}.mp4#t=${(n+.15)/FPS}"></video>${boxMarkup(pendingBox)}</div>
 <small>${shotName(v,Math.floor(n/SHOT))}　·　${ranged()?'区间':'单帧'}${pendingBox?'　·　含画面选区':''}　·　24 fps</small>
 <label>修改意见<textarea id="reason" maxlength="500" placeholder="告诉剪辑师哪里需要调整"></textarea></label>`,
 b('close','取消')+b('addNote:'+v,'保存批注','MessageSquare','primary'))
 $('#reason').focus()
}
function addMovieNote(v){
 const text=$('#reason').value.trim();if(!text)return toast('请先写下批注')
 const n=ranged()?range().a:frame()
 const m={t:n/FPS,end:ranged()?range().b:n,box:pendingBox,anchor:pendingBox?frame():n,text,author:'我'}
 P.comments[v].unshift(m)
 log('宣传片 V'+v+' · '+noteTime(m)+' · '+text,3,v)
 filmData().ranges[v]={};filmData().sub='notes';P.clock[v]=n/FPS
 P.tab='film';P.side=true;closeLayer();render()
}
function goNote(v,j){
 const m=P.comments[v][j]
 filmData().ranges[v]=m.end>noteFrame(m)?{a:noteFrame(m),b:m.end}:{}
 if(!onFilm()||P.v!==v){P.clock[v]=noteFrame(m)/FPS;locate(3,v);return}
 seekFrame(noteFrame(m));refreshMarks()
}
Object.assign(commands,{
 layout:m=>{filmData().mode=m;P.compare=m!=='one';render()},
 playFilm:()=>{if(!leader().paused){pauseMovie();save()}else moviePlay().catch(()=>toast('无法播放，请检查样片。'))},
 step:d=>seekFrame(frame()+Number(d)),
 cue:i=>{range().loop=false;seekFrame(+i*SHOT+18);refreshMarks()},
 point:k=>{
  pauseMovie();const r=range(),n=frame()
  if(k==='a'){r.a=n;if(r.b<=n)delete r.b}
  else{if(r.a==null)r.a=0;if(n<=r.a)return toast('出点须晚于入点');r.b=n}
  r.loop=false;refreshMarks();save()
 },
 rangeLoop:()=>{if(!ranged())return toast('先用 I 和 O 标出区间');range().loop=!range().loop;refreshMarks();save()},
 clearRange:()=>{filmData().ranges[P.v]={};refreshMarks();save()},
 drawBox:drawRegion,comment:v=>noteDialog(+v),addNote:v=>addMovieNote(+v),seek:(v,j)=>goNote(+v,+j),
 filmSub:k=>{filmData().sub=k;rerenderSide();updatePlayhead()},
 retest:j=>{const n=noteFrame(P.comments[1][j]);P.v=2;P.clock[2]=n/FPS;filmData().ranges[2]={};commands.layout('split')},
 filmHelp:()=>sheet('help','审片快捷键',pair('空格','播放或暂停')+pair('← / →','前后移动一帧')+pair('I / O','标记入点和出点，含首尾帧')+pair('C / R','写批注 / 圈选画面')+pair('Esc','取消圈选、关弹窗或返回')+note('时间码为分、秒、帧。媒体为 24 fps 静音样片。对照使用统一时间码，重排的镜头需人工匹配。')),
})
document.addEventListener('keydown',ev=>{
 if(!onFilm()||ev.isComposing||ev.altKey||ev.ctrlKey||modal.open||ev.target.matches('input:not(#scrub):not(#wipe),select,textarea'))return
 if(ev.key==='Escape'&&drawing){ev.preventDefault();cancelDraw();return}
 const action={ArrowLeft:'step:-1',ArrowRight:'step:1',' ':'playFilm',i:'point:a',o:'point:b',r:'drawBox',c:'comment:'+P.v}[ev.key.length===1?ev.key.toLowerCase():ev.key]
 if(action){ev.preventDefault();route(action)}
})
document.addEventListener('change',ev=>{
 const el=ev.target,k=el.dataset.state
 if(!k)return
 const i=+el.dataset.idx,s=el.value,v=P.v
 let event
 if(k==='shot'){filmData().states[v+'-'+i]=s;event='V'+v+' · 镜头 '+shotName(v,i)}
 else if(k==='note'){const m=P.comments[v][i];m.status=s;event='V'+v+' · '+noteTime(m)+' · '+m.text}
 else{const m=P.comments[1][i];m.retest=s;event='V1 → V2 复核 · '+noteTime(m)}
 log('宣传片 '+event+' · '+s,3,k==='retest'?2:v)
 el.className='stateSelect '+(s==='待修改'?'amber':s==='未审'?'':'pass')
 if(k==='note')$('.markers').children[i].className=noteClass(P.comments[v][i])
 save()
})
function handoffChoices(){
 const v=P.v,items=[]
 P.comments[v].forEach(m=>{
  if(noteState(m)!=='待修改')return
  const pos=m.box?' · 画面框（左、上、宽、高）'+m.box.join('% / ')+'%':''
  items.push({n:noteFrame(m),anchor:m.anchor,box:m.box,text:noteTime(m)+(m.box&&m.anchor!=null?' · 参考帧 '+tc(m.anchor):'')+pos+'\n'+m.text})
 })
 shots[v].forEach((key,i)=>{
  if(shotState(v,i)==='待修改')items.push({n:SHOT*i+18,text:tc(i*SHOT)+' – '+tc((i+1)*SHOT-1)+' · 镜头 '+shotName(v,i)+' 待修改'})
 })
 if(v===2)P.comments[1].filter(m=>m.retest==='待修改').forEach(m=>items.push({n:noteFrame(m),text:'V1 → V2 复核 · '+noteTime(m)+'\n'+m.text}))
 return items
}
commands.rework=()=>{
 const v=P.v,items=handoffChoices()
 sheet('rework','整理返工单 · V'+v,
 note('勾选要交给剪辑师的意见。固定指令后，可在历史中回查。稿件状态需要单独确认。')+
 (items.map((m,i)=>`<label class="pickNote"><input type="checkbox" value="${i}" checked><span class="refTiny">${refPreview(v,m.anchor??m.n)}${boxMarkup(m.box)}</span><span>${e(m.text)}</span></label>`).join('')||noData('暂无待修改项，请先批注或标记镜头。')),
 b('close','取消')+(items.length?b('toBrief','组装返工指令','ArrowRight','primary'):''))
}
commands.toBrief=()=>{
 const v=P.v,items=handoffChoices()
 const picked=all('.pickNote input:checked').map(el=>items[el.value])
 if(!picked.length)return toast('请至少选择一条意见')
 transientBrief={goal:'请按选中的意见修改宣传片 V'+v+'，交回新版本和修改说明。',tpl:'',expert:false,extra:'',brand:'',src:'',knowledge:false,target:targets[2],
 clip:{v,items:picked},fixed:'宣传片 V'+v+' · AW-04 / R'+v+' · Trailer_V'+v+'.mp4 · 24 fps（分:秒:帧）\n'+picked.map((m,j)=>(j+1)+'. '+m.text).join('\n')}
 assemble()
}
function refFrames(clip){
 if(!clip)return ''
 return `<div class="references">${clip.items.map((m,i)=>`<div class="refTiny">${refPreview(clip.v,m.anchor??m.n)}${boxMarkup(m.box)}<small>${i+1}</small></div>`).join('')}</div>`
}
commands.toFrame=(j,n)=>{const c=P.packs[j].clip;P.clock[c.v]=c.items[n].n/FPS;locate(3,c.v)}

const refPreview=(v,n)=>`<video muted preload="auto" poster="assets/${shots[v][Math.floor(n/SHOT)]}.png" src="assets/cut${v}.mp4#t=${(n+.15)/FPS}"></video>`
const localMedia=new Map()
function captureMedia(files){
 const file=files[0]
 const kind=file.type.startsWith('video/')?'视频':file.type.startsWith('audio/')?'音频':/\.(prproj|aep|drp|blend)$/i.test(file.name)?'工程':''
 if(!kind)return false
 const item={name:file.name,time:now(),kind,local:crypto.randomUUID()}
 if(kind!=='工程')localMedia.set(item.local,URL.createObjectURL(file))
 P.ideas.push(item);save()
 if(layer==='ideas')ideaDialog()
 else if(mixed())production('media')
 else if(!modal.open)render()
 toast(kind==='工程'?'已记下工程文件名，未读取内容':'仅供本页临时预览，重新打开后只保留文件名')
 return true
}
function production(section='media'){
 const v=P.item===3?P.v:2
 const prep=title('脚本与分镜 · 外部交回')+pair('目标','以潮汐为叙事线索，在半分钟内交代展览主题、空间和到访信息。')+
 shots[v].map((s,i)=>b('jumpShot:'+v+':'+i,clipAt(v,i)+`<span class="grow">${shotName(v,i)}<small>${tc(i*SHOT)} · ${i===4?'片尾信息 · 核对展名':({hall:'展厅全景 · 检查大屏亮度',film:'鲸与潜水员同框 · 留白',sea:'海浪俯视 · 核对题字',sign:'入口标识 · 核对动线'})[s]}</small></span>${tag(shotState(v,i))}`,'','row')).join('')
 const mediaBody=title('交件文件 · V'+v)+
 row('locate:3:'+v,'Trailer_V'+v+'.mp4','审片代理 · 1280 × 720 · 24 fps','Clapperboard',tag('可预览','green'))+
 pair('源工程','Trailer.prproj · Premiere Pro')+pair('原始镜头','5 段索引 · 未连接原片')+pair('音轨','配音与混音尚未交回，当前代理静音')+pair('依赖','标题字库 · 授权待核对')+
 title('项目内参考',b('pickMedia','加入引用','Plus','soft'))+
 `<input id="mediaFile" hidden type="file" accept="video/*,audio/*,.prproj,.aep,.drp,.blend">`+
 note('拖入演示视频、音频或工程文件。仅本页临时播放，刷新后保留文件名。工程只登记名称，不解析。')+
 P.ideas.map(it=>{
  const url=localMedia.get(it.local)
  return `<div class="mediaRef">${e(it.name)}<small>${it.kind} · ${url?'临时引用':it.kind==='工程'?'未接宿主':it.local?'需重新选择文件':'项目参考'}</small>
  ${url?(it.kind==='视频'?`<video src="${url}" controls preload="metadata"></video>`:`<audio src="${url}" controls></audio>`):''}</div>`
 }).join('')
 const delivery=title('交付规格 · 演示清单')+[['母版','3840 × 2160 / ProRes 422 HQ','未交件'],['展厅横版','1920 × 1080 / H.264','待输出'],['社交竖版','1080 × 1920 / H.264','待适配'],['字幕与配音','中文字幕 SRT / WAV','未交件']].map(([n,s,t])=>pair(n,s+'<small>'+t+'</small>')).join('')+
 note('当前 V'+v+' 为审片代理。批准稿件不会产生母版或其他规格。实际输出需在外部软件中完成。','yellow')+
 b('outputBrief:'+v,'准备交付要求','ClipboardList','soft wide')
 sheet('production','宣传片 V'+v+' · 制作与交付',
 tabs('production',[['prep','脚本与分镜'],['media','素材与工程'],['delivery','交付规格']],section)+({prep,media:mediaBody,delivery})[section],
 b('evidenceMovie:'+v,'交件与执行','History','soft')+b('close','完成','','primary'),'drawer')
 if($('#mediaFile'))$('#mediaFile').onchange=ev=>{if(ev.target.files.length&&!captureMedia(ev.target.files))toast('请选择视频、音频或支持的工程文件')}
 modal.querySelectorAll('.mediaRef video,.mediaRef audio').forEach(el=>{
  el.onerror=()=>toast('浏览器无法预览该编码，仅保留名称。')
  el.ontimeupdate=()=>{el.previousElementSibling.textContent='本页临时预览 · '+[Math.floor(el.currentTime/60),Math.floor(el.currentTime)%60].map(two).join(':')}
 })
 modal.querySelector('.scroller').scrollTop=0
}
Object.assign(commands,{
 production,pickMedia:()=>$('#mediaFile').click(),
 jumpShot:(v,i)=>{P.clock[v]=i*6+.75;locate(3,v);commands.filmSub('shots')},
 evidenceMovie:v=>{P.item=3;P.v=+v;P.selected=[3];if(!P.focus)render();evidence()},
 outputBrief:v=>{
  transientBrief={goal:'基于宣传片 V'+v+' 准备多规格交付。请先核对版权和母版质量。',extra:'4K ProRes 422 HQ 母版、1080p H.264 横版、1080 × 1920 竖版、SRT 字幕及 WAV 配音。',target:targets[2],brand:'',src:'',tpl:''}
  assemble(['extra'])
 }
})
function reviewLink(){
 if(location.hash!=='#review')return
 history.replaceState(null,'',location.href.split('#')[0])
 S.id=0;P=S.projects[0];P.back=null;P.focus=false;P.side=P.pinned=true;P.clock[2]=9
 locate(3,2)
}
window.addEventListener('hashchange',reviewLink)

function localPreview(it){
 const src=localMedia.get(it.local)
 if(!src)return ''
 const player=it.kind==='视频'?'video':'audio'
 return `<div class="mediaRef"><${player} controls preload="metadata" src="${src}"></${player}></div>`
}
