'use strict';
const compareBase=new Map();
let compactMode=false, revisions=[],resourceTab='文件与依赖',settingTab='规则与隐私',assetChoice=0,projectChoice=0,caseChoice=0,impactFlags=new Set(),flowScope='全部',lastProject=-1,canSearch='全部';
const navAdd={resources:['项目资料','FolderOpen'],cases:['问题与维护','Wrench'],settings:['设置与诊断','Settings2'],map:['能力地图','Grid2X2']};
const extraNav=area=>['map','settings'].map(k=>`<button class="nav aux ${area===k?'on':''}" data-a="go:${k}">${ic(navAdd[k][1],17)}${navAdd[k][0]}</button>`).join('');
const headingActions=(...args)=>`<div class="actions flex">${args.join('')}</div>`;
const plain=(action,title,icon)=>btn(action,title,icon,'soft');
const badge=(i,c='gray')=>`<span class="tile ${c}">${ic(i,19)}</span>`;
function startStudio(){
 compareBase.clear();compactMode=false;resourceTab='文件与依赖';settingTab='规则与隐私';assetChoice=projectChoice=caseChoice=0;lastProject=-1;impactFlags.clear();canSearch='全部';
 revisions=templates.map(t=>[[...t]]);
 if(!first)revisions[0].unshift([templates[0][0],'突出音箱细节，深灰背景，产品居中。',0,2,'Aperture']);
}
function projectPicker(){
 return projects.length?`<label class="projectSelect">${ic('Folder',16)}${sel('chooseProject',projects,projectChoice).replace('<select','<select aria-label="查看项目"')}</label>`:''
}
function projectStrip(list){
 const onProject=selectedProject>=0;
 if(!onProject&&!compactMode)return '';
 let focus=list.find(t=>!['done','waiting'].includes(t.state))||list[0],records=runs.filter(r=>list.some(t=>t.id===r.task)),unknown=records.filter(r=>r.cost==='未知').length;
 const sample=!first&&selectedProject===0;
 return `<section class="card projectStrip"><div class="projectIntro"><div class="inline">${badge(onProject?'FolderOpen':'Scan','amber')}<div><h2>${onProject?'项目概况':'当前优先事项'}</h2><small>${onProject?list.length+' 项任务 · '+list.filter(t=>t.versions.length).length+' 项已有成果':esc(focus.name)}</small></div></div>
 <div class="actions flex">${onProject?plain('resourcesFor:'+selectedProject,'项目资料','Files'):''}${btn('go:'+target(focus),stateInfo[focus.state][2]+' '+ic('ArrowRight',15),'','dark')}</div></div>
 ${onProject?`<div class="rollup"><div><small>待我决定</small><strong>${list.filter(t=>!['done','draft','waiting'].includes(t.state)).length} 项任务 · ${records.filter(r=>r.status==='wait').length} 项审批</strong></div><div><small>交接轮次</small><strong>${list.reduce((n,t)=>n+t.history.length,0)} 次已固定</strong></div><div><small>用量依据</small><strong>${unknown?unknown+' 条费用未知':'暂无计费数据'}</strong></div>${plain('usage','查看明细','Gauge')}</div>`:''}
 <div class="flowLinks">${records.filter(r=>r.status==='wait'||r.status==='unknown').map(r=>btn('go:run/'+r.id,r.name+' · '+runTypes[r.status][0],runTypes[r.status][2],'ghost')).join('')}${sample?btn('go:cases','查看维护问题','Wrench','ghost'):''}</div></section>`
}
function usage(){
 const records=runs.filter(r=>get(r.task)?.p===selectedProject);
 openModal('用量依据 · '+projects[selectedProject],
 note('未连接采集器。缺失费用不计为零，不合并未核实的估算。')+
 row('实测费用','暂无计费回执')+row('估计费用','无有效单价，无法估算')+row('运行资源','CPU、显存与存储占用未采集')+records.map(r=>`<button class="pick" data-a="go:run/${r.id}"><span><strong>${r.name}</strong><small>${r.person}</small></span>${tag(r.cost)}${ic('ChevronRight')}</button>`).join(''))
}
function resources(){
 const p=projectChoice,sample=!first&&p===0,refs=tasks.filter(t=>t.p===p).flatMap(t=>t.history.map(s=>({t,s})));
 const assets=new Map();
 for(const {t,s} of refs){
 for(const key of assetKeys(s)){
 if(!assets.has(key))assets.set(key,[]);assets.get(key).push({t,s})
 }}
 const names=[...assets.keys()].sort((a,b)=>(a===ref?-1:b===ref?1:0));
 if(assetChoice>=names.length)assetChoice=0;
 const name=names[assetChoice],uses=assets.get(name)||[],mark=impactFlags.has(p+'|'+name);
 const tabs=['文件与依赖','方法与来源'];
 let body;
 if(resourceTab===tabs[0]){
 body=names.length?`<div class="split library"><section class="card listPane"><div class="line"><h2>引用清单 <em>${names.length}</em></h2>${ic('Paperclip')}</div>
 ${names.map((n,i)=>`<button data-a="asset:${i}" class="pick ${assetChoice===i?'selected':''}">${badge(n===ref?'BookOpen':'FileImage',n===ref?'amber':'gray')}<span><strong>${n===ref?'弧音色彩与留白':esc(n.slice(2))}</strong><small>${n===ref?'许可摘要 · v2.1':'资料清单'} · ${assets.get(n).length} 次固定</small></span>${ic('ChevronRight',15)}</button>`).join('')}</section>
 <div class="stack"><section class="card pad">
 <div class="line"><div><div class="eyebrow">${name===ref?'AAOS · 许可引用样例':'项目输入 · 清单记录'}</div><h2>${name===ref?'弧音色彩与留白 · v2.1':esc(name.slice(2))}</h2></div>${tag(name===ref?'限本项目':'未读文件',name===ref?'green':'gray','Lock')}</div>
 ${name===ref?`<div class="brandSample"><span>ARC <b>01</b><small>弧音　 /　 色彩规范</small></span><i></i><i></i><i></i></div>
 ${row('来源',ref)}${row('许可范围','仅可在当前项目引用摘要，禁止转发完整知识条目。')}${row('使用条件','日落橙为主色，左侧至少留出 1/3 标题安全区。')}`:row('用途','交接单中的资料清单，文件由你另行附上。')+row('使用权','未核实 · 交出前请向来源方确认。')+row('依赖范围','只按清单文字匹配，未解析文件内部链接。')}
 </section><section class="card pad"><div class="line"><h2>变更影响</h2>${btn('impact',mark?'取消复查标记':'标记需要复查','FileSearch',mark?'soft':'dark')}</div>
 <p class="hint">${mark?'已在以下交接单标记待复查，旧版内容未改变。':'资料变化时，先确认哪些交接单需要重查。'}</p>
 ${uses.map(({t,s})=>`<button class="pick used" data-a="go:brief/${t.id}/${s.n}">${toolMark(s.tool)}<span><strong>${esc(s.name)}</strong><small>${s.key}</small></span>${mark?tag('待复查','amber'):tag('已固定','gray','Lock')}${ic('ChevronRight')}</button>`).join('')}</section></div></div>`:`<div class="card blank">项目暂无已固定的资料。${btn('projectTask','整理交接单','Plus','ghost')}</div>`
 }else{
 body=`<section class="card pad"><div class="line"><h2>项目方法与证据</h2>${tag('仅作参考','gray','BookMarked')}</div>
 ${sample?`<button class="pick" data-a="asset:0">${badge('Palette','amber')}<span><strong>品牌规范 · 弧音色彩与留白 v2.1</strong><small>许可来源 / AAOS · 已获项目摘要引用许可（样例）</small></span>${ic('ChevronRight')}</button>
 <button class="pick" data-a="go:review/1/1">${badge('MessageSquare','blue')}<span><strong>先验标题安全区，再校对产品光照</strong><small>方法候选 / AW-101-R1-V1 的退回意见 · 未经专业评定，不写回 AAOS</small></span>${ic('ChevronRight')}</button>`:'<div class="blank">暂无本项目的许可与候选方法</div>'}
 ${note('这里只跟踪来源、许可和关联轮次。正式知识版本由 AAOS 管理，本原型没有连接。')}</section>`
 }
 return `${h('项目资料',projectPicker())}<div class="line flowTabs">${segments(tabs,resourceTab,'resourceTab')}${btn('projectTask','用于新任务','Plus','soft')}</div>${body}`
}
function markInfo(s){
 const changed=assetKeys(s).filter(key=>key&&impactFlags.has(s.p+'|'+key));
 return changed.length?note('输入已标记待复查，固定副本仍使用原记录。请回项目资料确认影响。','amber','TriangleAlert'):''
}
function cases(){
 let list=tasks.filter(t=>t.maintenance||t.repair||t.id===4&&!first||t.id===2&&!first||t.versions.some(v=>v.missing));
 list.sort((a,b)=>(b.id===4&&!first)-(a.id===4&&!first));let t=list.find(x=>x.id===caseChoice)||list[0];
 const isModel=t?.id===2&&!first,isFile=t?.id===4&&!first;
 const status=x=>x.state==='done'?'已模拟签收':x.state==='missing'?'待补件':x.state==='review'?'待人工复核':x.state==='failed'?'等待修复':stateInfo[x.state][0];
 const title=x=>x.id===2&&!first?'模型外链缺失':x.id===4&&!first?'交付清单读取失败':esc(x.name);
 const head=h('问题与维护',btn('maintain','新建维护任务','Plus','primary'));
 if(!t)return head+'<section class="card blank">当前没有维护任务。可从复现步骤、影响范围和修复标准开始。</section>';
 return head+`<div class="split library"><section class="card listPane"><div class="line"><h2>问题记录 <em>${list.length}</em></h2>${ic('Wrench')}</div>
 ${list.map(x=>`<button class="pick ${x===t?'selected':''}" data-a="case:${x.id}">${badge(x.state==='done'?'Check':'CircleAlert',x.state==='done'?'green':'amber')}<span><strong>${title(x)}</strong><small>${idText(x)} · ${status(x)}</small></span>${ic('ChevronRight')}</button>`).join('')}
 </section><div class="stack"><section class="card pad"><div class="line"><div><div class="eyebrow">${sub(t)}</div><h2>${title(t)}</h2></div>${tag(status(t),t.state==='done'?'green':'amber')}</div>
 <p class="hint">${isFile?'检查步骤因 manifest.csv 不存在而停止。原失败记录保留，新尝试单独核验。':isModel?'外链贴图没有随工程返回。预览图可见不能证明工程可编辑。':esc(t.brief)}</p>
 <div class="subsection"><h3>可用方案</h3></div>
 ${row('适用范围',isFile?'清单存在于交接目录，但上轮使用了错误路径。':isModel?'可取得缺失的授权贴图，且原件版本未变。':'仅当前任务，由执行者确认复现条件。')}
 ${row('修复做法',isFile?'更新为 /handoff/manifest.csv，再交出只读核对任务。':isModel?'补回 orange.png，新增版本，保留第一版。':'复现问题，记录修改范围与撤回方式。')}
 ${row('复验要求',isFile?'重新读取清单并比对文件数；附完整检查日志。':isModel?'在独立目录重开模型，确认没有丢失贴图。':esc(t.snap?.extra||t.saved?.extra||'核对交接单中的验收条件。'))}
 <div class="actions flex">${t.state==='failed'?btn('repair:201','带入修复方案','Wrench','dark'):btn('go:'+target(t),stateInfo[t.state][2],'ArrowRight','dark')}${isFile?plain('go:run/201','原始失败记录','FileClock'):''}</div>
 </section><section class="card pad"><h2>尝试与证据</h2>${[...t.history].reverse().map(s=>`<button class="pick used" data-a="go:brief/${t.id}/${s.n}">${ic('GitBranch')}<span><strong>第 ${s.n} 轮 · ${esc(s.name)}</strong><small>${s.key} · ${isFile&&s.n===1?'exit 2 · check.log / 18':t.versions.filter(v=>v.n===s.n).map(v=>'V'+v.v+' '+v.tech).join(' · ')||'暂无结果证据'}</small></span>${ic('ChevronRight')}</button>`).join('')||'<p class="hint">草稿尚未固定</p>'}${note('仅演示维护方案和复查记录，未执行实际修复或验证。')}</section></div></div>`
}
function settings(){
 const pages=['规则与隐私','恢复与更新','技术边界'],i=pages.indexOf(settingTab);
 const data=[
 [['观察范围','仅本页面的样例事件，不采集本机日志或会话。'],['一次授权','按输入文件和动作确认；不能扩展到执行、审批或持续控制。'],['规则适配','默认禁止外发。示例差异为仅此项目允许手动带出已许可摘要。'],['技能与配置','仅展示项目级覆盖范围，不修改全局设置、认证库或软件配置。']],
 [['清理范围','仅登记过的缓存可进入清理计划，原件和用户作品排除在外。'],['备份与恢复','需先列出影响文件、做备份并验证可读。原型没有备份与恢复操作。'],['改进候选','变更需隔离试用、独立验证、版本和数据回退。自动升级延期。'],['会话接续','保留任务引用和授权边界。跨会话真实恢复尚未接入。']],
 [['公共协议','按项目、任务、轮次、版本核对清单。协议兼容与实际 Schema 校验归工程验收。'],['交付与构建','本页只做浏览器演示。工程测试、业务验收、发布记录独立核对。'],['未分类资料','留给人工复核，不推断来源、不删除或转交。'],['范围限制','历史团队协作入口保留在索引。个人版不启用团队平台、高级编排和 BOT 派发。']]
 ][i];
 return `${h('设置与诊断',tag('只读 · 原型','gray','Eye'))}<div class="flowTabs">${segments(pages,settingTab,'settingTab')}</div>
 <div class="split"><section class="card pad"><h2>${settingTab}</h2>${data.map(([t,v])=>`<div class="settingLine"><h3>${t}</h3><p>${v}</p></div>`).join('')}</section>
 <section class="card pad"><h2>工作空间</h2>${row('编辑记录','只在本页保留，刷新会清空') + row('连接','全部未接入')+row('制作目标','由交接单单独指定')+row('辅助模型','未配置，不调用推理服务')}
 ${plain('scene','切换原型场景','PanelsTopLeft')}${btn('go:map','核对能力地图','Grid2X2','ghost')}</section></div>`
}
function mapView(key){
 const d=catalog.find(c=>c.k===key),opts=['全部','项目','资料','工具','执行','验收','治理'];
 const list=catalog.filter(x=>canSearch==='全部'||x.group===canSearch);
 if(d){
 const lock=first&&/^(review|run|project|edit\/5)/.test(d.url),url=d.url;
 return `${h(d.name,tag(d.level+' · 原型','gray','Layers'),back('go:map','全部能力'))}
 <div class="split"><section class="card pad"><div class="eyebrow">${d.group}　 /　 ${d.k}</div><h2>${d.place}</h2>
 ${row('上一版',d.before)}${row('需满足',d.expect)}${row('当前边界',d.gap)}
 ${lock?btn('scene','切换至弧音样例','Layers','soft'):btn('locate:'+d.k,'前往相关位置','ArrowUpRight','dark')}
 <div class="subsection"><h3>历史入口去向</h3>${d.entries.map(e=>`<section class="alias"><div class="line"><strong>${esc(e.label)}</strong>${tag(e.level,e.level==='交互'?'green':e.level==='样例'?'blue':'gray')}</div><small>${esc(e.id)}</small><p>${esc(e.place)}　·　${esc(e.detail)}</p></section>`).join('')||'<p class="hint">能力台账独立登记，无对应旧菜单。</p>'}</div>
 </section><section class="card pad"><h2>仓库证据</h2>${row('能力登记',d.status==='PARTIAL'?'部分验证（PARTIAL）':'台账已验证（限原范围）')}${row('关联源码',esc(d.entry))}
 <p class="hint">本地只读快照 · 视图函数是核对线索，不能证明对应能力已全面交付。当前原型未连接正式服务。</p></section></div>`
 }
 return `${h('能力地图',btn('search','查找能力与旧名称','Search','soft'))}
 <div class="line flowTabs">${segments(opts,canSearch,'mapScope')}<small>按使用场景归并 · 交互、样例、索引均指本原型</small></div>
 <div class="card mapList">${list.map(x=>`<button data-a="go:map/${x.k}"><span class="group">${x.group}</span><strong>${x.name}</strong><span>${x.place}</span>${tag(x.level,x.level==='交互'?'green':x.level==='样例'?'blue':'gray')}${ic('ChevronRight',15)}</button>`).join('')}</div>`
}


