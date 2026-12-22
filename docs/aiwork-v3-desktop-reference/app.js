'use strict';
function nav(){
 return `<header class="top">${b('projects','<img src="assets/mark.svg" alt="">AIWORK','','logo','title="我的项目"')}
 <span class="divider"></span>${b('projects','<strong>'+e(P.name)+'</strong>'+ic('ChevronDown',15),'FolderClosed','project')}
 <div class="modes">${[['studio','创意制作','Layers'],['gov','Agent 治理','Workflow'],['lib','资源库','Library']].map(([a,t,i])=>b('view:'+a,t,i,P.view===a?'active':'')).join('')}</div>
 <span class="grow"></span>${b('demo','演示数据','Unplug','demo')}${ib('full',document.fullscreenElement?'退出全屏':'全屏',document.fullscreenElement?'Minimize2':'Maximize2')}
 ${b('brief','组装本轮指令','Plus','primary')}</header>`
}
function rail(){
 return `<nav class="rail">${[['projects','项目','FolderKanban'],['ideas','灵感','Images'],['history','历史','History'],...(mixed()?[['screen:ship','交付','PackageCheck']]:[])].map(([a,s,i])=>b(a,s,i,P.view==='studio'&&a==='screen:ship'&&P.screen==='ship'&&!P.focus?'on':'')).join('')}
 <span class="grow"></span>${b('maint','维护','Wrench')}${b('demo','演示','CircleHelp')}<span class="avatar" title="林禾 · 演示身份">林</span></nav>`
}
function render(){
 save()
 const active=document.activeElement?.dataset.a
 $('#app').innerHTML=nav()+`<main>${rail()}${P.view==='studio'?studio():P.view==='gov'?gov():library()}</main>`
 if(active)$('#app [data-a="'+active+'"]')?.focus({preventScroll:true})
 bindBoard();bindMovies()
 document.title=P.name+' · AIWORK 演示'
}
const projectButtons=(other=false)=>S.projects.map((p,i)=>other&&S.id===i?'':b((other?'reuse:':'open:')+i,`<span class="projectIcon p${i}">${ic(['Waves','Layers','SquareTerminal'][i]||'Folder',22)}</span><span class="grow"><strong>${e(p.name)}</strong><small>${['混合项目 · 展厅交付','创意项目 · 品牌与资料','纯 Agent 项目 · 工作队列'][i]||'灵感 '+p.ideas.length+' 项'} / ${p.view==='lib'?'资源库':p.view==='gov'?'Agent 治理':p.compare?'版本对比':'创意制作'}</small></span>${S.id===i?tag('当前','green'):ic('ChevronRight')}`,'','row')).join('')
function projects(){
 sheet('projects','我的项目',projectButtons()+note('自动保留每个项目的工作位置。演示内容仅存于此浏览器，请勿放入真实客户资料。'),b('new:gov','新建 Agent 项目','Workflow','soft')+b('new:studio','空白项目','Plus','primary'))
}
function openProject(n,reuse=false){
 closeLayer();S.id=+n;P=S.projects[S.id]
 if(reuse){P.view='lib';P.cat='提示词';P.res='c'+S.recentCandidate}
 hand=false;render()
}
function ideaInput(){
 return `<div class="composer" id="drop"><textarea id="idea" maxlength="1600" aria-label="写下想法或粘贴链接" placeholder="写下想法，粘贴链接，或拖入参考图…">${e(P.ideaDraft)}</textarea>
 <div class="inline">${b('upload','图片或影音','Paperclip','sub')}<input hidden type="file" accept="image/png,image/jpeg,image/webp,video/*,audio/*,.prproj,.aep,.drp,.blend" id="file"><div class="grow"></div><kbd>Ctrl + Enter</kbd>${b('capture','放入灵感','ArrowRight','primary')}</div></div>`
}
function ideaRows(){
 return P.ideas.map((it,j)=>localPreview(it)+b('ideaUse:'+j,`${it.src?'<img src="'+it.src+'" alt="">':ic(it.kind==='链接'?'Link':'TextQuote',20)}<span class="grow"><strong>${e(it.name)}</strong><small>${it.kind} · ${it.time} · ${it.src?'仅本地缩略图':it.local?(localMedia.has(it.local)?'仅本页预览':'只登记文件名'):'仅保存文字'}</small></span>用于指令 ${ic('ArrowUpRight',15)}`,'','row')).reverse().join('')
}
function ideas(){
 return `<section class="scroll start grow"><div class="startInner"><div class="eyebrow">AIWORK　/　${P.brand?'PROJECT':'START'}</div><h1>${P.brand?e(P.name):'先放下一点灵感'}</h1>
 ${ideaInput()}<div class="inline">${b('rename','命名项目','Pencil','sub')}${b('view:gov','从治理视图开工','Workflow','sub')}<div class="grow"></div><small>本地演示 · 请使用样例内容</small></div>
 ${P.ideas.length?title('已放入的灵感',tag(P.ideas.length+' 项'))+ideaRows():''}
 ${title('继续项目',b('projects','全部项目','ChevronRight','link'))}
 ${b('open:0',`<img src="assets/hall.png" draggable="true" title="把这张参考图拖到输入区" alt="展厅参考图"><span class="grow"><strong>潮汐回声 · 海洋艺术展</strong><small>示例混合项目　/　4 件成果</small></span>打开项目 ${ic('ArrowRight')}`,'','sample row')}
 ${row('open:2','文档归档与巡检','纯 Agent 示例 · 工作队列','SquareTerminal')}</div></section>`
}
function ideaDialog(){if($('#app #idea')){$('#app #idea').focus();return}sheet('ideas','项目灵感',ideaInput()+title('已放入的灵感')+(ideaRows()||noData('可拖入演示图片，也可直接粘贴链接。')),'','drawer')}
function addIdea(name,src='',to=P){
 if(!name)return toast('写下想法或粘贴链接即可开始')
 to.ideas.push({name,src,time:now(),kind:src?'图片':/^https?:\/\//i.test(name)?'链接':'想法'})
 if(!src)to.ideaDraft=''
 save()
 if(P===to){if(layer==='ideas')ideaDialog();else if(!modal.open)render()}
 if(persistent)toast('已放入「'+to.name+'」')
}
function addImage(file){
 if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)return toast('请使用 12 MB 以内的 PNG、JPG 或 WebP 演示图')
 const url=URL.createObjectURL(file),img=new Image(),to=P
 img.onload=()=>{
  const canvas=document.createElement('canvas'),factor=Math.min(1,560/Math.max(img.width,img.height))
  canvas.width=Math.max(1,img.width*factor);canvas.height=Math.max(1,img.height*factor)
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
  URL.revokeObjectURL(url);addIdea(file.name,canvas.toDataURL('image/jpeg',.78),to)
 }
 img.onerror=()=>{URL.revokeObjectURL(url);toast('图片不可读，请换一张演示图')};img.src=url
}
function demo(){
 sheet('demo','离线演示',note('所有项目、身份、交件、费用和审核均为模拟。没有连接后端、宿主、模型、文件库或 AAOS。')+
 row('new:studio','首次空白','自由记录灵感，或切到示例项目','FolderPlus')+row('sample','展厅示例','查看四件成果和执行待办','Waves')+row('open:2','纯 Agent 示例','直接进入项目队列','Workflow')+
 '<a class="helpLink" href="guide.html" target="_blank" rel="noopener">演示路径、截图与旧入口对照 ↗</a>'+title('操作提示')+pair('切换项目','单击左上角项目名')+pair('画布','拖动平移，滚轮缩放，Shift 多选，双击预览')+pair('返回','Esc 关闭抽屉或返回上一层，F11 切换浏览器全屏')+
 note(persistent?'本浏览器自动保存演示状态。重置会清空本原型的本地记录。':'本地存储不可用，刷新后可能丢失。','yellow'),b('reset','重置演示','RotateCcw','soft')+b('close','知道了','','primary'))
}
function maintenance(){
 sheet('maint','维护与诊断',note('离线演示 · 未扫描本机环境，以下处理建议不会触发真实修复。')+
 (mixed()?title('项目问题')+row('locate:2:1','展厅工程缺少贴图','索取 floor_04.exr 后，重新打开源工程复核。','FileWarning')+row('locate:1:1','导视原件已变化','保留旧预览，向制作人索取变更版和新回执。','History'):title('交接维护')+row('history','查看交接记录','从本轮记录追查问题','History'))+
 title('维护任务')+row('fix','准备维护交接','生成草稿，列出复核步骤与恢复条件','Wrench')+pair('宿主与插件','未连接 · 无系统控制')+pair('采集与隐私','仅保存演示输入和缩略图，无后台观察')+pair('数据恢复','可从演示菜单重置样例，无真实备份')+pair('模型与服务','未配置 · 不产生调用'))
}
Object.assign(commands,{
 close:closeLayer,projects,demo,maint:maintenance,
 fix:()=>{P.draft.goal='核对缺失依赖和变更记录，给出补件、复测、回退步骤。禁止修改原件。';save();assemble()},
 open:openProject,reuse:n=>openProject(n,true),
 sample:()=>{openProject(0);P.side=true;P.tab='todo';commands.screen('board')},
 view:v=>{P.view=v;render()},
 new:v=>{S.projects.push(project(v==='gov'?'新建 Agent 项目':'未命名项目',v));openProject(S.projects.length-1)},
 rename:()=>sheet('rename','命名项目',`<label>项目名<input id="projectName" value="${e(P.name)}" maxlength="90"></label>`,b('name','确认','Check','primary')),
 name:()=>{const value=$('#projectName').value.trim();if(!value)return toast('请填入项目名');P.name=value;closeLayer();render()},
 ideas:ideaDialog,capture:()=>addIdea($('#idea').value.trim()),upload:()=>$('#file').click(),
 ideaUse:j=>{P.draft.src='idea'+j;save();assemble(['refs'])},
 reset:()=>sheet('reset','重置本地演示？',note('将清空本原型内新增的灵感、草稿、项目和决定，恢复初始示例。','yellow'),b('close','取消')+b('confirmReset','确认重置','','danger')),
 confirmReset:()=>{for(const url of localMedia.values())URL.revokeObjectURL(url);localMedia.clear();S=initial();openProject(0)},
 full:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else {await document.documentElement.requestFullscreen();setTimeout(()=>{if(document.fullscreenElement&&innerHeight<screen.height-5)toast('浏览器窗口未铺满屏幕，可按 F11 进入原生全屏。')},700)}}catch{toast('当前浏览器阻止了全屏，可用 F11。')}}
})
document.onfullscreenchange=()=>{document.querySelector('header.top').outerHTML=nav();fitTransform()}
window.addEventListener('resize',fitTransform)
window.addEventListener('pagehide',save)
document.addEventListener('input',ev=>{if(ev.target.id==='idea'){P.ideaDraft=ev.target.value;save()}})
document.addEventListener('change',ev=>{if(ev.target.id==='file'&&ev.target.files.length&&!captureMedia(ev.target.files))addImage(ev.target.files[0])})
document.addEventListener('dragover',ev=>{ev.preventDefault();$('#drop')?.classList.add('drag')})
document.addEventListener('dragleave',ev=>{if(!ev.relatedTarget)$('#drop')?.classList.remove('drag')})
document.addEventListener('drop',ev=>{
 ev.preventDefault();$('#drop')?.classList.remove('drag')
 if(modal.open&&!['production','ideas'].includes(layer))return
 if(ev.dataTransfer.files.length&&captureMedia(ev.dataTransfer.files))return
 if(layer==='production')return toast('可拖入演示视频、音频或工程引用')
 if(!$('#drop'))ideaDialog()
 if(ev.dataTransfer.getData('text/uri-list')===new URL('assets/hall.png',location.href).href){addIdea('展厅空间参考.png','assets/hall.png');return}
 if(ev.dataTransfer.files.length)addImage(ev.dataTransfer.files[0]);else addIdea(ev.dataTransfer.getData('text/plain').trim())
})
document.addEventListener('paste',ev=>{if((!modal.open||layer==='ideas')&&ev.clipboardData.files.length){ev.preventDefault();if(!captureMedia(ev.clipboardData.files))addImage(ev.clipboardData.files[0])}})
document.addEventListener('keydown',ev=>{
 if(ev.isComposing)return
 if(ev.ctrlKey&&ev.key==='Enter'&&ev.target.id==='idea')return commands.capture()
 if(modal.open||ev.defaultPrevented||ev.target.matches('input,textarea,select,video'))return
 if(ev.key==='Escape'){
  if(P.view==='studio'&&P.focus)commands.back()
  else if(P.view==='studio'&&P.side)commands.side()
 }
 if($('#stage')&&ev.key===' '&&!ev.target.closest('button')){ev.preventDefault();space=true;$('#stage').classList.add('hand')}
})
document.addEventListener('keyup',ev=>{if(ev.key===' '){space=false;if(!hand)$('#stage')?.classList.remove('hand')}})
window.addEventListener('blur',()=>{space=false})
document.addEventListener('error',ev=>{
 const el=ev.target
 if(el.matches?.('.tile img,.frame img,.thumb img')){
  const slot=el.parentNode
  slot.classList.add('missing')
  slot.insertAdjacentHTML('beforeend','<span class="fallback">'+ic('FileWarning',22)+'<span>暂无预览</span></span>')
 }
},true)
if(location.hash==='#review')reviewLink();else render()
