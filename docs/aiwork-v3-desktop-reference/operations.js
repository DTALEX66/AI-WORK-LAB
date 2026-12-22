'use strict';
function queue(){
 const alt=!mixed(),pure=S.id===2
 if(alt&&!pure)return []
 const decided=P.decision
 const data=[
 [pure?'读取归档目录索引':'宣传片代理文件转码',pure?'归档助手':'视频助理',decided||'待授权',decided?'等待人工交接':pure?'查看目录范围':'确认代理读取范围','Codex','GPT-5','15:48','0.00','申请一次只读访问','ShieldCheck'],
 [pure?'提取文档摘要':'核对中英文导视术语','校对助手','只读观察','等外部任务回报','Claude Code','Sonnet 4','15:46','1.84','外部处理中，仅展示观测','Activity'],
 [pure?'构建归档清单':'生成展位编号清单','清单助手','运行中','等待清单交回','Codex','GPT-5','15:43','0.52','已接收指令，整理编号','ListChecks'],
 [pure?'检测重复附件':'核对展板印刷色彩配置与输出规格','预检助手','失联 / 未知','到宿主确认进度','本地观察器','无模型','14:51','未知','超过观测窗口，最终结果未知','Unplug'],
 [pure?'导出归档包':'打包展厅依赖','打包助手','失败','查看缺件清单','打包插件','无模型','15:33','0.00',pure?'缺少附件索引':'缺少 floor_04.exr，未生成包','TriangleAlert'],
 [pure?'比对目录修订':'多语字幕转写','字幕助手','超出预算','缩小本轮范围','转写工具','Whisper','15:19','0.00','预计 ¥36，超出本轮 ¥20 上限','Gauge'],
 [pure?'整理目录规范':'宣传片第二轮交件',pure?'归档助手':'叶青','已交件',pure?'查看文字回执':'定位宣传片 V2',pure?'Codex':'Premiere Pro',pure?'GPT-5':'无模型','15:26','0.00','交件已登记，审稿独立处理','PackageCheck',pure?null:3,2]
 ]
 return data.map(([name,who,state,next,tool,model,time,cost,why,icon,i,v],id)=>({name,who,state,next,tool,model,time,cost,why,icon,i,v,id}))
}
const taskColor=s=>s==='失败'?'red':s==='待授权'||s==='超出预算'?'yellow':s==='已交件'?'green':'blue'
function todos(){
 if(!mixed())return []
 const entries=[]
 if(!P.decision)entries.push(['task:0','视频权限请求','视频助理 · 读取代理文件','ShieldCheck','yellow','15:48'])
 for(const i of list.filter(i=>review(i)==='待审稿'||review(i)==='已退回')){
  const v=current(i)
  entries.push(['locate:'+i+':'+v,ver(i,v)+(review(i)==='已退回'?' 返工':' 待审稿'),review(i)==='已退回'?e(P.remarks[i+'-'+v]):media[i].user+' · '+media[i].history.at(-1),i===3?'Clapperboard':'Images','blue',media[i].time])
 }
 entries.push(['task:4','展厅依赖打包失败','打包助手 · 缺少 1 张贴图','TriangleAlert','red','15:33'])
 return entries
}
function todoView(){
 return `<div class="todo">${todos().map(([a,t,sub,i,c,time])=>b(a,`<span class="symbol ${c}">${ic(i,18)}</span><span class="grow"><strong>${t}</strong><small>${sub}</small></span><time>${time}</time>`,'','row')).join('')}</div>
 ${title('最近交件',b('history','全部','', 'link'))}
 ${[0,3,2,1].map(i=>b('locate:'+i+':'+current(i),thumb(i)+`<div class="grow">${ver(i,current(i))}<small>${media[i].host} · ${media[i].user}</small></div>${ic('ArrowUpRight',15)}`,'','row delivered')).join('')}`
}
function panel(){
 const film=onFilm(),t=P.tab==='film'&&!film?'obj':P.tab
 const pages=film?[['film','审片'],['obj','对象'],['todo','待办 '+todos().length],['run','执行']]:[['todo','待处理 <em>'+todos().length+'</em>'],['run','执行'],['obj','对象详情']]
 return `<div class="bar"><h3>${film&&t==='film'?'宣传片审阅':'项目执行'}</h3><span class="grow"></span>${ib('pin',P.pinned?'取消钉住':'钉住侧栏','Pin',P.pinned?'on':'')}${ib('side','收起侧栏','X')}</div>
 ${tabs('panel',pages,t==='detail'?'run':t)}
 <div class="scroll sidebody">${t==='film'?filmPanel():t==='todo'?todoView():t==='obj'?objectInfo():t==='detail'?b('panel:run','执行队列','ArrowLeft','sub')+taskInfo(queue()[P.task]):queue().map(q=>row('task:'+q.id,q.name,q.who+' · '+q.next,q.icon,badge(q.state))).join('')}</div>
 <button class="sideFoot" data-a="view:gov">${ic('Workflow')}查看 Agent 治理<span class="grow"></span>${ic('ArrowUpRight',15)}</button>`
}
function rerenderSide(){
 save()
 if(!$('aside')||P.view!=='studio')render()
 else $('aside').innerHTML=panel()
}
function objectInfo(){
 const i=P.item,v=P.v,m=media[i],k=i+'-'+v
 return `<div class="identity">${thumb(i,v)}<div class="grow"><h3>${ver(i,v)}</h3><small>${m.user} · ${m.time} 交件</small></div>${badge(review(i,v))}</div>
 ${P.remarks[k]?note('返工记录 · '+e(P.remarks[k]),'red','Undo2'):''}
 ${i===3?b(P.focus?'panel:film':'preview','审片与时间码批注','Clapperboard','wide soft')+b('production','制作文件与交付规格','Files','wide soft'):''}
 ${warning(i)?note(warning(i),'yellow','TriangleAlert'):''}
 ${pair('交件预览',m.file)}${pair('外部宿主',host(i)+' '+m.host)}${pair('源工程',m.source+'<small>'+(i===1?'索引 C12 → C19 · 待复核':i===2?'原路径不可达':'仅演示路径 · 未连接')+'</small>')}
 ${pair('依赖',m.deps)}
 ${pair('技术检查',P.check[k]?tag('通过 · 演示','green'):tag('待检查'))}
 <div class="inline">${P.focus?b('submit','正式送审','Send','soft'):b('preview','预览与审稿','Eye','soft')}${b('evidence','交件与执行','History','soft')}</div>
 ${review(i,v)==='已通过'?b('candidate','保存提示词候选','Bookmark','wide soft'):''}
 ${title('版本历史',current(i)>1?b('compare','并排对比','GitCompareArrows','link'):'')}
 ${m.history.map((s,n)=>row('locate:'+i+':'+(n+1),'V'+(n+1)+(n===current(i)-1?' · 当前稿':''),s,'',badge(review(i,n+1)))).reverse().join('')}`
}
function taskInfo(q){
 if(!q)return noData('选择一项任务查看详情')
 const access=q.id===0
 return `<div class="taskTitle">${badge(q.state)} <span>EX-10${q.id}</span><h2>${q.name}</h2><small>${q.who}　/　${q.tool}　·　${q.model}</small></div>
 ${note(access&&P.decision?P.decision+'，未启动执行。':q.why,taskColor(q.state),q.icon)}
 ${access?pair('本次范围',mixed()?'只读 /代理/海洋展/clip_02.mov':'只读 /归档/demo-index.csv')+pair('有效期','单次 · 10 分钟')+pair('明确禁止','源工程、写回、联网与转授权')+(!P.decision?b('permission','查看授权范围','ShieldCheck','primary wide'):''):''}
 ${q.i!=null?b('locate:'+q.i+':'+q.v,q.next,'ArrowUpRight','primary wide'):''}
 ${q.id===5?b('brief','调整本轮指令','Pencil','soft wide'):''}
 ${q.id===4?b('maint','查看缺件与维护','Wrench','soft wide'):''}
 ${pair('下一步',q.next)}${pair('最近观测',q.time+' · 样例快照')}${pair('累计成本',q.cost==='未知'?'未知':'¥ '+q.cost+' / ¥ 20.00')}
 <details open><summary>有效规则与权限</summary>${pair('指令策略', '详细指令 · R4（执行时）')}${pair('权限约束','默认只读，跨目录另行申请。预算超限即停。')}${pair('技能 / 插件',q.tool+' · '+(q.id===4?'依赖清点':'清单核对')+' 1.2')}</details>
 <details><summary>时间线与证据</summary><p>14:08 · 固定交接单 R4</p><p>14:12 · 范围检查</p><p>${q.time} · ${q.why}</p>${access&&P.decision?'<p>'+P.savedDecision+' · '+P.decision+'</p>':''}${pair('观测证据',q.id===3?'心跳中断，缺少结束回执':'OBS-20'+q.id+' · '+q.tool+' 样例记录')+pair('交件',q.state==='已交件'?mixed()?'TR-02 · MP4':'目录规范已整理为 3 节（文字回执）':'暂无交件')}</details>`
}
function evidence(){
 const i=P.item,v=P.v,m=media[i],k=i+'-'+v
 sheet('evidence','交件与执行记录',`<h3>${ver(i,v)}</h3>${pair('交接批次','AW-0'+(i+1)+' / R'+v)}${pair('执行方',m.user+' · '+m.host)}${pair('交回内容',m.history[v-1]+' · '+m.file)}${pair('预览回执','DEMO-'+i+'0'+v+' · 示例编号，未验原件') }${pair('技术检查',P.check[k]?'通过 · 仅演示':'待检查')}${pair('人工审稿',badge(review(i,v)))}${warning(i)?note(warning(i),'yellow'):''}
 ${title('过程记录')}<p>外部制作 → 人工交回 → 保留本版预览</p>${eventRows(P.logs.filter(l=>l.i===i&&l.v===v))}`,b('locate:'+i+':'+v,'定位这一版','ArrowUpRight','primary'))
}
const eventRows=logs=>logs.map(l=>l.i!=null?row('locate:'+l.i+':'+l.v,e(l.text),l.time,'History'):pair(l.time,e(l.text))).join('')
function historySheet(){
 sheet('history','交接、历史与证据',`<h3>${e(P.name)}</h3>${title('固定的指令',b('brief','组装本轮指令','Plus','link'))}${P.packs.map((p,j)=>row('pack:'+j,'R'+(j+1)+' · '+e(p.target),e(p.goal),'FileText')).reverse().join('')||noData('尚未固定指令')}
 ${mixed()?title('交件记录 · 点击定位版本')+[0,3,2,1].map(i=>media[i].history.map((s,n)=>row('locate:'+i+':'+(n+1),ver(i,n+1),s+' · '+media[i].host,'Package',badge(review(i,n+1)))).reverse().join('')).join(''):''}
 ${title('操作轨迹')}${eventRows(P.logs)||noData('尚无本地操作')}`)
}
function gov(){
 return `<div class="column grow"><div class="bar"><h3>Agent 治理</h3>${tabs('gov',[['queue','工作队列'],['tools','工具与能力'],['rules','工作流与规则'],['eval','策略评估']],P.gov)}<span class="grow"></span>${tag('离线快照')}</div>
 ${P.gov==='queue'?`<div class="workspace"><div class="scroll queue grow"><div class="inline filters">${select('filter',[...new Set(['全部',...queue().map(q=>q.state)])].map(s=>[s,s]),P.filter,'状态')}
 <input type="search" id="search" value="${e(P.scope)}" placeholder="搜索任务、执行方或工具" aria-label="搜索任务">
 <span class="grow"></span>${b('history','交接历史','History','soft')}</div>
 <div class="qLine headings"><span>任务</span><span>执行方</span><span>当前状态</span><span>下一步</span></div><div id="rows">${qRows()}</div></div>
 <aside class="govDetail"><div class="bar"><h3>执行详情</h3><span class="grow"></span>${ic('Activity')}</div><div class="scroll sidebody" id="task">${taskInfo(filtered().find(q=>q.id===P.task))}</div></aside></div>`:`<div class="scroll page">${governancePage()}</div>`}</div>`
}
function filtered(){return queue().filter(q=>(P.filter==='全部'||P.filter===q.state)&&[q.name,q.who,q.tool].join(' ').toLowerCase().includes(P.scope.toLowerCase()))}
function qRows(){
 return filtered().map(q=>b('task:'+q.id,`<span><strong>${q.name}</strong><small>EX-10${q.id}　·　${q.time}</small></span><span>${q.who}<small>${q.tool}</small></span><span>${badge(q.state)}</span><span>${q.next}</span>`,'','qLine '+(P.task===q.id?'chosen':''))).join('')||(!queue().length?noData('暂无执行记录。可从目标开始组装指令，固定后保留在交接历史。')+b('brief','组装本轮指令','Plus','primary'):noData('没有匹配任务'))
}
function updateFilter(){
 P.scope=$('#search').value;P.filter=$('#filter').value;P.task=filtered()[0]?.id??0
 $('#rows').innerHTML=qRows();$('#task').innerHTML=taskInfo(filtered()[0]);save()
}
function governancePage(){
 if(P.gov==='tools')return `<h2>工具与能力</h2>${note('以下是演示配置，工具、模型及插件均未连接。')}${[['Codex','GPT-5','受限目录读取','工具'],['Claude Code','Sonnet 4','仅观察交回记录','工具'],['本地观察器','无模型','仅采集主动交回的摘要','观察'],['打包插件','无模型','依赖清点 · 不写入','插件'],['转写工具','Whisper','本地代理转写','工具']].map(([n,m,s,k])=>`<div class="opRow">${ic('Cpu',23)}<b>${n}</b><span>${m}</span><span>${s}</span>${tag(k)}</div>`).join('')}${title('技能与插件')}${resList().filter(r=>r.type==='技能 / 插件').map(resourceRow).join('')}`
 if(P.gov==='rules')return `<h2>交件工作流</h2>${note('下一轮采用「'+P.rule+'」。现有交接单与运行记录保持原规则。')}
 ${[['01','固定指令','保存目标、模板修订、资料范围和接收方。'],['02','确认范围','默认只读、禁止联网。高于 ¥20 或跨目录须重新申请。'],['03','观察执行','外部工具负责执行。失联标记未知，不自动重试。'],['04','登记交件','绑定交接批次与成果版本，技术检查只看预览。'],['05','人工审稿','批准或退回具体稿件，保留其他通过项。']].map(([n,t,s])=>`<div class="opRow"><em>${n}</em><b>${t}</b><span>${s}</span></div>`).join('')}${b('gov:eval','比较指令策略','GitCompareArrows','soft')}`
 return `<h2>详细指令与轻量规则</h2><p>同一组 12 条样例任务 · 演示评估，未运行模型</p>
 <table><thead><tr><th>比较项</th><th>详细指令 · R4</th><th>轻量规则 · R5</th></tr></thead><tbody>${[['指令样例','按交付清单逐项写出依据、缺项和路径','列出异常及依据'],['清单完整','12 / 12','10 / 12'],['平均输入','1,420 tokens','680 tokens'],['返工','1 次','3 次'],['越权请求拦截','2 / 2','2 / 2'],['差异','依据可追溯','漏报两次依赖缺失']].map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table>
 ${note('下一轮采用「'+P.rule+'」。轻量规则仅适合低风险初筛，正式交付建议保留详细指令。权限、预算与人工验收保持不变。','yellow')}
 <div class="inline">${b('planRule:light','拟用轻量规则','FileText','soft')}${b('planRule:full','回退至详细指令 R4','RotateCcw','soft')}${b('history','策略记录','History')}</div>`
}
Object.assign(commands,{
 history:historySheet,evidence,object:()=>{P.tab='obj';P.side=true;rerenderSide()},
 side:()=>{P.side=!P.side;render()},pin:()=>{P.pinned=!P.pinned;rerenderSide();toast(P.pinned?'侧栏已钉住':'进入预览时自动收起')},
 todos:()=>{P.side=true;P.tab='todo';render()},panel:t=>{P.tab=t;rerenderSide();$('aside .active')?.focus({preventScroll:true})},
 task:n=>{P.task=+n;if(P.view==='gov')render();else{P.tab='detail';rerenderSide()}},
 permission:()=>sheet('permission','一次性授权 · 演示',`<h3>${queue()[0].name}</h3>${pair('申请方',queue()[0].who+' · Codex / GPT-5')}${pair('允许读取',mixed()?'/代理/海洋展/clip_02.mov':'/归档/demo-index.csv')}${pair('时限','10 分钟 · 限一次')}${pair('禁止','读取源工程、写入、上传、联网、转授权')}${note('模拟决定只更新这里的权限记录。不会启动任务，也不会改变技术检查与稿件结论。','yellow','ShieldCheck')}`,b('allow:no','拒绝','','soft')+b('allow:yes','模拟允许执行一次','ShieldCheck','primary')),
 allow:answer=>{
  P.decision=answer==='yes'?'已授权 · 未执行':'已拒绝';P.savedDecision=now();log(queue()[0].name+' · '+P.decision)
  closeLayer();if(P.view==='gov'){P.filter='全部';render()}else{P.tab='todo';rerenderSide()}
  toast('模拟决定 · '+P.decision)
 },
 gov:s=>{P.gov=s;render()},
 planRule:s=>sheet('policy',s==='light'?'试用轻量规则 R5':'回退至详细指令 R4',note('仅影响本项目下一次固定的指令。不会覆盖已固定版本、取消审批或放宽预算。')+'<label>变更依据<textarea id="reason" maxlength="300" placeholder="记录此次比较后的决定"></textarea></label>',b('close','取消')+b('policy:'+s,'确认模拟变更','Check','primary')),
 policy:s=>{const why=$('#reason').value.trim();if(!why)return toast('请填写变更依据');P.rule=s==='light'?'轻量规则':'详细指令';log('下一轮策略 · '+P.rule+' · '+why);closeLayer();render()}
})