function tplHistory(){
 const archive=[...revisions[tplIndex]].reverse();
 openModal('修订历史 · '+templates[tplIndex][0],`<p class="hint">采用旧内容会另存新修订。已固定的交接单不受影响。</p>${archive.map(([name,txt,i,v],j)=>`<section class="settingLine"><div class="line"><strong>v${v} · ${esc(name)}</strong>${j?plain('restoreTpl:'+v,'另存此版','History'):tag('当前版本','green')}</div><p>${esc(txt)}</p><small>${tools[i].name}</small></section>`).join('')}`)
}
function reversePrompt(){
 openModal('从成品整理提示词',`<p>手动记录参考作品中的特征，整理为可复用的模板。不会读取图片或调用模型。</p>${field('构图与主体','<input id="composition" placeholder="例如，音箱放在画面偏右位置">')}${field('材质、光线与色彩','<textarea id="light" rows="3" placeholder="柔和侧光，保留漆面高光"></textarea>')}${field('来源与使用许可','<input id="source" placeholder="仅记录获准使用的来源">')}`,footer('buildReverse','整理为新模板'))
}
function targetFields(d){
 return `<details class="targetFields" ${d.maintenance||d.extra||d.channel?'open':''}><summary>${d.maintenance?'复验与回退要求':'方案与交付条件'} · 目标档案</summary>
 ${field(d.maintenance?'环境、复现和回退条件':'创意方向与取舍',`<input id="direction" placeholder="${d.maintenance?'先记录版本和可恢复点':'例如，突出质感，舍弃复杂场景'}" value="${esc(d.direction)}">`)}
 ${field('本次验收要求',`<textarea id="extra" rows="2" placeholder="说明哪些条件必须由人核实">${esc(d.extra)}</textarea>`)}
 <div class="pair">${field('制作入口',sel('channel',['手工交接','宿主界面（示例）','外部工作流（示例）'],d.channel||0))}${field('外部制作模型 · 仅记名称',`<input id="model" placeholder="可不使用模型" value="${esc(d.model)}">`)}</div>
 <small>这里只记录制作目标，不配置辅助模型，不能据此启动软件。</small></details>`
}
function trial(){
 const o=tools[toolIndex];
 openModal('资格与试用 · '+o.name,row('档案来源','人工登记 · 演示样例')+row('安装与版本','未探测')+row('授权范围','未授予读取或写入权')+row('连接 / MCP','未接入 · 未验证')+row('真实可执行','未知')+note(o.rule)+row('受控试用','仅在明确授权后，用隔离样例核对保存、重开与读回。')+row('失败时','保留错误、输入及尝试编号，回到手动交接。')+row('回读要求','由宿主重开对应原件，核对依赖和格式，再留存证据。'))
}
function domains(){
 openModal('领域与适用性',`<p>项目内的领域目录提供交接要求与制作参考。归入同一套任务流程，是否可用须逐包验证。</p>
 ${row('平面与品牌','平面、视觉、品牌、电商、包装')}${row('数字产品','产品界面、UI / UX')}${row('空间与立体','空间、三维')}${row('时间媒体','音频、视频、动效')}${row('小游戏','资料不完整 · 待裁决，不视为可执行')}
 ${note('来源为项目内 domain-packs 目录与延期登记，本轮未运行领域包校验。') }`)
}
function reviewChecks(t,v){
 const o=tools[v.snap.tool];
 return `<details class="proofChecks"><summary>结构与外观检查</summary>${row('结构依据',o.rule)}${row('外观依据',esc(v.snap.direction||v.snap.text))}${row('附加要求',esc(v.snap.extra||'依本轮交接单核对'))}${row('权限和来源','检查素材授权、字体范围与导出许可，待人工确认。')}${row('结构重建','无图层解析或重建证据，不推断可编辑性。')}</details>`
}
function attached(t,n){
 let vs=t.versions.filter(x=>x.n===n);
 return vs.map(v=>btn('go:review/'+t.id+'/'+v.v,'查看本轮成果 V'+v.v+' · '+(v.missing?'有缺件':v.status==='returned'?'已退回':v.status==='done'?'已模拟签收':'已回传'),'Layers','soft full')).join('')
}
function extraActions(a,b,c){
 switch(a){
 case 'locate':{
 let d=catalog.find(x=>x.k===b);
 if(d.url==='settings')settingTab=['cleanup','evolution'].includes(b)?'恢复与更新':b==='configuration'?'规则与隐私':'技术边界';
 if(d.url==='resources'){resourceTab=b==='design-assets'?'文件与依赖':'方法与来源';projectChoice=assetChoice=0}
 if(b==='solutions')caseChoice=4;
 if(d.url==='runs')runFilter='全部';
 if(d.url==='home')compactMode=true;
 destination=b;
 if(d.url.startsWith('edit/new/')){draft=null;prefill=''}
 go(d.url);break}
 case 'compactMode':compactMode=!compactMode;render();break;
 case 'usage':usage();break;
 case 'resourcesFor':projectChoice=+b;assetChoice=0;resourceTab='文件与依赖';go('resources');break;
 case 'resourceTab':resourceTab=b;render();break;
 case 'settingTab':settingTab=b;render();break;
 case 'asset':assetChoice=+b;resourceTab='文件与依赖';render();break;
 case 'projectTask':{
 selectedProject=projectChoice;const d=makeDraft({},0),key=resourceTab==='文件与依赖'&&projectKeys()[assetChoice];
 d.useRef=key===ref&&!first&&projectChoice===0;d.material=key&&key!==ref?key.slice(2):'';
 draft=d;draftKey='#edit/new/0';go('edit/new/0');break}
 case 'impact':{
 let keys=projectKeys();
 const k=projectChoice+'|'+keys[assetChoice];impactFlags.has(k)?impactFlags.delete(k):impactFlags.add(k);render();break}
 case 'case':caseChoice=+b;render();break;
 case 'maintain':{
 const d=makeDraft({},3);Object.assign(d,{maintenance:true,material:'',brief:'',useRef:false,role:'维护执行者',text:'限定在授权副本内复现，记录环境、故障、改动及回退步骤。',extra:'复跑原失败步骤，交回修复前后日志、结果 JSON 与回退说明。',tool:3});
 draft=d;draftKey='#edit/new/3';go('edit/new/3');break}
 case 'tplHistory':tplHistory();break;
 case 'restoreTpl':{const x=[...revisions[tplIndex].find(t=>t[3]===+b)];x[3]=templates[tplIndex][3]+1;templates[tplIndex]=x;revisions[tplIndex].push([...x]);render();toast('已另存为 v'+x[3]);break}
 case 'reversePrompt':reversePrompt();break;
 case 'buildReverse':{
 let fields=['composition','light','source'].map(k=>$('#'+k).value.trim());
 if(fields.some(x=>!x))return localError('请填写特征与来源后再整理。');
 templateEditor(true);$('#tplName').value='成品拆解 · '+fields[0].slice(0,18);$('#tplBody').value=fields[0]+'\n'+fields[1]+'\n来源与许可说明  '+fields[2];break}
 case 'trial':trial();break;
 case 'domains':domains();break;
 case 'mapScope':canSearch=b;render();break;
 }
}
document.addEventListener('change',e=>{
 if(e.target.id==='baseline'){compareBase.set(e.target.dataset.key,+e.target.value);render();$('#baseline')?.focus();return}
 if(e.target.id==='chooseProject'){projectChoice=+e.target.value;assetChoice=0;render()}
});


