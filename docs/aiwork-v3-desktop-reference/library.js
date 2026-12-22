'use strict';
const kinds=['全部','提示词','技能 / 插件','专家包','品牌包','项目资料']
const kindIcon=['Library','TextQuote','Plug','Boxes','SwatchBook','Files']
const targets=['设计师 · Photoshop','制作人 · Illustrator','剪辑师 · Premiere Pro','校对助手 · Claude Code','清单助手 · Codex','空间设计师 · Blender']
const expertText='核对视觉层级、远距可读性和动线，逐项列出修改依据。'
const generic='按「目标、约束、交付清单」组织工作，说明需人工确认的事项。'
const methods=[
 '建立标题层级，保留主视觉留白，分别交回印刷稿与预览。',
 '按入口、方向与出口建立导视层级。保持箭头方向明确，交回版面和远距可读性预览。',
 '用入口视角表现空间动线，附灯光与材质依赖清单。',
 '按开场、主体、片尾拆分节奏，标记转场时间码并附代理预览。'
]
function resList(){
 const rows=[
  ['general',1,'通用交接提纲','工作室 · R3','内部复用','所有交接对象','样例已审',generic],
  ['proof',2,'术语核对技能','工作室 · 1.2','内部复用','Claude Code','待试用','逐项检查术语表并保留差异。'],
  ['plug',2,'依赖清点插件','演示工具箱 · 1.2','仅本地','Blender','未接入','生成贴图与外链缺件清单。'],
  ['expert',3,'展陈视觉专家包','展陈组 · R2','内部复用','设计师 / 校对助手','样例已审',expertText],
  ...S.candidates.map((c,j)=>['c'+j,1,c.name,'审稿提炼 · C'+(j+1),'仅通用方法','设计与制作','候选',c.body])
 ]
 if(P.brand){
  rows.push(['b1',4,P.brand+' · 主品牌','客户提供 · R2','仅当前项目','设计与制作','样例已审','标准色与标志留白。'],['b2',4,P.brand+' · 活动版','客户提供 · R3','仅当前项目','设计与制作','样例已审','活动配色与副标志。'],
  ['src1',5,P.source+' · R2','项目组 · 文档','仅当前项目','所有交接对象','样例已审','采用项目简报和交付尺寸。'],['src2',5,P.source+' · 补充规范','项目组 · R3','仅当前项目','所有交接对象','样例已审','补充现场动线及阅读距离要求。'])
 }
 P.ideas.forEach((it,j)=>rows.push(['idea'+j,5,it.name,'灵感 #'+(j+1),'仅当前项目','人工交接','未核验',it.kind==='图片'?'本地演示缩略图，未包含原件。':it.name]))
 rows.push(['aa',5,'AAOS AI 库 · 知识引用','外部授权入口','须单独授权','仅限授权对象',P.aaos,'只展示来源与版本引用，不读取知识正文。'])
 return rows.map(([id,k,name,from,license,hosts,status,body])=>({id,k,type:kinds[k],name,from,license,hosts,status,body}))
}
const resource=id=>resList().find(r=>r.id===id)
function resourceRow(r){
 return b('resource:'+r.id,`<span class="symbol ${['','blue','green','purple','yellow',''][r.k]}">${ic(kindIcon[r.k],21)}</span><span class="grow"><strong>${e(r.name)}</strong><small>${r.type} · ${r.from}</small></span>${tag(r.status,r.status==='候选'?'yellow':'')}${ic('ChevronRight',16)}`,'','row resource '+(P.res===r.id?'chosen':''))
}
function library(){
 const rows=resList().filter(r=>P.cat==='全部'||r.type===P.cat)
 const active=rows.find(r=>P.res===r.id)||rows[0]
 return `<div class="column grow"><div class="bar"><h3>资源库</h3>${tabs('cat',kinds.map(k=>[k,k]),P.cat)}<div class="grow"></div>${b('projects','切换项目','FolderOpen','soft')}</div>
 <div class="workspace"><div class="scroll resources grow">${title('可用于「'+e(P.name)+'」',tag(rows.length+' 项'))}${rows.map(resourceRow).join('')||noData('本项目还没有此类资源')}</div>
 <aside class="govDetail"><div class="bar"><h3>资源详情</h3></div><div class="scroll sidebody">${active?resInfo(active):noData('请选择资源')}</div></aside></div></div>`
}
function knowledgeList(){
 const choices=[['海洋展色彩规范','馆藏图像授权说明'],['纸艺展陈列手册','纸材与照明规范'],['归档命名规范','文档保留规范']][S.id]||['展陈通用规范','展品信息规范']
 return choices.map((name,i)=>[String(i),name+' · #K'+(12+S.id*10+i)+'@3'])
}
const seams=['未接入','已撤权','来源过期','找不到来源','授权有效（模拟）']
function seam(){return select('aaState',seams.map(s=>[s,s]),P.aaos,'AAOS AI 库 · 模拟引用状态')+note(P.aaos===seams[4]?'演示授权 · 仅传当前项目知识条目编号与版本。':'知识引用'+P.aaos+'，本轮排除该条目。可改选项目资料继续。',P.aaos===seams[4]?'green':'yellow','Link2Off')}
function resInfo(r){
 return `<div class="taskTitle">${tag(r.type)}<h2>${e(r.name)}</h2></div>${pair('来源',r.from)}${pair('许可',r.license)}${pair('适用宿主',r.hosts)}${pair('验证状态',r.status)}
 ${title('内容摘要')}<p>${e(r.body)}</p>
 ${r.id==='aa'?seam():''}
 ${r.k===2?note('仅记录技能与宿主的适配关系，未安装或调用。'):b('use:'+r.id,r.k===1?'复用到本项目':'加入本轮指令','Plus','primary wide')}
 ${r.status==='候选'?note('只保留通用方法。品牌、知识与资料均由使用项目重新指定。'):''}`
}
function candidate(){
 const i=P.item,v=P.v
 if(review(i,v)!=='已通过')return toast('只能从已通过稿件提炼候选')
 sheet('candidate','保存提示词候选',`<h3>${ver(i,v)}　${badge(review(i,v))}</h3>
 ${title('保留的通用方法')}<div class="copy">${methods[i]}</div>
 ${pair('候选名称',media[i].name+' · 制作检查法')}${pair('待替换','〔品牌〕　〔项目资料〕　〔知识引用〕')}
 ${note('不带出客户名、源文件、路径、私有反馈或知识正文。候选可在其他项目试用。','green','ShieldCheck')}`,b('close','取消')+b('keep','保存候选','Bookmark','primary'))
}
function options(k,placeholder){return [['',placeholder],...resList().filter(r=>r.k===k&&r.id!=='aa').map(r=>[r.id,r.name])]}
const entry=(a,s,summary,open,body)=>`<details data-step="${a}" ${open?'open':''}><summary>${s}<small>${e(summary)}</small></summary>${body}</details>`
function assemble(show=[]){
 const d=transientBrief||P.draft
 sheet('brief','组装本轮指令',`<p class="subtitle">${e(P.name)}　/　下一轮 R${P.packs.length+1}</p>
 ${d.clip?refFrames(d.clip)+'<div class="copy">'+e(d.fixed)+'</div>':''}<label>本轮目标<textarea id="goal" placeholder="希望对方交回什么？" maxlength="1200">${e(d.goal)}</textarea></label>
 ${entry('template','模板与专家包',[resource(d.tpl)?.name,d.expert?'展陈视觉专家包':''].filter(Boolean).join(' · ')||'可选',show.includes('template'),
 select('tpl',options(1,'不使用模板'),d.tpl,'提示词模板')+
 (d.tpl?`<div class="copy">${e(resource(d.tpl)?.body)}</div>`:'')+`<label class="tick"><input type="checkbox" id="expert" ${d.expert?'checked':''}> 展陈视觉专家包 · R2</label>`)}
 ${entry('extra','追加项目要求',d.extra||'尺寸、限制或交付规范',show.includes('extra'),`<textarea id="extra" aria-label="项目要求" maxlength="1200" placeholder="仅在此项目使用的要求">${e(d.extra)}</textarea>`)}
 ${entry('refs','品牌、资料与知识',[resource(d.brand)?.name,resource(d.src)?.name,d.knowledge?'AAOS · '+P.aaos:''].filter(Boolean).join(' / ')||'仅显示本项目资料',show.includes('refs'),
 select('brand',options(4,'不使用品牌包'),d.brand,'品牌包')+select('src',options(5,'不引用项目资料'),d.src,'项目资料')+
 `<label class="tick"><input type="checkbox" id="knowledge" ${d.knowledge?'checked':''}>引用 AAOS AI 库</label>`+(d.knowledge?select('reference',knowledgeList(),d.reference??'0','知识条目 · 仅引用')+seam():'') )}
 ${entry('target','交接对象',d.target||'预览时选择',show.includes('target'),select('target',[['','选择接收方'],...targets.map(s=>[s,s])],d.target,'发给谁'))}
 `,b('close',transientBrief?'放弃临时草稿':'保留草稿')+b('summary','预览交接内容','ArrowRight','primary'),'drawer')
}
function refreshDraft(){
 const open=all('#sheet details[open]').map(d=>d.dataset.step),focus=document.activeElement.id
 assemble(open);if(focus)document.getElementById(focus)?.focus({preventScroll:true})
}
function readDraft(){
 const d=transientBrief||P.draft
 for(const k of ['goal','tpl','extra','brand','src','target'])d[k]=$('#'+k).value
 if($('#reference'))d.reference=$('#reference').value
 d.knowledge=$('#knowledge').checked;d.expert=$('#expert').checked
 if($('#aaState'))P.aaos=$('#aaState').value
 save()
}
function snapshot(){
 const d=transientBrief||P.draft,template=resource(d.tpl),brand=resource(d.brand),src=resource(d.src)
 const knowledge=d.knowledge&&P.aaos===seams[4]
 const body=[
  '接收方　'+d.target,'项目　'+P.name,'目标　'+d.goal.trim(),d.fixed||'',
  template?'模板　'+template.name+' · '+template.from+'\n'+template.body:'',
  d.expert?'展陈视觉专家包 · R2\n'+expertText:'',
  d.extra.trim()?'项目要求　'+d.extra.trim():'',
  brand?'品牌　'+brand.name+' · '+brand.from:'',
  src?'项目资料　'+src.name+' · '+src.from+'（仅引用）':'',
  knowledge?'授权引用　AAOS / '+knowledgeList()[d.reference??0][1]+'（模拟）':'',
  '策略　'+P.rule+' · 只读 / 禁止联网 / 预算上限 ¥20'
 ].filter(Boolean).join('\n\n')
 return {clip:d.clip,target:d.target,goal:d.goal,body,excluded:d.knowledge&&!knowledge?P.aaos:'',knowledge,time:now()}
}
function showPack(j){
 const fixed=j!=null,p=fixed?P.packs[j]:snapshot(),rev=fixed?+j+1:P.packs.length+1
 sheet('pack',fixed?'已固定 · R'+rev:'交接预览 · R'+rev,
 `${p.excluded?note('AAOS '+p.excluded+'，以下内容已排除该引用。','yellow','Link2Off'):''}
 ${p.knowledge&&P.aaos!==seams[4]?note('历史引用现已失效，仅显示原记录。','yellow'):''}
 ${title('发给 '+e(p.target),tag(fixed?'已固定 · 未发送':'仅预览','blue'))}${refFrames(p.clip)}<pre class="copy">${e(p.body)}</pre>
 ${note('仅保留本地演示快照，不派发任务，不传输文件。')}`,
 fixed?(p.clip?b('toFrame:'+j+':0','定位首条意见','Clapperboard','soft'):'')+b('history','交接历史','History','soft'):b('brief','返回修改','ArrowLeft')+b('freeze','固定当前版本','Lock','primary'),'drawer')
}
Object.assign(commands,{
 cat:c=>{P.cat=c;P.res='';render()},resource:id=>{P.res=id;render()},
 use:id=>{
  const r=resource(id),d=P.draft
  if(r.k===1)d.tpl=id
  if(r.k===3)d.expert=true
  if(r.k===4)d.brand=id
  if(r.k===5){if(id==='aa')d.knowledge=true;else d.src=id}
  save();assemble([r.k<4?'template':'refs'])
 },
 candidate,keep:()=>{
  const i=P.item
  let j=S.candidates.findIndex(c=>c.body===methods[i])
  if(j<0)j=S.candidates.push({name:media[i].name+' · 制作检查法',body:methods[i]})-1
  S.recentCandidate=j;log(ver(i,P.v)+' · 保存候选 C'+(j+1),i,P.v);save()
  sheet('kept','候选已保存',note('已存入资源库 / 提示词。选择目标项目后，可从资源库复用。','green','Bookmark')+title('切换到其他项目')+projectButtons(true),b('close','留在本项目'))
 },
 brief:()=>assemble(),summary:()=>{
  readDraft();const d=transientBrief||P.draft;if(!d.goal.trim()){$('#goal').focus();return toast('请写下本轮目标')}
  if(!d.target){assemble(['target']);$('#target').focus();return toast('请选择交接对象')}
  showPack()
 },
 freeze:()=>{const pack=snapshot();P.packs.push(pack);transientBrief=null;log('固定交接单 R'+P.packs.length+' · '+pack.target);save();showPack(P.packs.length-1)},
 pack:j=>showPack(j)
})
document.addEventListener('input',ev=>{
 if(layer==='brief'&&ev.target.matches('textarea'))readDraft()
 if(ev.target.id==='search')updateFilter()
})
document.addEventListener('change',ev=>{
 const el=ev.target
 if(layer==='brief'&&el.matches('select,input')){readDraft();refreshDraft()}
 else if(el.id==='aaState'){P.aaos=el.value;render();$('#aaState').focus()}
 else if(el.id==='filter')updateFilter()
})
