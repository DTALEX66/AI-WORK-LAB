'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(name,size=17)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.Circle}</svg>`;
const btn=(a,t,i='',c='soft',x='')=>`<button type="button" class="btn ${c}" data-a="${a}" ${x}>${i?ic(i):''}${t}</button>`;
const ib=(a,i,t)=>btn(a,'',i,'ghost icon',`aria-label="${t}" title="${t}"`);
const tag=(s,c='gray',i='')=>`<span class="tag ${c}">${i?ic(i,14):'<i></i>'}${s}</span>`;
const field=(label,body)=>`<label class="field"><span>${label}</span>${body}</label>`;
const sel=(id,opts,v)=>`<select id="${id}">${opts.map((s,i)=>`<option value="${i}" ${i==v?'selected':''}>${esc(s)}</option>`).join('')}</select>`;
const row=(k,v)=>`<div class="kv"><span>${k}</span><div>${v}</div></div>`;
const note=(s,c='',i='Info')=>`<div class="note ${c}">${ic(i,17)}<div>${s}</div></div>`;
const h=(s,end='',pre='')=>`<div class="heading"><div>${pre}<h1>${esc(s)}</h1></div>${end}</div>`;
const back=(a,t)=>btn(a,t,'ArrowLeft','back');
const modal=$('#modal');
let toastTimer;
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3000)}
function openModal(title,content,foot='',wide=false){
 modal.className=wide?'wide':'';
 modal.innerHTML=`<header><h2 id="modalTitle">${esc(title)}</h2>${ib('close','X','关闭')}</header><div class="modalBody">${content}</div>${foot?`<footer>${foot}</footer>`:''}`;
 if(!modal.open)modal.showModal();modal.scrollTop=0;modal.querySelector('textarea,input')?.focus()
}
const toolDefs=[
 ['Photoshop','视觉设计','Ps','分层 PSD','链接素材 · TIFF','JPG','分层源稿与链接齐全，核对画布尺寸、色彩空间和文字安全区。','设计师'],
 ['Blender','CAD / 3D','Bl','工程 BLEND','贴图 · GLB','PNG','收集外链纹理，标注单位、相机和材质版本，提供可交换模型。','建模师'],
 ['Premiere Pro','视频制作','Pr','剪辑工程 PRPROJ','原片 · XML','MP4','核对时间线、帧率与离线媒体，交付可重连的素材清单。','剪辑师'],
 ['通用 Agent','流程协作','Ag','检查脚本 JS','清单 · JSON','HTML','仅检查被授权的样例清单，逐项标明依据，不修改来源文件。','执行协助'],
 ['生成工具','图像生成','G','参数记录 JSON','工作流 · 参考图','PNG','记录提示词、模型版本与种子，附引用授权和生成批次。','视觉策划'],
 ['CAD 工具','工业制图','Cd','图纸 DWG','外参 · DXF','PDF','核对比例、图层与单位，同时交回外部参照和交换图。','制图师']
];
const tools=toolDefs.map(([name,domain,code,src,dep,preview,rule,role],i)=>({name,domain,code,src,dep,preview,rule,role,i}));
const toolMark=i=>`<span class="toolmark t${i}">${tools[i].code}</span>`;
const toolLabel=i=>`<span class="inline">${toolMark(i)}${tools[i].name}</span>`;
const baseTemplates=[
 ['产品发布主视觉','突出产品轮廓与材质。保留左上标题安全区，使用暖白背景和侧向自然光。',0,3,'Aperture'],
 ['三维材质交接','核对产品曲面、倒角与漆面反射。保持真实比例，打包全部外部引用。',1,2,'Box'],
 ['短片节奏与分镜','首镜突出细节，切到产品全景，最后两秒留出品牌落版。',2,4,'Clapperboard'],
 ['交付文件巡检','按交付清单比对文件名、格式和版本，只列出差异与缺失证据。',3,2,'ListChecks'],
 ['氛围图探索','以产品主色为基准，探索三组光照方向。不得更改产品结构。',4,1,'WandSparkles'],
 ['结构图纸核查','逐一检查外形尺寸、形位公差、装配间距与修订标注。',5,1,'Ruler']
];
const project0='弧音 · 新品发布', ref='AAOS / 视觉规范 / 弧音色彩与留白 · v2.1';
const stateInfo={review:['待验收','amber','对比验收'],missing:['缺少依赖','red','补齐依赖'],failed:['执行失败','red','查看原因'],draft:['草稿','gray','继续整理'],waiting:['等待回传','blue','登记回传'],done:['已签收 · 模拟','green','查看记录'],redo:['待返工','amber','整理返工'],ready:['待交接','amber','查看交接单']};
const stateTag=t=>tag(...stateInfo[t.state].slice(0,2));
const runTypes={ok:['成功','green','CircleCheck'],fail:['失败','red','CircleX'],wait:['等待审批','amber','Clock3'],unknown:['证据未知','gray','CircleHelp'],cancel:['已取消','gray','OctagonX']};
const runData=[
 [4,'核对交付清单','通用 Agent','fail','14:26','未找到 manifest.csv，检查在读取清单时停止。','exit 2 · check.log / 18','林舟','修复清单引用，重新交接。','未知'],
 [3,'申请转码代理文件','视频助理 Agent','wait','14:08','申请只读访问样片，输出一份低码率预览。','申请单 REQ-83 · 只读 1 项','林舟','允许一次或拒绝本次申请。','未执行'],
 [2,'读取材质依赖','三维协作者','unknown','13:50','回执附件不可读，无法确认采集步骤是否结束。','receipt-27.json · 无法解析','陈青','索要原始凭据，确认后再判断。','未知'],
 [1,'核对预览尺寸','本地预检','ok','14:32','尺寸匹配 2400 × 1500 px。仅此项检查通过。','尺寸报告 IMG-02 · V2','林舟','对照修改要求并人工验收。','本地步骤'],
 [3,'生成旧版字幕','视频助理 Agent','cancel','昨天','申请人在执行前撤销了旧版字幕任务。','撤销记录 EVT-64','林舟','无需处理，记录已保留。','未执行']
];
let projects,tasks,runs,templates,selectedProject=-1,filter='全部',draft=null,draftKey='',tplIndex=0,toolIndex=0,first=false,collapsed=false,menu=false,runFilter='全部',prefill='';
function init(empty){
 first=empty;projects=empty?[]:[project0];tasks=[];runs=[];templates=baseTemplates.map(t=>[...t]);selectedProject=-1;filter=runFilter='全部';draft=null;draftKey='';prefill='';toolIndex=tplIndex=0;
 startStudio();if(empty)return;
 let defs=[
 ['ARC 01 发布主视觉',0,'review','14:32','为 ARC 01 便携音箱制作新品发布横幅，画面尺寸 2400 × 1500 px。','林舟'],
 ['音箱外壳与材质',1,'missing','13:52','交接 ARC 01 的外壳模型、材质与贴图，供后续动画使用。','陈青'],
 ['15 秒产品短片',2,'waiting','13:16','制作 15 秒新品短片，重点表现旋钮与金属网孔。','苏禾'],
 ['发布素材清单核对',3,'failed','14:26','核对发布文件的命名与交付数量，列出缺件。','通用 Agent'],
 ['社交平台预热图',4,'draft','昨天','制作三张方形预热图，突出橙色外壳与旋钮细节。','林舟']
 ];
 tasks=defs.map(([name,tool,state,time,brief,owner],i)=>{
 let t={id:i+1,name,tool,state,time,brief,owner,p:0,versions:[],history:[],kind:i,template:tool};
 if(i!==4){
 let d=makeDraft(t);if(i===3)d.maintenance=true;if(i===0){d.text='突出音箱细节，深灰背景，产品居中。';d.rev=2;d.useRef=false}
 t.snap=snapshot(d,1);t.history.push(t.snap);
 if(i===0){
 t.versions.push(version(t,'returned','产品偏暗，左侧标题区过窄。改用暖白底，向右移动音箱并提亮外壳。'));
 d=makeDraft(t);d.memo=t.versions[0].comment;t.snap=snapshot(d,2);t.history.push(t.snap);t.versions.push(version(t,'review'))
 }
 if(i===3)t.maintenance=true;
 if(i===1)t.versions.push(version(t,'missing'))
 }
 return t
 });
 runs=runData.map(([task,name,person,status,time,reason,evidence,next,decision,cost],k)=>({id:201-k,task,name,person,status,time,reason,evidence,next,decision,cost}))
}
function makeDraft(t={},idx=t.template??t.tool??tplIndex){
 const [title,text,tool,rev]=templates[idx],target=t.tool??tool;
 return {id:t.id||0,name:t.name||'',p:t.p??(selectedProject>=0?selectedProject:0),project:projects[t.p??Math.max(0,selectedProject)]||'',brief:t.brief||prefill,tool:target,role:tools[target].role,idx,title,text,rev,memo:t.versions?.at(-1)?.comment||'',useRef:!first&&(t.p??Math.max(0,selectedProject))===0&&idx<3,material:!first&&(t.p??Math.max(0,selectedProject))===0?['ARC01_产品图.tif','ARC01_尺寸表.pdf','ARC01_分镜.pdf','manifest.csv','ARC01_参考图.jpg','ARC01_草图.pdf'][idx]||'':'',extra:''}
}
function bodyText(d){
 const tool=tools[d.tool];
 return [`项目  ${d.project||'新项目'}  /  ${d.name||'未命名任务'}`,`交给  ${tool.name} · ${d.role}`,'',d.brief||'待补充需求',d.text,d.memo&&'本轮修改  '+d.memo,d.direction&&'方案  '+d.direction,d.channel&&'目标入口  '+['手工交接','宿主界面（示例）','外部工作流（示例）'][d.channel],d.model&&'外部制作模型  '+d.model,'',d.maintenance?'仅在批准范围内复现，保留回退方法。':tool.rule,d.maintenance?'返回  修复记录、依赖清单、复验日志与结果 JSON':'返回  '+[tool.src,tool.dep,tool.preview,'交付包 ZIP'].join('、'),d.extra,'',d.material?'参考资料  '+d.material:'参考资料  无',d.useRef&&d.p===0&&!first?'许可引用  '+ref+'（仅本项目可引用摘要）\n主色为日落橙，标题安全区至少占画面左侧 1/3。':'',`提示词  ${d.title} v${d.rev} · 本次副本`].filter(x=>x!==false&&x!==0).join('\n').replace(/\n{3,}/g,'\n\n').trim()
}
function snapshot(d,n){
 return {...d,n,key:`AW-${String(100+d.id)} / R${n} / P${d.idx+1}.${d.rev}`,body:bodyText(d)}
}
function version(t,status,comment=''){
 let v=t.versions.length+1;
 return {v,n:t.snap.n,key:`AW-${100+t.id}-R${t.snap.n}-V${v}`,snap:t.snap,status,comment,missing:status==='missing',time:v===1&&t.id===1&&!first?'昨天 17:40':t.time,tech:status==='missing'?'缺少依赖':'清单通过',author:t.owner}
}
const get=id=>tasks.find(t=>t.id==id), run=id=>runs.find(r=>r.id==id);
const idText=t=>'AW-'+(t.id+100);
const sub=(t,n=t.snap?.n||1)=>`${esc(projects[t.p])} <b class="sep">/</b> ${idText(t)} <b class="sep">/</b> 第 ${n} 轮`;
const views={home:['工作台','LayoutDashboard'],prompts:['提示词库','BookOpen'],results:['成果验收','Layers3'],runs:['执行与审批','Workflow'],tools:['工具目录','Boxes'],resources:navAdd.resources,cases:navAdd.cases};
const groups={review:'results',run:'runs',edit:'home',brief:'home',project:'home',start:'home'};
const route=()=>location.hash.slice(1).replace(/^local\//,'').split('/');
function go(url){
 modal.close();menu=false;
 if(first&&/^(review|brief|project)\//.test(url))url='local/'+url;
 if(location.hash==='#'+url)render();else location.hash=url
}
function missingRecord(page){
 const subject=page==='review'?'成果版本':page==='project'?'项目':'交接轮次';
 return h('记录不可用')+`<section class="card pad"><h2>当前场景中没有对应的${subject}</h2>
 <p class="hint">请核对任务编号、轮次与版本。刷新页面或切换场景会清空临时记录。</p>
 <div class="actions flex">${btn('go:home','返回工作台','ArrowLeft','dark')}${btn('go:results','浏览已有成果','Layers')}</div></section>`
}
function scene(){openModal('切换原型场景',`<p>切换后将重新载入所选样例。本页的临时编辑会清空。</p>${[['demo','Layers3','弧音新品发布','已有任务、两轮成果、缺件与执行记录'],['empty','FolderPlus','首次使用','从没有项目的工作空间开始']].map(([a,i,t,s])=>`<button class="pick" data-a="scene:${a}">${ic(i,23)}<span><strong>${t}</strong><small>${s}</small></span>${ic('ChevronRight')}</button>`).join('')}`)}
function render(){
 const previous=document.activeElement?.dataset.a;
 if(modal.open)modal.close();
 let [page='home',id,arg]=route();page=page||'home';
 let area=groups[page]||page, t=get(id);
 if(page==='home'){selectedProject=-1;prefill=''}
 if(page==='project'){selectedProject=projects[id]?Number(id):-1;if(selectedProject>=0){projectChoice=selectedProject;assetChoice=0}}
 const count=tasks.filter(t=>['review','missing'].includes(t.state)).length;
 let body;
 const wrongScene=location.hash.startsWith('#local/')!==first;
 const unavailable=(page==='review'&&(wrongScene||!t?.versions.length||arg!==undefined&&!t.versions.some(z=>String(z.v)===arg)))||
   (page==='brief'&&(wrongScene||!t?.snap||arg!==undefined&&!t.history.some(z=>String(z.n)===arg)))||
   (page==='project'&&(wrongScene||!projects[id]))||
   (['review','brief','project'].includes(page)&&route().length>(page==='project'?2:3));
 if(unavailable)body=missingRecord(page);
 else if(page==='resources')body=resources();
 else if(page==='cases')body=cases();
 else if(page==='map')body=mapView(id);
 else if(page==='settings')body=settings();
 else if(page==='prompts')body=prompts();
 else if(page==='tools')body=directory();
 else if(page==='runs')body=execution();
 else if(page==='run'&&run(id))body=execution(run(id));
 else if(page==='results')body=results();
 else if(page==='review'&&t?.versions.length)body=review(t,arg);
 else if(page==='brief'&&t?.snap)body=brief(t,arg);
 else if(page==='edit'&&(id==='new'||t))body=t?.snap&&!['redo','draft'].includes(t.state)?brief(t):edit(t,arg);
 else body=tasks.length||projects.length?home():welcome();
 const navTitle=views[area]?.[0]||navAdd[area]?.[0]||'工作台';
 document.title=navTitle+' · AIWORK';
 $('#app').innerHTML=`<div class="frame ${collapsed?'compact':''} ${menu?'menu':''}">
 <aside><div class="brand"><img src="assets/mark.svg" alt="">AIWORK</div>
 <nav>${Object.entries(views).map(([key,[name,icon]])=>`<button aria-current="${key===area&&page!=='project'?'page':'false'}" class="nav ${key===area&&page!=='project'?'on':''}" data-a="go:${key}">${ic(icon==='Blocks'?'Boxes':icon,19)}${name}${key==='results'&&count?`<em>${count}</em>`:key==='runs'&&runs.some(r=>r.status==='wait')?'<i class="notify"></i>':''}</button>`).join('')}</nav>
 <div class="projectLabel"><span>我的项目</span>${ib('newProject','Plus','新建项目')}</div><div class="projectList">${projects.map((p,i)=>`<button class="nav project ${page==='project'&&+id===i?'on':''}" data-a="go:project/${i}" title="${esc(p)}">${ic('Folder',17)}<span>${esc(p)}</span></button>`).join('')||'<div class="quiet">暂时没有项目</div>'}</div>
 <div class="sideBottom">${extraNav(area)}<button data-a="scene" class="scene"><span class="pic">${ic('PanelsTopLeft',18)}</span><span>原型场景<small>${first?'从零开始':'弧音发布样例'}</small></span>${ic('ChevronsUpDown',16)}</button>
 <button class="user" data-a="about"><span class="avatar">林</span><span>林舟<small>个人工作空间</small></span>${ic('CircleHelp',17)}</button></div></aside>
 <div class="workspace"><div class="top"><div class="inline">${ib('collapse','PanelLeft','切换侧栏')}<i class="divider"></i><button data-a="go:home">个人空间</button>${ic('ChevronRight',14)}<strong>${page==='project'?'项目':navTitle}</strong></div><div class="inline tools">${btn('search','搜索任务、能力 <kbd>Ctrl K</kbd>','Search','search')}<i class="divider"></i>${btn('about','离线原型','Unplug','ghost offline')}</div></div>
 <main tabindex="-1">${body}</main></div></div>`;
 window.scrollTo(0,0);
 const same=previous&&/^(filter|runFilter|mapScope|resourceTab|settingTab|asset|case|tool|tpl|compactMode|impact)(:|$)/.test(previous)&&all('button[data-a]').find(z=>z.dataset.a===previous);
 const title=$('h1');if(same)same.focus();else if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
 revealDestination();

}
function art(v=2,poster=false){
 return `<div class="art v${v} ${poster?'poster':''}">${poster?`<div class="print"><span>ARC &nbsp; / &nbsp; AUDIO</span><b>ARC<span>01</span></b><strong>${v===1?'随声而动':'让声音，自由一点。'}</strong><small>PORTABLE SPEAKER &nbsp; — &nbsp; 01</small></div>`:'<div class="rings"></div>'}<img src="assets/arc${v}.png" alt="第 ${v} 版弧音便携音箱"></div>`
}
function thumb(t){
 let k=t.kind;
 return `<div class="thumb k${k}">${k===3?'<i></i>':k===1?wire():k===5?ic('FileText',22):`<img src="assets/arc${k===2?1:2}.png" alt="">${k===2?ic('Play',12):''}`}</div>`
}
function wire(){return `<svg viewBox="0 0 80 60" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width=".8"><g transform="translate(0 4) rotate(-15 42 27)"><rect x="20" y="9" width="48" height="36" rx="6"/><rect x="16" y="6" width="48" height="36" rx="6"/><rect x="12" y="3" width="48" height="36" rx="6"/>${Array.from({length:8},(_,i)=>`<path d="M${16+i*6} 4l8 6v34"/>`).join('')}<path d="M12 12l8 6h48M12 18l8 6h48M12 24l8 6h48M12 30l8 6h48"/></g></svg>`}
function target(t){return ({missing:'review/'+t.id,review:'review/'+t.id,done:'review/'+t.id,failed:'run/'+runs.find(r=>r.task===t.id&&r.status==='fail')?.id,draft:'edit/'+t.id,redo:'edit/'+t.id})[t.state]||'brief/'+t.id}
function home(){
 let list=tasks.filter(t=>selectedProject===-1||t.p===selectedProject);
 const title=selectedProject===-1?'工作台':projects[selectedProject];
 if(!list.length)return welcome(title);
 let focus=list.find(t=>t.state==='review')||list.find(t=>['redo','ready','missing','failed'].includes(t.state))||list.find(t=>t.state!=='done')||list[0];
 const k=focus.kind,v=focus.versions.at(-1);
 const todo=[...list.filter(t=>t!==focus&&['missing','failed','review','ready','redo'].includes(t.state)).map(t=>[target(t),t.state==='missing'?'FileWarning':t.state==='failed'?'CircleX':'Layers',t.state==='failed'?'red':'amber',t.state==='missing'?'补齐模型贴图':t.state==='failed'?'处理执行失败':stateInfo[t.state][2],t.name]),...runs.filter(r=>r.status==='wait'&&list.some(t=>t.id===r.task)).map(r=>['run/'+r.id,'ShieldCheck','blue','审批一次性访问',r.person+' · '+r.name])];
 let status=stateInfo[focus.state];
 return `${h(title,headingActions(selectedProject<0?plain('compactMode',compactMode?'标准视图':'紧凑视图',compactMode?'LayoutDashboard':'List'):'',btn('new','新建任务','Plus','primary')))}
 ${projectStrip(list)}
 <section class="spot" ${selectedProject>=0||compactMode?'hidden':''}><div class="focus ${k===1?'modelFocus':''}">${focusMedia(focus,v)}
 <div class="focusContent"><div class="meta"><span class="current">${ic('Scan',15)} 当前任务</span><i></i>${esc(projects[focus.p])}</div>
 <h2>${esc(focus.name)}</h2><div class="focusStatus">${stateTag(focus)}<span>第 ${focus.snap?.n||1} 轮${v&&focus.state==='review'?` · V${v.v} 已回传`:' · '+tools[focus.tool].name}</span></div>
 <div class="actions">${btn('go:'+target(focus),(focus.state==='review'?(v.v>1?'对比并验收':'查看并验收'):status[2])+' '+ic('ArrowRight',16),'','dark')}${focus.snap?btn('go:brief/'+focus.id,'交接单','FileText','ghost'):''}</div></div></div>
 <div class="card pending"><div class="line"><h2>待我处理 <em>${todo.length}</em></h2>${todo.length>3?btn('todos','全部','','ghost'):''}</div>${todo.slice(0,3).map(([a,i,c,t,s])=>`<button class="todo" data-a="go:${a}"><span class="tile ${c}">${ic(i,19)}</span><span><strong>${t}</strong><small>${esc(s)}</small></span>${ic('ChevronRight',16)}</button>`).join('')||'<div class="blank">没有其他待办</div>'}</div></section>
 <div class="line listHead"><h2>项目任务 <em>${list.length}</em></h2>${segments(['全部','待处理','进行中','已结束'],filter,'filter')}</div>
 ${taskTable(list.filter(t=>filter==='全部'||(filter==='已结束'?t.state==='done':filter==='进行中'?['waiting','draft'].includes(t.state):!['waiting','draft','done'].includes(t.state))))}`
}
const segments=(arr,value,action)=>`<div class="segments">${arr.map(s=>`<button data-a="${action}:${s}" aria-pressed="${s===value}" class="${s===value?'active':''}">${s}</button>`).join('')}</div>`;
function taskTable(list){
 return `<div class="card table"><div class="tr th"><span>任务名称</span><span>交接对象</span><span>当前状态</span><span>最近更新</span><span>下一步</span></div>${list.map(t=>`<button class="tr" data-a="go:${target(t)}"><div class="taskTitle">${thumb(t)}<span><strong title="${esc(t.name)}">${esc(t.name)}</strong><small>${idText(t)} <b>·</b> ${esc(projects[t.p])}</small></span></div>${toolLabel(t.tool)}<span>${stateTag(t)}</span><span class="time">${t.time}</span><span class="next">${stateInfo[t.state][2]} ${ic('ChevronRight',15)}</span></button>`).join('')||'<div class="blank">这里暂时没有任务</div>'}</div>`
}
function welcome(title){
 return `<div class="welcome"><div class="emptyArt">${ic('FileText',65)}${ic('FolderOpen',78)}</div><h1>${title?esc(title):'从一条需求开始'}</h1><p>写下想完成的事，整理成可以交给专业软件或协作者的任务。</p>
 <div class="composer"><textarea aria-label="任务需求" id="seed" placeholder="例如，为 ARC 01 音箱做一张横版发布图，保留可编辑原件…"></textarea><div class="line">${btn('pickFromSeed','从提示词库选用','BookOpen','ghost')}${btn('seed','整理任务 '+ic('ArrowRight'),'','primary')}</div></div>
 ${first?btn('scene','查看有历史的示例工作台','PanelsTopLeft','ghost'):''}</div>`
}



function prompts(){
 const [title,txt,tool,rev,icon]=templates[tplIndex],use=tasks.flatMap(t=>t.history.filter(s=>s.idx===tplIndex).map(s=>({t,s})));
 return `${h('提示词库',headingActions(plain('reversePrompt','从成品整理','Scan'),btn('createTemplate','新建模板','Plus','primary')))}
 <div class="split library"><section class="card listPane"><div class="line"><h2>我的模板 <em>${templates.length}</em></h2>${ic('LibraryBig')}</div>
 <div class="innerList">${templates.map(([name,text,i,version,symbol],j)=>`<button class="pick ${j===tplIndex?'selected':''}" data-a="tpl:${j}"><span class="tile t${i}">${ic(symbol,20)}</span><span><strong>${esc(name)}</strong><small>${tools[i].domain} · v${version}</small></span>${ic('ChevronRight',16)}</button>`).join('')}</div></section>
 <section class="card pad template"><div class="line"><div><div class="eyebrow">${ic(icon)} ${tools[tool].domain} / 模板 v${rev}</div><h2>${esc(title)}</h2></div>${btn('use:'+tplIndex,'用于新任务 '+ic('ArrowUpRight'),'','dark')}</div>
 <div class="chips">${toolLabel(tool)}<i class="divider"></i>${ic('UserRound',15)}${tools[tool].role}</div>
 <div class="line subsection"><h3>模板正文</h3>${headingActions(btn('tplHistory','修订历史','History','ghost'),btn('changeTpl','保存新修订','SquarePen','ghost'))}</div>
 <div class="sample"><div>以 <mark>项目</mark> 的 <mark>角色</mark> 身份，在 <mark>目标软件</mark> 中完成 <mark>本次需求</mark>。</div><p>${esc(txt)}</p><div>遵守 <mark>引用与版本</mark>，按 <mark>交付清单</mark> 交回成果。</div></div>
 <p class="hint">复用时可更换项目、软件和角色，补充资料。已固定的交接单保留当时的正文与引用。</p>
 <div class="line subsection"><h3>任务使用记录</h3>${tag('固定副本','gray','LockKeyhole')}</div>
 ${use.reverse().map(({t,s})=>`<button class="pick used" data-a="go:brief/${t.id}/${s.n}">${toolMark(s.tool)}<span><strong>${esc(t.name)} · 第 ${s.n} 轮</strong><small>${esc(s.project)} · ${s.key}</small></span><b>v${s.rev}</b>${ic('ChevronRight',15)}</button>`).join('')||'<p class="hint">此模板暂未用于任务</p>'}</section></div>`
}
function directory(){
 const o=tools[toolIndex];
 return `${h('工具目录',tag('全部未接入','gray','Unplug'))}
 <div class="split library"><section class="card listPane"><div class="line"><h2>交接对象</h2>${ic('Boxes')}</div>
 ${tools.map(t=>`<button class="pick ${t.i===o.i?'selected':''}" data-a="tool:${t.i}">${toolMark(t.i)}<span><strong>${t.name}</strong><small>${t.domain}</small></span>${ic('ChevronRight',16)}</button>`).join('')}</section>
 <section class="card pad"><div class="line"><h2 class="inline">${toolMark(o.i)}${o.name}</h2>${btn('byTool:'+o.i,'整理交接单','FilePlus2','dark')}</div>
 <p class="hint">${o.domain} · 样例档案 · 未探测安装或版本</p>${headingActions(plain('trial','资格与试用','ShieldCheck'),plain('domains','领域与适用性','Boxes'))}
 <div class="subsection"><h3>交接方式</h3></div>
 ${row('复制 / 导出','可手动带走文字与清单，资料需自行附上。')}${row('打开指定工具','仅演示启动前确认，不唤起应用。')}${row('自动派发',tag('规划中','gray','Lock')+'  需独立授权、连接验证与执行回执。')}
 <div class="subsection"><h3>回传与验收</h3></div>
 ${row('可编辑原件',o.src)}${row('依赖与交换',o.dep)}${row('预览与交付',o.preview+' · 独立 ZIP 包')}
 ${note(o.rule,'','ListChecks')}
 <details><summary>接入条件与扩展边界</summary><p>${['宿主写入需逐次授权，验证保存、重开与读回。','验证单位、外链重定位与模型交换。多宿主重建另行评估。','校验重连、代理文件与最终母版的对应关系。','先验证单个执行器的会话归属、取消与回执，再评估多 Agent 协作。','模型、版本、调用入口与费用需要可核证，提示词导出不能代表生成成功。','真实宿主需验证外参、尺寸精度与不同版本兼容性。'][o.i]}本原型不检测本机环境。</p></details>
 </section></div>`
}
function edit(t,idx){
 let key=location.hash;
 if(!draft||draftKey!==key){
 draftKey=key;
 draft=t?.saved?{...t.saved}:makeDraft(t,!templates[+idx]?undefined:+idx);
 if(!t)prefill='';
 if(t?.snap&&!t.saved){
 draft={...t.snap,maintenance:!!t.maintenance,memo:t.versions.at(-1)?.comment||t.repair||'',id:t.id};
 if(t.repair)draft.extra='重新读取清单并比对文件数，交回完整检查日志。';if(t.repair)draft.material='manifest.csv · 修正路径 /handoff/manifest.csv'
 }
 }
 const d=draft,n=(t?.history.length||0)+1,tool=tools[d.tool];
 return `${h(t?.snap?'整理返工任务':d.maintenance?'整理维护交接单':'整理交接单',tag('第 '+n+' 轮 · 草稿','gray','PencilLine'),back('go:home','工作台'))}
 <div class="split writer"><section class="card pad">
 <div class="line"><h2>任务需求</h2>${t?'<span class="mono">'+idText(t)+'</span>':''}</div>
 ${field('本次要完成什么',`<textarea id="brief" rows="3" placeholder="描述用途、目标和交付要求…">${esc(d.brief)}</textarea>`)}
 <div class="pair">${field('任务名称',`<input id="name" maxlength="100" value="${esc(d.name)}" placeholder="留空时取需求首句">`)}${field('所属项目',projects.length?sel('project',[...projects,'＋ 新建项目'],d.p).replace('<select',t?.snap?'<select disabled':'<select'):`<input id="projectName" value="${esc(d.project)}" placeholder="给第一个项目起名">`)}</div>
 ${targetFields(d)}${d.memo?field('上轮反馈 · 随本轮带出',`<div class="feedback">${esc(d.memo)}</div>`):''}
 <div class="subsection line"><h2>适配提示词</h2>${btn('chooseTpl','换模板','BookOpen','ghost')}</div>
 <div class="pair">${field('交接对象 · 样例',sel('tool',tools.map(o=>o.name),d.tool))}${field('执行角色',`<input id="role" value="${esc(d.role)}">`)}</div>
 ${field(esc(d.title)+' v'+d.rev+' · 仅编辑本次副本',`<textarea id="prompt" rows="3">${esc(d.text)}</textarea>`)}
 ${field('资料清单 · 仅记录文件名',`<input id="material" value="${esc(d.material)}" placeholder="例如，尺寸图.pdf">`)}
 <label class="reference"><input type="checkbox" id="reference" ${d.useRef&&d.p===0&&!first?'checked':''} ${first||d.p!==0?'disabled':''}><span>${first||d.p!==0?'当前项目暂无获准的 AAOS 引用':ref}<small>${first||d.p!==0?'未连接 · 不自动读取知识':'样例许可 · 仅弧音项目可引用摘要，不随附原文库'}</small></span></label>
 </section>
 <section class="card pad sticky"><div class="line"><h2>交接预览</h2>${tag('尚未固定','gray','FileText')}</div><pre id="live">${esc(bodyText(d))}</pre>
 <div class="hint inline">${ic('Lock',15)} 固定后，修改模板不会覆盖这份交接单。</div>
 <div class="actions end">${btn('saveDraft','存为草稿')}${btn('freeze','固定并查看交接单','ArrowRight','primary')}</div></section></div>`
}
function sync(){
 if(!draft||!$('#brief'))return;
 const d=draft;
 for(let [id,key] of [['brief','brief'],['name','name'],['role','role'],['prompt','text'],['direction','direction'],['model','model'],['extra','extra'],['material','material'],['projectName','project']])if($('#'+id))d[key]=$('#'+id).value;
 d.channel=Number($('#channel')?.value||0);d.useRef=!first&&d.p===0&&$('#reference').checked;
 if($('#live'))$('#live').textContent=bodyText(d)
}
function save(freeze){
 sync();let d={...draft};
 for(let key of ['brief','project','name','role','text'])d[key]=d[key].trim();
 if(d.maintenance&&!d.extra?.trim()){toast('请填写维护复验要求');return}
 if(!d.brief||!d.project||!d.text||!d.role){let msg=!d.brief?'请填写任务需求':!d.project?'请给项目起名':!d.role?'请填写执行角色':'请填写提示词';toast(msg);return}
 if(!d.name)d.name=d.brief.split(/[。！？\n]/)[0].slice(0,32)||'新任务';
 if(!projects.length){projects.push(d.project);d.p=0}
 let t=get(d.id);if(!t){d.id=tasks.length+1;t={id:d.id,kind:5,versions:[],history:[],owner:'林舟'};tasks.unshift(t)}
 Object.assign(t,{maintenance:!!(d.maintenance||t.maintenance),name:d.name,p:d.p,tool:d.tool,template:d.idx,brief:d.brief,time:'刚刚'});
 if(freeze){
 t.snap=snapshot(d,t.history.length+1);t.history.push(t.snap);t.state='ready';t.saved=null;t.repair=''
 }else{t.saved=d;t.state=t.snap?'redo':'draft'}
 draft=null;filter='全部';go(freeze?'brief/'+t.id:'home');toast(freeze?'本轮提示词和引用已固定，尚未交出':'已保存在本页，刷新后重置')
}
function brief(t,arg){
 const s=arg===undefined?t.snap:t.history.find(s=>String(s.n)===arg),o=tools[s.tool],latest=s===t.snap,v=t.versions.filter(x=>x.n===s.n).at(-1);
 const a=`${t.id}:${s.n}`;
 return `${h(s.name,latest?stateTag(t):tag('历史交接单','gray','History'),back('go:home','工作台'))}
 <div class="split"><section class="card pad">
 <div class="line"><h2>交接单 · 第 ${s.n} 轮</h2>${tag('已固定','green','LockKeyhole')}</div>
 <div class="chips">${toolLabel(s.tool)}<i class="divider"></i>${esc(s.role)}<i class="divider"></i><span class="mono">${s.key}</span></div>
 <pre>${esc(s.body)}</pre>${markInfo(s)}${handoffCheck(s)}<div class="line"><p class="hint">仅含文字和文件清单，未附真实素材。</p></div>
 <div class="actions">${btn('copy:'+a,'复制交接内容','Copy','dark')}${btn('download:'+a,'导出交接单','Download')}</div>
 </section>
 <div class="stack"><section class="card pad"><h2>交接方式</h2>
 <div class="subsection line"><h3 class="inline">${ic('ClipboardCopy')} 手动交接</h3>${tag('可用','green')}</div><p class="hint">复制或导出后由你交给执行者。回传时核对任务编号与轮次。</p>
 ${latest&&t.state==='ready'?btn('hand:'+t.id,'模拟已交给执行者','Check','primary full'):latest&&t.state==='waiting'?btn('receive:'+t.id,'登记回传样例','Upload','primary full'):v?attached(t,s.n):''}
 <button class="pick" data-a="launch:${s.tool}">${ic('ExternalLink')}<span><strong>打开 ${o.name}</strong><small>未接入 · 仅预演启动确认</small></span>${ic('ChevronRight')}</button>
 <div class="pick disabled">${ic('Lock')}<span><strong>自动派发</strong><small>未来接入 · 当前不可执行</small></span></div></section>
 <section class="card pad"><h2>轮次记录</h2>${[...t.history].reverse().map(x=>`<button class="pick used" data-a="go:brief/${t.id}/${x.n}">${ic('FileClock')}<span><strong>第 ${x.n} 轮 · ${esc(x.title)} v${x.rev}</strong><small>${x.key}</small></span>${x===s?tag('查看中'):ic('ChevronRight')}</button>`).join('')}
 ${latest&&t.state==='redo'?btn('go:edit/'+t.id,'继续整理返工','ArrowRight','dark full'):latest&&t.state==='failed'?btn('go:'+target(t),'查看失败原因','CircleAlert','dark full'):''}</section></div></div>`
}


function results(){
 const list=tasks.filter(t=>t.versions.length);
 return `${h('成果验收',btn('incoming','登记回传','Upload','primary'))}
 <div class="gridResults">${list.map(t=>{
 let v=t.versions.at(-1);
 return `<button class="card result" data-a="go:review/${t.id}">${preview(t,v)}<div class="resultBody"><div class="line"><h2>${esc(t.name)}</h2>${stateTag(t)}</div><p class="hint">${sub(t,v.n)}</p><div class="line"><span>${t.versions.length} 个版本　·　${esc(v.tech)}</span>${ic('ArrowUpRight')}</div></div></button>`
 }).join('')||`<section class="card blank">等待首次回传。交出任务后，可在这里登记成果。<br>${btn('go:home','返回工作台','ArrowLeft','ghost')}</section>`}</div>`
}
function preview(t,v){
 if(t.kind===0&&v.v<=2&&t.id===1)return art(v.v,true);
 if(t.kind===1&&t.id===2)return `<div class="modelPreview">${wire()}<small>ARC 01　 /　 MODEL PREVIEW</small></div>`;
 return `<div class="noPreview">${ic('FileImage',30)}<span>${tools[v.snap.tool].preview} · 模拟回传，未附预览图</span></div>`
}
function files(t,v){
 const o=tools[v.snap.tool],hero=t.id===1&&!first&&v.v<=2,model=t.id===2&&!first;
 let names=v.snap.maintenance?['修复记录','依赖与配置清单','复验日志','result.json']:hero?[`ARC01_KV_v${v.v}.psd`,'Links / speaker.tif',`ARC01_v${v.v}.jpg`,`ARC01_release_v${v.v}.zip`]:model?['ARC01_shell.blend','textures / orange.png','shell.png','model_assets.zip']:[o.src,o.dep,o.preview,'ZIP 交付清单'];
 return names.map((s,i)=>`<div class="file">${ic(['FileBox','Link2','FileImage','Package'][i],19)}<span><strong>${(v.snap.maintenance?['维护记录','依赖 / 配置','复验依据','结果回执']:['可编辑原件','依赖 / 交换件','预览文件','交付包'])[i]}</strong><small>${esc(s)}</small></span>${i===1&&v.missing?tag('缺失','red'):i===3&&v.missing?tag('不完整','amber'):ic('Check',16)}</div>`).join('')
}
function review(t,arg){
 const x=t.versions,latest=x.at(-1),v=arg===undefined?latest:x.find(z=>String(z.v)===arg),old=v!==latest,
 prev=x.find(z=>z.v< v.v && z.v===compareBase.get(v.key))||x[x.indexOf(v)-1],compare=!!prev,active=!old&&['review','missing'].includes(t.state);
 let buttons=v.status==='done'?tag('林舟已签收 · 模拟','green','UserRoundCheck'):v.status==='returned'?tag('已退回','amber','Undo2'):old?tag('历史记录','gray','Lock'):v.missing?tag('等待补件','red','FileWarning'):tag('等待林舟签收','amber','UserRound');
 return `${h(v.snap.name,btn('go:brief/'+t.id+'/'+v.n,'本轮交接单','FileText'),back('go:results','成果验收'))}
 <div class="reviewMeta"><span>${sub(t,v.n)}</span><span class="mono">${v.key}</span></div>
 ${markInfo(v.snap)?`<div class="impactAlert">${markInfo(v.snap)}${btn('resourcesFor:'+v.snap.p,'核对项目资料','Link2','soft')}</div>`:''}
 <div class="split review"><div class="stack"><section class="card pad">
 <div class="line"><h2>${compare?'版本对照':'成果预览'}</h2><div class="versions">${x.map(z=>btn('go:review/'+t.id+'/'+z.v,'V'+z.v,'',z===v?'chosen':'ghost')).join('')}</div></div>
 ${compare?difference(x,prev,v):''}<div class="proof ${compare?'duo':''}">${(compare?[prev,v]:[v]).map(z=>`<figure><button class="enlarge" data-a="zoom:${t.id}:${z.v}" aria-label="放大 V${z.v}">${preview(t,z)}<span>${ic('Maximize2',15)}</span></button><figcaption><strong>V${z.v}　<span>第 ${z.n} 轮</span></strong><small>${z.time} · ${esc(z.author)}</small></figcaption></figure>`).join('')}</div>
 ${prev?.comment?note('<strong>V'+prev.v+' 退回意见</strong><br>'+esc(prev.comment),'','MessageSquare'):''}
 ${v.comment?note('<strong>V'+v.v+(v.status==='done'?' 签收备注':' 退回意见')+'</strong><br>'+esc(v.comment),'','MessageSquare'):''}
 ${old?note('当前查看 V'+v.v+' 的原始记录。其他版本未改变。','blue','History'):''}
 </section><section class="card pad"><div class="line"><h2>V${v.v} 文件清单</h2><small>回传样例 · 无真实文件</small></div><div class="files">${files(t,v)}</div></section></div>
 <div class="stack"><section class="card pad"><div class="line"><h2>验收决定</h2><span class="mono">V${v.v}</span></div>
 <div class="subsection line"><h3>技术检查</h3>${tag(v.tech,v.missing?'red':'green',v.missing?'TriangleAlert':'CircleCheck')}</div>
 <p class="hint">${v.missing?'原件缺少 orange.png，预览可见，但打开工程可能丢失材质。':'样例清单中四类文件已匹配任务与轮次。实际内容和专业质量仍需人工核对。'}</p>
 <details><summary>查看检查依据</summary>${row('对应记录',v.key)}${row('回传人',esc(v.author))}${row('清单比对',v.missing?'外链缺失':'四类已登记')}${row('重开验证','未执行 · 宿主未接入')}</details>
 ${reviewChecks(t,v)}<div class="subsection"><h3>真人签收</h3></div><div class="chips">${buttons}</div>
 ${active?v.missing?btn('fix:'+t.id,'补齐依赖并复查','PackagePlus','primary full')+btn('return:'+t.id,'退回修改','Undo2','ghost full'):`<p class="hint">${v.snap.maintenance?'请核对故障复现、复验结果和回退说明。':'请核对可编辑性、制作质量与本轮要求。'}</p><div class="actions decision">${btn('return:'+t.id,'退回修改','Undo2')}${btn('sign:'+t.id,'模拟签收','Check','primary')}</div>`:old?btn('go:review/'+t.id+'/'+latest.v,'回到最新 V'+latest.v,'ArrowRight','dark full'):t.state==='redo'?btn('go:edit/'+t.id,'整理下一轮','ArrowRight','dark full'):t.state==='waiting'||t.state==='ready'?btn('go:brief/'+t.id,'查看下一轮交接','ArrowRight','soft full'):''}
 </section><section class="card pad"><h2>版本历史</h2>${[...x].reverse().map(z=>`<button class="pick used" data-a="go:review/${t.id}/${z.v}"><span class="vnum">V${z.v}</span><span><strong>${z.status==='returned'?'退回修改':z.status==='missing'?'缺少依赖':z.status==='done'?'已模拟签收':z===latest?'已回传':'历史版本'}</strong><small>${z.key}</small></span>${z===v?ic('Eye',16):ic('ChevronRight',16)}</button>`).join('')}
 </section></div></div>`
}
function execution(chosen){
 let opts=['全部',...Object.values(runTypes).map(a=>a[0])],list=runs.filter(r=>runFilter==='全部'||runTypes[r.status][0]===runFilter),r=chosen||list[0],t=r&&get(r.task);
 if(chosen&&!list.includes(r)){runFilter='全部';list=runs}
 return `${h('执行与审批',tag('只读观察 · 样例','gray','Eye'))}
 <div class="line flowTabs">${segments(opts,runFilter,'runFilter')}</div>
 <div class="split log"><section class="card listPane"><div class="line"><h2>流程记录 <em>${list.length}</em></h2>${ic('Activity')}</div>
 ${list.map(z=>`<button class="pick runItem ${r===z?'selected':''}" data-a="go:run/${z.id}"><span><strong>${z.name}</strong><small>${z.person}　·　${z.time}</small></span>${tag(...runTypes[z.status])}</button>`).join('')||'<div class="blank">没有匹配的执行记录</div>'}</section>
 ${r?`<section class="card pad runDetail"><div class="line"><div><div class="eyebrow">${idText(t)}　/　步骤 ${r.id}</div><h2>${r.name}</h2></div>${btn('go:brief/'+t.id+'/1','原交接单','FileText')}</div><p class="hint">${esc(t.name)} · 第 1 轮</p>
 <div class="timeline">
 <section>${ic('Eye')}<h3>观察</h3>${row('执行者',r.person+' · 样例')}${row('依据',r.evidence)}<details><summary>接续信息与证据范围</summary>${row('任务范围',idText(t)+' / R1 · 步骤 '+r.id)}${row('会话引用',r.status==='unknown'?'未知，回执不可读':'示例引用 S-'+r.id+' · 不复制会话正文')}${row('下一责任人',r.next)}${row('接续条件','核对上次记录和授权范围，再由责任人决定是否发起新尝试。')}</details></section>
 <section>${ic('KeyRound')}<h3>授权范围</h3><p>${r.id===200?r.auth||'未授权 · 仅申请读取 clip_01.mp4，限本次转码。':r.id===199?'未核实，禁止据此扩大访问。':r.status==='cancel'?'申请已撤销':'仅本轮样例清单，不含写入或持续控制。'}</p></section>
 <section>${ic('Workflow')}<div class="line"><h3>执行结果</h3>${tag(...runTypes[r.status])}</div><p>${r.reason}</p>${row('费用',r.cost)}</section>
 <section>${ic('UserRoundCheck')}<h3>审批与下一步</h3><p>${r.next} · ${r.decision}</p>
 <div class="actions">${r.status==='fail'?(t.repair||t.history.length>1?btn('go:'+target(t),'查看修复任务','ArrowRight','dark'):btn('repair:'+r.id,'修正并重新交接','Wrench','dark')):r.status==='wait'&&!r.auth?btn('deny:'+r.id,'拒绝申请')+btn('allow:'+r.id,'模拟授权一次','KeyRound','primary'):r.status==='unknown'?btn('evidence:'+r.id,'查看补证清单','ListChecks'):r.status==='ok'?btn('go:review/'+t.id+'/2','核对对应版本','Layers'):''}</div></section></div>
 </section>`:'<div class="card blank">执行与审批记录将在这里显示</div>'}</div>`
}


const footer=(a,label,i='Check')=>btn('close','取消')+btn(a,label,i,'primary');
function newProject(inEdit=false){
 openModal('新建项目',field('项目名称','<input id="newProjectName" maxlength="70" placeholder="例如，弧音春季发布">')+`<p class="hint">${inEdit?'当前草稿将使用新项目，不带入旧项目的资料与引用。':'此项目仅保留在当前原型页面。'}</p>`,footer('addProject:'+(inEdit?1:0),'创建项目'))
}
function templateEditor(create){
 let [title,txt,tool,rev]=templates[tplIndex];
 openModal(create?'新建模板':'保存新修订',field('模板名称',`<input id="tplName" value="${create?'':esc(title)}" maxlength="70">`)+field('默认交接对象',sel('tplTool',tools.map(o=>o.name),create?0:tool))+field('可复用的制作要求',`<textarea id="tplBody" rows="5">${create?'':esc(txt)}</textarea>`)+note(create?'项目、角色、引用和具体任务在复用时补齐。':`即将保存为 v${rev+1}。已固定的交接单保持不变。`),footer('storeTpl:'+(create?1:0),'保存模板'))
}
function search(){
 openModal('搜索工作空间','<input id="query" aria-label="查找工作空间" placeholder="任务、编号、提示词、旧名称或能力"><div id="matches"></div>');matches()
}
function matches(){
 const q=$('#query').value.trim().toLowerCase();
 const data=[...Object.entries({...views,...navAdd}).map(([k,[label,i]])=>[label,'工作空间',k,i]),...tasks.map(t=>[t.name,'任务 · '+idText(t),target(t),'Folder']),...templates.map(([n],i)=>[n,'提示词模板','prompts','BookOpen','openTpl:'+i]),...tools.map(o=>[o.name,o.domain,'tools','Boxes','openTool:'+o.i])];
 for(const d of catalog){
  const related=q&&d.entries.filter(e=>(e.id+' '+e.label+' '+e.place).toLowerCase().includes(q));
  const hint=related?.length?related.map(e=>e.label+' · '+e.id+' · '+e.level).join(' / '):d.place;
  data.push([d.name,hint+(q?' · '+d.k:''),'map/'+d.k,'Grid2X2']);
 }
 for(const t of tasks)for(const v of t.versions)data.push([v.key,v.snap.name+' · 第 '+v.n+' 轮','review/'+t.id+'/'+v.v,'History']);
 $('#matches').innerHTML=data.filter(([s,m])=>(s+m).toLowerCase().includes(q)).map(([s,m,u,i,a])=>`<button class="pick" data-a="${a||'go:'+u}">${ic(i)}<span><strong>${esc(s)}</strong><small>${esc(m)}</small></span>${ic('ChevronRight')}</button>`).join('')||'<div class="blank">没有找到相关内容</div>'
}
function begin(i=0){
 draft=null;prefill=$('#seed')?.value.trim()||(route()[0]==='prompts'?prefill:'');go('edit/new/'+i)
}
function askDecision(t,sign){
 const v=t.versions.at(-1);
 openModal(sign?'模拟真人签收':'退回修改',`<h3>${esc(t.name)} · V${v.v}</h3><p class="hint">${v.key} · ${esc(v.snap.project)}</p>`+(sign?`<label class="reference"><input id="signed" type="checkbox"><span>模拟评阅人林舟已核对本版材料、依赖和交付要求</span></label>${note('只记录原型决定，不产生正式签名或验收凭证。')}` :field('定位到本版（选填）','<input id="anchor" placeholder="例如，左上标题 / 图层 03 / 00:08:12">'))+field(sign?'签收备注（选填）':'修改意见 · 将带入下一轮',`<textarea id="comment" rows="3" placeholder="${sign?'记录检查范围':'请明确指出需要修改的内容'}"></textarea>`),footer('decide:'+t.id+':'+(sign?1:0),sign?'确认模拟签收':'退回并整理下一轮'))
}
function showReceive(t,fix){
 const o=tools[t.tool];
 openModal(fix?'补齐缺失依赖':'登记模拟回传',`<h3>${esc(t.name)}</h3><p class="hint">${sub(t)} · 新增 V${t.versions.length+1}</p>`+(fix?note('补回 textures / orange.png 后重新登记整套文件。旧版与缺件记录继续保留。','amber','FileWarning'):note('模拟手动接收四类文件，仅登记清单，不读取磁盘或执行外部软件。'))+(t.snap.maintenance?row('维护结果','修复记录、依赖与配置清单、复验日志、result.json'):row('原件',o.src)+row('依赖 / 交换',o.dep)+row('预览',o.preview)+row('交付包','ZIP'))+field('回传单上的任务与轮次',`<input id="matchId" value="${idText(t)}-R${t.snap.n}">`),footer('storeResult:'+t.id,fix?'模拟补件并复查':'登记并核对样例'))
}
function localError(msg){let e=modal.querySelector('.error');if(!e){e=document.createElement('p');e.className='error';modal.querySelector('.modalBody').append(e)}e.textContent=msg}
async function act(action){
 const [a,b,c]=action.split(':'),t=get(b),r=run(b);
 if(modal.open&&menu){menu=false;$('.frame').classList.remove('menu')}
 switch(a){
 default:extraActions(a,b,c);break;
 case 'go':if(b==='runs')runFilter='全部';if(b==='home'||b.startsWith('project'))filter='全部';go(b);break;
 case 'collapse':if(innerWidth<=1080){menu=!menu;$('.frame').classList.toggle('menu',menu)}else{collapsed=!collapsed;$('.frame').classList.toggle('compact',collapsed)}break;
 case 'close':modal.close();break;
 case 'scene':if(!b)scene();else{init(b==='empty');go('home')}break;
 case 'search':search();break;
 case 'about':openModal('AIWORK · 离线原型',`<h3>弧音新品发布是虚构案例</h3><p class="hint">林舟、协作者、软件、文件、检查结果和 AAOS 许可均为样例。编辑只在本页生效，刷新恢复默认案例。</p>${row('本地可用','整理任务、复制文字、下载文本交接单')}${row('仅演示','回传与版本对照、检查、授权、签收')}${row('未接入','网络、专业软件、外部 Agent、模型及 AAOS')}`,btn('scene','切换原型场景','PanelsTopLeft','dark'));break;
 case 'filter':filter=b;render();break;
 case 'runFilter':runFilter=b;go('runs');break;
 case 'new':case 'seed':begin();break;
 case 'pickFromSeed':prefill=$('#seed').value.trim();go('prompts');break;
 case 'use':begin(+b);break;
 case 'byTool':{let j=templates.findIndex(t=>t[2]===+b);const d=makeDraft({},j<0?+b:j);d.tool=+b;d.role=tools[b].role;draft=d;draftKey='#edit/new/'+d.idx;go(draftKey.slice(1));break}
 case 'tpl':case 'openTpl':tplIndex=+b;go('prompts');break;
 case 'tool':case 'openTool':toolIndex=+b;go('tools');break;
 case 'createTemplate':case 'changeTpl':templateEditor(a==='createTemplate');break;
 case 'storeTpl':{
 const title=$('#tplName').value.trim(),txt=$('#tplBody').value.trim(),tool=+$('#tplTool').value;
 if(!title||!txt)return localError('请填写模板名称和制作要求。');
 if(+b)tplIndex=templates.length;
 templates[tplIndex]=[title,txt,tool,+b?1:templates[tplIndex][3]+1,baseTemplates[tool][4]];
 (revisions[tplIndex]??=[]).push([...templates[tplIndex]]);render();toast('模板已保存，已固定任务保持原样');break}
 case 'chooseTpl':sync();openModal('换用模板',`<p class="hint">将替换本次提示词副本及默认工具、角色，保留任务需求。</p>${templates.map(([s,txt,i,v],j)=>`<button class="pick" data-a="switchTpl:${j}">${toolMark(i)}<span><strong>${esc(s)} v${v}</strong><small>${tools[i].name}</small></span>${ic('ChevronRight')}</button>`).join('')}`);break;
 case 'switchTpl':{
 const [title,text,tool,rev]=templates[b];Object.assign(draft,{idx:+b,title,text,tool,rev,model:'',channel:0,role:tools[tool].role});render();break}
 case 'saveDraft':case 'freeze':save(a==='freeze');break;
 case 'newProject':newProject();break;
 case 'addProject':{
 const name=$('#newProjectName').value.trim();
 if(!name||projects.includes(name))return localError('项目名不能为空或与已有项目重复。');
 let i=projects.push(name)-1;
 if(+b){Object.assign(draft,{p:i,project:name,useRef:false,material:''});render()}else go('project/'+i);break}
 case 'copy':case 'download':{
 const s=t.history.find(x=>x.n==c),txt=`${s.key}\n${s.body}`;
 if(a==='copy'){
 try{await navigator.clipboard.writeText(txt);toast('已复制文字与清单，仍需手动交出')}catch{openModal('手动复制交接内容',`<textarea readonly rows="12">${esc(txt)}</textarea>`);modal.querySelector('textarea').select()}
 }else{
 const url=URL.createObjectURL(new Blob(['\ufeff',txt],{type:'text/plain;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=`${idText(t)}-R${s.n}.txt`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);toast('已发起文本下载，未包含实际文件')
 }break}
 case 'launch':openModal('启动前确认 · 仅演示',row('目标',toolLabel(b))+row('连接','未接入')+row('申请范围','仅打开应用，不发送文件或授权执行。')+note('此处不启动程序。可返回交接单复制正文，自行交接。'),btn('close','返回手动交接','ArrowLeft','dark'));break;
 case 'hand':if(t.state==='ready'){t.state='waiting';t.time='刚刚';render();toast('已模拟交出，等待回传')}break;
 case 'incoming':openModal('选择待回传任务',tasks.filter(t=>t.state==='waiting').map(z=>`<button class="pick" data-a="receive:${z.id}">${toolMark(z.tool)}<span><strong>${esc(z.name)}</strong><small>${sub(z)}</small></span>${ic('ChevronRight')}</button>`).join('')||'<p>暂无等待回传的任务</p>');break;
 case 'fix':case 'receive':showReceive(t,a==='fix');break;
 case 'storeResult':{
 if($('#matchId').value.trim()!==idText(t)+'-R'+t.snap.n)return localError('编号或轮次不符，未登记。请回到原交接单核对。');
 t.time='刚刚';t.versions.push(version(t,'review'));t.state='review';go('review/'+b+'/'+t.versions.length);toast('清单已核对，仍需人工评阅');break}
 case 'zoom':{let v=t.versions[+c-1];openModal(v.key+' · 预览样例',`<div class="zoom">${preview(t,v)}</div>`,'',true);break}
 case 'sign':case 'return':askDecision(t,a==='sign');break;
 case 'decide':{
 let v=t.versions.at(-1),comment=$('#comment').value.trim();
 if(+c&&(!$('#signed').checked||v.missing))return localError('请先完成清单与人工确认。');
 if(!+c&&!comment)return localError('请填写本轮修改意见。');
 v.comment=(!+c&&$('#anchor').value.trim()?'【'+v.key+' · '+$('#anchor').value.trim()+'】 ':'')+comment;v.status=+c?'done':'returned';t.state=+c?'done':'redo';t.time='刚刚';draft=null;
 if(+c)render();else go('edit/'+b);break}
 case 'repair':{let z=get(r.task);z.repair='上次检查未找到清单。请从 /handoff/manifest.csv 读取，保留原失败记录。';z.state='redo';draft=null;go('edit/'+z.id);break}
 case 'allow':case 'deny':{
 r.auth=a==='allow'?'林舟模拟批准一次，只读 clip_01.mp4。未授予控制权。':'林舟已模拟拒绝，无授权。';
 r.status=a==='allow'?'approved':'cancel';r.reason=a==='allow'?'仅授权，尚未执行或取得回执。':'申请未通过，已取消。';
 r.decision=a==='allow'?'由交接人决定何时交出，不自动启动。':'本次申请结束。';render();break}
 case 'evidence':openModal('补证清单',row('任务',idText(get(r.task))+' / R1')+row('向谁索取',r.next)+row('需补充','原始回执、读取时间、执行范围和计费依据。')+note('在收到可读证据前保留未知状态，不自动重试或估算费用。'),btn('go:review/'+r.task,'查看相关成果','Layers','dark'));break;
 case 'todos':openModal('待我处理',tasks.filter(t=>!['draft','done','waiting'].includes(t.state)).map(t=>btn('go:'+target(t),esc(t.name),'ChevronRight','soft full')).join('')+runs.filter(r=>r.status==='wait').map(r=>btn('go:run/'+r.id,r.name,'ShieldCheck','soft full')).join(''));break
 }
}
document.addEventListener('click',e=>{
 if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();return}
 if(menu&&!modal.open&&!e.target.closest('aside')){menu=false;$('.frame').classList.remove('menu');return}
 const el=e.target.closest('[data-a]');if(el)act(el.dataset.a)
});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!modal.open)search()}
 if(e.key==='Escape'&&menu){menu=false;$('.frame').classList.remove('menu')}
});
document.addEventListener('input',e=>{if(e.target.id==='query')matches();else if(!modal.open)sync()});
document.addEventListener('change',e=>{
 if(!draft||modal.open)return;
 if(e.target.id==='tool'){sync();draft.channel=0;draft.model='';$('#channel').value='0';$('#model').value='';draft.tool=+e.target.value;draft.role=tools[draft.tool].role;$('#role').value=draft.role;sync()}
 if(e.target.id==='project'){
 sync();let p=+e.target.value;
 if(p===projects.length){e.target.value=draft.p;newProject(true);return}
 Object.assign(draft,{p,project:projects[p],useRef:false,material:''});render()
 }
});
runTypes.approved=['已授权 · 未执行','blue','KeyRound'];
window.addEventListener('hashchange',render);

init(location.hash==='#start'||location.hash.startsWith('#local/'));render();