function assetKeys(s){return [s.material&&('f:'+s.material),s.useRef&&ref].filter(Boolean)}
function projectKeys(){
 return [...new Set(tasks.filter(t=>t.p===projectChoice).flatMap(t=>t.history.flatMap(assetKeys)))].sort((a,b)=>a===ref?-1:b===ref?1:0)
}
function handoffCheck(s){
 return `<details class="proofChecks"><summary>交出前核对 · ${s.material?'资料需另附':'未指定资料'}</summary>
 ${row('交接身份',s.key)}${row('附带内容','文本交接单包含制作要求、角色、资料名和验收约束。')}
 ${row('素材范围',s.material?'只有名称，请在原软件单独附上已获许可的文件。':'未附资料，请核查是否需要。')}
 ${row('引用范围',s.useRef?'仅弧音项目许可摘要 · 样例；不含知识库全文。':'没有附带 AAOS 摘要。')}
 ${row('人工核对','检查字体与素材许可、私有路径及敏感内容。原型不扫描或发送文件。')}</details>`
}
function difference(x,from,to){
 const a=from.snap,b=to.snap;
 const props=[['brief','需求'],['tool','制作工具'],['role','角色'],['text','提示词正文'],['rev','模板版本'],['material','资料清单'],['useRef','引用许可'],['extra','验收条件'],['direction','方案'],['memo','返工意见'],['model','制作模型'],['channel','入口']];
 const changes=props.filter(([key])=>(a[key]||'')!==(b[key]||'')).map(([,label])=>label);
 if(from.missing!==to.missing)changes.push('依赖状态');
 return `<div class="delta">${to.v>2?`<label>对照基准 <select id="baseline" data-key="${to.key}">${x.filter(z=>z.v<to.v).map(z=>`<option value="${z.v}" ${z===from?'selected':''}>V${z.v}</option>`).join('')}</select></label>`:''}
 <span>${ic('GitCompareArrows',16)} V${from.v} → V${to.v}　${changes.length?'记录变化 · '+changes.join('、'):'交接记录无变化'}</span>
 </div>`
}


function focusMedia(t,v){
 if(t.kind===1&&v)return preview(t,v);
 if(t.kind===0&&v&&v.v<=2&&v.n===t.snap.n)return art(v.v);
 const glyph=t.maintenance?'Wrench':(['Layers','Box','Clapperboard','ListChecks','WandSparkles'][t.kind]||'FileText');
 return `<div class="abstract">${ic(glyph,84)}</div>`
}


let destination='';
function revealDestination(){
 if(!destination)return;
 const k=destination;destination='';
 if(k==='usage')return usage();
 if(k==='software'||k==='radar')return trial();
 if(k==='design-domain')return domains();
 if(k==='design-knowledge')return tplHistory();
 if(k==='design-prompt')return reversePrompt();
 const selector=({'design-plan':'.targetFields','design-target':'.targetFields','design-reconstruction':'.proofChecks','session':'.timeline details','design-tools':'main details','telemetry':'.timeline details'})[k];
 const el=selector&&$(selector);
 if(el){el.open=true;el.querySelector('summary').focus({preventScroll:true});el.scrollIntoView({block:'nearest'})}
}
