// SPDX-License-Identifier: MIT
import { api, errMsg, WriteOutcomeUnknownError } from './workbench.js';
import { el, SHAPE_MISSING, shapeNoticeRows } from './ui-primitives.js';
import type { AssetRecord, AssetContentResponse, AssistancePlanListView } from './contracts.js';

interface Project { project_id: string; root_path: string; display_name: string; source: string; data_origin: string }
interface Pack { flavor?: string; design_project_id: string; plan_id: string; plan_revision: number; plan_content_sha256: string; binding_sha256: string; binding: Record<string, unknown> }
interface RecipientReferenceCorrection { previous_reference:string; response_reference:string; reason:string; recorded_at:string }
interface RecipientAcknowledgment { binding_sha256:string; declaration_at:string; recorded_by:string; recipient_identity_verified:boolean; recipient_signature_verified:boolean; recipient:string; response_reference:string; recorded_at:string; evidence_status:string }
interface LocalFollowUp { decision:'SET'|'CLEAR'; recorded_at:string; due_local:string|null; due_utc:string|null }
interface LocalWithdrawal { reason:string; recorded_at:string; replacement_attempt_id:string; external_cancellation:false }
const blockerLabels={
  MISSING_MATERIAL:'缺材料',AWAITING_DECISION:'等决策',EXTERNAL_DEPENDENCY:'外部依赖',OTHER:'其他',
} as const;
type BlockerCategory=keyof typeof blockerLabels;
interface LocalBlocker { decision:'SET'|'CLEAR'; category:BlockerCategory|null; recorded_at:string; reason:string; binding_sha256:string; dependency_task_id?:string|null; dependency_clear_basis?:string|null }
interface Attempt { ordinary_blockers?:LocalBlocker[]; revision:number; idempotency_key?: string; attempt_id: string; execution_state: string; pack_ref: Pack | null; data_origin: string; base_fingerprint: string; pack_plan_id: string | null; handoff?: {channel?: string; actor?: string; declared_at?: string; target_version?: string; claimed_recipient?: string; binding_sha256?:string; recipient_acknowledgment?:RecipientAcknowledgment; recipient_reference_corrections?:RecipientReferenceCorrection[]; local_withdrawal?:LocalWithdrawal; local_follow_ups?:LocalFollowUp[]} }
interface WorkPackReadback {
  pack_id: string;
  status: string;
  version: number;
  readiness: { reasons: string[] };
  handoff_text: string;
}
interface DesignState {
  stage: string;
  user_mode?: string;
  revision: number;
  objects: Record<string, string>;
  history: { at: string; from_stage: string; to_stage: string; reason: string }[];
}
interface DesignMode { human_approval_points: string[]; disclosure: string; control: string; auto_quality_gate: boolean }
interface DesignStateReadback {
  state: DesignState | null;
  allowed_transitions: string[];
  modes: Record<string, DesignMode>;
}
const modeLabels: Readonly<Record<string, string>> = {
  guided: '引导', copilot: '协作', director: '主导', method: '方法', production: '生产',
};
const stageLabels: Readonly<Record<string, string>> = {
  draft: '草稿', research: '调研', direction: '方向', system: '系统', variant: '方案变体',
  critique: '评议', revision: '修订', approved: '已批准', render: '制作',
  preflight: '预检', packaged: '已打包', delivered: '已交付', archived: '已归档',
};
interface DesignCommand { command_id: string; capability: string; document: string }
interface ScoringPolicy {
  gate_id: string;
  minimum_total: number;
  minimum_dimensions: Record<string, number>;
  dimensions: { id: string; title: string; weight: number }[];
}
interface Review { verification_id: string; subject_fingerprint?:string; axis: string; outcome: string; current_validity?:string; detail: string; evidence_refs?: string[]; checks: { ordinary_byte_match?: boolean; declared_sha256?:string; observed_sha256?:string; ordinary_rework_requested?:boolean; ordinary_rework_snapshot?:{last_verification_id:string|null}; ordinary_disposition?:'STOP_WITHOUT_ACCEPTANCE'|'RESUME_FOLLOW_UP'; reviewed_through_verification_id?:string|null; ordinary_source_review?: 'SUPPORTS_CLAIM'|'INSUFFICIENT'|'CONTRADICTS_CLAIM'; declared_reviewer?: string; previous_source_review_id?:string|null; evidence_index?:number; revision_requested?: boolean; quality_scoring?: { score: number }; automatic_technical?: boolean } }
interface NativeOriginal { filename: string; byte_size: number; sha256: string }
interface BlenderReceipt { support_alignment?:{support_name:string;plane_z:number;items:Record<string,{bottom_before_z:number;bottom_after_z:number;moved_z:number}>}; assembly?:{object_name:string;donor_name:string;position:number[];preserved_object_count:number}; donor_native_sha256?:string; donor_asset_sha256?:string; title_asset_sha256?:string; title_donor_native_sha256?:string; frame_mm?:number[]; title_bounds_mm?:number[]; external_input_sha256?:string; before_title?:string; before_fill?:string; hole_anchor_mode?:"centered"|"fixed"; camera_focal_length?:{camera_name:string;before_mm:number;after_mm:number}; material_roughness?:{object_name:string;before_material:string;after_material:string;before:number;after:number}; duplicate?:{source_name:string;copy_name:string;offset:number[];geometry_independent:boolean;material_independent:boolean}; accent_id?:string; before_accent_fill?:string; accent_fill?:string; before_accent_stroke?:string|null; before_accent_stroke_width_mm?:number; accent_stroke?:string; accent_stroke_width_mm?:number; delta_mm?:number[]; size_mm?:number[]; before_size_mm?:number[]; before_accent_bounds_mm?:number[]; after_accent_bounds_mm?:number[]; material_colors?:Record<string,{before_material:string|null;after_material:string;color_hex:string;after_linear_rgba:number[];material_link?:string;shared_mesh_users?:number}>; render_visibility?:Record<string,{before:boolean;after:boolean;viewport_hidden:boolean}>; binding_sha256?: string; result_sha256?: string; source_result_id?: string; source_review_id?:string; source_sha256?:string; factor?: number; pivot_xy?: number[]; meshes?: Record<string, {vertices: number; before_bounds: number[][]; after_bounds: number[][]}>; host?: string; title?: string; fill?: string; dimensions_mm?: number[]; box?: {name: string; dimensions_mm: number[]; origin_mm?:number[]; through_hole?: {diameter_mm: number; center_xy_mm: number[]}}; before_box?: {dimensions_mm: number[]; through_hole?:{diameter_mm:number; center_xy_mm:number[]}}; version: string; axis?: string; operation?: string; before?: Record<string, number>; after?: Record<string, number>; created?: {name: string; dimensions: number[]; mesh_vertices: number; mesh_faces: number} }
interface OrdinaryEvidence {label:string; role:string; reason?:string; source_event?:string; sha256?:string}
const evidenceRoles:Readonly<Record<string,string>> = {
  historical_missing:'历史原件缺失', historical_unverified:'历史原件未核实',
  historical_declared:'声明为历史原件', current_rerun:'本次重新生成（不是历史原件）',
};
interface Delivery {
  result_id: string; attempt_id: string; artifact_refs?: string[]; content_sha256: string; raw: { summary: string; schema?:string; evidence?:OrdinaryEvidence[]; filename?: string; returnedAsset?: Pick<AssetRecord, 'id' | 'version_id' | 'sha256'>; returnedNative?: NativeOriginal; controlReceipt?: BlenderReceipt };
  verifications: Review[];
}
function latestOrdinaryReviewByRow(result: Delivery): Map<number, Review> {
  const current=new Map<number, Review>();
  for(const record of (result.verifications??[])){
    const index=record.checks?.evidence_index;
    if(record.checks?.ordinary_source_review && Number.isInteger(index) && index!==undefined
        && index>=0 && index<(result.raw.evidence?.length??0)) current.set(index,record);
  }
  return current;
}
const ordinaryReviewLabels:Readonly<Record<string,string>>={
  SUPPORTS_CLAIM:'支持该条来源声明', INSUFFICIENT:'材料不足', CONTRADICTS_CLAIM:'所见材料与来源声明矛盾',
};
type StartingHost = 'Blender' | 'FreeCAD';
type NativeHost = StartingHost | 'Inkscape';
type AwaitingNative = {host: NativeHost; phase:'sending'|'unknown'};
type NativeDelivery = Delivery & { task_id:string; binding?: { binding_sha256?: string } };
type NativeReadback = Attempt & {task_id: string; results?: NativeDelivery[]};
// Tab-lifetime guard only. Never store file bytes or infer that the host is still running.
const CAD_EXPORT_HINTS='awl:local-cad-export-hints:v1';
type CadExportHint={id:string;ready:boolean;restored?:boolean};
const pendingCadExports=new Map<string,CadExportHint>();
// Tab-scoped opaque hints only. Never persist authority, fields, outputs, or a READY assertion.
try{
  const raw=sessionStorage.getItem(CAD_EXPORT_HINTS);
  const rows:unknown=raw&&raw.length<8192?JSON.parse(raw):null;
  if(Array.isArray(rows))for(const row of rows.slice(0,8)){
    if(Array.isArray(row)&&typeof row[0]==='string'&&row[0].length<=640&&
       typeof row[1]==='string'&&/^[0-9a-f]{32}$/.test(row[1]))
      pendingCadExports.set(row[0],{id:row[1],ready:false,restored:true});
  }
}catch{/* Keep in-page navigation usable where tab storage is unavailable. */}
function saveCadExportHints(){
  try{sessionStorage.setItem(CAD_EXPORT_HINTS,JSON.stringify(
    Array.from(pendingCadExports,([scope,hint])=>[scope,hint.id])));
  }catch{/* Recovery is optional; never change export authority. */}
}
function forgetCadExportHint(scope:string){
  if(pendingCadExports.delete(scope))saveCadExportHints();
}
const awaitingNative = new Map<string, AwaitingNative>();
function startingHost(value: unknown): StartingHost | undefined {
  return value === 'Blender' || value === 'FreeCAD' ? value : undefined;
}
interface TaskRow { revision:number; task_id: string; project_id: string; title: string; kind: string; lifecycle: string; updated_at: string }
interface Task extends TaskRow {
  current_attempt_id: string | null; attempts: Attempt[]; results: Delivery[];
  acceptance: { delivery?: string; materials?: string; preferred_local_host?: StartingHost; professional_required?: boolean; quality_scoring_policy?: ScoringPolicy; design_commands?: DesignCommand[]; design_project_state?: DesignState };
}

const field = (name: string, input: HTMLElement) => el('label', { class: 'handoff-field' }, name, input);
const textBox = (placeholder: string, max = 2000) => el('textarea', { placeholder, maxlength: max, rows: 2 });
const needed = (value: string, message: string) => {
  if (!value.trim()) throw new Error(message);
  return value.trim();
};
const section = (label: string, ...nodes: HTMLElement[]) => el('section', { class: 'handoff-card' }, el('h3', {}, label), ...nodes);
const fold = (label: string, ...nodes: HTMLElement[]) => el('details', { class: 'handoff-card' }, el('summary', {}, label), ...nodes);
const option = (value: string, label: string) => el('option', { value }, label);
const pageLink = (project: string, task = '', create = false) =>
  '#/handoffs?' + new URLSearchParams({ project, ...(task ? { task } : {}),
    ...(create ? { create: '1' } : {}) }).toString();
const recordLink = (project: string, record: string) =>
  '#/handoffs?' + new URLSearchParams({ project, record }).toString();
const taskKinds: Readonly<Record<string, string>> = { work: '工作', repair: '维护', improvement: '改进' };
const isWorkRecord = (task: TaskRow) => Object.hasOwn(taskKinds, task.kind);
const originLabel = (project: Project) => project.data_origin === 'test' ? '测试项目'
  : project.data_origin === 'demo' ? '演示项目' : '本机项目';

const terminalLabels: Readonly<Record<string, string>> = {
  COMPLETED: '已完成', CANCELLED: '已取消', ARCHIVED: '已归档',
};
const lifecycleLabels: Readonly<Record<string, string>> = {
  ...terminalLabels, DRAFT: '草稿', READY: '待开始', ACTIVE: '进行中',
};
const taskIsClosed = (task: TaskRow) => Object.hasOwn(terminalLabels, task.lifecycle);

function handoffProgress(task: Task) {
  const attempt = task.attempts.find(row => row.attempt_id === task.current_attempt_id);
  const current = task.results.find(result => result.attempt_id === attempt?.attempt_id);
  const change = current?.verifications.filter(row => row.checks?.revision_requested).at(-1);
  const technical = current?.verifications.filter(row => row.axis === 'technical').at(-1);
  const finished = taskIsClosed(task);
  let nextStep = '查看当前尝试的记录。';
  if (finished) nextStep = '可查看历次交付。';
  else if (change) nextStep = '根据退回意见，生成下一轮任务包。';
  else if (current && technical?.outcome === 'FAIL') nextStep = '查看核验失败原因，再决定复核或退回修改。';
  else if (current && technical?.outcome !== 'PASS') nextStep = '运行当前返回版本的技术核验。';
  else if (current && task.acceptance.professional_required) nextStep = '登记评阅人的签字，或退回修改。';
  else if (!attempt || attempt.execution_state === 'PREPARED') nextStep = '生成任务包，准备人工交接。';
  else if (attempt.execution_state === 'WAITING_HANDOFF') nextStep = '下载任务包，交给执行者后确认交接。';
  else if (attempt.execution_state === 'HANDOFF_DECLARED') nextStep = '收到原件后，导入文件并填写交付说明。';
  return { attempt, current, change, technical, finished, nextStep };
}

function queueTask(project: Project, task: TaskRow): HTMLElement {
  const next = el('small', { 'aria-live': 'polite' });
  const updated = typeof task.updated_at === 'string' ? Date.parse(task.updated_at) : NaN;
  const showNext = el('button', { type: 'button', class: 'ghost-btn',
    'aria-label': `查看下一步 · ${task.title}`, onclick: async () => {
      showNext.disabled = true;
      next.textContent = '正在读取当前尝试…';
      try {
        const detail = await api<Task>(`/v1/tasks/${encodeURIComponent(task.task_id)}`);
        next.textContent = handoffProgress(detail).nextStep;
      } catch (error) {
        next.textContent = '下一步未读回。' + errMsg(error);
      } finally {
        showNext.disabled = false;
      }
    },
  }, '查看下一步');
  return el('li', { class: 'list-item' },
    el('div', {}, el('a', { href: pageLink(project.project_id, task.task_id) }, task.title),
      Number.isFinite(updated) ? el('small', {}, '任务更新 · ',
        el('time', { datetime: task.updated_at }, new Date(updated).toLocaleString('zh-CN'))) : '', next), showNext);
}

interface CompletionReadback { supported:boolean; historical_fact:boolean; problems:string[] }
const queueLabels = {
  all:'本页全部', takeover:'项目接手建议', authorize:'待授权', handoff:'待准备或交接',
  awaiting_ack:'接收回应未登记', awaiting_result:'已登记回应，待收结果', external:'其他交接待回执',
  review:'待核验', rework:'待复核或返工', overdue:'跟进已逾期', today_follow:'截至今天需跟进', local_blocked:'有本机阻塞', closed:'已结束', stopped:'已停止跟进（未验收）', unknown:'状态未确认',
} as const;
type QueueFilter = keyof typeof queueLabels;
type QueuePhase = Exclude<QueueFilter,'all'>;
type GovernanceQuery = {project:string; action:QueuePhase};
const isQueuePhase = (value:unknown):value is QueuePhase =>
  typeof value==='string' && value!=='all' && Object.hasOwn(queueLabels,value);
function governanceQuery(params:URLSearchParams):GovernanceQuery|null {
  const projects=params.getAll('governanceProject'), actions=params.getAll('governanceAction');
  return projects.length===1 && /^[a-f0-9]{32}$/.test(projects[0]!) && actions.length===1
    && isQueuePhase(actions[0]) ? {project:projects[0]!,action:actions[0]} : null;
}
const governanceParams = (query:GovernanceQuery) => new URLSearchParams({
  governanceProject:query.project,governanceAction:query.action,
});
const governanceLink = (query?:GovernanceQuery) =>
  '#/current-work'+(query?'?'+governanceParams(query).toString():'');
function linkedDependency(task:Task,attempt:Attempt,blocker:LocalBlocker,
  observe?:(fingerprint:string|null)=>void):HTMLElement[] {
  const dependency=blocker.dependency_task_id;
  if(blocker.decision!=='SET'||blocker.category!=='EXTERNAL_DEPENDENCY'||
      !dependency||! /^[a-f0-9]{32}$/.test(dependency)||dependency===task.task_id)return [];
  const details=el('div',{'aria-live':'polite'});
  const read=el('button',{type:'button',class:'ghost-btn',onclick:async()=>{
    read.disabled=true;details.textContent='正在读回该依赖任务…';
    observe?.(null);
    const get=(id:string,basis=false)=>api<Task & {dependency_basis_sha256?:string}>('/v1/tasks/'+encodeURIComponent(id)
      +(basis?'?view=ordinary-dependency-basis':''));
    const valid=(origin:Task)=>origin.task_id===task.task_id&&origin.project_id===task.project_id
      &&origin.lifecycle==='ACTIVE'&&origin.current_attempt_id===attempt.attempt_id
      &&origin.attempts.some(a=>a.attempt_id===attempt.attempt_id&&a.revision===attempt.revision
        &&a.ordinary_blockers?.at(-1)?.dependency_task_id===dependency);
    try{
      const [fresh,target]=await Promise.all([get(task.task_id),get(dependency,!!observe)]);
      if(!valid(fresh)||target.task_id!==dependency||target.project_id!==task.project_id||
          !isWorkRecord(target)||!Object.hasOwn(lifecycleLabels,target.lifecycle))throw new Error();
      let progress=lifecycleLabels[target.lifecycle]!;
      const targetAttempt=target.attempts?.find(a=>a.attempt_id===target.current_attempt_id);
      const targetBlocker=targetAttempt?.ordinary_blockers?.at(-1);
      if(target.lifecycle==='ACTIVE'){
        if(!targetAttempt&&target.current_attempt_id) throw new Error();
        if(targetBlocker?.decision==='SET'&&targetBlocker.binding_sha256===targetAttempt?.pack_ref?.binding_sha256)
          progress='依赖自身仍有本机阻塞';
        else if(targetAttempt?.execution_state==='RESULT_RECEIVED')progress='已登记依赖结果，尚未确认完成';
        else progress='仍在跟进，尚未确认完成';
      }
      if(target.lifecycle==='ARCHIVED')progress='已归档，不等于依赖已解决';
      if(target.lifecycle==='COMPLETED'){
        const support=await api<CompletionReadback>('/v1/tasks/'+dependency+'/completion');
        progress=support?.supported===true?'完成依据已确认':'历史完成 · 当前完成依据不足';
        if(!valid(await get(task.task_id)))throw new Error();
      }
      if(observe){
        if(!target.dependency_basis_sha256||! /^[a-f0-9]{64}$/.test(target.dependency_basis_sha256))throw new Error();
        observe(target.dependency_basis_sha256);
      }
      details.replaceChildren(el('a',{href:recordLink(task.project_id,target.task_id)},target.title),
        el('p',{},'依赖任务：'+progress+'。此处只读，不表示当前任务已经解阻塞。'));
    }catch{
      details.textContent='依赖或本轮记录已变化，或未确认属于本项目；请刷新后重新核对。';
    }finally{read.disabled=false;}
  }},'查看依赖任务当前状态');
  return [el('p',{},'已关联同项目依赖。依赖结束也不会自动解除本轮阻塞。'),read,details];
}
type TakeoverBasis = 'followup'|'today_follow'|'blocker'|'conflict'|'receipt';
function dueThroughToday(due:LocalFollowUp|undefined,now:number):number|undefined{
  const parts=/^([0-9]{4}-[0-9]{2}-[0-9]{2})T[0-9]{2}:[0-9]{2}([+-])([0-9]{2}):(00|15|30|45)$/.exec(due?.due_local??'');
  if(!parts||due?.decision!=='SET'||!due.due_utc||
      !/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}Z$/.test(due.due_utc))return undefined;
  const stamp=Date.parse(due.due_utc);
  const offset=(Number(parts[3])*60+Number(parts[4]))*(parts[2]==='-'?-1:1);
  if(!Number.isFinite(stamp)||Date.parse(due.due_local!)!==stamp||offset< -720||offset>840)return undefined;
  const today=new Date(now+offset*60000).toISOString().slice(0,10);
  return parts[1]!<=today?stamp:undefined;
}
function resolveTakeoverBasis(task:Task,kind:TakeoverBasis,seenAt:number):HTMLElement[]|null {
  const attempt=task.attempts.find(row=>row.attempt_id===task.current_attempt_id);
  if(task.lifecycle!=='ACTIVE'||!attempt||attempt.pack_ref?.flavor!=='ordinary_work_brief')return null;
  const binding=attempt.pack_ref.binding_sha256;
  if(!binding)return null;
  if(kind==='today_follow'){
    const hand=attempt.handoff,due=hand?.local_follow_ups?.at(-1);
    const deadline=dueThroughToday(due,seenAt);
    if(attempt.execution_state!=='HANDOFF_DECLARED'||hand?.binding_sha256!==binding||hand.local_withdrawal||
        !hand.declared_at||!hand.claimed_recipient||deadline===undefined)return null;
    const ack=hand.recipient_acknowledgment;
    if(ack&&(ack.evidence_status!=='USER_REPORTED'||ack.recorded_by!=='local-session'||!ack.recorded_at
        ||ack.recipient!==hand.claimed_recipient||ack.binding_sha256!==binding||ack.declaration_at!==hand.declared_at
        ||ack.recipient_identity_verified!==false||ack.recipient_signature_verified!==false))return null;
    return [el('h4',{},deadline<=seenAt?'本轮跟进已逾期':'本轮跟进今天到期'),
      el('p',{},'登记跟进时间：',el('time',{datetime:due!.due_utc!},due!.due_local!.replace('T',' '))),
      el('p',{},'声明交接对象：'+hand.claimed_recipient+'（未验证身份）'),
      ...(hand.actor?[el('small',{},'声明登记者：'+hand.actor)]:[]),
      el('p',{},ack?'已登记接收回应，目前等待结果回执；收到再登记。':
        '接收回应尚未登记，先人工核对是否已见回应；不要凭此推定对方已收到。')];
  }
  if(kind==='followup'){
    const declaration=attempt.handoff, due=declaration?.local_follow_ups?.at(-1);
    if(attempt.execution_state!=='HANDOFF_DECLARED'||declaration?.binding_sha256!==binding||
        declaration.local_withdrawal||due?.decision!=='SET'||!due.due_local||!due.due_utc||
        !/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}Z$/.test(due.due_utc)||
        !(Date.parse(due.due_utc)<=seenAt))return null;
    return [el('h4',{},'本轮跟进已逾期'),el('p',{},'登记的本机跟进时间：',
      el('time',{datetime:due.due_utc},due.due_local.replace('T',' '))),el('small',{},'登记时间：'+due.recorded_at)];
  }
  if(kind==='blocker'){
    const blocker=attempt.ordinary_blockers?.at(-1);
    if(!['WAITING_HANDOFF','HANDOFF_DECLARED','RESULT_RECEIVED'].includes(attempt.execution_state)
        ||blocker?.decision!=='SET'||blocker.binding_sha256!==binding||!blocker.category
        ||!Object.hasOwn(blockerLabels,blocker.category))return null;
    return [el('h4',{},blockerLabels[blocker.category]),el('p',{},blocker.reason),el('small',{},'登记时间：'+blocker.recorded_at),...linkedDependency(task,attempt,blocker)];
  }
  const result=task.results.filter(row=>row.attempt_id===attempt.attempt_id).at(-1);
  if(attempt.execution_state!=='RESULT_RECEIVED'||result?.raw.schema!=='awl/ordinary-receipt/v1')return null;
  const conflicts=[...latestOrdinaryReviewByRow(result)].filter(([,review])=>
    review.checks.ordinary_source_review==='CONTRADICTS_CLAIM');
  if(kind==='conflict'&&!conflicts.length||kind==='receipt'&&conflicts.length)return null;
  return [el('h4',{},kind==='conflict'?'本轮来源矛盾声明':'本轮回执 · 来源待核验'),
    el('p',{},result.raw.summary||'未提供结果说明。'),el('small',{},'回执 SHA-256：'+result.content_sha256),
    ...(conflicts.length?[el('ul',{},...conflicts.map(([index,review])=>el('li',{},
      el('strong',{},'证据 '+(index+1)+' · '+result.raw.evidence![index]!.label),
      el('p',{},review.detail),el('small',{},'复核记录：'+review.verification_id))))]:[])];
}
function takeoverToken(task:Task,kind:TakeoverBasis,seenAt:number):string|null {
  const attempt=task.attempts.find(row=>row.attempt_id===task.current_attempt_id);
  if(!attempt||!resolveTakeoverBasis(task,kind,seenAt))return null;
  return [task.task_id,attempt.attempt_id,task.revision,attempt.revision,kind].join('.');
}
function renderTakeoverBasis(task:Task,params:URLSearchParams,workControls?:HTMLElement|null):HTMLElement|null {
  const tokens=params.getAll('takeoverBasis');
  if(!tokens.length)return null;
  const governance=governanceQuery(params);
  const match=tokens.length===1&&/^[a-f0-9]{32}\.[a-f0-9]{32}\.[0-9]{1,16}\.[0-9]{1,16}\.(followup|today_follow|blocker|conflict|receipt)$/.exec(tokens[0]!);
  const kind=match?match[1] as TakeoverBasis:null;
  const now=Date.now();
  const evidence=governance?.project===task.project_id&&(governance.action==='takeover'||(governance.action==='local_blocked'&&kind==='blocker')||
      (governance.action==='today_follow'&&kind==='today_follow'))&&kind&&
    takeoverToken(task,kind,now)===tokens[0]?resolveTakeoverBasis(task,kind,now):null;
  const round=task.attempts.findIndex(row=>row.attempt_id===task.current_attempt_id)+1;
  return el('section',{class:'handoff-card','aria-label':'接手依据',tabindex:'-1'},
    el('h3',{},'接手依据'),
    ...(evidence?[el('small',{},'第 '+round+' 轮 · 当前记录'),...evidence,
      el('p',{},'仅供人工核对，不登记交接、不执行或判定验收。'),
      ...(kind==='today_follow'&&workControls?[el('button',{type:'button',class:'ghost-btn',onclick:()=>{
        const options=workControls.querySelector<HTMLDetailsElement>('details[data-today-followup]');
        if(options){options.open=true;options.querySelector<HTMLElement>('summary')?.focus();}
      }},'查看本轮跟进选项')]:[])]:
      [el('p',{},'原队列依据已变化，或链接不属于本任务当前轮。未定位旧依据；请返回项目治理重新查找。')]));
}

function ordinaryStoppedBasis(task:Task){
  if(task.kind!=='work'||task.lifecycle!=='ARCHIVED')return null;
  const attempt=task.attempts.find(row=>row.attempt_id===task.current_attempt_id);
  const result=task.results.at(-1);
  if(attempt?.execution_state!=='RESULT_RECEIVED'||attempt.pack_ref?.flavor!=='ordinary_work_brief'
      ||result?.attempt_id!==attempt.attempt_id||result.raw.schema!=='awl/ordinary-receipt/v1'
      ||!Array.isArray(result.raw.evidence)||!Array.isArray(result.verifications))return null;
  const decision=result.verifications.filter(row=>row.checks?.ordinary_disposition).at(-1);
  if(decision?.checks.ordinary_disposition!=='STOP_WITHOUT_ACCEPTANCE')return null;
  const reviews=latestOrdinaryReviewByRow(result);
  const missing=result.raw.evidence.filter(row=>row.role==='historical_missing'||row.role==='historical_unverified').length;
  const conflicts=[...reviews.values()].filter(row=>row.checks.ordinary_source_review==='CONTRADICTS_CLAIM').length;
  const unread=result.raw.evidence.length-reviews.size;
  const token=[task.task_id,attempt.attempt_id,task.revision,attempt.revision,result.result_id,
    decision.verification_id,result.verifications.at(-1)?.verification_id].join('.');
  return {attempt,result,decision,missing,conflicts,unread,token};
}
function selectedStoppedBasis(task:Task,params:URLSearchParams){
  const values=params.getAll('restoreFromStop');
  const scope=governanceQuery(params);
  if(values.length!==1||scope?.project!==task.project_id||scope.action!=='stopped'
      ||params.has('takeoverBasis')||params.has('governanceEvidence')
      ||! /^[a-f0-9]{32}\.[a-f0-9]{32}\.[0-9]{1,16}\.[0-9]{1,16}\.[a-f0-9]{32}\.[a-f0-9]{32}\.[a-f0-9]{32}$/.test(values[0]!))return null;
  const basis=ordinaryStoppedBasis(task);
  return basis?.token===values[0]?basis:null;
}

function ordinaryEvidenceReadback(task:Task){
  const attempt=task.attempts.find(row=>row.attempt_id===task.current_attempt_id);
  if(task.lifecycle!=='ACTIVE'||attempt?.execution_state!=='RESULT_RECEIVED'
      ||attempt.pack_ref?.flavor!=='ordinary_work_brief')return null;
  const result=task.results.filter(row=>row.attempt_id===attempt.attempt_id).at(-1);
  if(result?.raw.schema!=='awl/ordinary-receipt/v1'||!Array.isArray(result.raw.evidence)
      ||!Array.isArray(result.verifications)||result.raw.evidence.length>32)return null;
  const reviews=latestOrdinaryReviewByRow(result);
  const lastByte=new Map<number,Review>();
  for(const record of result.verifications){
    const index=record.checks?.evidence_index;
    if(typeof record.checks?.ordinary_byte_match==='boolean'&&Number.isInteger(index))lastByte.set(index!,record);
  }
  const marker=[task.task_id,attempt.attempt_id,task.revision,attempt.revision,result.result_id,
    result.verifications.at(-1)?.verification_id??'none'].join('.');
  return result.raw.evidence.map((row,index)=>({row,index,review:reviews.get(index),byte:lastByte.get(index),
    token:marker+'.'+index, receipt:result.content_sha256, resultId:result.result_id}));
}
const evidenceStatus=(entry:NonNullable<ReturnType<typeof ordinaryEvidenceReadback>>[number])=>
  entry.review?.checks?.ordinary_source_review?
    '人工声明：'+ordinaryReviewLabels[entry.review.checks.ordinary_source_review]:'还没有人工来源复核';
const byteStatus=(entry:NonNullable<ReturnType<typeof ordinaryEvidenceReadback>>[number])=>
  entry.byte?'字节核对'+(entry.byte.checks.ordinary_byte_match?'一致':'不一致'):'未核对文件字节';

type OrdinaryEvidenceEntry=NonNullable<ReturnType<typeof ordinaryEvidenceReadback>>[number];
function exactSampleMismatch(entry:OrdinaryEvidenceEntry):boolean{
  const checked=entry.byte;
  const observed=checked?.checks.observed_sha256;
  return checked?.checks.ordinary_byte_match===false&&checked.subject_fingerprint===entry.receipt&&
    checked.checks.declared_sha256===entry.row.sha256&&/^[0-9a-f]{64}$/.test(entry.row.sha256??'')&&
    typeof observed==='string'&&/^[0-9a-f]{64}$/.test(observed)&&observed!==entry.row.sha256;
}
function selectedGovernanceEvidence(task:Task,params:URLSearchParams){
  const tokens=params.getAll('governanceEvidence');
  const query=governanceQuery(params);
  const valid=tokens.length===1 && !params.has('takeoverBasis') && !params.has('restoreFromStop') &&
    /^[a-f0-9]{32}\.[a-f0-9]{32}\.[0-9]{1,16}\.[0-9]{1,16}\.[a-f0-9]{32}\.(?:[a-f0-9]{32}|none)\.(?:[0-9]|[12][0-9]|3[01])$/.test(tokens[0]!);
  if(!valid||query?.project!==task.project_id||!['review','takeover'].includes(query.action))return undefined;
  const entry=ordinaryEvidenceReadback(task)?.find(row=>row.token===tokens[0]);
  return entry&&(query.action==='review'||exactSampleMismatch(entry))?entry:undefined;
}
function renderGovernanceEvidence(params:URLSearchParams,entry:ReturnType<typeof selectedGovernanceEvidence>,returnToTask:string):HTMLElement|null{
  if(!params.has('governanceEvidence'))return null;
  return el('section',{class:'handoff-card','aria-label':'本轮证据定位',tabindex:'-1'},
    el('h3',{},'本轮证据定位'),
    ...(entry?[el('h4',{},'证据 '+(entry.index+1)+' · '+entry.row.label),
      el('p',{},evidenceRoles[entry.row.role]??'来源类型未读回'),el('p',{},byteStatus(entry)),el('p',{},evidenceStatus(entry)),
      ...(entry.row.reason?[el('p',{},entry.row.reason)]:[]),
      ...(entry.row.source_event?[el('p',{},'声明出处：'+entry.row.source_event)]:[]),
      ...(entry.review?[el('p',{},entry.review.detail)]:[]),
      el('small',{},'回执 SHA-256：'+entry.receipt),
      el('p',{},'仅供核对：文件字节、来源声明和工程验收是不同事项。'),
      ...(!entry.row.sha256?[el('p',{},'本条证据未登记文件摘要，不提供字节核对。')]:[])]:
      [el('p',{},'原待核验证据已变化或不属于本任务当前轮。请返回项目治理重新查找；未定位旧证据。')]),
    el('a',{href:returnToTask},'打开任务的当前记录'));
}

function nativeReviewSignal(task:Task) {
  if(task.kind!=='design'||task.lifecycle!=='ACTIVE')return null;
  const attempt=task.attempts.find(row=>row.attempt_id===task.current_attempt_id);
  if(attempt?.execution_state!=='RESULT_RECEIVED'||attempt.pack_ref?.flavor!=='design_task_pack')return null;
  const result=task.results.filter(row=>row.attempt_id===attempt.attempt_id).at(-1);
  const native=result?.raw.returnedNative, receipt=result?.raw.controlReceipt;
  const host=receipt?.host;
  if(!result||!native||!result.raw.returnedAsset||!Array.isArray(result.verifications)
      ||!receipt||receipt.result_sha256!==native.sha256||!/^sha256:[a-f0-9]{64}$/.test(native.sha256)
      ||!['Blender','FreeCAD','Inkscape'].includes(host??''))return null;
  if(result.verifications.some(v=>v.checks?.revision_requested))return null;
  const technical=result.verifications.filter(v=>v.axis==='technical').at(-1);
  const professional=result.verifications.filter(v=>v.axis==='professional').at(-1);
  let label:string, next:string;
  if(technical?.outcome==='FAIL'){
    label='上次技术核验失败';next='查看原因和这一版原件，再决定复核或退回。';
  }else if(technical?.outcome==='BLOCKED'||(technical?.outcome==='PASS'&&technical.current_validity!=='CURRENT')){
    label='当前技术依据未确认';next='核对这一版绑定与报告，再决定是否重新核验。';
  }else if(technical?.outcome!=='PASS'){
    label='本轮原件待技术核验';next='打开这一版原件，人工选择是否运行技术核验。';
  }else if(task.acceptance.professional_required&&professional?.outcome!=='PASS'){
    label='本轮原件待人工审阅';next='技术核验已登记通过；先查看原件，再由实际评阅人决定是否退回或办理验收。';
  }else return null;
  const token=[task.task_id,attempt.attempt_id,task.revision,attempt.revision,result.result_id,
    result.verifications.at(-1)?.verification_id??'none'].join('.');
  return {attempt,result,native,host,label,next,technical,token,version:task.results.indexOf(result)+1};
}
type NativeReviewSignal=NonNullable<ReturnType<typeof nativeReviewSignal>>;
function nativeReviewQueue(projects:Project[]):HTMLElement {
  const registered=projects.filter(row=>row.source==='design');
  const select=el('select',{},option('','选择设计项目'),...registered.map(row=>option(row.project_id,row.display_name)));
  const status=el('p',{role:'status'}),readout=el('div');
  let tasks:TaskRow[]|null=null, checked=0, unread=0, busy=false;
  let records:{title:string; id:string; signal:NativeReviewSignal}[]=[];
  const run=el('button',{type:'button',class:'ghost-btn',onclick:()=>void read(false)},'查看项目原件待审');
  const more=el('button',{type:'button',class:'ghost-btn',onclick:()=>void read(true)},'继续查该项目原件');
  const pageHash=new URLSearchParams(window.location.hash.split('?')[1]);
  const restored=pageHash.getAll('nativeReviewProject');
  if(restored.length===1&&registered.some(row=>row.project_id===restored[0]))select.value=restored[0]!;
  function update(){
    select.disabled=busy;run.disabled=busy||!select.value;
    more.hidden=!tasks||checked>=tasks.length;more.disabled=busy;
  }
  function clear(){tasks=null;records=[];checked=unread=0;readout.replaceChildren();status.textContent='';update();}
  select.onchange=clear;update();
  async function read(resume:boolean){
    const pid=select.value;
    if(busy||!registered.some(row=>row.project_id===pid))return;
    if(!resume)clear();
    busy=true;update();
    status.textContent='正在读回本项目本轮原件…';
    try{
      if(tasks===null){
        const scoped=await api<{tasks:TaskRow[]}>('/v1/tasks?project_id='+encodeURIComponent(pid));
        if(!Array.isArray(scoped?.tasks)||scoped.tasks.some(row=>row.project_id!==pid||!/^[a-f0-9]{32}$/.test(row.task_id))
            || new Set(scoped.tasks.map(row=>row.task_id)).size!==scoped.tasks.length)throw new Error();
        tasks=scoped.tasks.filter(row=>row.kind==='design'&&!taskIsClosed(row));
      }
      const stop=Math.min(checked+32,tasks.length);
      while(checked<stop){
        const part=tasks.slice(checked,Math.min(checked+8,stop));
        const results=await Promise.all(part.map(async row=>{
          try{
            const task=await api<Task>('/v1/tasks/'+encodeURIComponent(row.task_id));
            if(task.task_id!==row.task_id||task.project_id!==pid||task.kind!=='design'
                ||!Object.hasOwn(lifecycleLabels,task.lifecycle)||!Array.isArray(task.results)||!Array.isArray(task.attempts)
                || (task.current_attempt_id&&!task.attempts.some(a=>a.attempt_id===task.current_attempt_id)))throw new Error();
            return {row,signal:nativeReviewSignal(task)};
          }catch{return null;}
        }));
        for(const record of results){
          if(!record)unread++;
          else if(record.signal)records.push({title:record.row.title,id:record.row.task_id,signal:record.signal});
        }
        checked+=part.length;
      }
      status.textContent='已检查 '+checked+' / '+tasks.length+' 个未结束的设计任务；未检查 '+(tasks.length-checked)
        +' 个，未确认 '+unread+' 个。当前已找到 '+records.length+' 份待处理原件。';
      readout.replaceChildren(...(records.length?[el('ul',{class:'list','aria-label':'当前设计原件待办'},
        ...records.slice(0,64).map(({title,id,signal})=>el('li',{class:'list-item'},el('div',{},el('strong',{},title),
          el('small',{},signal.host+' · 原件版本 v'+signal.version+' · '+signal.label),el('small',{},signal.next)),
          el('a',{href:pageLink(pid,id)+'&nativeReview='+encodeURIComponent(signal.token),
            'aria-label':'定位本轮设计原件 · '+title},'定位本轮原件')))),
        ...(records.length>64?[el('p',{},'只展示前 64 份；其他记录仍可在项目任务中逐一查看。')]:[])]:
        [el('p',{},'在已检查的记录中，没有确认需要处理的原件。')]));
    }catch{
      clear();status.textContent='项目任务未完整读回，不能报告没有待处理原件。';
    }finally{busy=false;update();}
  }
  return el('section',{class:'panel','aria-label':'项目设计原件待审'},el('h3',{},'项目设计原件待审'),
    el('p',{},'查看当前已收回的 Blender、FreeCAD 和 Inkscape 原件。还没有产物或已退回的历史版不作为待审；每次最多检查 32 条，不运行软件、不验收。'),
    field('原件待审项目',select),run,more,status,readout);
}

export async function renderGovernanceLedger():Promise<HTMLElement> {
  const entryHash=window.location.hash;
  const restored=entryHash.split('?')[0]==='#/current-work'
    ? governanceQuery(new URLSearchParams(entryHash.split('?')[1])) : null;
  const body = el('div', {'aria-busy':'true'});
  const view = el('section', {class:'panel','aria-label':'工作流治理'}, el('h3',{},'工作流治理'),
    el('p',{},'普通工作、维护和改进的治理待办。由你决定怎么处理；这里不会执行任务或发送交接。'),body);
  try {
    const [registry,ledger]=await Promise.all([
      api<{unified:Project[]}>('/v1/projects'), api<{tasks:TaskRow[]}>('/v1/tasks'),
    ]);
    if (!Array.isArray(registry?.unified) || !Array.isArray(ledger?.tasks))
      throw new Error('TASK_GOVERNANCE_READBACK_INCOMPLETE');
    const projects=new Map(registry.unified.map(row=>[row.project_id,row]));
    view.append(nativeReviewQueue(registry.unified));
    const choices=ledger.tasks.filter(isWorkRecord).sort((a,b)=>
      Number(taskIsClosed(a))-Number(taskIsClosed(b))
      || (b.updated_at??'').localeCompare(a.updated_at??'') || a.task_id.localeCompare(b.task_id));
    async function readRow(brief:TaskRow, seenAt=Date.now()) {
      const project=projects.get(brief.project_id);
      let phase:QueuePhase='unknown', stage='状态未读回', next='打开记录复查。', round='', actor='', found=0;
      let follow:LocalFollowUp|undefined, overdueAt:number|undefined, todayAt:number|undefined, blocker:LocalBlocker|undefined, sourceConflict=false;
      const basis:Partial<Record<TakeoverBasis,string>>={};
      let ordinaryEvidence:ReturnType<typeof ordinaryEvidenceReadback>=null;
      let stopped:ReturnType<typeof ordinaryStoppedBasis>=null;
      let byteMismatch:OrdinaryEvidenceEntry|undefined;
      function mark(key:QueuePhase, name:string, instruction:string) { phase=key; stage=name; next=instruction; }
      try {
        const task=await api<Task>('/v1/tasks/'+encodeURIComponent(brief.task_id));
        if (task?.task_id!==brief.task_id || task.project_id!==brief.project_id || task.kind!==brief.kind
            || !Object.hasOwn(lifecycleLabels,task.lifecycle)
            || !Array.isArray(task.attempts) || !Array.isArray(task.results)) throw new Error();
        const index=task.attempts.findIndex(row=>row.attempt_id===task.current_attempt_id);
        const attempt=task.attempts[index];
        const results=attempt ? task.results.filter(result=>result.attempt_id===attempt.attempt_id):[];
        if (attempt) {
          round='第 '+(index+1)+' 轮';
          const hand=attempt.handoff;
          if (hand?.actor) actor='声明登记者：'+hand.actor+(hand.channel ? ' · '+hand.channel : '');
          found=results.length;
          const latest=attempt.ordinary_blockers?.at(-1);
          if(task.lifecycle==='ACTIVE' && ['WAITING_HANDOFF','HANDOFF_DECLARED','RESULT_RECEIVED'].includes(attempt.execution_state)
              && attempt.pack_ref?.flavor==='ordinary_work_brief' && latest?.decision==='SET' &&
              latest.binding_sha256===attempt.pack_ref.binding_sha256 && latest.category && Object.hasOwn(blockerLabels,latest.category)){
            blocker=latest;
          }
        }
        if (task.lifecycle==='COMPLETED') {
          mark('unknown','历史完成 · 当前依据未读回','打开记录，核对完成依据。');
          const completion=await api<CompletionReadback>('/v1/tasks/'+encodeURIComponent(task.task_id)+'/completion');
          if (completion?.supported===true) mark('closed','完成依据已确认','可查看历次交付和核验。');
          else if(completion?.supported===false) mark('closed','历史完成 · 当前依据不足','查看依据不足的原因；不要把历史标记当作当前通过。');
        } else if(taskIsClosed(task)) {
          stopped=ordinaryStoppedBasis(task);
          if(stopped)
            mark('closed','已停止跟进 · 未验收','查看原停止原因与仍缺证据，由你决定是否恢复跟进。');
          else mark('closed',terminalLabels[task.lifecycle]!,'可查看历史记录。');
        } else if(!attempt) {
          if (task.current_attempt_id) mark('unknown','当前轮次未读回','打开记录复查。');
          else mark('handoff','尚未开始交接','打开记录，准备交接单或维护任务包。');
        } else if(attempt.execution_state==='PREPARED') {
          if(attempt.idempotency_key?.startsWith('ordinary-redeclare:'))
            mark('handoff','旧声明已在本机撤回 · 待准备新交接单','没有通知接收方；先生成本轮新交接单。');
          else mark('handoff','待生成任务包','准备本轮交接单或任务包。');
        } else if(attempt.execution_state==='WAITING_HANDOFF') {
          if (attempt.pack_ref?.flavor==='ordinary_work_brief') mark('handoff','交接单已准备 · 待人工交接','复制或下载交接单，实际交出后再登记。');
          else if(attempt.pack_plan_id) {
            mark('unknown','等待交接 · 授权状态未读回','打开记录核对任务包。');
            const pack=await api<WorkPackReadback>('/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'?view=manual-pack');
            if (pack?.status==='WAITING_APPROVAL') mark('authorize','待授权','在记录里登记已有授权编号。');
            else if (pack?.status==='BLOCKED') mark('rework','任务包受阻','打开记录查看任务包受阻原因。');
            else if (pack?.status==='APPROVED') mark('handoff','已授权 · 待人工交接','实际交出任务包后，再登记交接和目标版本。');
          }
        } else if(attempt.execution_state==='HANDOFF_DECLARED') {
          if(attempt.pack_ref?.flavor==='ordinary_work_brief'){
            const declaration=attempt.handoff;
            const ack=declaration?.recipient_acknowledgment;
            const binding=attempt.pack_ref.binding_sha256;
            if(!binding || declaration?.binding_sha256!==binding || !declaration.claimed_recipient
                || !declaration.declared_at){
              mark('unknown','当前交接声明未读回或无法绑定','打开记录复查，不推定对方已接收。');
            }else if(ack===undefined){
              mark('awaiting_ack','已声明交接 · 接收回应未登记',
                '如实际看到对方回应，可登记出处。若已收到本轮结果，也可直接导入。');
            }else if(ack?.evidence_status==='USER_REPORTED' && ack.recorded_by==='local-session'
                && ack.recipient===declaration.claimed_recipient && ack.binding_sha256===binding
                && ack.declaration_at===declaration.declared_at && !!ack.recorded_at
                && ack.recipient_identity_verified===false && ack.recipient_signature_verified===false){
              mark('awaiting_result','已登记对方回应（未认证） · 等结果回执',
                '打开记录查看本轮的回应出处。回应不代表执行或验收；收到本轮结果后再导入。');
            }else{
              mark('unknown','对方回应记录无法绑定本轮','打开记录复查；不计为已登记回应。');
            }
            const candidate=declaration?.local_follow_ups?.at(-1);
            if(task.lifecycle==='ACTIVE' && candidate?.decision==='SET' && candidate.due_utc &&
                candidate.due_local && /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}Z$/.test(candidate.due_utc) &&
                declaration?.binding_sha256===binding && !declaration?.local_withdrawal){
              const stamp=Date.parse(candidate.due_utc);
              if(Number.isFinite(stamp)){
                follow=candidate;
                if(stamp<=seenAt) overdueAt=stamp;
                todayAt=dueThroughToday(candidate,seenAt);
              }
            }
          }else mark('external','已声明交接 · 等回执','此类交接不区分接收回应；收到对应本轮结果后再导入。');
        } else if(attempt.execution_state==='RESULT_RECEIVED') {
          const result=results.at(-1);
          if (result?.raw?.schema==='awl/ordinary-receipt/v1') {
            ordinaryEvidence=ordinaryEvidenceReadback(task);
            const pinned=result.raw as Delivery['raw'] & {attempt_id?:string;binding_sha256?:string};
            if(pinned.attempt_id===attempt.attempt_id&&pinned.binding_sha256&&
                pinned.binding_sha256===attempt.pack_ref?.binding_sha256)
              byteMismatch=ordinaryEvidence?.find(exactSampleMismatch);
            const reviews=latestOrdinaryReviewByRow(result);
            const conflict=[...reviews.values()].some(row=>row.checks.ordinary_source_review==='CONTRADICTS_CLAIM');
            sourceConflict=conflict;
            const priorConflict=result.verifications?.some(row=>row.checks?.ordinary_source_review==='CONTRADICTS_CLAIM');
            mark('review',conflict?'有来源矛盾待核对 · 未验收':priorConflict?
              '有较早来源矛盾记录 · 来源未独立核验':reviews.size?
              '有人工来源复核记录 · 来源未独立核验':'已登记结果 · 来源未核验',
              byteMismatch?'先核对所选样本和本轮声明；字节不一致不是来源矛盾或验收。':
                '查看各条证据和复核说明；不等于签收或任务完成。');
          } else if (result && Array.isArray(result.verifications)) {
            const review=result.verifications.filter(row=>row.axis==='technical').at(-1);
            if (review?.outcome==='FAIL') mark('rework','核验未通过','查看失败证据，复核本轮或发起下一轮返工。');
            else if (review?.outcome==='BLOCKED') mark('review','技术核验受阻','打开记录，查看核验受阻原因。');
            else if (review?.outcome==='PASS') mark('review','技术核验通过 · 完成待确认','查看当前完成依据，不自动登记通过。');
            else mark('review','待技术核验','在记录中核验本轮结果。');
          } else mark('unknown','结果记录未读回','打开记录重新核对。');
        }
      for(const kind of ['followup','today_follow','blocker','conflict','receipt'] as const){
          const token=takeoverToken(task,kind,seenAt);
          if(token)basis[kind]=token;
        }
      } catch { /* Preserve partial readback without treating it as approval or an empty ledger. */ }
      const detailHref=project && recordLink(project.project_id,brief.task_id);
      const link=detailHref ? el('a',{href:detailHref},brief.title) : el('strong',{},brief.title);
      return {phase:phase as QueuePhase,projectId:brief.project_id,taskId:brief.task_id,overdueAt,todayAt:basis.today_follow?todayAt:undefined,
        updatedAt:brief.updated_at,blocked:!!blocker,blockerCategory:blocker?.category,sourceConflict,basis,ordinaryEvidence,stopped,byteMismatch,
        node:el('li',{class:'list-item'},el('div',{},link,
        el('small',{},[project?.display_name??'项目未读回',round,stage].filter(Boolean).join(' · ')),
        ...(byteMismatch?[el('small',{},'所选文件字节不一致 · 未验收')]:[]),
        ...(actor ? [el('small',{},actor)] : []),
        ...(blocker?.category ? [el('small',{},'本机阻塞 · '+blockerLabels[blocker.category]+' · 打开任务查看原因')] : []),
        ...(follow?.due_local ? [el('small',{},overdueAt!==undefined?'跟进已逾期 · ':'本机跟进时间 · ',
          el('time',{datetime:follow.due_utc!},follow.due_local.replace('T',' ')))] : []),
        ...(found ? [el('small',{},'本轮已登记 '+found+' 份结果，打开记录查看证据。')] : []),
        el('small',{},'下一步：'+next)))};
    }
    const size=8;
    const total=Math.ceil(choices.length/size);
    let page=0;
    let rows:Awaited<ReturnType<typeof readRow>>[]=[];
    type QueueReadback = Awaited<ReturnType<typeof readRow>>;
    function takeover(row:QueueReadback):{rank:number; reason:string; basis?:TakeoverBasis}|null{
      if(row.phase==='unknown'||row.phase==='closed')return null;
      if(row.overdueAt!==undefined)return {rank:1,basis:'followup',reason:'本机跟进已逾期，先核对该轮实际进展'};
      if(row.blockerCategory==='AWAITING_DECISION')return {rank:2,basis:'blocker',reason:'本轮明确等人工决策，打开任务查看需要决定什么'};
      if(row.sourceConflict)return {rank:3,basis:'conflict',reason:'本轮有来源异议，先核对回执和证据'};
      if(row.byteMismatch)return {rank:3,reason:'本轮所选文件字节不一致，先核对所选样本与本轮声明'};
      if(row.phase==='rework')return {rank:3,reason:'核验或任务包有问题，先确认卡点和是否需要返工'};
      if(row.phase==='review')return {rank:4,basis:'receipt',reason:'本轮结果已收，待核验证据'};
      if(row.blocked)return {rank:5,basis:'blocker',reason:'本轮有人工阻塞，先核对卡点和解除条件'};
      if(row.phase==='authorize')return {rank:6,reason:'尚待授权，只能查看和核对已有授权'};
      if(row.phase==='handoff')return {rank:7,reason:'待准备或人工交接，先确认有无可用的本轮交接单'};
      if(row.phase==='awaiting_ack')return {rank:8,reason:'已声明交接，接收回应未登记'};
      if(row.phase==='awaiting_result'||row.phase==='external')return {rank:9,reason:'等本轮结果回执'};
      return null;
    }
    function compareTakeover(a:QueueReadback,b:QueueReadback){
      const rankA=takeover(a)?.rank??99,rankB=takeover(b)?.rank??99;
      return rankA-rankB||(rankA===1?(a.overdueAt??0)-(b.overdueAt??0):0)
        ||(b.updatedAt??'').localeCompare(a.updatedAt??'')||a.taskId.localeCompare(b.taskId);
    }
    const qualifies=(row:QueueReadback,key:QueueFilter)=>
      key==='all'||(key==='stopped'?row.stopped!==null:key==='overdue'?row.overdueAt!==undefined:key==='today_follow'?row.todayAt!==undefined:key==='local_blocked'?row.blocked:
        key==='takeover'?takeover(row)!==null:row.phase===key);
    const byUrgency=(a:Awaited<ReturnType<typeof readRow>>,b:Awaited<ReturnType<typeof readRow>>)=>
      (a.overdueAt??Number.MAX_SAFE_INTEGER)-(b.overdueAt??Number.MAX_SAFE_INTEGER);
    const byToday=(a:QueueReadback,b:QueueReadback)=>
      (a.todayAt??Number.MAX_SAFE_INTEGER)-(b.todayAt??Number.MAX_SAFE_INTEGER)||a.taskId.localeCompare(b.taskId);
    const status=el('p',{'role':'status'});
    const shown=el('div');
    const select=el('select',{onchange:show});
    const back=el('button',{type:'button',class:'ghost-btn',onclick:()=>loadPage(page-1)},'上一页');
    const forward=el('button',{type:'button',class:'ghost-btn',onclick:()=>loadPage(page+1)},'下一页');
    function show(){
      const key=select.value as QueueFilter;
      const visible=rows.filter(row=>qualifies(row,key)).sort(key==='today_follow'?byToday:byUrgency);
      status.textContent='第 '+(page+1)+' / '+total+' 页 · 共 '+choices.length+' 条任务 · 本页显示 '+visible.length+' / '+rows.length+' 条';
      shown.replaceChildren(visible.length ? el('ul',{class:'list','aria-label':'治理待办记录'},...visible.map(row=>row.node))
        :el('p',{},'本页没有符合筛选的记录。其他页未计入此筛选。'));
    }
    async function loadPage(target:number){
      if(target<0||target>=total) return;
      page=target;
      body.setAttribute('aria-busy','true');
      back.disabled=forward.disabled=select.disabled=true;
      shown.replaceChildren();
      status.textContent='正在读取第 '+(target+1)+' 页…';
      rows=await Promise.all(choices.slice(target*size,(target+1)*size).map(row=>readRow(row)));
      const selected=select.value||'all';
      select.replaceChildren(...Object.entries(queueLabels).filter(([key])=>key!=='takeover').map(([key,name])=>
        option(key,name+'（'+(key==='all'?rows.length:rows.filter(row=>qualifies(row,key as QueueFilter)).length)+'）')));
      select.value=selected;
      show();
      back.disabled=page===0;
      forward.disabled=page+1>=total;
      select.disabled=false;
      body.setAttribute('aria-busy','false');
    }
    if(choices.length)body.append(el('p',{},'这里的筛选和计数仅针对当前页；已读回的逾期跟进优先。'),
      field('本页按下一步筛选',select),back,forward,status,shown);
    else body.append(el('p',{},'当前没有工作、维护或改进任务记录。仍可核对所选项目的范围。'));
    // A project search classifies current task facts before paginating the matches. Each
    // deliberate step inspects at most 32 tasks and has no parallel fan-out above 8.
    const projectPick=el('select',{},option('','请选择项目'),
      ...registry.unified.map(project=>option(project.project_id,project.display_name)));
    const actionPick=el('select',{},...Object.entries(queueLabels).filter(([key])=>key!=='all')
      .map(([key,label])=>option(key,label)));
    const retained=restored && projects.has(restored.project)?restored:null;
    projectPick.value=retained?.project??'';
    actionPick.value=retained?.action??'rework';
    const searchStatus=el('p',{'role':'status'});
    const overview=el('section',{'aria-label':'项目队列概览'},el('h4',{},'项目队列概览'));
    const overviewData=el('div');
    overview.append(el('p',{},'主阶段互斥；逾期和人工阻塞可以与阶段及彼此重叠。每次读回最多 32 条，未读取不计零。不会发送或执行任务。'),overviewData);
    const searchRows=el('div');
    const search=el('fieldset',{},el('legend',{},'按项目查治理待办'),
      el('p',{},'跨页面查所选项目。概览与各事项共用本次逐条读回，不是实时快照。'),
      field('查询项目',projectPick),field('查询事项',actionPick));
    type Readback = Awaited<ReturnType<typeof readRow>>;
    let candidates:TaskRow[]|null=null, scanned:Readback[]=[], resultPage=0,busy=false, seenAt=0, evidenceExpanded=false;
    const searchButton=el('button',{type:'button',class:'ghost-btn',onclick:()=>scan(false)},'查找项目待办');
    const continueButton=el('button',{type:'button',class:'ghost-btn',onclick:()=>scan(true)},'继续查未检查任务');
    const priorMatch=el('button',{type:'button',class:'ghost-btn',onclick:()=>{resultPage--;paintSearch();}},'上一页匹配');
    const nextMatch=el('button',{type:'button',class:'ghost-btn',onclick:()=>{resultPage++;paintSearch();}},'下一页匹配');
    function filtered(){
      const choice=actionPick.value as QueueFilter;
      const items=scanned.filter(row=>qualifies(row,choice));
      return choice==='overdue'?items.sort(byUrgency):choice==='today_follow'?items.sort(byToday):choice==='takeover'?items.sort(compareTakeover):items;
    }
    function showSearch(count=0){
      searchButton.disabled=busy||!projectPick.value;
      continueButton.hidden=candidates===null||scanned.length===candidates.length;
      continueButton.disabled=busy;
      projectPick.disabled=actionPick.disabled=busy;
      priorMatch.hidden=nextMatch.hidden=count<=size;
      priorMatch.disabled=busy||resultPage<=0;
      nextMatch.disabled=busy||(resultPage+1)*size>=count;
    }
    function overviewCell(key:QueuePhase,suffix:string){
      const value=scanned.filter(row=>qualifies(row,key)).length;
      return el('li',{},el('button',{type:'button',class:'ghost-btn','aria-label':'查看项目 · '+queueLabels[key],
        ...(busy?{disabled:''}:{}),onclick:()=>{if(!busy){actionPick.value=key;chooseAction();}}},
        queueLabels[key]+'：'+value+suffix));
    }
    function paintSearch(){
      const matches=filtered();
      showSearch(matches.length);
      if(candidates===null)return;
      const remaining=candidates.length-scanned.length,unknown=scanned.filter(row=>row.phase==='unknown').length;
      const prefix='已检查 '+scanned.length+' / '+candidates.length+' 条 · 匹配 '+matches.length+' 条 · 状态未确认 '+unknown+' 条';
      searchStatus.textContent=prefix+(busy?' · 正在查找…':remaining?' · 还有 '+remaining+' 条未检查':
        unknown?' · 已检查全部任务，未确认的记录不计入已确认的待办':' · 本次查询已检查全部任务');
      const project=projects.get(projectPick.value)!;
      const suffix=remaining||unknown?'（已确认）':'';
      const queueCount=scanned.filter(row=>takeover(row)!==null).length;
      const shownEvidence=matches.reduce((n,row)=>n+(row.ordinaryEvidence?.length??0),0);
      const sourceReviewed=matches.reduce((n,row)=>n+(row.ordinaryEvidence?.filter(entry=>!!entry.review).length??0),0);
      const evidenceToggle=el('button',{type:'button',class:'ghost-btn','aria-expanded':String(evidenceExpanded),
        onclick:()=>{evidenceExpanded=!evidenceExpanded;paintSearch();overviewData.querySelector<HTMLButtonElement>('[aria-expanded]')?.focus();}},
        evidenceExpanded?'收起本页证据':'展开本页待核验证据');
      const takeoverButton=el('button',{type:'button',class:'ghost-btn',...(busy?{disabled:''}:{}),
        onclick:()=>{if(!busy){actionPick.value='takeover';chooseAction();}}},'查看项目接手顺序');
      overviewData.replaceChildren(
        el('p',{},project.display_name+' · '+(candidates.length===0?'本项目没有工作、维护或改进任务':
          '已检查 '+scanned.length+' / '+candidates.length+' 条；未检查 '+remaining+' 条，阶段未确认 '+unknown+' 条。')),
        ...(candidates.length>0?[
          el('ul',{'aria-label':'项目主阶段'},...(['handoff','authorize','awaiting_ack','awaiting_result','external',
            'review','rework','closed','unknown'] as const).map(key=>overviewCell(key,key==='unknown'?'':suffix))),
          el('ul',{'aria-label':'可重叠的项目关注项'},overviewCell('today_follow',suffix),overviewCell('overdue',suffix),overviewCell('local_blocked',suffix),overviewCell('stopped',suffix)),
          takeoverButton,
          ...(actionPick.value==='today_follow'?[el('p',{},'只列尚待回应或回执且已登记时间的当前轮；截至各自登记时区的今天。逾期优先，按到期时间排序。范围以本次查找的时间为准，不发送提醒。')]:[]),
          ...(actionPick.value==='review'?[el('p',{},'已读回普通任务证据 '+shownEvidence+' 条，已有人工来源声明 '+sourceReviewed
            +' 条。维护核验不计入该证据明细；未检查或未确认不作推定。'),
            ...(shownEvidence?[evidenceToggle]:[])]:[]),
          ...(actionPick.value==='takeover'?[el('p',{},'接手顺序只排已读回的 '+queueCount+' 条待处理：先逾期（最早到期优先），再等人工决策、证据异议或返工、待核验、其他阻塞、待授权、待交接、等待回应或结果。同层其余按任务最近更新排序。不推荐未知或已结束的任务，也不授予执行权限。')]:[]),
        ]:[]));
      const query:GovernanceQuery={project:projectPick.value,action:actionPick.value as QueuePhase};
      const visible=matches.slice(resultPage*size,(resultPage+1)*size).map(row=>{
        const item=row.node.cloneNode(true) as HTMLElement;
        const link=item.querySelector('a');
        if(link && row.projectId===query.project) link.href+='&'+governanceParams(query).toString();
        if(query.action==='today_follow'&&link&&row.projectId===query.project&&row.basis.today_follow){
          item.append(el('small',{},row.overdueAt!==undefined?'已经逾期 · 优先核对':'今天到期 · 尚未逾期'),
            el('a',{href:link.href+'&takeoverBasis='+encodeURIComponent(row.basis.today_follow),
              'aria-label':'查看今天的跟进依据 · '+link.textContent},'查看本轮跟进依据'));
        }
        if(query.action==='stopped'&&link&&row.projectId===query.project&&row.stopped){
          item.append(el('small',{},'缺失/未核实原件 '+row.stopped.missing+' · 当前来源异议 '+row.stopped.conflicts),
            el('a',{href:link.href+'&restoreFromStop='+encodeURIComponent(row.stopped.token),
              'aria-label':'查看本轮停止原因 · '+link.textContent},'查看停止原因与恢复选项'));
        }
        if((query.action==='review'||query.action==='takeover')&&link&&row.projectId===query.project&&row.byteMismatch)
          item.append(el('a',{href:link.href+'&governanceEvidence='+encodeURIComponent(row.byteMismatch.token),
            'aria-label':'查看本轮字节不一致依据 · '+link.textContent},'查看本轮字节不一致依据'));
        if(query.action==='review'&&evidenceExpanded&&link&&row.projectId===query.project){
          if(row.ordinaryEvidence?.length)item.append(el('ol',{'aria-label':'本轮证据明细'},
            ...row.ordinaryEvidence.map(entry=>el('li',{},el('a',{href:link.href+'&governanceEvidence='+encodeURIComponent(entry.token),
              'aria-label':'定位证据 '+(entry.index+1)+' · '+entry.row.label+' · '+link.textContent},entry.row.label),
              el('small',{},[evidenceRoles[entry.row.role]??'来源类型未读回',byteStatus(entry),evidenceStatus(entry)].join(' · '))))));
          else item.append(el('small',{},'没有读回本任务的常规证据明细；请打开任务查看对应核验。'));
        }
        if(query.action==='local_blocked'&&link&&row.projectId===query.project&&row.basis.blocker)
          item.append(el('a',{href:link.href+'&takeoverBasis='+encodeURIComponent(row.basis.blocker),
            'aria-label':'查看本轮阻塞依据 · '+link.textContent},'查看本轮阻塞依据'));
        if(query.action==='takeover'){
          const recommendation=takeover(row);
          if(recommendation){
            const basis=recommendation.basis&&row.basis[recommendation.basis];
            item.append(el('p',{class:'handoff-mark-hint'},'排序理由：'+recommendation.reason));
            if(basis&&link&&row.projectId===query.project)item.append(el('a',{href:link.href+'&takeoverBasis='+encodeURIComponent(basis),
              'aria-label':'查看本轮接手依据 · '+link.textContent},'查看本轮接手依据'));
          }
        }
        return item;
      });
      searchRows.replaceChildren(...(visible.length?[el('ul',{class:'list','aria-label':'项目匹配结果'},...visible)]
        :[el('p',{},busy||remaining||unknown?'暂未找到已确认的匹配；仍有记录未检查或未确认。':'所选项目无匹配记录。')]));
    }
    function clearSearch(){
      candidates=null;scanned=[];resultPage=0;seenAt=0;evidenceExpanded=false;
      searchStatus.textContent='';overviewData.replaceChildren();searchRows.replaceChildren();showSearch();
    }
    function updateQuery(){
      const project=projectPick.value,action=actionPick.value;
      if(window.location.hash.split('?')[0]==='#/current-work' && typeof window.history?.replaceState==='function'){
        const next=projects.has(project)&&isQueuePhase(action)?governanceLink({project,action}):governanceLink();
        window.history.replaceState(window.history.state,'',next);
      }
    }
    function chooseAction(){
      resultPage=0;updateQuery();paintSearch();
    }
    async function scan(resume:boolean){
      const pid=projectPick.value;
      if(busy||!projects.has(pid)||!isQueuePhase(actionPick.value))return;
      if(!resume)clearSearch();
      busy=true;showSearch();searchStatus.textContent='正在读取所选项目…';
      try{
        if(candidates===null){
          const scoped=await api<{tasks:TaskRow[]}>('/v1/tasks?'+new URLSearchParams({project_id:pid}).toString());
          if(!Array.isArray(scoped?.tasks)||scoped.tasks.some(row=>row.project_id!==pid||!/^[a-f0-9]{32}$/.test(row.task_id))
              || new Set(scoped.tasks.map(row=>row.task_id)).size!==scoped.tasks.length)throw new Error();
          seenAt=Date.now();
          candidates=scoped.tasks.filter(isWorkRecord).sort((a,b)=>
            Number(taskIsClosed(a))-Number(taskIsClosed(b))
            ||(b.updated_at??'').localeCompare(a.updated_at??'')||a.task_id.localeCompare(b.task_id));
        }
        const stop=Math.min(scanned.length+32,candidates.length);
        while(scanned.length<stop && search.isConnected){
          const batch=await Promise.all(candidates.slice(scanned.length,Math.min(stop,scanned.length+size))
            .map(row=>readRow(row,seenAt)));
          if(!search.isConnected)return;
          scanned.push(...batch);paintSearch();
        }
      }catch{
        clearSearch();
        searchStatus.textContent='所选项目未读回，不能确认是否还有待办。';
      }finally{busy=false;paintSearch();}
    }
    projectPick.onchange=()=>{clearSearch();updateQuery();};
    actionPick.onchange=chooseAction;
    if(retained)searchStatus.textContent='已恢复查询条件，未载入旧结果。点击查找重新读取。';
    search.append(searchButton,continueButton,searchStatus,overview,searchRows,priorMatch,nextMatch);
    showSearch();
    body.prepend(search);
    await loadPage(0);
  } catch {
    body.replaceChildren(el('p',{class:'error'},'工作流治理台账未读回，不代表没有任务。'));
  } finally {
    body.setAttribute('aria-busy','false');
  }
  return view;
}

export function handoffQueue(): HTMLElement {
  const queue = el('div', { 'aria-live': 'polite' });
  const records = el('div', { 'aria-live': 'polite' });
  const load = el('button', { type: 'button', class: 'ghost-btn', onclick: refreshQueue }, '刷新跨项目待办');
  async function refreshQueue() {
    load.disabled = true;
    queue.replaceChildren(el('p', {}, '正在读取交接待办…'));
    records.replaceChildren(el('p', {}, '正在读取工作任务…'));
    try {
      const [registry, ledger] = await Promise.all([
        api<{ unified: Project[] }>('/v1/projects'),
        api<{ tasks: TaskRow[] }>('/v1/tasks'),
      ]);
      if (!Array.isArray(registry.unified) || !Array.isArray(ledger.tasks))
        throw new Error('服务返回的项目或任务列表不完整。');
      const designProjects = registry.unified.filter(project => project.source === 'design');
      const projectById = new Map(registry.unified.map(project => [project.project_id, project]));
      const workRows = ledger.tasks.filter(isWorkRecord).reverse();
      records.replaceChildren(workRows.length ? el('ul', { class: 'list' }, ...workRows.map(task => {
        const project = projectById.get(task.project_id);
        return el('li', { class: 'list-item' }, el('div', {},
          project ? el('a', { href: recordLink(project.project_id, task.task_id) }, task.title) : el('strong', {}, task.title),
          el('small', {}, `${project?.display_name ?? '项目未读回'} · ${taskKinds[task.kind]} · ${task.lifecycle === 'COMPLETED' ? '已记录完成 · 查看依据' : lifecycleLabels[task.lifecycle] ?? task.lifecycle}`)));
      })) : el('p', {}, '当前没有工作、维护或改进任务记录。'));
      const byProject = new Map<string, TaskRow[]>();
      for (const task of ledger.tasks) {
        if (task.kind !== 'design' || taskIsClosed(task)) continue;
        const rows = byProject.get(task.project_id) ?? [];
        rows.push(task);
        byProject.set(task.project_id, rows);
      }
      const orderedProjects = [...designProjects].sort((left, right) =>
        Number(byProject.has(right.project_id)) - Number(byProject.has(left.project_id)));
      queue.replaceChildren(orderedProjects.length ? el('div', {}, ...orderedProjects.map(project => {
        const tasks = byProject.get(project.project_id) ?? [];
        tasks.sort((left, right) => (right.updated_at ?? '').localeCompare(left.updated_at ?? ''));
        return el('section', {}, el('h4', {}, el('a', { href: pageLink(project.project_id) }, project.display_name)),
          tasks.length ? el('ul', { class: 'list' }, ...tasks.map(task => queueTask(project, task)))
            : el('p', {}, '此项目当前没有交接待办。 ',
              el('a', { href: pageLink(project.project_id, '', true) }, '新建交接任务')));
      })) : el('p', {}, '当前没有登记的设计项目。'));
    } catch (error) {
      queue.replaceChildren(el('p', {}, '交接待办未读回。' + errMsg(error)));
      records.replaceChildren(el('p', {}, '工作任务未读回。' + errMsg(error)));
    } finally {
      load.disabled = false;
    }
  }
  void refreshQueue();
  return el('div', {},
    el('section', { class: 'panel' }, el('h3', {}, '设计交接待办'), load, queue),
    el('section', { class: 'panel' }, el('h3', {}, '工作与维护记录'), records));
}

function downloadFile(blob: Blob, filename: string): void {
  const href = URL.createObjectURL(blob);
  const link = el('a', { href, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
}

function workTaskForm(projects: Project[], requested: string | null): HTMLElement {
  const available = projects.filter(project => project.source === 'work');
  const projectPick = el('select', { 'aria-label': '工作项目' }, option('', '请选择本机工作项目'),
    ...available.map(project => option(project.project_id, project.display_name)));
  if (requested && available.some(project => project.project_id === requested)) projectPick.value = requested;
  const typePick = el('select', { 'aria-label': '任务类型' }, option('repair', '维护修复'), option('work', '常规工作'));
  const title = el('input', { maxlength: 180, required: 'true' });
  const materials = textBox('写下现象、复现条件或供执行者参考的材料');
  const delivery = textBox('说明如何核验交付或修复结果');
  delivery.required = true;
  const status = el('p', { role: 'status', 'aria-live': 'polite' });
  const controls = el('fieldset', { class: 'handoff-card' }, el('legend', {}, '任务要求'),
    field('工作项目', projectPick), field('任务类型', typePick), field('维护任务名称', title),
    field('复现与材料', materials), field('维护验收要求', delivery),
    el('button', { type: 'submit', class: 'handoff-action' }, '创建维护任务'));
  const form = el('form', { onsubmit: async (event: SubmitEvent) => {
    event.preventDefault();
    if (controls.disabled) return;
    controls.disabled = true;
    status.textContent = '正在创建任务…';
    try {
      const project = available.find(item => item.project_id === projectPick.value);
      if (!project) throw new Error('请先选择工作项目。');
      const task = await api<TaskRow>('/v1/tasks', {
        project_id: project.project_id, kind: typePick.value, title: needed(title.value, '请填写任务名称。'),
        input_refs: [{ kind: 'work_project', project_id: project.project_id }],
        acceptance: { delivery: needed(delivery.value, '请填写验收要求。'), materials: materials.value.trim(),
          professional_required: false, data_origin: project.data_origin },
      });
      if (controls.isConnected) window.location.hash = recordLink(project.project_id, task.task_id);
    } catch (error) {
      status.textContent = errMsg(error);
    } finally {
      controls.disabled = false;
    }
  } }, controls, status);
  const projectName = el('input', { maxlength: 120 });
  const projectRoot = el('input', { placeholder: '本机已存在的项目目录' });
  const register = el('button', { type: 'button', class: 'handoff-action', onclick: async () => {
    if (controls.disabled) return;
    register.disabled = true;
    controls.disabled = true;
    status.textContent = '正在登记项目…';
    try {
      const project = await api<Project>('/v1/projects', { source: 'work',
        name: needed(projectName.value, '请填写项目名称。'),
        root_path: needed(projectRoot.value, '请填写本机项目目录。') });
      available.push(project);
      projectPick.append(option(project.project_id, project.display_name));
      projectPick.value = project.project_id;
      status.textContent = '工作项目已登记。';
      if (verifierSettings.open) void loadVerifier();
      newProject.open = false;
    } catch (error) {
      status.textContent = errMsg(error);
    } finally {
      controls.disabled = false;
      register.disabled = false;
    }
  } }, '登记工作项目');
  const newProject = fold('登记本机工作项目', field('工作项目名称', projectName), field('本机项目目录', projectRoot), register);
  newProject.open = !available.length;
  type Verifier = {state: string; entry: {path: string; sha256: string} | null; stale_reason?: string};
  const staleGuidance: Readonly<Record<string, string>> = {
    PROJECT_ROOT_UNAVAILABLE: '原项目目录找不到。把目录放回原位置，或登记移动后的目录为新项目。旧任务包保持不变。',
    PROJECT_ROOT_CHANGED: '登记路径现在指向不同的项目目录。请恢复原目录，或把新目录登记为新项目。旧任务包保持不变。',
    VERIFIER_FILE_UNAVAILABLE: '检查脚本找不到或无法读取。恢复原脚本，或填写项目内另一个脚本的路径，再预览并确认。',
    VERIFIER_CONTENT_CHANGED: '脚本内容已变更。要采用新版本，请先预览并核对新的 SHA-256，再确认登记。旧任务包仍保留原版本。',
    VERIFIER_SETTING_INVALID: '这条登记无法读取。可以清除后重新预览并确认；旧任务包不受影响。',
  };
  const verifierPath = el('input', {maxlength: 255, placeholder: '例如 checks/verify.py'});
  const verifierStatus = el('p', {role: 'status', 'aria-live': 'polite'});
  let preview: {project: string; path: string; sha256: string} | null = null;
  const endpoint = (pid: string) => '/v1/projects/' + encodeURIComponent(pid) + '/work-verifier';
  const save = el('button', {type: 'button', disabled: true}, '确认登记');
  const clear = el('button', {type: 'button', disabled: true}, '清除登记');
  const check = el('button', {type: 'button', disabled: true}, '预览检查入口');
  const newRoot = el('button', {type: 'button', hidden: true}, '打开新项目登记');
  newRoot.addEventListener('click', () => {
    newProject.open = true;
    projectRoot.focus();
  });
  let generation = 0;
  async function loadVerifier() {
    const gen = ++generation;
    const pid = projectPick.value;
    preview = null;
    save.disabled = true;
    clear.disabled = true;
    check.disabled = true;
    verifierPath.disabled = true;
    newRoot.hidden = true;
    verifierPath.value = '';
    verifierStatus.textContent = pid ? '正在读取项目登记…' : '请先选择工作项目。';
    if (!pid) return;
    try {
      const v = await api<Verifier>(endpoint(pid));
      if (gen !== generation) return;
      verifierPath.value = v.entry?.path ?? '';
      clear.disabled = v.state === 'UNSET';
      const reason = v.stale_reason ?? '';
      const rootUnavailable = v.state === 'STALE' && (reason === 'PROJECT_ROOT_UNAVAILABLE' || reason === 'PROJECT_ROOT_CHANGED');
      check.disabled = rootUnavailable;
      verifierPath.disabled = rootUnavailable;
      newRoot.hidden = !rootUnavailable;
      verifierStatus.textContent = v.state === 'REGISTERED' ? '已登记，只供人工运行。SHA-256 ' + v.entry?.sha256
        : v.state === 'STALE' ? (staleGuidance[reason] ?? '这条登记已失效。请核对项目目录和脚本后重新登记。') : '尚未登记。';
    } catch (error) { if (gen === generation) verifierStatus.textContent = errMsg(error); }
  }
  const verifierSettings = fold('工作项目的检查入口',
    el('p', {}, '选择一个项目并登记其目录内无需参数的 Python 检查脚本。工作台只核对文件摘要，不运行脚本；登记只用于新生成的任务包。'),
    field('项目内相对路径', verifierPath), el('div', {}, check, save, clear, newRoot), verifierStatus);
  projectPick.addEventListener('change', () => { void loadVerifier(); });
  verifierSettings.addEventListener('toggle', () => { if (verifierSettings.open) void loadVerifier(); });
  verifierPath.addEventListener('input', () => { ++generation; preview = null; save.disabled = true; });
  check.addEventListener('click', async () => {
    const gen = ++generation;
    const project = projectPick.value;
    const path = verifierPath.value.trim();
    preview = null;
    save.disabled = true;
    if (!project || !path) { verifierStatus.textContent = '请先选择工作项目并填写相对路径。'; return; }
    try {
      const v = await api<Verifier>(endpoint(project), {path, expected_sha256: null});
      if (gen !== generation || !v.entry) return;
      preview = {project, ...v.entry};
      save.disabled = false;
      verifierStatus.textContent = '尚未登记。请核对 ' + v.entry.path + ' · SHA-256 ' + v.entry.sha256;
    } catch (error) { if (gen === generation) verifierStatus.textContent = errMsg(error); }
  });
  save.addEventListener('click', async () => {
    const chosen = preview;
    if (!chosen || chosen.project !== projectPick.value || chosen.path !== verifierPath.value.trim()) return;
    const gen = ++generation;
    preview = null;
    save.disabled = true;
    try {
      await api<Verifier>(endpoint(chosen.project), {path: chosen.path, expected_sha256: chosen.sha256});
      if (gen === generation) await loadVerifier();
    } catch (error) { if (gen === generation) verifierStatus.textContent = errMsg(error); }
  });
  clear.addEventListener('click', async () => {
    const project = projectPick.value;
    if (!project) return;
    const gen = ++generation;
    preview = null;
    save.disabled = true;
    clear.disabled = true;
    try {
      await api<Verifier>(endpoint(project), {path: null, expected_sha256: null});
      if (gen === generation) await loadVerifier();
    } catch (error) { if (gen === generation) verifierStatus.textContent = errMsg(error); }
  });
  return el('div', { class: 'handoff-page' }, el('div', { class: 'page-head' },
    el('h2', {}, '新建维护任务'), el('a', { href: '#/dashboard' }, '返回总览')), newProject, form, verifierSettings);
}

function ordinaryReceiptEditor(task:Task, attempt:Attempt, binding:string,
  action:(label:string,run:()=>Promise<void>)=>HTMLButtonElement){
  let receiptLocked=false,checking=false,submit:HTMLButtonElement|undefined;
  let pendingReceipt:unknown;
  let syncLegacy:(blocked:boolean)=>void=()=>{};
  const recoveryText=el('p',{'aria-live':'polite'},'如果提交答复不明确，先核对本轮实际记录，不要重复提交。');
  const recoveryLink=el('div');
  const reconcile=el('button',{type:'button',class:'ghost-btn',onclick:()=>void checkCurrent()},'核对本轮实际登记状态');
  const recovery=el('section',{'aria-label':'本轮登记恢复'},el('h5',{},'本轮登记恢复'),reconcile,recoveryText,recoveryLink);
  function updateRecovery(){
    if(submit)submit.disabled=receiptLocked||checking;
    syncLegacy(receiptLocked||checking);
    reconcile.disabled=checking;
    updateDraft();
  }
  function currentLink(label:string){
    const from=governanceQuery(new URLSearchParams(window.location.hash.split('?')[1]));
    const href=recordLink(task.project_id,task.task_id)+(from?.project===task.project_id?'&'+governanceParams(from).toString():'');
    recoveryLink.replaceChildren(el('a',{href,onclick:(event:Event)=>{
      if(window.location.hash===href){event.preventDefault();window.dispatchEvent(new Event('hashchange'));}
    }},label),el('small',{},'打开已确认记录不会把此页未提交文字转入另一轮。'));
  }
  function matchReceipt(left:unknown,right:unknown):boolean {
    const obj=(value:unknown):Record<string,unknown>|null=>
      value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
    const a=obj(left),b=obj(right);
    if(!a||!b||Object.keys(a).length!==Object.keys(b).length)return false;
    return Object.keys(a).every(key=>key==='evidence'?
      Array.isArray(a.evidence)&&Array.isArray(b.evidence)&&a.evidence.length===b.evidence.length
        &&a.evidence.every((row,i)=>matchReceipt(row,(b.evidence as unknown[])[i])):
      typeof a[key]==='string'&&a[key]===b[key]);
  }
  async function checkCurrent(){
    if(checking)return;
    checking=true;receiptLocked=true;updateRecovery();
    recoveryText.textContent='正在只读核对本任务当前轮…';recoveryLink.replaceChildren();
    try{
      const fresh=await api<Task>('/v1/tasks/'+encodeURIComponent(task.task_id));
      if(fresh?.task_id!==task.task_id||fresh.project_id!==task.project_id||fresh.kind!=='work'
          ||!Object.hasOwn(lifecycleLabels,fresh.lifecycle)||!Array.isArray(fresh.attempts)||!Array.isArray(fresh.results))
        throw new Error();
      const old=fresh.attempts.find(a=>a.attempt_id===attempt.attempt_id);
      if(old?.pack_ref?.binding_sha256!==binding)throw new Error();
      const current=fresh.attempts.find(a=>a.attempt_id===fresh.current_attempt_id);
      if(!current)throw new Error();
      if(current.attempt_id!==attempt.attempt_id){
        const changedRound=fresh.attempts.indexOf(current)+1;
        recoveryText.textContent=(old.execution_state==='HANDOFF_WITHDRAWN'?'原交接已在本机撤回；':'任务已切换到其他尝试；')
          +'当前为第 '+changedRound+' 轮。此页保留旧输入，不能登记到新轮。';
        currentLink('打开当前第 '+changedRound+' 轮');return;
      }
      const received=fresh.results.filter(r=>r.attempt_id===attempt.attempt_id).at(-1);
      const body=received?.raw as (Delivery['raw'] & {attempt_id?:string; binding_sha256?:string})|undefined;
      if(current.execution_state==='RESULT_RECEIVED'&&received&&body?.schema==='awl/ordinary-receipt/v1'
          &&body.attempt_id===attempt.attempt_id&&body.binding_sha256===binding
          &&/^[a-f0-9]{32}$/.test(received.result_id)&&/^[a-f0-9]{64}$/.test(received.content_sha256)){
        recoveryText.textContent=matchReceipt(body,pendingReceipt)?
          '已确认刚才的回执内容已登记，不要重发。登记不代表来源已核验或通过验收。':
          '已确认本轮有权威回执；此页其他输入不能替代它。登记不代表已验收。';
        currentLink('打开已登记的本轮记录');
        recoveryLink.append(el('small',{},'回执 SHA-256：'+received.content_sha256));return;
      }
      if(current.execution_state!=='HANDOFF_DECLARED'||fresh.lifecycle!=='ACTIVE'||received)throw new Error();
      if(current.revision!==attempt.revision){
        recoveryText.textContent='仍是同一轮，但交接登记后来有变化。请重新打开任务核对；此页输入尚未改动。';
        currentLink('重新打开本轮任务');return;
      }
      recoveryText.textContent='本次读回未发现本轮已登记回执。此页输入未改动；你可核对后决定是否重新登记。系统没有重试。';
      pendingReceipt=undefined;receiptLocked=false;
      void readDraft();
    }catch{
      recoveryText.textContent='未能确认本轮登记状态（可能是本机服务没有回应）。这不是提交失败；输入仍在，请再次核对，勿重复提交。';
    }finally{checking=false;updateRecovery();}
  }
  function receiptError(error:unknown,document:unknown):Error {
    const code=errMsg(error);
    if(error instanceof WriteOutcomeUnknownError||/ATTEMPT_CHANGED|BINDING_CHANGED|RESULT_ROUND|ATTEMPT_STATE|ATTEMPT_HAS_NO_PACK_REF/.test(code)){
      pendingReceipt=document;receiptLocked=true;updateRecovery();
      recoveryText.textContent='本轮登记状态需要核对，先只读确认，不自动再次提交。';
      void checkCurrent();
      return new Error(error instanceof WriteOutcomeUnknownError?'没有收到确认答复；请查看本轮登记恢复。':
        '本轮交接记录已变化，未登记。请重新查看当前任务。');
    }
    return error instanceof Error?error:new Error(code);
  }
  const summary=el('input',{type:'text',maxlength:1000});
  const list=el('div',{'aria-label':'本轮证据条目'});
  const entries:{root:HTMLFieldSetElement; label:HTMLInputElement; role:HTMLSelectElement;
    reason:HTMLInputElement; event:HTMLInputElement; hash:HTMLInputElement; legend:HTMLLegendElement}[]=[];
  const add=el('button',{type:'button',class:'ghost-btn',onclick:()=>append(true)},'添加一条证据');
  function append(focus:boolean){
    if(entries.length>=32)return;
    const label=el('input',{type:'text',maxlength:160}),reason=el('input',{type:'text',maxlength:400});
    const event=el('input',{type:'text',maxlength:160}),hash=el('input',{type:'text',maxlength:64,spellcheck:'false'});
    const role=el('select',{},option('','请选择来源类型'),
      ...Object.entries(evidenceRoles).map(([key,name])=>option(key,name)));
    const missing=el('div',{},field('缺失或未核实的原因',reason));
    const sample=el('input',{type:'file'});
    const hashStatus=el('small',{'aria-live':'polite'});
    let calculation=0;
    const fromFile=el('button',{type:'button',class:'ghost-btn',onclick:async()=>{
      const selected=sample.files?.[0];
      if(!selected||selected.size>1024*1024){hashStatus.textContent='请选不超过 1 MiB 的文件。';return;}
      const nonce=++calculation;
      try{
        const hex=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await selected.arrayBuffer())),
          byte=>byte.toString(16).padStart(2,'0')).join('');
        if(nonce===calculation&&sample.files?.[0]===selected){
          hash.value=hex;sample.value='';hashStatus.textContent='摘要已填入。没有上传文件，也不证明来源。';
        }
      }catch{if(nonce===calculation)hashStatus.textContent='无法计算文件摘要。';}
    }},'只在本机计算摘要');
    sample.addEventListener('change',()=>{++calculation;hashStatus.textContent='';});
    hash.addEventListener('input',()=>{++calculation;hashStatus.textContent='';});
    const sourced=el('div',{},field('来源事件或出处编号',event),field('声明文件的 SHA-256',hash),
      field('选文件计算摘要（可选）',sample),fromFile,hashStatus);
    const legend=el('legend',{},'证据 '+(entries.length+1));
    const root=el('fieldset',{},legend,field('证据名称',label),field('证据来源类型',role),missing,sourced);
    const entry={root,label,role,reason,event,hash,legend};
    function show(){
      missing.hidden=role.value!=='historical_missing'&&role.value!=='historical_unverified';
      sourced.hidden=role.value!=='historical_declared'&&role.value!=='current_rerun';
    }
    role.addEventListener('change',()=>{++calculation;sample.value='';hashStatus.textContent='';show();});show();
    root.append(el('button',{type:'button',class:'ghost-btn',onclick:()=>{
      if(entries.length<=1)return;
      entries.splice(entries.indexOf(entry),1);root.remove();
      entries.forEach((row,i)=>row.legend.textContent='证据 '+(i+1));
      add.disabled=false;add.focus();
    }},'移除此证据'));
    entries.push(entry);
    list.append(root);add.disabled=entries.length>=32;
    if(focus)label.focus();
  }
  append(false);
  type DraftFields={summary:string;rows:{label:string;role:string;reason:string;event:string;hash:string}[]};
  type ReceiptDraft={project_id:string;task_id:string;attempt_id:string;binding_sha256:string;attempt_revision:number;
    version:number;draft:{fields:DraftFields;attempt_revision:number;updated_at:string}|null};
  const scope={project_id:task.project_id,task_id:task.task_id,binding_sha256:binding};
  const draftEndpoint='/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'/ordinary-receipt-draft';
  const draftStatus=el('p',{'aria-live':'polite'},'正在读取本轮草稿状态…');
  let snapshot:ReceiptDraft|null=null, loadedVersion:number|null=null, pending=false;
  const refreshDraft=el('button',{type:'button',class:'ghost-btn',onclick:()=>void readDraft()},'重新查看本机草稿');
  const restoreDraft=el('button',{type:'button',class:'ghost-btn',onclick:()=>{
    if(pending||receiptLocked||checking||!snapshot?.draft)return;
    const packet=snapshot.draft;
    const fields=packet.fields;
    if(typeof fields?.summary!=='string'||!Array.isArray(fields.rows)||!fields.rows.length||fields.rows.length>32){
      draftStatus.textContent='本机草稿内容未完整读回，不会替换当前输入。';return;
    }
    const keys=['label','role','reason','event','hash'] as const;
    if(fields.rows.some(row=>!row||keys.some(key=>typeof row[key]!=='string')||
        (row.role!==''&&!Object.hasOwn(evidenceRoles,row.role)))){
      draftStatus.textContent='本机草稿内容未完整读回，不会替换当前输入。';return;
    }
    summary.value=fields.summary;
    entries.splice(0,entries.length);list.replaceChildren();
    for(const row of fields.rows){
      append(false);const entry=entries.at(-1)!;
      for(const key of keys)entry[key].value=row[key];
      entry.role.dispatchEvent(new Event('change'));
    }
    loadedVersion=snapshot.version;
    draftStatus.textContent=packet.attempt_revision!==attempt.revision?
      '已恢复同一轮的早期草稿。交接记录后来有变化，请逐项核对后再决定是否登记。':
      '已恢复本轮草稿；你仍需明确登记，草稿不会提交。';
    updateDraft();summary.focus();
  }},'恢复本机草稿');
  const saveDraft=el('button',{type:'button',class:'ghost-btn',onclick:()=>void saveLocal(false)},'保存本机草稿');
  const discardDraft=el('button',{type:'button',class:'ghost-btn',onclick:()=>void saveLocal(true)},'删除已保存草稿');
  function updateDraft(){
    refreshDraft.disabled=pending||receiptLocked;
    restoreDraft.disabled=pending||receiptLocked||!snapshot?.draft;
    discardDraft.disabled=pending||receiptLocked||!snapshot?.draft||snapshot?.attempt_revision!==attempt.revision;
    saveDraft.disabled=pending||receiptLocked||!snapshot||snapshot.attempt_revision!==attempt.revision
      ||(!!snapshot.draft&&loadedVersion!==snapshot.version);
  }
  function verifyDraft(received:ReceiptDraft){
    if(received?.task_id!==scope.task_id||received.project_id!==scope.project_id||
        received.attempt_id!==attempt.attempt_id||received.binding_sha256!==binding||
        !Number.isSafeInteger(received.version)||received.version<0||
        !Number.isSafeInteger(received.attempt_revision)||received.attempt_revision<1)
      throw new Error('ORDINARY_DRAFT_SCOPE_CHANGED');
    return received;
  }
  async function readDraft(){
    if(pending)return;
    pending=true;updateDraft();
    try{
      snapshot=verifyDraft(await api<ReceiptDraft>(draftEndpoint+'?'+new URLSearchParams(scope).toString()));
      draftStatus.textContent=snapshot.attempt_revision!==attempt.revision?
        '本轮的交接记录已变化。请重新打开任务；当前表单文字未动。':
        snapshot.draft?'本轮有已保存的草稿。恢复会替换此页当前输入；不登记结果。':'本轮没有已保存草稿。';
    }catch{
      snapshot=null;loadedVersion=null;draftStatus.textContent='未能确认本轮草稿状态；输入未改动。';
    }finally{pending=false;updateDraft();}
  }
  function draftFields():DraftFields {
    return {summary:summary.value,rows:entries.map(entry=>({
      label:entry.label.value,role:entry.role.value,reason:entry.reason.value,event:entry.event.value,hash:entry.hash.value}))};
  }
  async function hasUnsavedFields(){
    const fields=draftFields();
    const pristine=fields.summary===''&&fields.rows.length===1&&Object.values(fields.rows[0]!).every(value=>value==='');
    if(pristine)return false;
    if(pending||receiptLocked||checking||loadedVersion===null)return true;
    try{
      const fresh=verifyDraft(await api<ReceiptDraft>(draftEndpoint+'?'+new URLSearchParams(scope).toString()));
      const saved=fresh.draft?.fields;
      const visible=draftFields();
      return !saved||loadedVersion!==fresh.version||fresh.attempt_revision!==attempt.revision||
        visible.summary!==saved.summary||visible.rows.length!==saved.rows.length||
        visible.rows.some((row,index)=>{
          const prior=saved.rows[index];
          return !prior||(['label','role','reason','event','hash'] as const).some(key=>row[key]!==prior[key]);
        });
    }catch{return true;}
  }
  async function saveLocal(discard:boolean){
    const prior=snapshot;
    if(pending||receiptLocked||checking||!prior||prior.attempt_revision!==attempt.revision
        ||(!discard&&prior.draft&&loadedVersion!==prior.version))return;
    pending=true;updateDraft();
    const draft:DraftFields|null=discard?null:draftFields();
    const payload={...scope,expected_attempt_revision:attempt.revision,expected_version:prior.version,draft};
    try{
      if(new TextEncoder().encode(JSON.stringify(payload)).length>65536){
        draftStatus.textContent='草稿超过本机保存上限；没有保存，输入仍在。';return;
      }
      snapshot=verifyDraft(await api<ReceiptDraft>(draftEndpoint,payload,{reconcileOnTransportLoss:true}));
      loadedVersion=discard?null:snapshot.version;
      draftStatus.textContent=discard?'已删除保存的草稿；此页输入没有修改。':'本轮草稿已保存在本机；未登记结果。';
    }catch(error){
      const code=errMsg(error);
      if(/ORDINARY_DRAFT_VERSION_CHANGED|ORDINARY_DRAFT_SCOPE_CHANGED/.test(code)){
        snapshot=null;loadedVersion=null;
        draftStatus.textContent='其他窗口或本轮状态有变化，未覆盖草稿。保留此页输入；请重新查看本机草稿。';
        if(code.includes('ORDINARY_DRAFT_SCOPE_CHANGED')){
          receiptLocked=true;updateRecovery();void checkCurrent();
        }
      }else{
        snapshot=null;loadedVersion=null;
        draftStatus.textContent='草稿没有确认保存；输入仍在。请重新查看本机草稿。';
      }
    }finally{pending=false;updateDraft();}
  }
  const draftControls=el('fieldset',{'aria-label':'本机回执草稿'},el('legend',{},'本机回执草稿'),
    el('p',{},'只有点击保存才会把文字留在这个工作区。不会保存文件内容、发送草稿或把它当作已登记结果。'),
    saveDraft,restoreDraft,discardDraft,refreshDraft,draftStatus);
  void readDraft();
  submit=action('登记这份本轮回执',async()=>{
    if(receiptLocked||checking)throw new Error('请先核对本轮实际登记状态。');
    const status=needed(summary.value,'请填写实际收到的结果摘要。');
    const events=new Set<string>();
    const evidence=entries.map((row,i)=>{
      const prefix='第 '+(i+1)+' 条证据：';
      const label=needed(row.label.value,prefix+'请填写名称。');
      const role=row.role.value;
      if(role==='historical_missing'||role==='historical_unverified'){
        return {label,role,reason:needed(row.reason.value,prefix+'请说明缺失或未核实的原因。')};
      }
      if(role!=='historical_declared'&&role!=='current_rerun')throw new Error(prefix+'请选择来源类型。');
      const source_event=needed(row.event.value,prefix+'请填写来源事件或出处编号。');
      if(events.has(source_event))throw new Error(prefix+'来源事件编号与其他条目重复。');
      events.add(source_event);
      const sha256=row.hash.value.trim().toLowerCase();
      if(!/^[a-f0-9]{64}$/.test(sha256))throw new Error(prefix+'请填写有效的 64 位 SHA-256。');
      return {label,role,source_event,sha256};
    });
    const payload={result:{schema:'awl/ordinary-receipt/v1',attempt_id:attempt.attempt_id,
        binding_sha256:binding,summary:status,evidence},data_origin:attempt.data_origin,
      expected_attempt_revision:attempt.revision};
    if(new TextEncoder().encode(JSON.stringify(payload)).length>65536)
      throw new Error('本轮回执超过 64 KiB，请缩短证据说明。');
    try{
      await api('/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'/results',payload,{reconcileOnTransportLoss:true});
    }catch(error){throw receiptError(error,payload.result);}
  });
  const node=el('section',{'aria-label':'填写本轮结果回执'},el('h4',{},'填写本轮结果回执'),
    el('p',{},'不用编辑 JSON。按实际收到的情况逐项登记；未知或缺失要标明。登记不代表字节已核对、来源已认证或工作已验收。'),
    field('本轮结果摘要',summary),list,add,draftControls,submit,recovery);
  return {node, receiptError, bindLegacy(button:HTMLButtonElement){syncLegacy=value=>{button.disabled=value;};updateRecovery();},
    isLocked:()=>receiptLocked||checking,hasUnsavedFields};
}

function currentOrdinaryReworkBasis(task:Task):HTMLElement|null{
  if(task.kind!=='work'||task.lifecycle!=='ACTIVE')return null;
  const current=task.attempts.find(value=>value.attempt_id===task.current_attempt_id);
  const key=current?.idempotency_key?.match(/^ordinary-rework:([0-9a-f]{32})$/);
  if(!current||!key||!['PREPARED','WAITING_HANDOFF','HANDOFF_DECLARED'].includes(current.execution_state))return null;
  const region=el('section',{class:'handoff-card','aria-label':'本轮返工依据'},el('h3',{},'本轮返工依据'));
  const source=task.results.find(row=>row.result_id===key[1]);
  const note=source?.verifications.find(row=>row.verification_id===current.base_fingerprint);
  const currentIndex=task.attempts.indexOf(current);
  const previous=task.attempts.findIndex(value=>value.attempt_id===source?.attempt_id);
  if(!source||source.raw.schema!=='awl/ordinary-receipt/v1'||!note||previous<0||previous>=currentIndex||
     note.checks?.ordinary_rework_requested!==true||note.subject_fingerprint!==source.content_sha256||
     !/^[0-9a-f]{64}$/.test(source.content_sha256)||typeof note.detail!=='string'||!note.detail.trim()){
    region.append(el('p',{},'未能读回本轮对应的退回依据；未引用其他轮次。'));
    return region;
  }
  region.append(el('p',{},'第 '+(currentIndex+1)+' 轮 · 依据第 '+(previous+1)+' 轮退回记录'),
    el('p',{style:'white-space:pre-wrap;'},note.detail),
    el('p',{},'这是已登记的返工原因，不代表已发送、已执行或已验收。'),
    fold('查看原回执指纹',el('small',{},'原回执 SHA-256：'+source.content_sha256),
      el('small',{},'退回记录：'+note.verification_id)));
  return region;
}
async function workHandoffControls(task: Task): Promise<HTMLElement | null> {
  if (task.kind !== 'work' && task.kind !== 'repair') return null;
  const attempt = task.attempts.find(row => row.attempt_id === task.current_attempt_id);
  const finished = taskIsClosed(task);
  const status = el('p', { role: 'status', 'aria-live': 'polite' });
  const controls = el('fieldset', { class: 'handoff-card', 'aria-label': '维护人工交接' },
    el('legend', {}, '维护人工交接'), status);
  const action = (label: string, run: () => Promise<void>, refresh = true) => el('button', {
    type: 'button', class: 'handoff-action', onclick: async () => {
      if (controls.disabled) return;
      controls.disabled = true;
      status.textContent = '正在处理…';
      try {
        await run();
        status.textContent = '';
        if (refresh && controls.isConnected) window.dispatchEvent(new Event('hashchange'));
      } catch (error) {
        status.textContent = errMsg(error);
      } finally {
        controls.disabled = false;
      }
    },
  }, label);
  if (!finished && (!attempt || attempt.execution_state === 'PREPARED')) {
    if (task.kind==='work' && !attempt?.idempotency_key?.startsWith('work-rework:'))
      controls.append(el('p',{}, '常规工作不用先登记故障。需要按故障证据核验时，仍可生成维护任务包。'),
        action('生成常规交接单', async()=>{
          const prepared=attempt ?? await api<Attempt>(`/v1/tasks/${task.task_id}/attempts`,
            {idempotency_key:'initial-ordinary-handoff'});
          await api('/v1/attempts/'+encodeURIComponent(prepared.attempt_id)+'/pack',{manual:true,ordinary_brief:true});
        }));
    if(!attempt?.idempotency_key?.startsWith('ordinary-rework:') &&
        !attempt?.idempotency_key?.startsWith('ordinary-redeclare:'))
      controls.append(action('生成维护任务包', async () => {
      const prepared = attempt ?? await api<Attempt>(`/v1/tasks/${task.task_id}/attempts`,
        { idempotency_key: 'initial-work-handoff' });
      await api(`/v1/attempts/${prepared.attempt_id}/pack`, { manual: true });
    }));
    return controls;
  }
  if(attempt?.pack_ref?.flavor==='ordinary_work_brief'){
    const endpoint='/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'?view=ordinary-brief';
    const pinned=attempt.pack_ref.binding_sha256;
    type OrdinaryBrief={body_text:string;sha256:string;binding_sha256:string;brief:{target_version:string}};
    controls.append(el('p',{},'常规交接单只供人工交付，不会发送或启动任务。'));
    if(!finished && task.lifecycle==='ACTIVE' && ['WAITING_HANDOFF','HANDOFF_DECLARED','RESULT_RECEIVED'].includes(attempt.execution_state)){
      const active=attempt.ordinary_blockers?.at(-1);
      const open=active?.decision==='SET' && active.binding_sha256===pinned;
      const kind=el('select',{},option('','选择阻塞类型'),...Object.entries(blockerLabels).map(([id,label])=>option(id,label)));
      const reason=el('textarea',{rows:2,maxlength:1200,placeholder:'写清卡在哪里、下一步要等什么；不要输入凭据。'});
      const clear=el('input',{maxlength:1200});
      let dependencyBasis:string|null=null;
      const dependency=el('select',{},option('','不关联任务'));
      const choices=el('div',{},field('同项目依赖任务（可选）',dependency));
      const depStatus=el('p',{role:'status'});
      const refreshChoices=el('button',{type:'button',class:'ghost-btn',onclick:async()=>{
        refreshChoices.disabled=true;
        try{
          const out=await api<{tasks:TaskRow[]}>('/v1/tasks?project_id='+encodeURIComponent(task.project_id));
          if(!Array.isArray(out.tasks)||out.tasks.some(row=>row.project_id!==task.project_id)) throw new Error();
          const candidates=out.tasks.filter(row=>row.task_id!==task.task_id&&isWorkRecord(row)
            && /^[a-f0-9]{32}$/.test(row.task_id)).reverse();
          const old=dependency.value;
          const shown=candidates.slice(0,48);
          const selected=candidates.find(row=>row.task_id===old);
          if(selected&&!shown.some(row=>row.task_id===old))shown.unshift(selected);
          dependency.replaceChildren(option('','不关联任务'),...shown.map(row=>option(row.task_id,row.title)));
          if(selected)dependency.value=selected.task_id;
          depStatus.textContent=candidates.length>shown.length?'只列最近 48 项及本轮已关联任务。':'已读取同项目工作任务。';
        }catch{depStatus.textContent='同项目依赖未读回；可保留已有关系或重新查找。';}
        finally{refreshChoices.disabled=false;}
      }},'读取同项目任务');
      if(open&&active.category)kind.value=active.category;
      if(open&&active.dependency_task_id){
        dependency.append(option(active.dependency_task_id,'保留已登记的依赖'));
        dependency.value=active.dependency_task_id;
      }
      function depVisibility(){choices.hidden=kind.value!=='EXTERNAL_DEPENDENCY';}
      kind.addEventListener('change',depVisibility);depVisibility();
      choices.append(refreshChoices,depStatus);
      const submit=async(decision:'SET'|'CLEAR',category:string|null,why:string)=>{
        try {
          await api('/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'/ordinary-local-blocker',{
            task_id:task.task_id,binding_sha256:pinned,expected_revision:attempt.revision,decision,category,reason:why,
            dependency_task_id:decision==='SET'&&category==='EXTERNAL_DEPENDENCY'?(dependency.value||null):null,
            ...(decision==='CLEAR'&&active?.dependency_task_id?{expected_dependency_basis_sha256:dependencyBasis}:{}),
          });
        }catch(error){
          const code=errMsg(error);
          if(code.includes('ORDINARY_BLOCKER_STALE')||code.includes('ORDINARY_BLOCKER_SCOPE_CHANGED'))
            throw new Error('本轮记录已变化，未保存。请刷新后重新核对。');
          if(code.includes('ORDINARY_BLOCKER_DEPENDENCY_BASIS_CHANGED')){
            dependencyBasis=null;
            throw new Error('依赖任务在你查看后有变化，未解除阻塞。请先重新查看其当前状态，再决定。');
          }
          if(code.includes('ORDINARY_BLOCKER_DEPENDENCY_SCOPE_CHANGED'))
            throw new Error('这项依赖不属于本项目的其他工作任务，未登记。');
          if(code.includes('ORDINARY_BLOCKER_LIMIT'))
            throw new Error('本轮阻塞历史已达上限；仍可解除当前记录。');
          throw error;
        }
      };
      const foldout=fold('本轮人工阻塞',
        el('p',{},'记录卡在哪里，便于接手的人看到。只影响本机治理看板，不会暂停外部任务、发送消息或变更验收。'),
        ...(open&&active.category?[el('p',{},'当前：'+blockerLabels[active.category]+' · '+active.reason)]:[]),
        ...(open?linkedDependency(task,attempt,active,fingerprint=>{dependencyBasis=fingerprint;}):[]),
        field('阻塞类型',kind),choices,field('阻塞原因或等待条件',reason),
        action(open?'更新本轮阻塞':'登记本轮阻塞',async()=>{
          if(!Object.hasOwn(blockerLabels,kind.value)) throw new Error('请选择阻塞类型。');
          await submit('SET',kind.value,needed(reason.value,'请写明阻塞的原因或等待条件。'));
        }),
        ...(open?[...(active.dependency_task_id?[el('p',{},'解除关联阻塞前，先查看依赖任务当前状态。系统保留你据此做决定的记录，不会替你验收依赖。')]:[]),
          field('解除阻塞的依据',clear),action('解除本轮阻塞',async()=>{
          if(active.dependency_task_id&&!dependencyBasis)throw new Error('先查看依赖任务当前状态，才能解除关联阻塞。');
          await submit('CLEAR',null,needed(clear.value,'请写明为什么现在可以继续。'));
        })]:[]));
      controls.append(foldout);
    }
    const claimed=attempt.handoff?.claimed_recipient;
    const ack=attempt.handoff?.recipient_acknowledgment;
    let activeReceipt:ReturnType<typeof ordinaryReceiptEditor>|undefined;
    if(!finished && claimed && !ack && ['HANDOFF_DECLARED','RESULT_RECEIVED'].includes(attempt.execution_state)){
      const reference=el('input',{maxlength:500,placeholder:'例如回复时间和对应消息编号；不用粘贴私信内容'});
      controls.append(section('接收方回应（可选）',
        el('p',{},'原交接对象：'+claimed+'。只有实际看到对方回应后才登记；不代表对方已执行或签字。'),
        field('回应出处或编号',reference),action('登记我看到的接收回应',async()=>{
          if(await activeReceipt?.hasUnsavedFields())
            throw new Error('本轮回执还有未保存的输入。先保存本机草稿，再登记接收回应；不会自动登记回执。');
          await api('/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'/recipient-acknowledgments',{
            binding_sha256:pinned,expected_revision:attempt.revision,recipient:claimed,
            response_reference:needed(reference.value,'请填写实际看到的回应出处或编号。'),
          });
        })));
    }
    if(!finished && claimed && !ack && attempt.execution_state==='HANDOFF_DECLARED'){
      const reason=el('input',{maxlength:1200});
      controls.append(fold('撤回误登记的交接声明',
        el('p',{},'只撤回本机记录，不会联系接收方或取消外部交付。旧声明留作历史；新一轮使用新交接单，旧回执不能导入。'),
        field('为什么撤回本机声明',reason),
        action('撤回本机声明并准备新一轮',async()=>{
          const why=needed(reason.value,'请写明撤回原因。');
          try{
            await api('/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'/ordinary-handoff-withdrawals',{
              binding_sha256:pinned,expected_revision:attempt.revision,reason:why,
            });
          }catch(error){
            const code=errMsg(error);
            if(code.includes('ORDINARY_WITHDRAW_HAS_RESPONSE_OR_RESULT'))
              throw new Error('这轮已登记回应或结果，不能撤回；请刷新任务。');
            if(code.includes('ORDINARY_WITHDRAW_SCOPE_CHANGED')||code.includes('ORDINARY_WITHDRAW_STATE_CHANGED'))
              throw new Error('交接声明已变化，未撤回。请刷新任务。');
            throw error;
          }
        })));
    }
    if(!finished && claimed && attempt.execution_state==='HANDOFF_DECLARED'){
      const history=attempt.handoff?.local_follow_ups??[];
      const current=history.at(-1);
      const date=el('input',{type:'datetime-local','aria-label':'本机跟进日期时间',value:current?.due_local?.slice(0,16)??''});
      const zone=el('input',{type:'text',maxlength:6,placeholder:'例如 +08:00','aria-label':'本机跟进 UTC 偏移',
        value:current?.due_local?.slice(16)??''});
      const save=async(due:string|null)=>{
        try{
          await api('/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'/ordinary-follow-up',{
            binding_sha256:pinned,expected_revision:attempt.revision,due_local:due,
          });
        }catch(error){
          const code=errMsg(error);
          if(code.includes('ORDINARY_FOLLOW_UP_DATE_RANGE'))throw new Error('跟进时间须在过去 90 天至未来 366 天内。');
          if(code.includes('ORDINARY_FOLLOW_UP_DATE_INVALID'))throw new Error('日期或 UTC 偏移无效（如 +08:00）。');
          if(code.includes('ORDINARY_FOLLOW_UP_STALE')||code.includes('ORDINARY_FOLLOW_UP_SCOPE_CHANGED'))
            throw new Error('当前交接已变化，未保存。请刷新后再操作。');
          if(code.includes('ORDINARY_FOLLOW_UP_LIMIT'))throw new Error('已到跟进历史上限，仍可清除现有跟进时间。');
          throw error;
        }
      };
      const followOptions=fold('本机跟进时间',
        el('p',{},'只标记本轮下一次人工跟进，可设过去 90 天至未来 366 天。首次设置请明确填写 UTC 偏移（如 +08:00）；不从设备时区推定。不会提醒、发送或判验收；收回结果后不再显示逾期。'),
        field('日期和时间',date),field('UTC 偏移',zone),
        ...(current?.decision==='SET'?[el('p',{},'当前：'+current.due_local)]:[]),
        action('保存本轮跟进时间',async()=>{
          if(!date.value || !/^[+-][0-9]{2}:(00|15|30|45)$/.test(zone.value.trim()))
            throw new Error('请选择日期时间和时区偏移，如 +08:00。');
          await save(date.value+zone.value.trim());
        }),
        ...(current?.decision==='SET'?[action('清除本轮跟进时间',async()=>save(null))]:[]));
      followOptions.setAttribute('data-today-followup','');controls.append(followOptions);
    }
    const changes=attempt.handoff?.recipient_reference_corrections??[];
    if(!finished && claimed && ack?.evidence_status==='USER_REPORTED' &&
        ['HANDOFF_DECLARED','RESULT_RECEIVED'].includes(attempt.execution_state)){
      const active=changes.at(-1)?.response_reference??ack.response_reference;
      if(changes.length>=8)controls.append(el('p',{},'回应出处更正已达 8 条上限，历史记录仍可查阅。'));
      else {
        const reference=el('input',{maxlength:500});
        const reason=el('input',{maxlength:400});
        controls.append(fold('更正回应出处',
          el('p',{},'当前出处：'+active+'。只记录更正，不改交接对象、原回应或验收状态。'),
          field('正确的回应出处',reference),field('为什么更正',reason),
          action('追加出处更正',async()=>{
            const corrected=needed(reference.value,'请填写正确的回应出处。');
            if(corrected===active)throw new Error('新旧出处相同，不需要更正。');
            const why=needed(reason.value,'请说明更正原因。');
            try {
              await api('/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'/recipient-reference-corrections',{
                binding_sha256:pinned,expected_revision:attempt.revision,recipient:claimed,
                previous_reference:active,response_reference:corrected,correction_reason:why,
              });
            }catch(error){
              const code=errMsg(error);
              if(code.includes('ORDINARY_ACK_CORRECTION_STALE')||code.includes('ORDINARY_ACK_HANDOFF_CHANGED'))
                throw new Error('当前交接或出处已变化，请重新打开任务再更正。');
              throw error;
            }
          })));
      }
    }
    controls.append(action('下载常规交接单',async()=>{
      const record=await api<OrdinaryBrief>(endpoint);
      const bytes=new TextEncoder().encode(record.body_text);
      const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
        x=>x.toString(16).padStart(2,'0')).join('');
      if (sha!==record.sha256 || record.binding_sha256!==pinned) throw new Error('交接单校验不一致，未下载。');
      downloadFile(new Blob([bytes],{type:'application/json'}),'AIWORKLAB-'+attempt.attempt_id+'-brief.json');
    },false));
    if(!finished && attempt.execution_state==='WAITING_HANDOFF'){
      const recipient=el('input',{maxlength:120});
      controls.append(field('人工交接对象',recipient),action('登记已人工交接',async()=>{
        const name=needed(recipient.value,'请填写实际交接的对象。');
        const record=await api<OrdinaryBrief>(endpoint);
        if(record.binding_sha256!==pinned) throw new Error('交接单已变化，未登记。');
        await api('/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'/handoff-declarations',{
          claim:'copiedByUser',target_version:record.brief.target_version,
          channel:'manual-file',actor:attempt.data_origin==='live'?'user':'test-user',
          claimed_recipient:name,binding_sha256:pinned,
        });
      }));
    }else if(attempt.execution_state==='HANDOFF_DECLARED'){
      const receipt=el('input',{type:'file',accept:'.json,application/json'});
      const editor=activeReceipt=ordinaryReceiptEditor(task,attempt,pinned,action);
      const importReceipt=action('登记常规结果', async()=>{
        if(editor.isLocked())throw new Error('请先核对本轮实际登记状态。');
        const file=receipt.files?.[0];
        if(!file||file.size>65536)throw new Error('请选择 64 KiB 以内的常规结果 JSON。');
        const result:unknown=JSON.parse(await file.text());
        if(!result||typeof result!=='object'||Array.isArray(result))throw new Error('回执必须是 JSON 对象。');
        try{
          await api('/v1/attempts/'+encodeURIComponent(attempt.attempt_id)+'/results',
            {result,data_origin:attempt.data_origin,expected_attempt_revision:attempt.revision},{reconcileOnTransportLoss:true});
        }catch(error){throw editor.receiptError(error,result);}
      });
      editor.bindLegacy(importReceipt);
      controls.append(el('p',{},'已登记人工交接，可填写或导入常规回执；这是登记，不会判完成。'),
        editor.node,
        fold('从已有 JSON 导入',
        action('下载回执模板',async()=>{
          const record=await api<OrdinaryBrief>(endpoint);
          if(record.binding_sha256!==pinned) throw new Error('交接单已变化，未下载。');
          const draft={schema:'awl/ordinary-receipt/v1',attempt_id:attempt.attempt_id,
            binding_sha256:pinned,summary:'',evidence:[]};
          downloadFile(new Blob([JSON.stringify(draft,null,2)+'\n'],{type:'application/json'}),
            'AIWORKLAB-'+attempt.attempt_id+'-receipt-template.json');
        },false),
        fold('回执怎么填',el('p',{},'填写摘要和证据。模板不预填任何证据。'),
          el('p',{},'历史缺失／未核实：填写 label、role（historical_missing 或 historical_unverified）和 reason。'),
          el('p',{},'历史原件声明／本次复验：填写 label、role（historical_declared 或 current_rerun）、source_event 和 sha256。')),
        field('常规结果 JSON', receipt),importReceipt));
    }else if(attempt.execution_state==='RESULT_RECEIVED') controls.append(
      el('p',{},'结果已登记，来源待核验。登记不代表交付已验收。'));
    return controls;
  }
  if (!attempt?.pack_plan_id) return null;
  const endpoint = `/v1/attempts/${encodeURIComponent(attempt.attempt_id)}`;
  let pack: WorkPackReadback;
  try {
    pack = await api<WorkPackReadback>(endpoint + '?view=manual-pack');
  } catch (error) {
    controls.append(el('p', {}, '维护任务包未读回。' + errMsg(error)));
    return controls;
  }
  controls.append(el('p', {}, `任务包状态 · ${pack.status}`),
    ...(pack.readiness?.reasons?.length ? [el('ul', {}, ...pack.readiness.reasons.map(reason => el('li', {}, reason)))] : []),
    action('下载维护任务包', async () => {
      downloadFile(new Blob([pack.handoff_text], { type: 'text/markdown' }), `AIWORKLAB-${pack.pack_id}.md`);
    }, false));
  const verifyLatest = (label: string) => {
    const latest = task.results.filter(result => result.attempt_id === attempt.attempt_id).at(-1);
    if (latest) controls.append(action(label, async () => {
      await api(`/v1/results/${encodeURIComponent(latest.result_id)}/verifications`, { axis: 'technical' });
    }));
  };
  if (finished) {
    if (task.lifecycle === 'COMPLETED' && attempt.execution_state === 'RESULT_RECEIVED') {
      controls.append(el('p', {}, '最近一次核验的结果已保存，不代表现场持续正常。'));
      verifyLatest('重新核验维护结果');
    }
    return controls;
  }
  if (attempt.execution_state === 'WAITING_HANDOFF' && pack.status === 'WAITING_APPROVAL') {
    const grant = el('input', { maxlength: 200 });
    controls.append(field('已获授权编号', grant), action('登记维护授权', async () => {
      await api(endpoint + '/approval', { authorization_ref: needed(grant.value, '请填写已有本机授权编号。'),
        expected_version: pack.version });
    }));
  } else if (attempt.execution_state === 'WAITING_HANDOFF' && pack.status === 'APPROVED') {
    const version = el('input', { maxlength: 200 });
    controls.append(field('交付目标版本', version), action('确认已交出维护任务包', async () => {
      await api(endpoint + '/handoff-declarations', {
        claim: 'copiedByUser', target_version: needed(version.value, '请填写与执行者约定的目标版本。'),
        channel: 'manual-file', actor: attempt.data_origin === 'live' ? 'user' : 'test-user',
        expected_version: pack.version,
      });
    }));
  } else if (attempt.execution_state === 'HANDOFF_DECLARED') {
    const resultFile = el('input', { type: 'file', accept: '.json,application/json' });
    controls.append(field('维护结果 JSON', resultFile), action('导入维护结果', async () => {
      const file = resultFile.files?.[0];
      if (!file) throw new Error('请选择维护结果 JSON。');
      if (file.size > 262144) throw new Error('维护结果超过服务的请求大小限制。');
      const result: unknown = JSON.parse(await file.text());
      if (!result || typeof result !== 'object' || Array.isArray(result))
        throw new Error('维护结果必须为 JSON 对象。');
      await api(endpoint + '/results', { result, data_origin: attempt.data_origin });
    }));
  } else if (attempt.execution_state === 'RESULT_RECEIVED') {
    verifyLatest('运行维护技术核验');
    const latest = task.results.filter(result=>result.attempt_id===attempt.attempt_id).at(-1);
    const failed = latest?.verifications.filter(v=>v.axis==='technical').at(-1);
    if (failed?.outcome==='FAIL') {
      controls.append(el('p',{},'复核仍使用本轮结果；返工会新开一轮，旧证据保留。新任务包须重新登记授权，不会自动执行。'),
        action('发起下一轮返工',async()=>{
          const id = failed.verification_id;
          await api<Attempt>('/v1/tasks/'+encodeURIComponent(task.task_id)+'/attempts',
            {idempotency_key:'work-rework:'+id, base_fingerprint:id});
        }));
    }
  }
  return controls;
}

function bytesBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

async function importImage(project: Project, file: File): Promise<AssetRecord> {
  if (!['image/jpeg', 'image/png'].includes(file.type) || !file.size || file.size > 32 * 1024 * 1024)
    throw new Error('请选择 32 MiB 以内的 PNG 或 JPEG 原件。');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const key = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
  const { asset } = await api<{asset: AssetRecord}>(`/projects/${project.root_path}/assets`,
    { idempotency_key: key, content_base64: bytesBase64(bytes) });
  if (asset.sha256 !== 'sha256:' + key) throw new Error('保存后的原件与所选文件摘要不一致。');
  return asset;
}

type MarkAsset = { id: string; version_id: string; sha256: string };
type PlanMarkRef = { kind: string; id: string; sha256: string };
function regionEditor(image: HTMLImageElement, label: string, readOnly = false) {
  const marker = el('span', { class: 'handoff-mark-outline', hidden: true, 'aria-hidden': 'true' });
  image.draggable = false;
  const frame = el('div', { class: 'handoff-mark-frame' }, image, marker);
  const names = ['左', '上', '宽', '高'];
  const inputs = names.map(name => el('input', { type: 'number', min: 0, max: 100, step: 0.01,
    'aria-label': label + ' · ' + name + ' %' }));
  const note = el('p', { class: 'handoff-mark-hint', role: 'status' }, '');
  const read = () => {
    if (inputs.every(input => input.value === '' && !input.validity.badInput)) return null;
    const [x, y, width, height] = inputs.map(input => input.valueAsNumber);
    if (inputs.some(input => !input.validity.valid) || x === undefined || y === undefined ||
        width === undefined || height === undefined || ![x,y,width,height].every(Number.isFinite) ||
        x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > 100 || y + height > 100)
      throw new Error('圈选需填完整，尺寸必须大于零且不能超出原件。');
    return { x, y, width, height };
  };
  const paint = () => {
    try {
      const box = read(); marker.hidden = !box; note.textContent = '';
      if (box) {
        marker.style.left = box.x + '%'; marker.style.top = box.y + '%';
        marker.style.width = box.width + '%'; marker.style.height = box.height + '%';
      }
    } catch (error) { marker.hidden = true; note.textContent = errMsg(error); }
  };
  inputs.forEach(input => input.addEventListener('input', paint));
  const point = (event: PointerEvent) => {
    const b = image.getBoundingClientRect();
    const bound = (n: number) => Math.round(Math.max(0, Math.min(100, n)) * 100);
    return [bound(100 * (event.clientX-b.left)/b.width), bound(100 * (event.clientY-b.top)/b.height)] as const;
  };
  let start: {id:number; x:number; y:number} | null = null;
  image.addEventListener('pointerdown', event => {
    if (readOnly || event.button !== 0 || !image.complete || !image.naturalWidth) return;
    const [x,y] = point(event); start = { id:event.pointerId,x,y };
    image.setPointerCapture(event.pointerId); event.preventDefault();
  });
  const update = (event: PointerEvent) => {
    if (!start || start.id !== event.pointerId) return;
    const [x,y] = point(event);
    if (x === start.x || y === start.y) return;
    [Math.min(x,start.x),Math.min(y,start.y),Math.abs(x-start.x),Math.abs(y-start.y)]
      .forEach((v,i) => { inputs[i]!.value=String(v/100); });
    paint();
  };
  image.addEventListener('pointermove', update);
  image.addEventListener('pointerup', event => { update(event); if (start?.id === event.pointerId) start = null; });
  image.addEventListener('pointercancel', event => { if (start?.id === event.pointerId) start = null; });
  const clear = () => { inputs.forEach(input => { input.value=''; }); paint(); };
  const controls = el('div', { class: 'handoff-mark-controls' }, el('p', {}, '拖出一个框，或键盘输入百分比。'),
    el('div', { class: 'handoff-mark-values' }, ...inputs.map((input,i) => field(names[i]+' %',input))),
    note, el('button', { type: 'button', class: 'ghost-btn', onclick: clear }, '清除圈选'));
  const restore = (box: MarkBounds) => {
    [box.x,box.y,box.width,box.height].forEach((v,i)=>{inputs[i]!.value=String(v);});
    paint();
  };
  if (readOnly) frame.classList.add('handoff-mark-readonly');
  return { frame, controls, read, restore };
}
type MarkBounds = { x:number; y:number; width:number; height:number };
const markPrefix = '圈选标注（原件坐标 %）：';
function markText(identity: Record<string, string | number>, bounds: MarkBounds) {
  return markPrefix + JSON.stringify({ ...identity, bounds_pct: bounds });
}
function recoverMark(detail: string, identity: Record<string,string>) {
  const offset = detail.lastIndexOf('\n\n' + markPrefix);
  if (offset < 0) return null;
  try {
    const saved = JSON.parse(detail.slice(offset+2+markPrefix.length));
    if (!saved || Object.entries(identity).some(([k,v])=>saved[k]!==v)) return null;
    const box: MarkBounds | undefined = saved.bounds_pct;
    if (!box || ![box.x,box.y,box.width,box.height].every(Number.isFinite) || box.x<0 || box.y<0 ||
        box.width<=0 || box.height<=0 || box.x+box.width>100 || box.y+box.height>100) return null;
    return { box, note:detail.slice(0,offset) };
  } catch { return null; }
}
/** Task-first landing; all execution still belongs to existing work records / handoffs. */
export async function renderTaskStart(target: HTMLElement): Promise<void> {
  const s = { design: true, nonce: 0 };
  const say = el('p',{role:'status','aria-live':'polite',class:'awl-start-status'},'');
  const recent = el('nav',{'aria-label':'近期任务',class:'awl-start-recent'},el('p',{},'正在读回任务…'));
  const recentTitle=el('h3',{},'最近');
  const projectResume=el('div',{'aria-label':'当前项目任务',hidden:true});
  const projectPick = el('select',{'aria-label':'任务项目'});
  const tool = el('select',{'aria-label':'外部工具或交接方式'});
  const ask = el('textarea',{'aria-label':'任务描述',rows:4,maxlength:850,placeholder:'说清楚要做什么，可用 @ 选取项目参考'});
  const title = el('h2',{},'今天要做什么？');
  const reference = el('div',{class:'awl-start-refs',hidden:true});
  const pickedList = el('div',{class:'awl-start-picks','aria-label':'已选参考'});
  const picked = new Map<string,AssetRecord>();
  const importing = new Set<string>();
  let projects: Project[] = [];
  let ledgerRows: TaskRow[] | null = null;
  let modeChosen = false;
  let registryReady = false;
  let projectBusy = false;
  let projectUncertain = false;
  let draftPlan: {key:string;id:string;revision:number} | undefined;
  const design = el('button',{type:'button','aria-pressed':'true'},'设计协作');
  const work = el('button',{type:'button','aria-pressed':'false'},'工作与维护');
  const help = el('p',{class:'awl-start-boundary'},'生成任务交接，实际制作在外部软件完成。');
  const launchHint = el('small',{});
  const localHost = () => s.design && tool.value.startsWith('本机 ') ? startingHost(tool.value.slice(3)) : undefined;
  function updateLaunchHint() {
    launchHint.textContent = localHost() ? '先创建任务，再检查本机软件。不会自动启动。' : '人工交接 · 不会自动启动外部工具。';
  }
  tool.onchange = () => { updateLaunchHint(); detail.hidden = true; };
  const detail = el('aside',{class:'awl-start-readout',hidden:true,'aria-label':'交接预览'});
  const activeProject = () => projects.find(p=>p.project_id===projectPick.value);
  const pageStillHere = () => screen.isConnected;
  const closeRefs = () => { reference.hidden=true; reference.replaceChildren(); s.nonce++; };
  function refreshPicks() {
    pickedList.replaceChildren(...[...picked.values()].map((asset,i)=>el('button',{type:'button',
      title:asset.id,'aria-label':`移除参考 ${i+1}`,onclick:()=>{picked.delete(asset.id);refreshPicks();}},
      '@参考 '+(i+1)+' ×')));
  }
  function refreshProjectPick(candidate = projectPick.value) {
    const available=projects.filter(p=>p.source===(s.design?'design':'work'));
    projectPick.replaceChildren(option('',available.length?'选择项目':'还没有此类项目'),
      ...available.map(p=>option(p.project_id,p.display_name)));
    projectPick.value = available.some(p=>p.project_id===candidate) ? candidate : available.length===1 ? available[0]!.project_id : '';
  }
  const projectName = el('input', {type:'text',maxlength:120,placeholder:'例如 品牌视觉或产品维护'});
  const projectRoot = el('input', {type:'text',maxlength:1024,placeholder:'运行工作台的电脑上，已有文件夹的路径'});
  const rootField = field('本机项目路径',projectRoot);
  const saveProject = el('button',{type:'submit',class:'primary-btn'},'保存项目');
  const cancelProject = el('button',{type:'button',class:'ghost-btn',onclick:()=>{
    projectForm.hidden=true; addProject.focus();
  }},'取消');
  const addProject = el('button',{type:'button',class:'ghost-btn',hidden:true,'aria-expanded':'false',
    'aria-controls':'awl-start-project-form',onclick:()=>{
    projectForm.hidden=!projectForm.hidden;
    addProject.setAttribute('aria-expanded',String(!projectForm.hidden));
    if(!projectForm.hidden) projectName.focus();
  }},'新建项目');
  cancelProject.addEventListener('click',()=>addProject.setAttribute('aria-expanded','false'));
  const projectMessage = el('p',{role:'status','aria-live':'polite'});
  const projectForm = el('form',{id:'awl-start-project-form',class:'awl-start-project-form',hidden:true},
    field('项目名称',projectName),rootField,el('div',{},saveProject,cancelProject),projectMessage);
  projectForm.onsubmit = async (event) => {
    event.preventDefault();
    if(!registryReady||projectBusy) return;
    const source=s.design?'design':'work';
    const name=projectName.value.trim();
    const root=projectRoot.value.trim();
    if(!projectUncertain&&!name){projectMessage.textContent='请填写项目名称。';projectName.focus();return;}
    if(!projectUncertain&&source==='work'&&!root){projectMessage.textContent='请填写本机已有项目文件夹的路径。';projectRoot.focus();return;}
    const checking=projectUncertain;
    projectBusy=true;
    saveProject.disabled=cancelProject.disabled=addProject.disabled=submit.disabled=true;
    projectMessage.textContent=projectUncertain?'正在重新核对项目…':'正在保存本机项目…';
    try {
      if(projectUncertain) {
        const refreshed=await api<{unified:Project[]}>('/v1/projects');
        if(!Array.isArray(refreshed.unified)) throw new Error('项目列表未读回。');
        projects=refreshed.unified;
        refreshProjectPick();
        refreshProjectGroups();
        renderProjectTasks();
        projectUncertain=false;
        projectMessage.textContent='项目列表已刷新。请先查看是否已有该项目，再决定是否保存。';
        return;
      }
      const created=await api<Project>('/v1/projects',{name,source,...(source==='work'?{root_path:root}:{})});
      if(!created?.project_id||created.source!==source) throw new WriteOutcomeUnknownError('创建结果未读回。');
      if(!pageStillHere())return;
      projects=[...projects.filter(p=>p.project_id!==created.project_id),created];
      refreshProjectGroups();
      if(s.design===(source==='design')) {
        refreshProjectPick(created.project_id);
        projectPick.dispatchEvent(new Event('change'));
        projectName.value=projectRoot.value='';
        projectForm.hidden=true;
        addProject.setAttribute('aria-expanded','false');
        ask.focus();
      }
      say.textContent='已新建项目「'+created.display_name+'」，现在可以创建任务。';
    }catch(error){
      const refusal=error instanceof Error && 'serviceEnvelope' in error;
      // A response lost before headers can still follow a successful local commit.
      if(!checking && (error instanceof WriteOutcomeUnknownError || !refusal)) projectUncertain=true;
      projectMessage.textContent=checking?'项目列表未读回。请再次核对，不要重复提交。':
        projectUncertain?'创建结果待核对。先刷新项目列表，不要重复提交。':
        errMsg(error).includes('WORK_PROJECT_ROOT_MISSING')?'未找到该文件夹。请确认它位于运行工作台的电脑上。':errMsg(error);
    }finally{
      projectBusy=false;
      saveProject.textContent=projectUncertain?'核对项目列表':'保存项目';
      saveProject.disabled=cancelProject.disabled=addProject.disabled=submit.disabled=false;
    }
  };
  function setMode(isDesign:boolean) {
    s.design=isDesign; closeRefs(); picked.clear(); refreshPicks(); detail.hidden=true;
    design.setAttribute('aria-pressed',String(isDesign)); work.setAttribute('aria-pressed',String(!isDesign));
    refreshProjectPick();
    rootField.hidden=isDesign;
    projectMessage.textContent='';
    const choices=isDesign?['手动交接','本机 Blender','本机 FreeCAD','Photoshop','Illustrator','Figma','Blender']:['手动交接','Codex','其他 Agent'];
    tool.replaceChildren(...choices.map(name=>option(name,name==='Blender' ? 'Blender（人工交接）' : name)));
    updateLaunchHint();
    ask.placeholder=isDesign?'例如：把展厅主墙的边框减窄，保留标题和灯光。输入 @ 可选参考。':'例如：检查工作流为何卡住，记录复现步骤和验证依据。';
    help.textContent=isDesign?'在这里说明任务，实际设计在外部工具完成。':'在这里整理维护任务，实际检查在外部工具完成。';
    picker.hidden=!isDesign;
    renderProjectTasks();
  }
  async function openRefs() {
    if(!s.design) return;
    const current=activeProject();
    if(!current) {say.textContent='先选择设计项目，再添加参考。';projectPick.focus();return;}
    reference.hidden=false;
    const nonce=++s.nonce;
    reference.replaceChildren(el('p',{},'正在读取项目参考…'));
    const currentPanel = () => nonce===s.nonce && pageStillHere() && activeProject()?.project_id===current.project_id;
    const listBox=el('div',{class:'awl-start-reflist','aria-live':'polite'},el('p',{},'正在读取项目参考…'));
    const importNotice=el('p',{role:'status','aria-live':'polite'});
    const file=el('input',{type:'file',accept:'image/png,image/jpeg','aria-label':'新参考图'});
    const add=(asset:AssetRecord) => {
      if(picked.size>=4&&!picked.has(asset.id)) {
        importNotice.textContent='一次最多附 4 张参考，请先移除一张。';
        return false;
      }
      picked.set(asset.id,asset);refreshPicks();closeRefs();ask.focus();
      say.textContent='已关联 '+picked.size+' 张参考。';
      return true;
    };
    const readAndPick=el('button',{type:'button',class:'ghost-btn',onclick:async()=>{
      if(!currentPanel()||importing.has(current.project_id)) return;
      if(picked.size>=4){importNotice.textContent='一次最多附 4 张参考，请先移除一张。';return;}
      const image=file.files?.[0];
      if(!image){importNotice.textContent='请先选择一张 PNG 或 JPEG。';file.focus();return;}
      importing.add(current.project_id);
      readAndPick.disabled=file.disabled=true;
      importNotice.textContent='正在保存到本机项目…';
      try {
        const asset=await importImage(current,image);
        if(currentPanel()) add(asset);
      }catch(error){if(currentPanel()) importNotice.textContent=errMsg(error);}
      finally {
        importing.delete(current.project_id);
        readAndPick.disabled=file.disabled=false;
      }
    }},'导入并引用');
    reference.replaceChildren(
      el('div',{class:'awl-start-refhead'},el('strong',{},'项目参考'),el('button',{type:'button',onclick:closeRefs},'关闭')),
      el('div',{class:'awl-start-refimport'},field('从本机选择 PNG 或 JPEG',file),readAndPick,importNotice),
      listBox);
    try {
      const r=await api<{assets:AssetRecord[]}>(`/projects/${current.root_path}/assets`);
      if(!currentPanel()) return;
      if(!Array.isArray(r.assets)) throw new Error('项目参考未读回。');
      const list=r.assets.filter(a=>['image/png','image/jpeg'].includes(a.media_type));
      listBox.replaceChildren(...(list.length?list.map((asset,i)=>el('button',{type:'button',
        onclick:()=>{add(asset);}},`添加参考 ${i+1} · ${asset.width} × ${asset.height} · ${asset.sha256.slice(-8)}`))
        :[el('p',{},'这个项目还没有可引用的图片。')]));
    } catch(error) {
      if(currentPanel()) listBox.replaceChildren(el('p',{},errMsg(error)));
    }
  }
  const picker=el('button',{type:'button',class:'ghost-btn',onclick:()=>{void openRefs();}},'@ 参考');
  ask.addEventListener('keydown',event=>{
    if(event.key==='@'&&s.design){event.preventDefault();void openRefs();}
    if(event.key==='Escape'&&!reference.hidden){closeRefs();}
  });
  design.onclick=()=>{modeChosen=true;setMode(true);}; work.onclick=()=>{modeChosen=true;setMode(false);};
  projectPick.onchange=()=>{picked.clear();refreshPicks();closeRefs();detail.hidden=true;renderProjectTasks();};
  const preview=el('button',{type:'button',class:'ghost-btn',onclick:()=>{
    if(!detail.hidden){detail.hidden=true;return;}
    detail.hidden=false;
    detail.replaceChildren(
      el('div',{class:'awl-start-refhead'},el('h3',{},'交接预览'),
        el('button',{type:'button',class:'ghost-btn',onclick:()=>{detail.hidden=true;}},'关闭')),
      el('p',{},ask.value.trim()||'还没有填写任务。'),
      el('p',{},'预定执行工具：'+tool.value),
      el('p',{},picked.size?'关联 '+picked.size+' 张参考':'未关联参考'),
      el('small',{},'仅供预览，不会发送或运行外部工具。'));
  }},'预览交接');
  const submit=el('button',{type:'button',class:'primary-btn',onclick:async()=>{
    submit.disabled=true;
    try {
      const project=activeProject();
      if(!project||project.source!==(s.design?'design':'work')) throw new Error('请先选择任务项目。');
      if(importing.has(project.project_id)) throw new Error('参考正在保存，完成后再创建任务。');
      const request=needed(ask.value,'请先描述任务。');
      const mode=s.design?'design':'work';
      const toolName=tool.value;
      const targetName=request.split(/\r?\n/)[0]!.slice(0,100);
      const host = localHost();
      const materials=[host ? '执行方式：本机 ' + host + '（手动启动）' : '执行方式：人工交接 · ' + toolName,request].join('\n');
      const refs=[...picked.values()];
      say.textContent='正在保存本机任务…';
      let inputRefs:Record<string,unknown>[];
      let pin:Record<string,unknown>={};
      if(mode==='design'){
        const key=JSON.stringify([project.project_id,request,refs.map(a=>[a.id,a.version_id,a.sha256])]);
        if(draftPlan?.key!==key){
          const saved=await api<{plan:{plan_id:string;revision:number}}>(
            `/projects/${project.root_path}/assistance-plans`,{
              objective:request,output_type:'STORYBOARD',created_by:'user',neutral_creative:null,brand_constraints:[],
              role_constraints:[],lens:null,sound:null,references:refs.map(asset=>({kind:'ASSET',id:asset.id})),
              external_steps:[],known_gaps:[],limits:[],
            });
          draftPlan={key,id:saved.plan.plan_id,revision:saved.plan.revision};
        }
        const bound=draftPlan;
        const snap=await api<{document:{references:PlanMarkRef[]}}>(
          `/projects/${project.root_path}/assistance-plans/${bound.id}/revisions/${bound.revision}`);
        if(snap.document.references.length!==refs.length || refs.some(a=>!snap.document.references
          .some(r=>r.kind==='ASSET'&&r.id===a.id&&r.sha256===a.sha256))) throw new Error('参考发生变化，未创建任务。请重选参考。');
        inputRefs=[{kind:'design_plan_ref',design_project_id:project.root_path,plan_id:bound.id}];
        pin={revision_policy:'IMMUTABLE_PIN',plan_revision:bound.revision};
      }else inputRefs=[{kind:'work_project',project_id:project.project_id}];
      const created=await api<TaskRow>('/v1/tasks',{
        project_id:project.project_id,kind:mode,title:targetName,input_refs:inputRefs,
        acceptance:{delivery:request,materials,professional_required:mode==='design',data_origin:project.data_origin,
          ...(mode==='design'?{returned_asset_required:true}:{}),...(host?{preferred_local_host:host}:{}),...pin},
      });
      draftPlan=undefined;
      if(pageStillHere()) window.location.hash=mode==='design'?
        pageLink(project.project_id,created.task_id):recordLink(project.project_id,created.task_id);
    } catch(error){say.textContent=errMsg(error);}
    finally{submit.disabled=false;}
  }},'创建交接任务');
  const grouped = el('nav',{'aria-label':'项目分组',class:'awl-start-groups'});
  const taskHref=(row: TaskRow)=>row.kind==='design'?pageLink(row.project_id,row.task_id):recordLink(row.project_id,row.task_id);
  function renderProjectTasks(){
    if(!ledgerRows)return;
    const active=activeProject();
    recentTitle.textContent=active?'项目近期任务':'最近';
    projectResume.hidden=!active;
    grouped.querySelectorAll<HTMLButtonElement>('button[data-project]').forEach(control=>
      control.setAttribute('aria-pressed',String(control.dataset.project===active?.project_id)));
    const rows=ledgerRows.filter(row=>(row.kind==='design'||isWorkRecord(row))&&
      (active?row.project_id===active.project_id:projects.some(p=>p.project_id===row.project_id)));
    recent.replaceChildren(...(rows.length?rows.slice(0,7).map(t=>el('a',{href:taskHref(t)},
      el('strong',{},t.title),el('small',{},lifecycleLabels[t.lifecycle]??'状态未识别'))):[el('p',{},'暂无任务')]));
    if(!active){projectResume.replaceChildren();return;}
    const live=rows.find(row=>row.lifecycle==='ACTIVE')??rows.find(row=>row.lifecycle==='READY'||row.lifecycle==='DRAFT');
    if(!live){
      projectResume.replaceChildren(el('small',{},rows.length?
        '「'+active.display_name+'」暂无进行中或待开始的任务。历史记录仍在项目近期任务。':
        '「'+active.display_name+'」还没有任务，可在下方描述第一个任务。'));
      return;
    }
    projectResume.replaceChildren(
      el('a',{href:taskHref(live),class:'ghost-btn'},'打开'+(lifecycleLabels[live.lifecycle]??'')+'任务：'+live.title),
      el('small',{},'项目：'+active.display_name+'。只打开记录，不会自动执行。'));
  }
  function refreshProjectGroups() {
    grouped.replaceChildren(...(projects.length?projects.slice(0,8).map(p=>el('button',{type:'button','data-project':p.project_id,
      'aria-pressed':String(activeProject()?.project_id===p.project_id),onclick:()=>{
      modeChosen=true;
      if(p.project_id!==projectPick.value){
        if(s.design!==(p.source==='design'))setMode(p.source==='design');
        projectPick.value=p.project_id;
        projectPick.dispatchEvent(new Event('change'));
      }
    }},el('span',{'aria-hidden':'true'},'▱'),p.display_name)):[el('p',{},'暂无项目')]));
  }
  const newTask=el('button',{type:'button',class:'awl-start-new',onclick:()=>ask.focus()},'＋ 新建任务');
  const samples=[
    ['准备一份设计交接说明', true, '整理这张参考图的修改要求，列清需要保留的元素和验收标准。'],
    ['检查工作流卡在哪里', false, '检查这条工作流卡在哪一步，记录复现方式和验证结果。'],
    ['清点本周交付与返稿', true, '整理现有成果，列出已收到的版本、仍待修改的内容和待审项。'],
  ] as const;
  const sampleList=el('div',{class:'awl-start-samples','aria-label':'任务示例'},...samples.map(([caption,mode,body])=>
    el('button',{type:'button',onclick:()=>{
      if(ask.value.trim()){ask.focus();return;}
      modeChosen=true;setMode(mode);ask.value=body;ask.focus();
    }},caption,' ↗')));
  const screen=el('div',{class:'awl-start'},
    el('aside',{class:'awl-start-rail'},el('div',{class:'awl-start-brand'},el('i',{'aria-hidden':'true'},'◈'),
      el('div',{},el('strong',{},'AI-WORK-LAB'),el('small',{},'个人工作台'))),
      newTask,el('nav',{'aria-label':'工作台入口',class:'awl-start-links'},
        el('a',{href:'#/current-work'},'运行观察'),el('a',{href:'#/projects'},'项目与参考'),
        el('a',{href:'#/dashboard?overview=1'},'完整总览'),el('a',{href:'#/settings'},'设置')),
      recentTitle,recent,el('h3',{},'分组'),grouped),
    el('section',{class:'awl-start-stage'},el('div',{class:'awl-start-intro'},title),
      el('div',{class:'awl-start-modes',role:'group','aria-label':'任务类型'},design,work),projectResume,
      el('div',{class:'awl-start-composer-shell'},el('div',{class:'awl-start-composer'},ask,pickedList,reference,
        el('div',{class:'awl-start-tools'},picker,preview,tool,submit)),
        el('div',{class:'awl-start-context'},projectPick,addProject,launchHint),projectForm),
      say,sampleList,help),
    detail);
  target.replaceChildren(screen);
  setMode(true);
  submit.disabled=true;
  try {
    const [registry,ledger]=await Promise.all([
      api<{unified:Project[]}>('/v1/projects'), api<{tasks:TaskRow[]}>('/v1/tasks'),
    ]);
    if(!Array.isArray(registry.unified)||!Array.isArray(ledger.tasks)) throw new Error('项目或任务未读回。');
    projects=registry.unified;
    ledgerRows=[...ledger.tasks].sort((a,b)=>(b.updated_at??'').localeCompare(a.updated_at??'')||
      a.task_id.localeCompare(b.task_id));
    refreshProjectGroups();
    const onlyWork=projects.length>0&&projects.every(p=>p.source==='work');
    setMode(!modeChosen&&onlyWork?false:s.design);
    registryReady=true;
    addProject.hidden=false;
    submit.disabled=false;
  }catch{recent.replaceChildren(el('p',{},'任务未读回'));say.textContent='未能读回项目或任务。当前无法确认是否有在办任务。';}
}

function taskNavigation() {
  return el('div',{class:'awl-task-navigation'},
    el('a',{href:'#/dashboard',class:'awl-task-brand'},el('i',{'aria-hidden':'true'},'◈'),
      el('span',{},el('strong',{},'AI-WORK-LAB'),el('small',{},'个人工作台'))),
    el('a',{href:'#/dashboard',class:'awl-task-new'},'＋ 新建任务'),
    el('nav',{'aria-label':'任务工作台导航'},
      el('a',{href:'#/current-work'},'运行观察'),el('a',{href:'#/projects'},'项目与参考')));
}
export async function renderHandoffs(target: HTMLElement): Promise<void> {
  const view=el('div',{class:'awl-task-page'});
  target.append(view);
  await renderTaskHandoffs(view);
}
async function renderTaskHandoffs(target: HTMLElement): Promise<void> {
  const routeHash = window.location.hash;
  const params = new URLSearchParams(routeHash.split('?')[1]);
  const { unified } = await api<{ unified: Project[] }>('/v1/projects');
  if (!Array.isArray(unified)) {
    target.append(el('h2', {}, '任务交接'), ...shapeNoticeRows({ [SHAPE_MISSING]: ['unified'] }));
    return;
  }
  if (params.get('workCreate') === '1') {
    target.append(el('div',{class:'awl-task-split'},
      el('aside',{class:'awl-task-rail'},taskNavigation()),
      el('div',{class:'awl-task-record'},workTaskForm(unified, params.get('project')))));
    return;
  }
  const recordId = params.get('record');
  if (recordId !== null) {
    const project = unified.find(row => row.project_id === params.get('project'));
    const back = el('a', { href: '#/dashboard' }, '返回总览');
    if (!project) {
      target.append(section('工作任务记录', el('p', {}, '未找到链接中的项目。'), back));
      return;
    }
    const task = await api<Task>(`/v1/tasks/${encodeURIComponent(recordId)}`);
    if (task.task_id !== recordId || task.project_id !== project.project_id || !isWorkRecord(task)) {
      target.append(section('工作任务记录', el('p', {}, '此任务不属于链接中的工作记录。'), back));
      return;
    }
    const fromGovernance=governanceQuery(params);
    if(fromGovernance?.project===project.project_id){
      back.href=governanceLink(fromGovernance);
      back.textContent='返回项目治理';
    }
    const support = await api<CompletionReadback>(
      `/v1/tasks/${encodeURIComponent(task.task_id)}/completion`);
    const state = support.supported ? '当前完成依据已读回' : support.historical_fact
      ? '有历史通过记录，当前完成依据不足' : '当前完成依据不足';
    const lifecycleState = task.lifecycle === 'COMPLETED' && support.supported !== true
      ? '当前完成依据不足' : lifecycleLabels[task.lifecycle] ?? task.lifecycle;
    const evidenceMode=params.has('governanceEvidence');
    const workControls = evidenceMode?null:await workHandoffControls(task);
    const auditControls:HTMLElement[]=[];
    if(task.attempts.some(attempt=>attempt.pack_ref?.flavor==='ordinary_work_brief')){
      const status=el('p',{role:'status','aria-live':'polite'});
      const download=el('button',{type:'button',class:'ghost-btn',onclick:async()=>{
        download.disabled=true;status.textContent='正在读取账本…';
        const endpoint='/v1/projects/'+encodeURIComponent(project.project_id)+'/tasks/'+encodeURIComponent(task.task_id)
          +'/ordinary-audit?revision='+encodeURIComponent(task.revision);
        try{
          const report=await api<{document:{schema:string; project_id:string; task_id:string; task_revision:number};
            canonical_document_sha256:string}>(endpoint);
          if(report.document.schema!=='awl/ordinary-audit/v1' || report.document.project_id!==project.project_id
              || report.document.task_id!==task.task_id || report.document.task_revision!==task.revision
              || !/^[0-9a-f]{64}$/.test(report.canonical_document_sha256)) throw new Error('ORDINARY_AUDIT_TASK_CHANGED');
          if(download.isConnected){
            downloadFile(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}),
              'AIWORKLAB-'+task.task_id+'-ordinary-audit.json');
            status.textContent='已生成本机审计摘要，未发送。';
          }
        }catch(error){
          const code=errMsg(error);
          status.textContent=code.includes('ORDINARY_AUDIT_TASK_CHANGED')?'任务已变化，请刷新后再下载。':
            code.includes('ORDINARY_AUDIT_EXPORT_LIMIT')?'记录超过单次下载上限；没有生成不完整的摘要。':
              '无法读取完整摘要，本次未生成文件。';
        }finally{download.disabled=false;}
      }},'下载常规任务审计摘要');
      auditControls.push(fold('本机审计摘要',
        el('p',{},'仅下载当前账本摘要：区分本轮与历史轮，含记录编号和指纹，不含人名、路径、说明原文或文件内容。不是来源认证、签收或验收。'),
        download,status));
    }
    const { delivery, materials } = task.acceptance;
    const workBrief = delivery || materials ? section('任务要求',
      ...(materials ? [el('h4', {}, '复现与材料'), el('p', { style: 'white-space: pre-wrap;' }, materials)] : []),
      ...(delivery ? [el('h4', {}, '验收要求'), el('p', { style: 'white-space: pre-wrap;' }, delivery)] : []),
      el('button', { type: 'button', class: 'ghost-btn', onclick: () => {
        const body = `# ${task.title}\n\n## 复现与材料\n${materials || '未填写'}\n\n## 验收要求\n${delivery || '未填写'}\n`;
        downloadFile(new Blob([body], { type: 'text/markdown' }), `AIWORKLAB-${task.task_id}-brief.md`);
      } }, '下载任务说明')) : null;
    const pinnedEvidence=selectedGovernanceEvidence(task,params);
    const restorationRequested=params.has('restoreFromStop');
    const pinnedStop=restorationRequested?selectedStoppedBasis(task,params):null;
    const restorationOption=el('div');
    const resultPanels = task.results.map((result, index) => {
      const recentSourceReviews=latestOrdinaryReviewByRow(result);
      const isCurrentOrdinaryResult=result.raw.schema==='awl/ordinary-receipt/v1'
        && result.attempt_id===task.current_attempt_id && index===task.results.length-1;
      const verificationRows = result.verifications.map(review => el('li', {},
        el('strong', {}, review.checks?.ordinary_disposition ?
          (review.checks.ordinary_disposition==='STOP_WITHOUT_ACCEPTANCE'?'本机停止跟进 · 未验收':'本机恢复跟进 · 未验收') :
          review.checks?.ordinary_rework_requested ? '本机要求返工 · 未发送或验收' :
          review.checks?.ordinary_source_review ?
          '人工来源复核声明 · '+(ordinaryReviewLabels[review.checks.ordinary_source_review]??'结论无法识别') :
          typeof review.checks?.ordinary_byte_match==='boolean' ?
          '文件字节 · '+(review.checks.ordinary_byte_match?'一致（来源仍未核验）':'不一致') :
          `${review.axis === 'technical' ? '技术核验' : '专业验收'} · ${review.outcome}`),
        ...(review.checks?.ordinary_source_review && typeof review.checks.evidence_index==='number' ?
          [el('small',{},!isCurrentOrdinaryResult?'历史轮次声明':
            recentSourceReviews.get(review.checks.evidence_index)?.verification_id===review.verification_id?
              '该条证据最近的来源复核声明':'该条证据较早的来源复核声明')] : []),
        el('p', {}, review.detail),
        ...(review.checks?.ordinary_rework_snapshot?.last_verification_id?[el('small',{},'退回时所见的最后一条核验或跟进记录：'+review.checks.ordinary_rework_snapshot.last_verification_id)]:[]),
        ...(review.checks?.reviewed_through_verification_id?[el('small',{},'做此跟进决定时所见的最后一条记录：'+review.checks.reviewed_through_verification_id)]:[]),
        ...(review.checks?.previous_source_review_id?[el('small',{},'承接上一条复核记录：'+review.checks.previous_source_review_id)]:[]),
        ...(review.checks?.declared_reviewer?[el('small',{},'声明复核人：'+review.checks.declared_reviewer+'（身份未验证）')]:[]),
        ...(typeof review.checks?.evidence_index==='number'?[el('small',{},
          result.raw.evidence?.[review.checks.evidence_index]?.label??'证据条目未读回')]:[]),
        ...(review.evidence_refs ?? []).map(ref => el('small', {}, ref))));
      let byteControls:HTMLElement[] = [];
      const exactEvidence=pinnedEvidence?.resultId===result.result_id?pinnedEvidence:undefined;
      const byteRows=(result.raw.evidence??[]).map((row,index)=>({row,index})).filter(({row,index})=>
        (row.role==='historical_declared'||row.role==='current_rerun')&&
        (!evidenceMode||(exactEvidence?.index===index&&/^[0-9a-f]{64}$/.test(row.sha256??''))));
      if(result.raw.schema==='awl/ordinary-receipt/v1' && byteRows.length && task.lifecycle!=='ARCHIVED'){
        const select=el('select',{},...byteRows.map(({row,index})=>option(String(index),row.label+' · '+evidenceRoles[row.role])));
        if(pinnedEvidence?.resultId===result.result_id && byteRows.some(row=>row.index===pinnedEvidence.index))
          select.value=String(pinnedEvidence.index);
        const file=el('input',{type:'file'});
        const status=el('p',{role:'status','aria-live':'polite'});
        const form=el('fieldset',{'aria-label':'核对证据字节'},
          el('legend',{},'核对证据字节'),
          el('p',{},'仅核对你所选文件的字节（最多 1 MiB）；文件不留存，不验证来源，不判任务完成。'),
          field('证据条目',select),field('选择用于核对的文件',file),status);
        form.append(el('button',{type:'button',onclick:async()=>{
          const chosen=file.files?.[0];
          const selected=Number(select.value);
          if(!chosen||chosen.size>1024*1024){status.textContent='请选择不超过 1 MiB 的文件。';return;}
          form.disabled=true; status.textContent='正在核对…';
          try{
            const bytes=new Uint8Array(await chosen.arrayBuffer());
            await api('/v1/results/'+encodeURIComponent(result.result_id)+'/verifications',{
              axis:'ordinary_bytes',subject_sha256:result.content_sha256,evidence_index:selected,
              sample_base64:bytesBase64(bytes),
            });
            if(form.isConnected)window.dispatchEvent(new Event('hashchange'));
          }catch(error){status.textContent=errMsg(error);}
          finally{form.disabled=false;}
        }},'核对文件字节'));
        byteControls=[form];
      }
      const sourceControls:HTMLElement[] = [];
      const sourceRows=result.raw.evidence??[];
      if(isCurrentOrdinaryResult && sourceRows.length && task.lifecycle==='ACTIVE'&&(!evidenceMode||exactEvidence)){
        const item=el('select',{},...sourceRows.flatMap((row,i)=>!evidenceMode||exactEvidence?.index===i?
          [option(String(i),row.label+' · '+evidenceRoles[row.role])]:[]));
        const hasClaim=!evidenceMode||exactEvidence?.row.role==='historical_declared'||exactEvidence?.row.role==='current_rerun';
        const judgement=el('select',{}, option('','请选择'),option('INSUFFICIENT','材料不足'),
          ...(hasClaim?[option('SUPPORTS_CLAIM','所见材料支持该条来源声明'),
            ...(!evidenceMode||exactEvidence?.row.source_event?[option('CONTRADICTS_CLAIM','所见材料与该条来源声明矛盾')]:[])]:[]));
        const person=el('input',{maxlength:120});
        const note=el('input',{maxlength:1200,placeholder:'写出对照的来源渠道、原始事件或缺少的证据'});
        const notice=el('p',{role:'status'});
        const prior=el('p',{'aria-live':'polite'});
        const showPrior=()=>{
          const previous=recentSourceReviews.get(Number(item.value));
          prior.textContent=previous?.checks.ordinary_source_review?
            '该条当前复核：'+ordinaryReviewLabels[previous.checks.ordinary_source_review]+'。'+previous.detail:
            '该条证据尚无人工来源复核声明。';
        };
        item.addEventListener('change',showPrior);showPrior();
        const form=el('fieldset',{'aria-label':'人工复核证据来源'},
          el('legend',{},'人工复核证据来源'),
          el('p',{},'这是复核人的声明，不是独立认证或签字。支持某条声明前要先核对该条文件字节；来源矛盾需写出看到的对照材料，不等于字节不一致；历史缺件不能用新复验顶替。'),
          field('复核哪条证据',item),prior,field('来源复核结论',judgement),field('复核人（自填）',person),
          field('看到的材料或不足',note),notice);
        function explain(code:string):string {
          if(code.includes('ORDINARY_SOURCE_CURRENT_BYTE_MATCH_REQUIRED')) return '当前条目的最近一次字节核对必须一致。请刷新任务查阅最新结果。';
          if(code.includes('ORDINARY_SOURCE_ROLE_NOT_REVIEWABLE')) return '缺失或未核实的历史材料没有可对照的来源声明，请登记材料不足。';
          if(code.includes('ORDINARY_SOURCE_ROW_REVIEW_CHANGED')) return '这条证据已有新的复核声明，本次未登记。请刷新、查看最新声明后再决定。';
          if(code.includes('ORDINARY_SOURCE_SUBJECT_CHANGED')) return '当前结果已变化。请刷新任务并重新确认要复核的记录。';
          return code;
        }
        form.append(el('button',{type:'button',onclick:async()=>{
          const choice=judgement.value;
          const selected=Number(item.value);
          const row=sourceRows[selected];
          if(!choice||!person.value.trim()||!note.value.trim()){notice.textContent='请选择结论，填写复核人和依据。';return;}
          const supports=choice==='SUPPORTS_CLAIM';
          if((supports||choice==='CONTRADICTS_CLAIM') &&
              ((row?.role!=='historical_declared' && row?.role!=='current_rerun') ||
                (choice==='CONTRADICTS_CLAIM' && !row?.source_event))){
            notice.textContent=explain('ORDINARY_SOURCE_ROLE_NOT_REVIEWABLE');return;
          }
          const last=result.verifications.filter(v=>v.checks?.evidence_index===selected
            && typeof v.checks?.ordinary_byte_match==='boolean').at(-1);
          if(supports && last?.checks?.ordinary_byte_match!==true){
            notice.textContent=explain('ORDINARY_SOURCE_CURRENT_BYTE_MATCH_REQUIRED');return;
          }
          form.disabled=true;notice.textContent='正在登记…';
          try{
            await api('/v1/results/'+encodeURIComponent(result.result_id)+'/verifications',{
              axis:'ordinary_source_review',subject_sha256:result.content_sha256,evidence_index:selected,
              decision:choice,reviewer:person.value.trim(),statement:note.value.trim(),
              byte_check_id:supports?last?.verification_id:null,
              expected_prior_review_id:recentSourceReviews.get(selected)?.verification_id??null,
            });
            if(form.isConnected)window.dispatchEvent(new Event('hashchange'));
          }catch(error){notice.textContent=explain(errMsg(error));}
          finally{form.disabled=false;}
        }},'登记来源复核声明'));
        sourceControls.push(form);
      }
      const reworkControls:HTMLElement[]=[];
      const activeReworkAttempt=task.attempts.find(a=>a.attempt_id===task.current_attempt_id && a.attempt_id===result.attempt_id);
      if(!evidenceMode && result.raw.schema==='awl/ordinary-receipt/v1' && activeReworkAttempt
          && index===task.results.length-1 && task.lifecycle==='ACTIVE'){
        const why=el('input',{maxlength:1200});
        const status=el('p',{role:'status'});
        const localBlocker=activeReworkAttempt.ordinary_blockers?.at(-1);
        const group=el('fieldset',{},el('legend',{},'退回本轮结果'),
          el('p',{},'保留当前结果和证据，另开一轮。不会发送返工、执行任务或判通过。'),
          el('p',{},'退回依据包含此页所见的本轮阻塞、核验和跟进记录。若期间有变更，先重新查看。'),
          ...(localBlocker?.decision==='SET'&&localBlocker.category&&
              localBlocker.binding_sha256===activeReworkAttempt.pack_ref?.binding_sha256?
            [el('p',{},'当前人工阻塞：'+blockerLabels[localBlocker.category]+' · '+localBlocker.reason)]:[]),
          field('要返工的内容和原因',why),status);
        group.append(el('button',{type:'button',class:'handoff-action',onclick:async()=>{
          if(!why.value.trim()){status.textContent='请写明返工内容和原因。';return;}
          group.disabled=true;status.textContent='正在登记…';
          try{
            await api('/v1/results/'+encodeURIComponent(result.result_id)+'/ordinary-rework',{
              subject_sha256:result.content_sha256,reason:why.value.trim(),
              expected_task_revision:task.revision,expected_attempt_revision:activeReworkAttempt.revision,
              expected_last_verification_id:result.verifications.at(-1)?.verification_id??null,
            });
            if(group.isConnected)window.dispatchEvent(new Event('hashchange'));
          }catch(error){
            const code=errMsg(error);
            status.textContent=code.includes('ORDINARY_REWORK_BASIS_CHANGED')?
              '本轮阻塞、核验或跟进记录有变更，未创建新轮。请刷新查看后，再决定是否退回。':
              code.includes('ORDINARY_REWORK_SOURCE_CHANGED')?'结果已变更，请重开任务查看当前轮次。':code;
          }finally{group.disabled=false;}
        }},'退回并创建下一轮'));
        reworkControls.push(group);
      }
      const dispositionControls:HTMLElement[]=[];
      const previous=result.verifications.filter(v=>v.checks?.ordinary_disposition).at(-1);
      const archived=task.lifecycle==='ARCHIVED';
      if(!evidenceMode && result.raw.schema==='awl/ordinary-receipt/v1' && result.attempt_id===task.current_attempt_id
          && index===task.results.length-1 && (!restorationRequested||!!pinnedStop) && (task.lifecycle==='ACTIVE'
            || (archived && previous?.checks?.ordinary_disposition==='STOP_WITHOUT_ACCEPTANCE'))){
        const why=el('input',{maxlength:1200});
        const status=el('p',{role:'status'});
        const group=el('fieldset',{},el('legend',{},'本机跟进决定'),
          el('p',{},archived?'恢复同一轮的跟进，保留原结果和停止原因；不会自动执行或验收。':
            '如果不再跟进，可保留原件、未核验项和原因后归档。停止跟进不是通过验收或第三方签收。'),
          el('p',{},result.verifications.length?'依据：当前页面已读回 '+result.verifications.length+' 条核验或跟进记录。新记录出现时，本决定不会登记。':
            '本页暂没有核验或跟进记录。出现新记录后，请重新查看再决定。'),
          field('跟进决定原因',why),status);
        group.append(el('button',{type:'button',class:'ghost-btn',onclick:async()=>{
          if(!why.value.trim()){status.textContent='填写原因后再确认。';return;}
          group.disabled=true;status.textContent='正在登记…';
          try{
            await api('/v1/results/'+encodeURIComponent(result.result_id)+'/ordinary-disposition',{
              subject_sha256:result.content_sha256,expected_task_revision:task.revision,
              expected_last_verification_id:result.verifications.at(-1)?.verification_id??null,
              decision:archived?'RESUME_FOLLOW_UP':'STOP_WITHOUT_ACCEPTANCE',reason:why.value.trim(),
            });
            if(group.isConnected){
              if(pinnedStop&&fromGovernance)
                window.location.hash=recordLink(project.project_id,task.task_id)+'&'+governanceParams(fromGovernance).toString();
              else window.dispatchEvent(new Event('hashchange'));
            }
          }catch(error){
            const code=errMsg(error);
            status.textContent=code.includes('ORDINARY_DISPOSITION_EVIDENCE_CHANGED')?
              '本轮有了新核验或跟进记录，本次决定未登记。请刷新查看新记录，再决定是否继续跟进。':
              code.includes('ORDINARY_DISPOSITION_STATE_CHANGED')||code.includes('ORDINARY_DISPOSITION_SUBJECT_CHANGED')
              ?'跟进状态或结果已变更，请重开任务再确认。':code;
          }finally{group.disabled=false;}
        }},archived?'恢复跟进（不验收）':'停止跟进（不验收）'));
        if(pinnedStop?.result.result_id===result.result_id)
          restorationOption.replaceChildren(el('button',{type:'button',class:'ghost-btn',
            onclick:()=>why.focus()},'查看人工恢复选项'));
        dispositionControls.push(group);
      }
      return section(`结果 ${index + 1}`, el('p', {}, result.raw.summary || '未提供结果说明。'),
        el('small', {}, result.content_sha256),
        ...(result.raw.schema==='awl/ordinary-receipt/v1' && result.raw.evidence?.length ?
          [el('p',{},'下列来源由提交方声明，尚未核证；复验不能替代历史原件。'),
           el('ul',{},...result.raw.evidence.map(row=>el('li',{},el('strong',{},evidenceRoles[row.role]??'来源未知'),
             el('p',{},row.label),
             ...(row.reason?[el('p',{},row.reason)]:[]),
             ...(row.source_event?[el('small',{},'来源事件：'+row.source_event)]:[]),
             ...(row.sha256?[el('small',{},'声明 SHA-256：'+row.sha256)]:[]))))] : []),
        ...(result.artifact_refs?.length ? [fold('执行者提交的证据',el('ul',{},...result.artifact_refs.map(ref=>el('li',{},ref))))] : []),
        ...byteControls,
        ...sourceControls,
        ...reworkControls,
        ...dispositionControls,
        verificationRows.length ? el('ul', {}, ...verificationRows)
          : el('p', {}, '暂无核验记录。'));
    });
    const stoppedPanel=restorationRequested?el('section',{class:'handoff-card','aria-label':'本轮停止与恢复依据',tabindex:'-1'},
      el('h3',{},'本轮停止与恢复依据'),
      ...(pinnedStop?[el('h4',{},'第 '+(task.attempts.indexOf(pinnedStop.attempt)+1)+' 轮 · 停止跟进，未验收'),
        el('p',{},'停止原因：'+pinnedStop.decision.detail),
        el('p',{},'缺失/未核实原件 '+pinnedStop.missing+' 条 · 当前来源异议 '+pinnedStop.conflicts+
          ' 条 · 无人工来源复核 '+pinnedStop.unread+' 条（可重叠）'),
        el('p',{},'回执：'+pinnedStop.result.raw.summary),el('small',{},'回执 SHA-256：'+pinnedStop.result.content_sha256),
        el('p',{},'恢复只重新跟进原轮，不发送、不开始执行，也不算验收。'),restorationOption]:
        [el('p',{},'停止决定不再是本任务当前未验收记录。未定位过时操作，请返回项目治理重新查看。'),
          el('a',{href:recordLink(project.project_id,task.task_id)},'按当前记录打开任务')])):null;
    const unpinned=recordLink(project.project_id,task.task_id)+(fromGovernance?'&'+governanceParams(fromGovernance).toString():'');
    const takeoverBasis=evidenceMode?renderGovernanceEvidence(params,pinnedEvidence,unpinned):
      stoppedPanel??renderTakeoverBasis(task,params,workControls);
    const reworkBasis=currentOrdinaryReworkBasis(task);
    // Lead with the actionable current ordinary receipt, not completion accounting or prior rounds.
    // Exact pinned review/restore links keep their existing context and focus behavior.
    const latest=task.results.at(-1);
    const activeAttempt=task.attempts.find(value=>value.attempt_id===task.current_attempt_id);
    const proof=latest?.raw as (Delivery['raw'] & {attempt_id?:string;binding_sha256?:string})|undefined;
    const actionableReceipt=task.kind==='work'&&task.lifecycle==='ACTIVE'&&!takeoverBasis&&
      activeAttempt?.execution_state==='RESULT_RECEIVED'&&activeAttempt.pack_ref?.flavor==='ordinary_work_brief'&&
      latest?.attempt_id===activeAttempt.attempt_id&&proof?.schema==='awl/ordinary-receipt/v1'&&
      proof.attempt_id===activeAttempt.attempt_id&&proof.binding_sha256===activeAttempt.pack_ref.binding_sha256;
    const currentReceipt=actionableReceipt?resultPanels.pop():undefined;
    if(currentReceipt){
      currentReceipt.setAttribute('aria-label','本轮回执与核验');
      currentReceipt.children[0]?.after(el('p',{class:'view-hint'},'当前轮 · 回执已登记，未验收。先核对证据，再决定下一步。'));
    }
    const recordBody=el('div',{class:'awl-task-record'});
    target.append(el('div',{class:'awl-task-split'},el('aside',{class:'awl-task-rail'},taskNavigation()),recordBody));
    recordBody.append(el('div', { class: 'page-head' }, el('div', {}, el('h2', {}, task.title),
      el('p', {}, `${project.display_name} · ${taskKinds[task.kind]} · ${lifecycleState} · ${originLabel(project)}`)), back),
    ...(takeoverBasis?[takeoverBasis]:[]),
    ...(reworkBasis?[reworkBasis]:[]),
    ...(currentReceipt?[currentReceipt]:[]),
    section('账本完成依据', el('p', {}, state),
      ...(support.problems.length ? [el('ul', {}, ...support.problems.map(problem => el('li', {}, problem)))] : [])),
    ...(workBrief ? [workBrief] : []),
    ...(workControls ? [workControls] : []),
    ...auditControls,
    section('尝试记录', task.attempts.length ? el('ul', { class: 'list' }, ...task.attempts.map((attempt,index) =>
      el('li', { class: 'list-item' }, el('div', {}, el('strong', {}, '第 '+(index+1)+' 轮 · '+(attempt.handoff?.local_withdrawal?
          '本机交接声明已撤回':attempt.execution_state)),
        el('small', {}, attempt.attempt_id),
        ...(attempt.idempotency_key?.startsWith('work-rework:') ? [el('small',{},'返工依据：上轮技术核验 '+attempt.base_fingerprint)] : []),
        ...(attempt.idempotency_key?.startsWith('ordinary-rework:') ? [el('small',{},'常规返工依据：上轮结果的本机退回记录 '+attempt.base_fingerprint)] : []),
        ...(attempt.handoff?.actor ? [el('p',{},'人工登记者：'+attempt.handoff.actor
          + (attempt.handoff.channel ? ' · '+attempt.handoff.channel : '')
          + (attempt.handoff.target_version ? ' · 目标版本 '+attempt.handoff.target_version : '')
          + (attempt.handoff.claimed_recipient ? (attempt.handoff.local_withdrawal?' · 原声明交给 ':' · 声明交给 ')+
            attempt.handoff.claimed_recipient : '')),
          el('small',{},(attempt.handoff.declared_at??'')+' · 交接声明不代表外部已接收或已执行。')] : []),
        ...(attempt.ordinary_blockers?.length ? [
          fold('人工阻塞历史',el('ol',{},...attempt.ordinary_blockers.map(entry=>
            el('li',{},el('strong',{},entry.decision==='CLEAR'?'已解除':(entry.category?blockerLabels[entry.category]:'已登记阻塞')),
              el('p',{},entry.reason),el('small',{},entry.recorded_at),
              ...(entry.dependency_task_id?[el('small',{},'当时关联任务：'+entry.dependency_task_id)]:[]),
              ...(entry.dependency_clear_basis?[el('small',{},'解除时已记录所依据的依赖任务状态；不是验收。')]:[])))))
        ] : []),
        ...(attempt.handoff?.local_follow_ups?.length ? [
          fold('本机跟进历史',el('ol',{},...attempt.handoff.local_follow_ups.map(entry=>
            el('li',{},entry.recorded_at+' · '+(entry.decision==='SET'?'设置 '+entry.due_local:'清除跟进时间')))))
        ] : []),
        ...(attempt.handoff?.local_withdrawal ? [
          el('p',{},'本机撤回原因：'+attempt.handoff.local_withdrawal.reason),
          el('small',{},attempt.handoff.local_withdrawal.recorded_at+' · 未通知接收方、未取消外部交付。')
        ] : []),
        ...(attempt.handoff?.recipient_acknowledgment?.evidence_status==='USER_REPORTED' ? [
          el('p',{},'本机用户记录：收到 '+attempt.handoff.recipient_acknowledgment.recipient+' 的回应（身份及签字未认证）'),
          el('small',{},'回应出处：'+attempt.handoff.recipient_acknowledgment.response_reference),
          el('small',{},'登记时间：'+attempt.handoff.recipient_acknowledgment.recorded_at+' · 不代表执行或验收。'),
          ...((attempt.handoff.recipient_reference_corrections??[]).length ? [
            el('p',{},'当前回应出处：'+attempt.handoff.recipient_reference_corrections!.at(-1)!.response_reference),
            fold('回应出处更正历史', el('ol',{},...attempt.handoff.recipient_reference_corrections!.map(change=>
              el('li',{},el('p',{},change.previous_reference+' → '+change.response_reference),
                el('small',{},'原因：'+change.reason+' · '+change.recorded_at)))))
          ] : []),

        ] : [])),
        attempt.attempt_id === task.current_attempt_id ? '当前尝试' : '历史尝试')))
      : el('p', {}, '尚无尝试记录。')),
    ...(resultPanels.length ? resultPanels : currentReceipt ? [] : [section('结果', el('p', {}, '尚无结果记录。'))]));
    if(takeoverBasis)requestAnimationFrame(()=>{
      if(window.location.hash===routeHash&&takeoverBasis.isConnected)takeoverBasis.focus();
    });
    return;
  }
  const projects = unified.filter(row => row.source === 'design');
  const projectId = params.get('project');
  const designProject = params.get('designProject');
  const creating = params.get('create') === '1';
  const project = projectId !== null ? projects.find(row => row.project_id === projectId)
    : designProject !== null ? projects.find(row => row.root_path === designProject)
    : creating && projects.length > 1 ? undefined : projects[0];
  const notice = el('p', { role: 'status', 'aria-live': 'polite', class: 'handoff-notice' });
  const panel = el('fieldset', { class: 'handoff-board', 'aria-label': '任务交接' });
  const left = el('aside', { class: 'handoff-index awl-task-rail' },taskNavigation());
  const stage = el('section',{class:'awl-task-stage','aria-label':'任务内容'},
    el('div',{class:'awl-task-eyebrow'},el('h2',{},'任务交接'),notice));
  const right = el('div', { class: 'handoff-detail', id:'awl-task-inspector' });
  panel.append(left, stage);
  stage.append(right);
  target.append(el('div', { class: 'handoff-page' }, panel));

  function refresh(projectId = project?.project_id ?? '', taskId = params.get('task') ?? '', create = false) {
    if (!panel.isConnected) return;
    const next = pageLink(projectId, taskId, create);
    if (window.location.hash === next) window.dispatchEvent(new Event('hashchange'));
    else window.location.hash = next;
  }
  const action = (label: string, run: () => Promise<void>) => el('button', {
    type: 'button', class: 'handoff-action', onclick: async () => {
      if (panel.disabled) return;
      panel.disabled = true;
      notice.textContent = '正在处理…';
      try { await run(); if (notice.textContent === '正在处理…') notice.textContent = ''; }
      catch (error) { notice.textContent = errMsg(error); notice.scrollIntoView({ block: 'nearest' }); }
      finally { panel.disabled = false; }
    },
  }, label);
  const name = el('input', { maxlength: 120, placeholder: '项目名称' });
  const createProject = action('创建项目', async () => {
    const created = await api<Project>('/v1/projects', { source: 'design', name: needed(name.value, '请填写项目名称。') });
    refresh(created.project_id, '', creating);
  });
  const projectBox = el('select', { 'aria-label': '选择设计项目', onchange: () => refresh(projectBox.value, '', creating) },
    ...projects.map(p => option(p.project_id, p.display_name)));
  left.append(section('设计项目', ...(projects.length ? [projectBox] : []),
    fold('新建设计项目', field('项目名称', name), createProject)));
  if (!project) {
    if (projects.length) projectBox.selectedIndex = -1;
    right.append(el('p', {}, designProject !== null ? '未找到本项目的统一交接记录。'
      : projects.length ? '请选择现有项目。' : '创建一个设计项目，开始第一次任务交接。'));
    if (!projects.length) left.querySelector('details')!.open = true;
    return;
  }
  projectBox.value = project.project_id;
  const phaseView = el('div');
  const phaseEndpoint = `/v1/projects/${encodeURIComponent(project.project_id)}/design-state`;
  const showPhase = ({ state, allowed_transitions, modes }: DesignStateReadback) => {
    const stage = el('select', {}, option('', '仅保存模式或对象引用'),
      ...allowed_transitions.map(value => option(value, stageLabels[value] ?? value)));
    const reason = textBox('记录阶段或对象的变更原因');
    const refs = textBox('对象引用 JSON，如 {"brief":"artifact://brief-v2"}');
    const currentMode = state?.user_mode ?? 'director';
    const mode = el('select', {}, ...Object.keys(modes).map(value => option(value, modeLabels[value] ?? value)));
    mode.value = currentMode;
    const approval = el('input', { placeholder: '本机阶段签字回执' });
    const instructions = el('code');
    const modeHint = el('p');
    const history = state && fold('阶段历史与对象',
      el('ul', {}, ...state.history.map(row => el('li', {},
        `${stageLabels[row.from_stage] ?? row.from_stage} → ${stageLabels[row.to_stage] ?? row.to_stage} · ${row.reason}`))),
      el('dl', {}, ...Object.entries(state.objects).flatMap(([key, ref]) => [el('dt', {}, key), el('dd', {}, ref)])));
    if (history) history.open = modes[currentMode].disclosure === 'high';
    const review = el('div', {}, el('p', {}, '用当前工作区的数据库与签字台账运行以下命令。便携版用 runtime\\python.exe 替换 python，签字后粘贴回执。'),
      instructions, field('阶段签字回执编号', approval));
    const syncReview = () => {
      const selected = modes[mode.value];
      review.hidden = ![...modes[currentMode].human_approval_points, ...selected.human_approval_points].includes(stage.value);
      const signoff = selected.human_approval_points.length
        ? '需要阶段签字：' + selected.human_approval_points.map(value => stageLabels[value] ?? value).join('、')
        : '该模式无额外阶段签字要求。';
      modeHint.textContent = signoff + (selected.auto_quality_gate ? ' 导入成果后自动核验。' : ' 导入成果后手动核验。');
      instructions.textContent = 'python -m backend.human_approval --store <数据库> --ledger <签字台账>'
        + ` --design-project-id ${project.project_id} --target-stage ${stage.value}`;
      approval.value = '';
    };
    mode.addEventListener('change', syncReview);
    stage.addEventListener('change', syncReview);
    syncReview();

    phaseView.replaceChildren(
      el('p', {}, state ? `当前阶段 · ${stageLabels[state.stage] ?? state.stage} · r${state.revision}` : '当前阶段 · 草稿（尚未保存）'),
      field('工作模式', mode), modeHint, field('下一阶段', stage), field('变更原因', reason),
      field('对象引用（可选）', refs), review,
      action('保存项目阶段', async () => {
        let objects: unknown;
        if (refs.value.trim()) {
          try { objects = JSON.parse(refs.value); }
          catch { throw new Error('对象引用必须是有效的 JSON。'); }
        }
        if (!review.hidden && (mode.value !== currentMode || objects !== undefined))
          throw new Error('请先单独保存模式或对象引用，再为当前修订签字。');
        const update = await api<DesignStateReadback>(phaseEndpoint, {
          expected_revision: state?.revision ?? 0, reason: needed(reason.value, '请填写变更原因。'),
          ...(stage.value ? { stage: stage.value } : {}),
          ...(mode.value !== currentMode ? { user_mode: mode.value } : {}),
          ...(!review.hidden ? { approval_ref: needed(approval.value, '请填写阶段签字回执。') } : {}),
          ...(objects !== undefined ? { object_refs: objects } : {}),
        });
        showPhase(update);
        notice.textContent = '项目阶段已保存。';
      }),
      ...(history ? [history] : []),
    );
  };
  left.append(fold('设计项目阶段',
    action('读取项目阶段', async () => showPhase(await api<DesignStateReadback>(phaseEndpoint))), phaseView));

  const [listing, planList, types] = await Promise.all([
    api<{ tasks: TaskRow[] }>('/v1/tasks?project_id=' + encodeURIComponent(project.project_id)),
    api<AssistancePlanListView>(`/projects/${project.root_path}/assistance-plans?limit=100`),
    api<{output_types: {value: string; label: string}[]}>('/assistance-plan-output-types'),
  ]);
  const missing = Object.entries({ tasks: listing.tasks, plans: planList.plans, output_types: types.output_types })
    .filter(([, rows]) => !Array.isArray(rows)).map(([key]) => key);
  if (missing.length) { right.append(...shapeNoticeRows({ [SHAPE_MISSING]: missing })); return; }
  const tasks = listing.tasks.filter(row => row.kind === 'design');
  const unfinished = tasks.filter(row => !taskIsClosed(row));
  const completed = tasks.filter(row => taskIsClosed(row));
  const selected = tasks.find(row => row.task_id === params.get('task'))
    ?? (creating || params.has('task') ? undefined : unfinished.at(-1) ?? completed.at(-1));
  const list = el('nav', { 'aria-label': '项目任务', class: 'handoff-tasks' }, ...[...unfinished].reverse().concat([...completed].reverse()).map(task =>
    el('a', { href: pageLink(project.project_id, task.task_id), 'aria-current': selected === task ? 'page' : null },
      el('span',{class:'awl-task-list-title',title:task.title},task.title), el('small', {}, taskIsClosed(task) ? terminalLabels[task.lifecycle] : '进行中'))));
  left.append(section('项目待办与历史', tasks.length ? list : el('p', {}, '这个项目还没有交接任务。')));

  const plans = el('select', { 'aria-label': '交接方案' },
    ...planList.plans.map(p => option(p.plan_id, p.objective)));
  const requestedPlan = params.get('plan');
  const requestedRevision = params.get('revision');
  let pin: { plan: string; revision: number } | undefined;
  if (requestedPlan !== null) {
    try {
      const detail = await api<{ current: { objective: string } | null }>(
        `/projects/${project.root_path}/assistance-plans/${encodeURIComponent(requestedPlan)}`);
      if (!detail.current) throw new Error('方案正文未读回。');
      if (!Array.from(plans.options).some(item => item.value === requestedPlan))
        plans.append(option(requestedPlan, detail.current.objective));
      if (requestedRevision !== null) {
        const revision = Number(requestedRevision);
        if (!/^[1-9][0-9]*$/.test(requestedRevision) || !Number.isSafeInteger(revision))
          throw new Error('方案修订编号无效。');
        await api(`/v1/design/plans/${encodeURIComponent(requestedPlan)}/revisions/${revision}`);
        pin = { plan: requestedPlan, revision };
      }
      plans.value = requestedPlan;
    } catch (error) {
      plans.selectedIndex = -1;
      notice.textContent = '无法选择链接中的方案。请重新选择。' + errMsg(error);
    }
  }
  let nextOffset = planList.next_offset;
  const morePlans = action('加载更多方案', async () => {
    if (nextOffset === null) return;
    const page = await api<AssistancePlanListView>(
      `/projects/${project.root_path}/assistance-plans?limit=100&offset=${nextOffset}`);
    const listed = new Set(Array.from(plans.options, item => item.value));
    for (const row of page.plans) if (!listed.has(row.plan_id)) plans.append(option(row.plan_id, row.objective));
    nextOffset = page.next_offset;
    morePlans.hidden = nextOffset === null;
  });
  morePlans.hidden = nextOffset === null;
  const objective = textBox('希望完成什么');
  const output = el('select', {}, ...types.output_types.map(t => option(t.value, t.label)));
  const planForm = fold('新建方案', field('方案目标', objective), field('输出类型', output),
    action('保存方案', async () => {
      const saved = await api<{plan: {plan_id: string}}>(`/projects/${project.root_path}/assistance-plans`,
        { objective: needed(objective.value, '请填写方案目标。'), output_type: output.value, created_by: 'user',
          neutral_creative: null, brand_constraints: [], role_constraints: [], lens: null, sound: null,
          references: [], external_steps: [], known_gaps: [], limits: [] });
      plans.append(option(saved.plan.plan_id, objective.value.trim()));
      plans.value = saved.plan.plan_id;
      objective.value = '';
      planForm.open = false;
      notice.textContent = '方案已保存，可创建任务。';
    }));
  const title = el('input', { maxlength: 180, placeholder: '例如：修改启动页视觉',
    'data-route-focus': creating ? 'true' : null });
  const criteria = textBox('收到成果时，你会检查什么');
  const materials = textBox('写下供执行者参考的材料、要求或说明');
  const scoringPolicy = textBox('粘贴质量门政策 JSON', 16000);
  const designCommands = textBox('粘贴命令数组 JSON', 16000);
  const firstMarkArea = el('div', {});
  let firstMark: { plan: string; revision: number; asset: MarkAsset; editor: ReturnType<typeof regionEditor> } | undefined;
  let firstMarkRequest = 0;
  const resetFirstMark = () => { firstMarkRequest++; firstMark = undefined; firstMarkArea.replaceChildren(); };
  plans.addEventListener('change', resetFirstMark);
  const chooseReference = action('读取方案参考图', async () => {
    resetFirstMark();
    const plan = needed(plans.value, '请先选择交接方案。');
    const request = firstMarkRequest;
    const route = `/projects/${project.root_path}/assistance-plans/${encodeURIComponent(plan)}`;
    const revision = pin?.plan === plan ? pin.revision : (await api<{ latest_revision: number }>(route)).latest_revision;
    const snapshot = await api<{ document: { references: PlanMarkRef[] } }>(route + '/revisions/' + revision);
    if (request !== firstMarkRequest || plans.value !== plan || !panel.isConnected) return;
    const refs = snapshot.document.references.filter(ref => ref.kind === 'ASSET');
    if (!refs.length) { firstMarkArea.replaceChildren(el('p', {}, '这版方案没有已绑定的图片。')); return; }
    const selection = el('select', { 'aria-label': '圈选用参考图' }, ...refs.map((ref,i) => option(ref.id, '参考图 ' + (i+1))));
    const reference = el('div', {});
    const loadReference = async () => {
      firstMark = undefined;
      const nonce = ++firstMarkRequest;
      reference.replaceChildren(el('p',{},'正在读取参考原件…'));
      const picked = refs.find(ref => ref.id === selection.value);
      if (!picked) return;
      try {
        const read = await api<AssetContentResponse>(`/projects/${project.root_path}/assets/${encodeURIComponent(picked.id)}/content`);
        if (nonce !== firstMarkRequest || plans.value !== plan || !panel.isConnected) return;
        const asset = read.asset;
        if (asset.id !== picked.id || asset.sha256 !== picked.sha256 ||
            !['image/png','image/jpeg'].includes(asset.media_type)) throw new Error('图片与方案所记录的参考版本不符。');
        const image = el('img', {src:'data:'+asset.media_type+';base64,'+read.content_base64,alt:'方案参考原件'});
        const editor = regionEditor(image,'首次圈选');
        firstMark = {plan,revision,asset,editor};
        reference.replaceChildren(editor.frame, editor.controls);
      } catch (error) {
        if (nonce === firstMarkRequest) reference.replaceChildren(el('p',{role:'status'},errMsg(error)));
      }
    };
    selection.addEventListener('change', () => { void loadReference(); });
    firstMarkArea.replaceChildren(selection, reference);
    await loadReference();
  });
  const newTask = fold('新建交接任务', planForm, field('交接方案', plans),
    fold('圈选方案参考（可选）', chooseReference, firstMarkArea),
    el('p', {}, pin ? `链接中的方案将固定使用 r${pin.revision}；改选其他方案时，生成任务包使用该方案的最新修订。`
      : '生成任务包时绑定该方案的最新修订。'), morePlans, field('任务名称', title),
    field('交接材料', materials), field('验收要求', criteria),
    fold('能力命令（可选）', el('p', {}, '命令按能力名称声明。省略项目编号时，使用本项目。'),
      field('能力命令 JSON', designCommands)),
    fold('评分政策（可选）', field('评分政策 JSON', scoringPolicy)), action('创建任务', async () => {
      const id = needed(plans.value, '请先创建或选择方案。');
      let policy: unknown;
      if (scoringPolicy.value.trim()) {
        try { policy = JSON.parse(scoringPolicy.value); }
        catch { throw new Error('评分政策必须是有效的 JSON。'); }
      }
      let commands: unknown[] | undefined;
      if (designCommands.value.trim()) {
        let input: unknown;
        try { input = JSON.parse(designCommands.value); }
        catch { throw new Error('能力命令必须是有效的 JSON。'); }
        if (!Array.isArray(input) || !input.length)
          throw new Error('请提供至少一条能力命令。');
        commands = input.map(command => {
          if (command === null || typeof command !== 'object' || Array.isArray(command))
            throw new Error('每条能力命令必须是 JSON 对象。');
          return { project_id: project.root_path, ...command };
        });
      }
      const bounds = firstMark?.plan === id ? firstMark.editor.read() : null;
      const marked = bounds && firstMark ? firstMark : undefined;
      const annotation = marked && bounds ? markText({project_id:project.project_id, plan_id:id,
        plan_revision:marked.revision, asset_id:marked.asset.id, version_id:marked.asset.version_id,
        sha256:marked.asset.sha256},bounds) : '';
      const created = await api<TaskRow>('/v1/tasks', {
        project_id: project.project_id, kind: 'design', title: needed(title.value, '请填写任务名称。'),
        input_refs: [{ kind: 'design_plan_ref', design_project_id: project.root_path, plan_id: id }],
        acceptance: { professional_required: true, returned_asset_required: true, materials: [materials.value.trim(), annotation].filter(Boolean).join('\n\n'),
          ...(commands ? { design_commands: commands } : {}),
          ...(policy !== undefined ? { quality_scoring_policy: policy } : {}),
          ...(marked ? { revision_policy: 'IMMUTABLE_PIN', plan_revision: marked.revision } :
            pin?.plan === id ? { revision_policy: 'IMMUTABLE_PIN', plan_revision: pin.revision } : {}),
          delivery: needed(criteria.value, '请填写验收要求。'), data_origin: project.data_origin },
      });
      refresh(project.project_id, created.task_id);
    }));
  newTask.open = creating || requestedPlan !== null || !tasks.length;
  planForm.open = !planList.plans.length;
  left.append(newTask);
  if (!selected) { right.append(el('p', {}, '创建或选择任务后，可以导出交接包并接回原件。')); return; }

  const task = await api<Task>('/v1/tasks/' + selected.task_id);
  if(task.task_id!==selected.task_id||task.project_id!==project.project_id||task.kind!=='design'){
    right.append(el('p',{},'无法确认所选任务属于当前项目。'));return;
  }
  const nativeLinks=params.getAll('nativeReview');
  const focusRequest=nativeLinks.length>0;
  const focusSignal=focusRequest?nativeReviewSignal(task):null;
  const pinnedReturn=nativeLinks.length===1&&focusSignal?.token===nativeLinks[0]?focusSignal:null;
  const { attempt, current, change, technical, finished, nextStep } = handoffProgress(task);
  const reload = () => refresh(project.project_id, task.task_id);
  const origin = originLabel(project);
  panel.classList.add('handoff-canvas-board');
  const canvasBody = el('div', { class: 'handoff-canvas-body', 'aria-live': 'polite' },
    el('p', {}, '返稿导入后，原件会出现在这里。'));
  const hasOriginal = task.results.some(result=>Boolean(result.raw.returnedAsset));
  // Advisory preference, never host authorization. Keep the result canvas and normal return flow unchanged.
  const focusedHost = !hasOriginal && !finished ? startingHost(task.acceptance.preferred_local_host) : undefined;
  const isHandoff = !finished && (!attempt || Boolean(change) || ['PREPARED','WAITING_HANDOFF','HANDOFF_DECLARED'].includes(attempt.execution_state));
  right.hidden = hasOriginal && !isHandoff;
  right.classList.toggle('awl-task-drawer',hasOriginal);
  const canvasTitle = el('h3', {tabindex: -1}, hasOriginal ? '成果审阅' : '当前任务');
  const toggle=el('button', { type: 'button', class: 'ghost-btn', 'aria-controls':'awl-task-inspector',
    'aria-expanded': String(!right.hidden), onclick: () => setInspector(right.hidden) }, '任务与核验');
  function setInspector(open:boolean) {
    right.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
  }
  const canvasTools=el('div',{class:'handoff-canvas-tools'},toggle);
  // Default canvas should not hide the only required human step behind the inspector.
  // Never manufacture a signer, submit a verdict, or lead from a stale history URL.
  const professional=current?.verifications.filter(row=>row.axis==='professional').at(-1);
  const offerHumanReview=hasOriginal&&(!focusRequest||!!pinnedReturn)&&!finished&&!change&&task.lifecycle==='ACTIVE'&&
    !!attempt&&attempt.execution_state==='RESULT_RECEIVED'&&!!current&&!!current.raw.returnedAsset&&current===task.results.at(-1)&&
    current.attempt_id===attempt.attempt_id&&task.acceptance.professional_required===true&&
    technical?.outcome==='PASS'&&technical.current_validity==='CURRENT'&&
    technical.subject_fingerprint===current.content_sha256&&!!technical.evidence_refs?.length&&
    professional?.outcome!=='PASS';
  let acceptanceFocus:(()=>void)|undefined;

  const canvas=el('section',{class:'handoff-canvas','aria-label':'成果原件审阅'},
    el('div',{class:'handoff-canvas-head'},el('div',{class:'awl-task-mainhead'},
      el('p',{title:task.title,class:'awl-task-display-title'},task.title),canvasTitle),canvasTools),
    ...(offerHumanReview?[el('div',{class:'handoff-card','aria-label':'当前原件验收状态'},
      el('p',{},'本轮技术核验已通过，仍缺评阅人的本机签字回执。'),
      el('small',{},'第 '+(task.attempts.indexOf(attempt!)+1)+' 轮 · 版本 v'+(task.results.indexOf(current!)+1)+' · 未验收'),
      el('button',{type:'button',class:'ghost-btn',onclick:()=>acceptanceFocus?.()},'查看本轮人工验收要求'))]:[]),
    canvasBody);
  canvas.classList.toggle('awl-task-no-result',!hasOriginal);
  stage.insertBefore(canvas,right);
  const pinnedPreview=el('div');
  if(focusRequest){
    const back=el('a',{href:'#/current-work?nativeReviewProject='+encodeURIComponent(project.project_id)},'返回项目原件待审');
    const summary=el('section',{class:'handoff-card','aria-label':'本轮设计原件依据',tabindex:'-1'},
      el('h3',{},'本轮设计原件依据'),back,
      ...(pinnedReturn?[el('h4',{},pinnedReturn.label),
        el('p',{},pinnedReturn.host+' · 版本 v'+pinnedReturn.version+' · '+pinnedReturn.native.filename),
        el('small',{},'原件 SHA-256：'+pinnedReturn.native.sha256),
        ...(pinnedReturn.technical?.detail?[el('p',{},pinnedReturn.technical.detail)]:[]),
        el('p',{},pinnedReturn.next),pinnedPreview]:
        [el('p',{},'此链接不再指向本任务当前待审原件。未自动打开历史原件；请返回项目原件待审重新查找。')]));
    stage.insertBefore(summary,canvas);
    window.setTimeout(()=>{if(summary.isConnected)summary.focus();},0);
  }
  if(!hasOriginal) canvasBody.replaceChildren(el('p',{},nextStep));
  right.append(el('div',{class:'awl-task-inspector-head'},el('strong',{},'交接与核验'),
    el('button',{type:'button',class:'ghost-btn',onclick:()=>{setInspector(false);toggle.focus();}},'收起')),
  section('任务说明', fold('查看完整说明',el('p',{},task.title),
    el('p',{},task.acceptance.delivery || '未填写交付要求')),
    el('small', {}, (finished ? terminalLabels[task.lifecycle] : attempt?.handoff?.channel === 'local-blender' ? '本机 Blender 执行' : '任务交接') + ' · ' + origin),
    el('p', {}, el('strong', {}, '下一步　'), nextStep)));
  const snapshot = task.acceptance.design_project_state;
  if (snapshot) right.append(section('任务固定阶段',
    el('p', {}, `${stageLabels[snapshot.stage] ?? snapshot.stage} · r${snapshot.revision}`),
    ...(snapshot.user_mode ? [el('small', {}, modeLabels[snapshot.user_mode] ?? snapshot.user_mode)] : [])));
  if (task.acceptance.design_commands?.length) {
    right.append(fold('任务能力命令', el('ul', {}, ...task.acceptance.design_commands.map(command =>
      el('li', {}, command.command_id, ' · ', el('code', {}, command.capability), ' · ', command.document)))));
  }

  if (!finished && (!attempt || attempt.execution_state === 'PREPARED' || change)) {
    const prepare = action(focusedHost ? '准备本机 ' + focusedHost + ' 任务' :
      change ? '生成下一轮任务包' : '生成任务包', async () => {
      const prepared = attempt?.execution_state === 'PREPARED' ? attempt : await api<Attempt>(
        `/v1/tasks/${task.task_id}/attempts`, { idempotency_key: change?.verification_id ?? 'initial-handoff',
          base_fingerprint: change?.verification_id ?? '' });
      await api(`/v1/attempts/${prepared.attempt_id}/pack`, {});
      reload();
    });
    if (focusedHost) canvasBody.append(prepare, el('p', {}, '准备任务不会启动软件。'));
    else right.append(section(change ? '再次交接' : '准备交接', prepare));
  }
  const pack = attempt?.pack_ref;
  if (!finished && attempt && pack && (attempt.execution_state === 'WAITING_HANDOFF' || attempt.execution_state === 'HANDOFF_DECLARED')) {
    const prefix = '/v1/attempts/' + attempt.attempt_id;
    const revision = pack.plan_revision;
    const version = 'plan-r' + revision;
    type DesignHost = NativeHost;
    type RuntimeRow = {state:'available'|'missing'|'check_failed';version:string|null};
    const hostNames: DesignHost[] = ['Blender','FreeCAD','Inkscape'];
    const nativeButtons = new Map<DesignHost, HTMLButtonElement[]>();
    const nativeAttemptId = attempt.attempt_id;
    const nativeKey = [task.task_id,nativeAttemptId,pack.binding_sha256].join(':');
    const availableHosts = new Set<NativeHost>();
    const verifyMessage = el('p',{role:'status','aria-live':'polite'});
    const verificationBox = el('div',{class:'handoff-card',hidden:''},
      el('h3',{},'本机执行回执'),verifyMessage);
    // Put readback next to the task even if the settings drawer is closed.
    canvas.append(verificationBox);
    const ownsView = () => window.location.hash === routeHash && panel.isConnected;
    const syncPending = () => {
      const pending = awaitingNative.get(nativeKey);
      verificationBox.hidden = !pending;
      if (pending) verifyMessage.textContent = pending.phase === 'sending'
        ? '已提交给本机服务，正在等待回执。'
        : '未收到完整回执，结果待核对。查结果不会再次执行。';
      for (const [host,buttons] of nativeButtons) for (const button of buttons)
        button.disabled = !!pending || !availableHosts.has(host);
    };
    const sameNativeResult = (r: NativeDelivery | undefined, host: NativeHost) =>
      r?.task_id === task.task_id && r.attempt_id === attempt.attempt_id
      && r.binding?.binding_sha256 === pack.binding_sha256
      && r.raw?.controlReceipt?.host === host
      && r.raw.controlReceipt.binding_sha256 === pack.binding_sha256
      && !!r.raw.returnedNative?.sha256 && r.raw.returnedNative.sha256 === r.raw.controlReceipt.result_sha256;
    verificationBox.append(action('查本轮结果', async () => {
      const pending = awaitingNative.get(nativeKey);
      if (!pending) return;
      verifyMessage.textContent = '正在读取这轮结果…';
      try {
        const read = await api<NativeReadback>(prefix);
        if (!ownsView() || awaitingNative.get(nativeKey) !== pending) return;
        if (read.attempt_id !== attempt.attempt_id || read.task_id !== task.task_id
            || read.pack_ref?.binding_sha256 !== pack.binding_sha256 || !Array.isArray(read.results))
          throw new Error('ATTEMPT_READBACK_MISMATCH');
        const match = read.results.find(r=>sameNativeResult(r,pending.host));
        if (match && read.execution_state === 'RESULT_RECEIVED') {
          awaitingNative.delete(nativeKey);
          reload();
        } else {
          verifyMessage.textContent = '这轮暂未读到匹配结果。不能据此判断已经失败或仍在运行；未重跑。';
        }
      } catch {
        if (ownsView()) verifyMessage.textContent = '暂时读不到这轮回执。可以再次查结果，不会重新执行。';
      }
    }));
    async function runNative(host: NativeHost, payload:Record<string,unknown>, timeoutMs:number) {
      if (awaitingNative.has(nativeKey)) return;
      const pending:AwaitingNative = {host,phase:'sending'};
      awaitingNative.set(nativeKey,pending);
      syncPending();
      try {
        const answer = await api<{result?:NativeDelivery;attempt?:Attempt}>(
          prefix+'/'+host.toLowerCase()+'-run',payload,{timeoutMs,reconcileOnTransportLoss:true});
        if (!sameNativeResult(answer?.result,host) || answer.attempt?.attempt_id !== nativeAttemptId
            || answer.attempt.execution_state !== 'RESULT_RECEIVED')
          throw new WriteOutcomeUnknownError('本机回执未确认，结果待核对。');
        awaitingNative.delete(nativeKey);
        if (ownsView()) reload();
        else if (window.location.hash === routeHash) window.dispatchEvent(new Event('hashchange'));
      } catch (error) {
        if (error instanceof WriteOutcomeUnknownError) {
          pending.phase='unknown';
          if (ownsView()) { notice.textContent=''; syncPending(); }
          else if (window.location.hash === routeHash) window.dispatchEvent(new Event('hashchange'));
          return;
        }
        awaitingNative.delete(nativeKey);
        if (ownsView()) syncPending();
        else if (window.location.hash === routeHash) window.dispatchEvent(new Event('hashchange'));
        throw error;
      }
    }
    const hostAction = (host:DesignHost, label:string, run:()=>Promise<void>) => {
      const button = action(label, run);
      button.disabled = true;
      button.title = '正在检查本机 ' + host;
      nativeButtons.set(host, [...(nativeButtons.get(host) ?? []), button]);
      return button;
    };
    const focusedStatus = el('p', {'aria-live':'polite'});
    const hostPanel = (host: NativeHost, form: HTMLDetailsElement) => {
      if (focusedHost === host && attempt.execution_state === 'WAITING_HANDOFF') {
        form.open = true;
        focusedStatus.textContent = '正在检查本机 ' + host + '…';
        canvasBody.replaceChildren(focusedStatus, form);
      } else right.append(form);
    };
    const hostStatus = el('ul', {'aria-label':'本机设计软件状态','aria-live':'polite'});
    const hostSummary = el('small', {}, '正在检查…');
    const recheck = el('button', {type:'button',class:'ghost-btn',onclick:()=>{void checkHosts();}}, '重新检查软件');
    const runtimePanel = el('details', {class:'handoff-card'},
      el('summary', {}, '本机设计软件 · ', hostSummary),
      el('p', {}, '只检查运行工作台的这台电脑，不代表全部操作已验收。缺软件仍可人工交接或下载历史原件。'),
      hostStatus, recheck);
    async function checkHosts() {
      recheck.disabled = true;
      hostSummary.textContent = '正在检查…';
      availableHosts.clear();
      syncPending();
      let confirmed = 0;
      try {
        const read=await api<{scope?:string;hosts?:Partial<Record<DesignHost,RuntimeRow>>}>('/v1/design/host-runtimes',undefined,{timeoutMs:9500});
        if (read.scope !== 'workbench_host' || !read.hosts) throw new Error('未读回');
        hostStatus.replaceChildren();
        for (const host of hostNames) {
          const state=read.hosts[host];
          const ok=state?.state==='available' && !!state.version;
          const message=ok ? '已找到 ' + state!.version : state?.state==='missing' ? '未找到本机运行环境'
            : state?.state==='check_failed' ? '本机运行检查失败' : '本机状态未读回';
          if (ok) { confirmed++; availableHosts.add(host); }
          if (host === focusedHost) focusedStatus.textContent = host + '：' + message +
            (ok ? '。确认参数后再运行。' : '。也可在「交接与核验」中下载任务包，改用人工交接。');
          hostStatus.append(el('li',{},host+'：'+message));
          for (const button of nativeButtons.get(host) ?? []) {
            button.title=ok ? '' : host+'：'+message;
          }
        }
        hostSummary.textContent=confirmed+' / 3 已找到';
        if (confirmed !== hostNames.length) runtimePanel.open = true;
      } catch {
        hostSummary.textContent='状态未读回';
        focusedStatus.textContent='暂时无法确认本机软件。可在「交接与核验」中重新检查或人工交接。';
        hostStatus.replaceChildren(el('li',{},'暂时无法确认运行环境；可重新检查，不影响历史原件下载。'));
        runtimePanel.open = true;
      } finally { syncPending(); recheck.disabled = false; }
    }
    right.append(runtimePanel);
    // Let the host-only buttons register before issuing the scoped local read.
    queueMicrotask(()=>{ void checkHosts(); });
    const lastReview = task.results.flatMap(r => r.verifications).find(v => v.verification_id === attempt.base_fingerprint);
    const exportPack = action('下载任务包', async () => {
      const pinned = await api<{document: unknown; content_sha256: string}>(`/v1/design/plans/${pack.plan_id}/revisions/${revision}`);
      if (pinned.content_sha256 !== pack.plan_content_sha256) throw new Error('方案修订与交接包记录不符。');
      const body = { title: task.title, plan_document: pinned.document, acceptance: task.acceptance,
        requested_changes: lastReview?.detail, target_version: version, pack_ref: pack,
        return_instructions: '请交回 PNG 或 JPEG 预览，并说明本次修改。可同时附上未压缩的 .blend 原件（16 MiB 以内）。' };
      downloadFile(new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' }), 'AIWORKLAB-' + attempt.attempt_id + '.json');
      notice.textContent = '任务包已导出。';
    });
    const exportReferences = action('下载含参考图的 ZIP', async () => {
      let read: {content_base64:string;bytes:number;sha256:string;binding_sha256:string;count:number};
      try {
        read = await api(prefix+'?view=reference-archive');
      } catch (error) {
        const hints: Record<string,string> = {
          REFERENCE_ARCHIVE_NO_IMAGES:'这版任务没有可导出的参考图。可下载普通任务包。',
          REFERENCE_ARCHIVE_TOO_MANY_IMAGES:'单个离线包最多包含 4 张参考图；普通任务包仍可下载。',
          REFERENCE_ARCHIVE_IMAGES_TOO_LARGE:'参考图合计超过 32 MiB。可先下载普通任务包。',
          REFERENCE_ARCHIVE_IMAGE_UNAVAILABLE:'有原件缺失或未通过核验，未下载。请检查项目参考。',
          REFERENCE_ARCHIVE_IMAGE_CHANGED:'参考图与任务固定版本不符，未下载。',
        };
        throw new Error(hints[errMsg(error)] ?? errMsg(error));
      }
      const bytes = Uint8Array.from(atob(read.content_base64), unit => unit.charCodeAt(0));
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      const digest = 'sha256:' + Array.from(hash, unit=>unit.toString(16).padStart(2,'0')).join('');
      if (read.binding_sha256!==pack.binding_sha256 || read.bytes!==bytes.length || read.sha256!==digest)
        throw new Error('参考图压缩包未通过核验，未下载。');
      downloadFile(new Blob([bytes],{type:'application/zip'}), 'AIWORKLAB-'+attempt.attempt_id+'-references.zip');
      notice.textContent='已保存离线任务包（'+read.count+' 张参考图）。尚未发送给执行者。';
    });
    const handoffDownloads = [exportPack, exportReferences];
    if (attempt.execution_state === 'WAITING_HANDOFF') {
      const base = task.results.find(result => result.verifications.some(
        review => review.verification_id === attempt.base_fingerprint));
      const existing = base?.raw.controlReceipt?.host === 'FreeCAD' ? base.raw.returnedNative : undefined;
      const hole = base?.raw.controlReceipt?.box?.through_hole;
      const diameter = el('input', {type:'number', min:'0.1', max:'100000', step:'any', 'aria-label':'FreeCAD 通孔直径 mm'});
      const center = ['X','Y'].map(axis=>el('input',{type:'number',min:'0.1',max:'100000',step:'any',
        'aria-label':'FreeCAD 孔心 '+axis+' mm'}));
      const args = {binding_sha256:pack.binding_sha256};
      const cadName = el('input', {type:'text', maxlength:48, 'aria-label':'FreeCAD 对象名称'});
      const cadSizes = ['长度','宽度','高度'].map(axis=>el('input', {
        type:'number', min:'0.1', max:'100000', step:'any', 'aria-label':'FreeCAD '+axis+' mm',
      }));
      const checked = (input: HTMLInputElement) => {
        const number = input.valueAsNumber;
        if (!(number >= 0.1 && number <= 100000)) throw new Error('请填写 0.1–100000 mm 内的尺寸。');
        return number;
      };
      if (existing) {
        const title = el('input', {type:'text', maxlength:48, 'aria-label':'Inkscape 平面稿标题'});
        const palette = el('select', {'aria-label':'Inkscape 标题配色'}, option('warm','暖金'), option('ice','冰蓝'));
        const accent=el('input',{type:'checkbox','aria-label':'Inkscape 添加可编辑定位标记'});
        right.append(fold('本机 Inkscape · 平面稿',
          el('p', {}, '从这版 CAD 俯视稿生成可编辑标题图层，原毫米尺度、孔位和 FCStd 不变。'),
          field('平面稿标题', title), field('标题配色', palette),
          field('添加可编辑定位标记（可选）',accent),
          hostAction('Inkscape', '运行 Inkscape 并回收平面稿', async () => {
            await runNative('Inkscape', {...args, source_sha256:existing.sha256,
              title:needed(title.value,'请填写平面稿标题。'), palette:palette.value, ...(accent.checked?{add_accent:true}:{})}, 75000);
          })));
      }
      const inkReceipt=base?.raw.controlReceipt;
      const reviewedInkscape=inkReceipt?.host==='Inkscape' ? base?.raw.returnedNative : undefined;
      if(reviewedInkscape?.filename.endsWith('.svg')){
        const file=el('input',{type:'file',accept:'.svg','aria-label':'外部修改的 Inkscape SVG'});
        hostPanel('Inkscape',fold('收回外部 Inkscape 标题返稿',
          el('p',{},'仅接受从这版原 SVG 修改的单行活字标题文字或纯色。其他绘图变化、脚本和链接会被拒绝。通过后另存待核验版本，不覆盖原件。'),
          field('外部返稿 SVG',file),
          hostAction('Inkscape','重新检查并收回外改 SVG',async()=>{
            const upload=file.files?.[0];
            if(!upload||!upload.name.toLowerCase().endsWith('.svg')||upload.size<1||upload.size>256*1024)
              throw new Error('请选择 256 KiB 以内的外部返稿 SVG。');
            const bytes=new Uint8Array(await upload.arrayBuffer());
            const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
            const sha='sha256:'+Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
            await runNative('Inkscape',{...args,operation:'return_external_title',source_sha256:reviewedInkscape.sha256,
              external_svg_base64:bytesBase64(bytes),external_input_sha256:sha},95000);
          })));
      }
      if(reviewedInkscape?.filename.endsWith('.svg')){
        const donors=task.results.flatMap((prior,index)=>{
          const verify=prior.verifications.filter(check=>check.axis==='technical').at(-1);
          const raw=prior.raw;
          return prior.result_id!==base?.result_id && verify?.outcome==='PASS' && verify.current_validity==='CURRENT' &&
            raw.controlReceipt?.host==='Inkscape' && raw.returnedNative?.filename.endsWith('.svg') ?
            [{id:prior.result_id, review:verify.verification_id, sha:raw.returnedNative.sha256, label:'v'+(index+1)+' · '+raw.controlReceipt.title}] : [];
        });
        if(donors.length){
          const donor=el('select',{'aria-label':'已核验标题来源'},option('','选一个既有标题'),
            ...donors.map(row=>option(row.id,row.label)));
          const dims=['X','Y','宽度','高度'].map(axis=>el('input',{type:'number',min:'0',max:'100000',step:'any',
            'aria-label':'Inkscape 标题框 '+axis+' mm'}));
          hostPanel('Inkscape',fold('复用已核验的 Inkscape 活字标题',
            el('p',{},'将同任务另一个已核验 SVG 的活字放入这版目标稿。框从页面左上角量起；仅必要时按比例缩小，不转曲，不改板件或标记。'),
            field('已核验标题来源',donor),
            ...dims.map((input,index)=>field(['左侧 X','顶部 Y','最大宽度','最大高度'][index]+'（mm）',input)),
            hostAction('Inkscape','放置标题并回收待核验稿',async()=>{
              const selected=donors.find(row=>row.id===donor.value);
              if(!selected)throw new Error('请选择一个已核验标题。');
              const frame=dims.map(input=>input.valueAsNumber);
              if(frame.some(n=>!Number.isFinite(n)||n<0||n>100000)||(frame[2]??0)<1||(frame[3]??0)<1)
                throw new Error('请输入有效的毫米位置及宽高框。');
              await runNative('Inkscape',{...args,operation:'place_verified_title',source_sha256:reviewedInkscape.sha256,
                title_donor_result_id:selected.id,title_donor_review_id:selected.review,title_donor_sha256:selected.sha,frame_mm:frame},95000);
            })));
        }
      }
      const editableSvg=inkReceipt?.host==='Inkscape' && inkReceipt.accent_id==='awl-accent' ? base?.raw.returnedNative : undefined;
      if(editableSvg?.filename.endsWith('.svg')){
        const axis=(letter:string)=>el('input',{type:'number',min:'-1000',max:'1000',step:'any',value:'0',
          'aria-label':'Inkscape '+letter+' 偏移 mm'});
        const dx=axis('X'),dy=axis('Y');
        right.append(fold('本机 Inkscape · 移动定位标记',
          el('p',{},'仅移动上一版 SVG 中命名为 awl-accent 的可编辑标记。X 向右为正，Y 向下为正。标题和原 CAD 轮廓不动，另存新版。'),
          field('水平偏移（mm）',dx),field('垂直偏移（mm）',dy),
          hostAction('Inkscape','移动 Inkscape 标记并回收新版',async()=>{
            const d=[dx.valueAsNumber,dy.valueAsNumber];
            if(!d.every(v=>Number.isFinite(v)&&Math.abs(v)<=1000&&(v===0||Math.abs(v)>=.05))||d.every(v=>v===0))
              throw new Error('请输入非零的偏移，各轴非零值为 0.05–1000 mm（可为负）。');
            await runNative('Inkscape',{...args,operation:'move_artwork_accent',source_sha256:editableSvg.sha256,
              dx_mm:d[0],dy_mm:d[1]},100000);
          })));
        const dimension=(label:string)=>el('input',{type:'number',min:'0.1',max:'1000',step:'any',
          'aria-label':'Inkscape 标记'+label+' mm'});
        const fill = el('input',{type:'text',maxlength:7,placeholder:'#21AA68','aria-label':'Inkscape 标记填色'});
        right.append(fold('本机 Inkscape · 修改定位标记填色',
          el('p',{},'只改这版可编辑 SVG 的 awl-accent 标记填色，标题、CAD 轮廓和标记尺寸不变。'),
          field('填色（十六进制）',fill),
          hostAction('Inkscape','修改 Inkscape 标记填色并回收新版',async()=>{
            if(!/^#[0-9a-f]{6}$/i.test(fill.value)) throw new Error('请输入 #RRGGBB 格式的颜色。');
            await runNative('Inkscape',{...args,operation:'recolor_artwork_accent',source_sha256:editableSvg.sha256,
              fill_hex:fill.value},100000);
          })));
        const stroke = el('input',{type:'text',maxlength:7,placeholder:'#213247','aria-label':'Inkscape 标记描边颜色'});
        const sw = el('input',{type:'number',min:'.1',max:'25',step:'any','aria-label':'Inkscape 标记描边宽度 mm'});
        right.append(fold('本机 Inkscape · 设置定位标记描边',
          el('p',{},'沿标记边界居中添加或替换纯色描边，可编辑标题、CAD 轮廓、填色和标记轮廓尺寸不改。'),
          field('描边颜色（十六进制）',stroke),field('描边宽度（mm）',sw),
          hostAction('Inkscape','设置 Inkscape 标记描边并回收新版',async()=>{
            const w=sw.valueAsNumber;
            if(!/^#[0-9a-f]{6}$/i.test(stroke.value)||!(w>=.1&&w<=25))
              throw new Error('请填写 #RRGGBB 描边颜色和 0.1–25 mm 宽度。');
            await runNative('Inkscape',{...args,operation:'outline_artwork_accent',source_sha256:editableSvg.sha256,
              stroke_hex:stroke.value,stroke_width_mm:w},100000);
          })));
        const iw=dimension('宽度'),ih=dimension('高度');
        right.append(fold('本机 Inkscape · 调整定位标记尺寸',
          el('p',{},'固定标记左上角，按毫米输入新宽和高。只改 awl-accent，标题及 CAD 轮廓不动。'),
          field('新宽度（mm）',iw),field('新高度（mm）',ih),
          hostAction('Inkscape','调整 Inkscape 标记尺寸并回收新版',async()=>{
            const [w,h]=[iw.valueAsNumber,ih.valueAsNumber];
            if(![w,h].every(v=>v>=.1&&v<=1000))throw new Error('请输入 0.1–1000 mm 的宽度和高度。');
            await runNative('Inkscape',{...args,operation:'resize_artwork_accent',source_sha256:editableSvg.sha256,
              width_mm:w,height_mm:h},100000);
          })));
      }
      hostPanel('FreeCAD', fold('本机 FreeCAD · 参数建模',
        el('p', {}, '需要在运行工作台的电脑上安装兼容的 FreeCAD。输出可继续编辑的 FCStd 和技术预览。'),
        ...(existing ? (!hole ? [
          field('新版宽度（mm）',cadSizes[1]),
          hostAction('FreeCAD', '修改宽度并回收 FreeCAD 二稿', async () => {
            await runNative('FreeCAD', {...args, operation:'set_box_width',
              source_sha256:existing.sha256, width_mm:checked(cadSizes[1])}, 65000);
          }),
          field('中心通孔直径（mm）',diameter),
          hostAction('FreeCAD', '开中心通孔并回收 FreeCAD 新版', async () => {
            await runNative('FreeCAD', {...args, operation:'cut_box_centered',
              source_sha256:existing.sha256, diameter_mm:checked(diameter)}, 95000);
          })
        ] : [
          el('p', {}, '当前孔径 Ø' + hole.diameter_mm + ' mm。修改会另存新版，不覆盖原件。'),
          fold('调整带孔板件尺寸',
            el('p',{},'一次调整长、宽、厚。孔径与原定位方式保留：居中孔跟随板中心，手动定位孔保持原偏移。'),
            ...cadSizes.map((input,i)=>field(['新长度','新宽度','新厚度'][i]+'（mm）',input)),
            hostAction('FreeCAD','调整 FreeCAD 带孔板件并回收新版',async()=>{
              await runNative('FreeCAD',{...args,operation:'resize_drilled_panel', source_sha256:existing.sha256,
                dimensions_mm:cadSizes.map(checked)},95000);
            })),
          fold('移动通孔中心',
            el('p',{},'用相对板件 XY 起点的毫米坐标重新定位现有开孔，保持直径和板件尺寸不变。'),
            field('孔心 X（mm）',center[0]!),field('孔心 Y（mm）',center[1]!),
            hostAction('FreeCAD','移动 FreeCAD 通孔并回收新版',async()=>{
              await runNative('FreeCAD',{...args,operation:'move_hole_xy',source_sha256:existing.sha256,
                center_xy_mm:center.map(checked)},95000);
            })),
          field('新版通孔直径（mm）',diameter),
          hostAction('FreeCAD', '修改通孔直径并回收 FreeCAD 新版', async () => {
            await runNative('FreeCAD', {...args, operation:'set_hole_diameter',
              source_sha256:existing.sha256, diameter_mm:checked(diameter)}, 95000);
          })
        ]) : [
          field('对象名称',cadName),
          ...cadSizes.map((input,i)=>field(['长度','宽度','高度'][i]+'（mm）',input)),
          hostAction('FreeCAD', '创建并回收 FreeCAD 参数模型', async () => {
            await runNative('FreeCAD', {...args, operation:'create_box',
              name:needed(cadName.value,'请填写对象名称。'), dimensions_mm:cadSizes.map(checked)}, 65000);
          })
        ])));
    }
    if (attempt.execution_state === 'WAITING_HANDOFF' || attempt.handoff?.channel === 'local-blender') {
      const newName = el('input', {type:'text', maxlength:48, placeholder:'例如 展台底座'});
      const boxSize = ['X', 'Y', 'Z'].map(label=>el('input', {type:'number', min:'0.01', max:'1000', step:'any',
        'aria-label':'长方体 '+label+' 尺寸', placeholder:'例如 2'}));
      hostPanel('Blender', fold('本机 Blender · 从空场景建模',
        el('p', {}, '新建一个可编辑长方体，不需要上传源文件。尺寸采用 Blender 单位。'),
        field('新对象名称', newName), ...boxSize.map((input,i)=>field('XYZ'[i]+' 尺寸',input)),
        hostAction('Blender', '创建长方体并回收成果', async () => {
          const name = needed(newName.value, '请填写新对象名称。');
          if (new TextEncoder().encode(name).length > 48) throw new Error('名称太长，请缩短后重试。');
          const dimensions = boxSize.map(size=>size.valueAsNumber);
          if (dimensions.some(x=>!Number.isFinite(x)||x<0.01||x>1000))
            throw new Error('X、Y、Z 尺寸均须在 0.01–1000 之间。');
          notice.textContent = 'Blender 正在新建模型并渲染预览…';
          await runNative('Blender', {binding_sha256:pack.binding_sha256, operation:'create_box', name, dimensions}, 125000);
        })));
      const model = el('input', {type:'file', accept:'.blend'});
      const returned = task.results.find(result => result.raw.controlReceipt?.host === 'Blender'
        && result.raw.returnedNative?.filename.endsWith('.blend') && result.verifications.some(verification =>
          verification.verification_id === attempt.base_fingerprint && verification.axis === 'professional'
          && verification.outcome === 'PENDING' && verification.checks?.revision_requested));
      const priorNative = returned?.raw.returnedNative;
      if(returned && priorNative){
        const sources=task.results.flatMap((row,i)=>{
          const verification=row.verifications.filter(check=>check.axis==='technical').at(-1);
          const native=row.raw.returnedNative;
          return row.result_id!==returned.result_id && row.raw.controlReceipt?.host==='Blender' && native?.filename.endsWith('.blend')
            && verification?.outcome==='PASS' && verification.current_validity==='CURRENT' ?
              [{id:row.result_id,sha:native.sha256,review:verification.verification_id,label:'v'+(i+1)+' · '+row.raw.summary}] : [];
        });
        if(sources.length){
          const donor=el('select',{'aria-label':'Blender 组装来源'},option('','选择已核验源稿'),...sources.map(r=>option(r.id,r.label)));
          const objects=el('select',{'aria-label':'Blender 组装对象'},option('','先读取可组装对象'));
          const name=el('input',{maxlength:48,'aria-label':'Blender 组装新名称',placeholder:'例如：备用展柜'});
          const positions=['X','Y','Z'].map(axis=>el('input',{type:'number',min:'-1000',max:'1000',step:'any',value:'0',
            'aria-label':'Blender 组装世界 '+axis}));
          let loaded='';
          donor.addEventListener('change',()=>{loaded='';objects.replaceChildren(option('','先读取可组装对象'));});
          hostPanel('Blender',fold('本机 Blender · 组装已核验对象',
            el('p',{},'把同任务其他已核验版本的独立网格放到当前退回场景，保留原相机和部件。填写相同场景单位的世界坐标；包围盒重叠时拒绝。'),
            field('已核验场景来源',donor),hostAction('Blender','读取可组装对象',async()=>{
              const source=sources.find(r=>r.id===donor.value);
              if(!source)throw new Error('请先选择一个已核验源稿。');
              const catalog=await api<{source_sha256:string;review_id:string;catalog:{objects:{name:string}[]}}>
                ('/v1/results/'+encodeURIComponent(source.id)+'/blender-object-asset',
                  {task_id:task.task_id,source_sha256:source.sha,review_id:source.review,operation:'list'},{timeoutMs:95000});
              if(donor.value!==source.id||catalog.review_id!==source.review||catalog.source_sha256!==source.sha)
                throw new Error('对象目录和所选源稿不符。');
              loaded=source.id;
              objects.replaceChildren(option('','请选择对象'),...catalog.catalog.objects.map(row=>option(row.name,row.name)));
            }),
            field('组装对象',objects),field('新对象名',name),
            ...positions.map((input,i)=>field('世界坐标 '+['X','Y','Z'][i],input)),
            hostAction('Blender','组装对象并回收待核验场景',async()=>{
              const source=sources.find(r=>r.id===loaded && r.id===donor.value);
              if(!source||!objects.value)throw new Error('请读取所选源稿的对象目录并选择对象。');
              const position=positions.map(input=>input.valueAsNumber);
              if(position.some(n=>!Number.isFinite(n)||Math.abs(n)>1000))throw new Error('请输入有效的世界坐标。');
              await runNative('Blender',{binding_sha256:pack.binding_sha256,operation:'append_verified_asset',
                source_result_id:returned.result_id,source_sha256:priorNative.sha256,
                donor_result_id:source.id,donor_review_id:source.review,donor_sha256:source.sha,
                donor_object_name:objects.value,placement_name:needed(name.value,'请填写新对象名。'),position},180000);
            })));
        }
      }
      if (returned && priorNative) {
        const focal = el('input',{type:'number',min:'12',max:'200',step:'any',placeholder:'例如 35','aria-label':'Blender 渲染相机焦距 mm'});
        hostPanel('Blender',fold('本机 Blender · 调整渲染相机焦距',
          el('p',{},'仅调整已退回原件中当前渲染透视相机的焦距。数值越小画面越广；相机位置和模型不变，另存新版。'),
          field('焦距（mm）',focal),
          hostAction('Blender','调整 Blender 相机焦距并回收新版',async()=>{
            const value=focal.valueAsNumber;
            if(!(value>=12&&value<=200)) throw new Error('请输入 12–200 mm 的焦距。');
            await runNative('Blender',{binding_sha256:pack.binding_sha256,operation:'set_camera_focal_length',
              source_result_id:returned.result_id,source_sha256:priorNative.sha256,focal_length_mm:value},125000);
          })));
      }
      const sourceKind = el('select', {'aria-label':'修改来源'},
        option('upload','选择本地 .blend'),
        ...(priorNative ? [option('reviewed','沿用本任务已退回的原件')] : []));
      const modelField = field('Blender 源文件', model);
      const reviewHint = el('p',{hidden:''},'使用已退回版本副本，不覆盖原件：'+(priorNative?.sha256.slice(7,19) ?? ''));
      const names = textBox('可从下方选取，或一行一个对象名', 1800);
      const sourcePicker = el('select', {'aria-label':'模型对象'}, option('', '先读取模型对象'));
      const readback = el('small', {'aria-live':'polite'});
      const operation = el('select', {'aria-label':'Blender 操作'}, option('resize','设定尺寸'), option('move','沿轴移动'), option('rotate','单轴旋转（欧拉角）'), option('scale_wall_xy','墙面组缩放（世界 XY）'), option('set_render_visibility','设置渲染显示'), option('set_material_color','设置材质底色'),
        ...(priorNative?[option('duplicate_mesh','复制为独立网格'),option('set_material_roughness','设置材质粗糙度'),option('align_meshes_to_support','将展品放到指定台板')]:[]));
      const axis = el('select', {'aria-label':'尺寸轴'}, ...['X','Y','Z'].map(x => option(x,x)));
      const dimension = el('input', {type:'number', min:'-100000', max:'100000', step:'any', placeholder:'例如 0.075'});
      const axisFields = el('div', {}, field('尺寸轴', axis), field('数值（旋转填度数，其余为 Blender 单位）', dimension));
      const pivotX = el('input', {type:'number', min:'-1000', max:'1000', step:'any'});
      const pivotY = el('input', {type:'number', min:'-1000', max:'1000', step:'any'});
      const ratio = el('input', {type:'number', min:'0.1', max:'4', step:'any', placeholder:'例如 0.85'});
      const wallFields = el('div', {hidden:''},
        el('p', {}, '仅用于与世界 XY 平行的摆件。填写明确支点（Blender 场景单位）；Z 深度不变。仅支持独立、未挂修改器的网格。'),
        field('世界支点 X',pivotX), field('世界支点 Y',pivotY), field('缩放倍率',ratio));
      const visible=el('select',{},option('','请选择'),option('show','在渲染中显示'),option('hide','在渲染中隐藏'));
      const visibilityFields=el('div',{hidden:''},field('渲染显示设置',visible),
        el('p',{},'只改指定对象在渲染中的显示；仍保留网格，不改编辑视图，不代表 GLB 导出会隐藏。'));
      const color=el('input',{maxlength:7,placeholder:'#2878C8'});
      const objectColor=el('input',{type:'checkbox'});
      const colorFields=el('div',{hidden:''},field('材质底色（十六进制）',color),
        field('仅此对象颜色，保留共享几何',objectColor),
        el('p',{},'支持单槽标准材质。共享几何必须明确勾选且只选一个有材质的对象，其他实例不会变色；多槽与贴图材质不改。'));
      const roughness=el('input',{type:'number',min:'0',max:'1',step:'any',placeholder:'例如 0.72','aria-label':'Blender 材质粗糙度'});
      const roughnessFields=el('div',{hidden:''},field('材质粗糙度（0 光滑，1 粗糙）',roughness),
        el('p',{},'从本任务已退回的原件选一个独立网格。只修改单槽标准材质的粗糙度并生成材质副本，不改变底色、灯光及其他对象。'));
      const support=el('select',{'aria-label':'Blender 支撑台板'},option('','先读取模型对象'));
      const supportFields=el('div',{hidden:''},field('支撑台板',support),
        el('p',{},'台板必须是与世界轴对齐的矩形盒体。选 2–6 件展品，仅沿 Z 移到同一顶面；越界或包围盒碰撞时拒绝。不做物理仿真。'));
      const cloneName=el('input',{maxlength:48,placeholder:'例如：展架 B'});
      const cloneOffset=['X','Y','Z'].map(axis=>el('input',{type:'number',min:'-1000',max:'1000',step:'any',value:'0',
        'aria-label':'Blender 独立副本偏移 '+axis}));
      const cloneFields=el('div',{hidden:''},el('p',{},'只支持本任务已退回的原件与一个简单可编辑网格。新副本使用独立网格和材质；偏移用世界坐标场景单位。'),
        field('Blender 独立副本名称',cloneName),...cloneOffset.map((input,i)=>field('世界偏移 '+['X','Y','Z'][i],input)));
      operation.addEventListener('change', () => {
        const copy=operation.value==='duplicate_mesh';
        const wall = operation.value === 'scale_wall_xy';
        const render = operation.value === 'set_render_visibility';
        const tint = operation.value === 'set_material_color';
        const rough=operation.value==='set_material_roughness';
        const onSupport=operation.value==='align_meshes_to_support';
        axisFields.hidden = wall||render||tint||copy||rough||onSupport;
        supportFields.hidden = !onSupport;
        roughnessFields.hidden = !rough;
        cloneFields.hidden = !copy;
        wallFields.hidden = !wall;
        visibilityFields.hidden = !render;
        colorFields.hidden = !tint;
      });
      const resetSource = () => {
        sourcePicker.replaceChildren(option('', '先读取模型对象'));
        support.replaceChildren(option('', '先读取模型对象'));
        readback.textContent = '';
        names.value = '';
      };
      model.addEventListener('change', resetSource);
      sourceKind.addEventListener('change', () => {
        const reviewed = sourceKind.value === 'reviewed';
        reviewHint.hidden = !reviewed;
        modelField.hidden = reviewed;
        resetSource();
      });
      sourcePicker.addEventListener('change', () => {
        const chosen = sourcePicker.value;
        if (!chosen) return;
        const current = names.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
        if (!current.includes(chosen) && current.length < 16) names.value = [...current, chosen].join('\n');
        sourcePicker.value = '';
      });
      async function sourcePayload(file: File | undefined, mode: string) {
        if (mode === 'reviewed' && returned && priorNative)
          return {binding_sha256:pack!.binding_sha256, source_sha256:priorNative.sha256,
            source_result_id:returned.result_id};
        if (!file || !file.name.toLowerCase().endsWith('.blend') ||
            file.size < 32 || file.size > 16 * 1024 * 1024)
          throw new Error('请选择 16 MiB 以内的未压缩 .blend 文件。');
        const bytes = new Uint8Array(await file.arrayBuffer());
        const sha = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        return {binding_sha256:pack!.binding_sha256,
          source_sha256:'sha256:'+Array.from(sha, byte=>byte.toString(16).padStart(2,'0')).join(''),
          source_blend_base64:bytesBase64(bytes)};
      }
      right.append(fold('本机 Blender · 修改模型副本',
        el('p', {}, '选择自包含、未压缩的 .blend（16 MiB 以内）。在运行工作台的电脑上启动 Blender，读取对象，修改指定网格；不覆盖源文件。'),
        ...(priorNative ? [field('修改来源',sourceKind), reviewHint] : []), modelField,
        hostAction('Blender', '读取模型对象', async () => {
          const file = model.files?.[0], mode = sourceKind.value;
          const payload = await sourcePayload(file,mode);
          const res = await api<{catalog:{version:string; total:number; truncated:boolean; objects:{name:string; dimensions:number[]; location:number[]; render_visible?:boolean}[]}}>(
            prefix+'/blender-run', {...payload,operation:'inspect'}, {timeoutMs:125000});
          if (sourceKind.value !== mode || model.files?.[0] !== file) return;
          sourcePicker.replaceChildren(option('', '选一个对象加入任务'), ...res.catalog.objects.map(row =>
            option(row.name, row.name + ' · 尺寸 ' + row.dimensions.map(x=>x.toFixed(3)).join(' × ')
              + (typeof row.render_visible==='boolean'?' · 渲染'+(row.render_visible?'显示':'隐藏'):''))));
          support.replaceChildren(option('','选一个独立矩形台板'),...res.catalog.objects.map(row=>option(row.name,row.name)));
          readback.textContent = 'Blender ' + res.catalog.version + ' 读回 ' + res.catalog.total + ' 个可编辑对象'
            + (res.catalog.truncated ? '（显示前 200 个）' : '') + '。';
        }),
        field('模型对象', sourcePicker), readback, field('Blender 对象名', names),
        field('Blender 操作',operation), axisFields, wallFields, visibilityFields, colorFields, roughnessFields, supportFields, cloneFields,
        hostAction('Blender', '运行 Blender 并回收成果', async () => {
          const file = model.files?.[0], mode = sourceKind.value;
          const targets = names.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
          const value = dimension.valueAsNumber;
          const axisAtClick = axis.value;
          const selectedOperation = operation.value;
          if (!targets.length || targets.length > 16 || new Set(targets).size !== targets.length)
            throw new Error('请输入 1–16 个不重复的对象名，一行一个。');
          let parameters: {pivot_xy:number[]; factor:number} | {axis:string; dimension:number} | {render_visible:boolean} | {base_color_hex:string;shared_mesh_override?:true} | {copy_name:string;offset:number[]} | {roughness:number} | {support_name:string};
          if(selectedOperation==='align_meshes_to_support'){
            if(mode!=='reviewed'||!priorNative||targets.length<2||targets.length>6||!support.value||targets.includes(support.value))
              throw new Error('请从已退回原件读取台板和 2–6 件不同的展品，不能选择台板本身。');
            parameters={support_name:support.value};
          } else if(selectedOperation==='set_material_roughness'){
            if(mode!=='reviewed'||!priorNative||targets.length!==1) throw new Error('只可从本任务已退回的原件选一个网格。');
            const value=roughness.valueAsNumber;
            if(!(value>=0&&value<=1)) throw new Error('粗糙度须介于 0 和 1 之间。');
            parameters={roughness:value};
          } else if(selectedOperation==='duplicate_mesh'){
            if(mode!=='reviewed'||!priorNative||targets.length!==1) throw new Error('只可从本任务已退回的原件选一个网格复制。');
            const offset=cloneOffset.map(input=>input.valueAsNumber);
            if(offset.every(x=>x===0)||!offset.every(x=>Number.isFinite(x)&&Math.abs(x)<=1000&&(x===0||Math.abs(x)>=.001)))
              throw new Error('请填写非零世界偏移，单轴非零值限 0.001–1000 场景单位，可为负。');
            const copy_name=needed(cloneName.value,'请给独立副本填写名称。');
            if(copy_name===targets[0]||new TextEncoder().encode(copy_name).length>48) throw new Error('复制名称与原件不同；不超过 48 个 UTF-8 字节。');
            parameters={copy_name,offset};
          } else if (selectedOperation === 'scale_wall_xy') {
            const pivot_xy = [pivotX.valueAsNumber, pivotY.valueAsNumber];
            const factor = ratio.valueAsNumber;
            if (!pivot_xy.every(n => Number.isFinite(n) && Math.abs(n) <= 1000)
                || !Number.isFinite(factor) || factor < 0.1 || factor > 4 || factor === 1)
              throw new Error('请填写 −1000 至 1000 的世界坐标支点，倍率须在 0.1 至 4 之间且不等于 1。');
            parameters = {pivot_xy, factor};
          } else if(selectedOperation === 'set_render_visibility'){
            if(visible.value!=='show' && visible.value!=='hide') throw new Error('请选择在渲染中显示或隐藏。');
            parameters={render_visible:visible.value==='show'};
          } else if(selectedOperation === 'set_material_color'){
            const chosen=color.value.trim().toUpperCase();
            if(!/^#[0-9A-F]{6}$/.test(chosen)) throw new Error('请填写六位十六进制颜色，例如 #2878C8。');
            if(objectColor.checked && targets.length!==1) throw new Error('共享几何的单对象改色，每次只选一个对象。');
            parameters={base_color_hex:chosen,...(objectColor.checked?{shared_mesh_override:true as const}:{})};
          } else {
            if (!Number.isFinite(value) || Math.abs(value) < 0.001 || Math.abs(value) > 100000 ||
                (selectedOperation==='resize' && value < 0) || (selectedOperation==='rotate' && Math.abs(value) > 360))
              throw new Error('请填写有效数值。尺寸须为正；位移可为负；旋转限 ±360°。');
            parameters = {axis:axisAtClick, dimension:value};
          }
          const payload = await sourcePayload(file,mode);
          if (sourceKind.value !== mode || model.files?.[0] !== file) throw new Error('修改来源已变更，请重新运行。');
          notice.textContent = 'Blender 正在修改副本并渲染预览…';
          await runNative('Blender', {...payload,operation:selectedOperation,
            names:targets, ...parameters}, 125000);
        })));
    }
    if (attempt.execution_state === 'WAITING_HANDOFF') {
      right.append(section('等待人工交接', ...handoffDownloads, action('我已交给执行者', async () => {
        await api(prefix + '/handoff-declarations', { claim: 'userDeclaredHandoff', actor: attempt.data_origin === 'test' ? 'test-user' : 'user',
          channel: 'manual-file', target_version: version });
        reload();
      })));
    } else {
      const file = el('input', { type: 'file', accept: 'image/png,image/jpeg' });
      const nativeFile = el('input', { type: 'file', accept: '.blend' });
      const summary = textBox('这次交回了什么');
      right.append(section('等待外部结果', ...handoffDownloads, field('返回原件（PNG / JPEG）', file),
        field('Blender 可编辑原件（选填 · .blend）', nativeFile),
        el('small', {}, '仅限未压缩的 .blend，最大 16 MiB；和预览同属于这一版。'), field('交付说明', summary),
        action('导入这一版', async () => {
          const selectedFile = file.files?.[0];
          if (!selectedFile) throw new Error('请选择返回的原件。');
          const description = needed(summary.value, '请填写交付说明。');
          const native = nativeFile.files?.[0];
          if (native && (!native.name.toLowerCase().endsWith('.blend') || native.size < 32 || native.size > 16 * 1024 * 1024))
            throw new Error('请选择 16 MiB 以内的未压缩 .blend 原件。');
          if (native && !/^BLENDER[_-][vV][0-9]{3}$/.test(await native.slice(0, 12).text()))
            throw new Error('Blender 原件须以未压缩 .blend 保存。');
          const asset = await importImage(project, selectedFile);
          await api(prefix + '/results', { data_origin: attempt.data_origin,
            ...(native ? { native_blend_base64: bytesBase64(new Uint8Array(await native.arrayBuffer())) } : {}),
            result: {
            schemaVersion: 'ai-work-lab/design-result/v1', resultId: 'image-' + attempt.attempt_id,
            taskId: task.task_id, attemptId: attempt.attempt_id, designProjectId: pack.design_project_id,
            planId: pack.plan_id, planRevision: revision, targetVersion: version, filename: selectedFile.name,
            summary: description, returnedAsset: { id: asset.id, version_id: asset.version_id, sha256: asset.sha256 },
            evidenceRefs: [asset.sha256],
          } });
          reload();
        })));
    }
  }

  type OriginalSelection = {
    projectId: string; taskId: string; resultId: string; assetId: string; versionId: string; sha256: string;
  };
  const historyKey = 'awlHandoffOriginal';
  const entryState = (): Record<string, unknown> => {
    const state: unknown = window.history.state;
    return state && typeof state === 'object' && !Array.isArray(state) ? state as Record<string, unknown> : {};
  };
  const stored = entryState()[historyKey];
  const saveSelection = (value?: OriginalSelection): void => {
    const state = { ...entryState() };
    if (value) state[historyKey] = value;
    else if (Object.hasOwn(state, historyKey)) delete state[historyKey];
    else return;
    window.history.replaceState(state, '');
  };
  const sameEntry = () => right.isConnected && window.location.hash === routeHash;
  let requestVersion = 0;
  let clearVisible: (() => void) | undefined;
  let reopenOriginal: (() => Promise<void>) | undefined;
  let latestOriginal: (() => Promise<void>) | undefined;
  let repeatMark: { identity: OriginalSelection; editor: ReturnType<typeof regionEditor> } | undefined;
  const versions: { label: string; identity: OriginalSelection }[] = [];
  async function readOriginal(identity: OriginalSelection): Promise<AssetContentResponse> {
    const read = await api<AssetContentResponse>(`/v1/results/${encodeURIComponent(identity.resultId)}?view=original`);
    if (read.asset.id !== identity.assetId || read.asset.version_id !== identity.versionId
        || read.asset.sha256 !== identity.sha256) throw new Error('当前原件与收到的版本不符。');
    return read;
  }
  const originalSrc = (read: AssetContentResponse) =>
    'data:' + read.asset.media_type + ';base64,' + read.content_base64;
  for (const [index, result] of task.results.entries()) {
    const asset = result.raw.returnedAsset;
    const storedMarks = new Map(result.verifications.filter(v=>v.checks?.revision_requested && asset).flatMap(v=>{
      const saved = recoverMark(v.detail || '',{project_id:project.project_id,task_id:task.task_id,
        result_id:result.result_id,asset_id:asset!.id,version_id:asset!.version_id,sha256:asset!.sha256});
      return saved ? [[v.verification_id,saved] as const] : [];
    }));
    const lastMark = [...storedMarks.values()].at(-1);
    const history = section('返回版本 v' + (index + 1), el('p', {}, result.raw.summary));
    right.append(history);
    const receipt = result.raw.controlReceipt;
    if (receipt?.host === 'FreeCAD' && receipt.box) {
      history.append(fold('FreeCAD 执行记录',
        el('p', {}, 'FreeCAD ' + receipt.version + ' · 保存后重新打开'),
        el('p', {}, receipt.box.name + '：' + receipt.box.dimensions_mm.join(' × ') + ' mm'),
        ...(receipt.box.through_hole ? [el('p', {}, '通孔 · Ø' + receipt.box.through_hole.diameter_mm
          + ' mm · 孔心 X / Y：'+receipt.box.through_hole.center_xy_mm.join(' / ')+' mm'),
          ...(receipt.operation==='resize_drilled_panel'?[el('p',{},'原板件尺寸：'+
            receipt.before_box?.dimensions_mm.join(' × ')+' mm · '+
            (receipt.hole_anchor_mode==='centered'?'居中孔随板中心':'孔心保留固定偏移')+' · 原件未覆盖')]:[]),
          ...(receipt.operation==='move_hole_xy'?[el('p',{},'原孔心 X / Y：'+
            receipt.before_box?.through_hole?.center_xy_mm.join(' / ')+' mm · 保留原 FCStd 和孔径')]:[])] :
          receipt.before_box ? [el('p', {}, '原宽度：' + receipt.before_box.dimensions_mm[1] + ' mm')] : [])));
    } else if (receipt?.host === 'Inkscape') {
      history.append(fold('Inkscape 执行记录',
        el('p', {}, receipt.version + ' · 保存后重新打开'),
        el('p', {}, '可编辑标题：' + (receipt.title ?? '') + ' · ' + (receipt.fill ?? '')),
        ...(receipt.operation==='place_verified_title'?[el('p',{},'活字已复用到毫米框内 · 待核验'),
          el('p',{},'标题实际位置及尺寸：'+receipt.title_bounds_mm?.map(v=>Number(v.toFixed(2))).join(' / ')+' mm'),
          el('small',{},'标题源稿：'+receipt.title_donor_native_sha256),
          el('small',{},'版式源稿：'+receipt.source_sha256),
          el('small',{},'活字资产：'+receipt.title_asset_sha256)]:[]),
        ...(receipt.operation==='return_external_title'?[el('p',{},'外部返稿 · '+(receipt.before_title??'')+' → '+receipt.title
          +' · '+receipt.before_fill+' → '+receipt.fill+' · 待核验'),
          el('p',{},'外部提交指纹：'+(receipt.external_input_sha256??'')),
          el('p',{},'重建候选指纹：'+(receipt.result_sha256??'')+' · 未覆盖原版')]:[]),
        ...(receipt.operation==='move_artwork_accent'?[el('p',{},'定位标记偏移：'+receipt.delta_mm?.join(' / ')+' mm'),
          el('p',{},'位置（X / Y）：'+receipt.before_accent_bounds_mm?.slice(0,2).join(' / ')+' → '+
            receipt.after_accent_bounds_mm?.slice(0,2).join(' / ')+' mm · 上一版原件未覆盖')]:
          receipt.operation==='recolor_artwork_accent'?[el('p',{},'定位标记填色：'+
            receipt.before_accent_fill+' → '+receipt.accent_fill+' · 原件未覆盖')]:
          receipt.operation==='outline_artwork_accent'?[el('p',{},'定位标记描边：'+
            (receipt.before_accent_stroke ? receipt.before_accent_stroke+' / '+receipt.before_accent_stroke_width_mm+' mm' : '无描边')
            +' → '+receipt.accent_stroke+' / '+receipt.accent_stroke_width_mm+' mm · 原件未覆盖')]:
          receipt.operation==='resize_artwork_accent'?[el('p',{},'定位标记尺寸：'+
            (receipt.before_size_mm??receipt.before_accent_bounds_mm?.slice(2))?.map(v=>Number(v.toFixed(3))).join(' × ')+' → '+
            receipt.size_mm?.join(' × ')+' mm · 左上角固定 · 上一版原件未覆盖')]:
          receipt.accent_id?[el('p',{},'已添加独立可编辑的定位标记 awl-accent')]:[]),
        el('p', {}, '原 CAD 俯视轮廓未改 · ' + (receipt.dimensions_mm ?? []).join(' × ') + ' mm')));
    } else if (receipt) {
      const created = receipt.created;
      history.append(fold('Blender 执行记录',
        ...(receipt.source_result_id ? [el('p',{},'从本任务已退回原件修订 · 未覆盖历史版本')] : []),
        ...(created ? [el('p', {}, 'Blender ' + receipt.version + ' · 空场景创建 · 保存后读回'),
          el('p', {}, created.name + '：' + created.dimensions.map(x=>Number(x.toPrecision(5))).join(' × ')),
          el('p', {}, '可编辑网格 · ' + created.mesh_vertices + ' 顶点 / ' + created.mesh_faces + ' 面')]
          : receipt.operation === 'duplicate_mesh' && receipt.duplicate ?
            [el('p',{},receipt.duplicate.source_name+' → '+receipt.duplicate.copy_name),
             el('p',{},'独立网格和材质 · 世界偏移 '+receipt.duplicate.offset.join(' / ')+' 场景单位 · 保存后读回')]
          : receipt.support_alignment ? [
            el('p',{},'支撑台板：'+receipt.support_alignment.support_name+' · 顶面 Z '+Number(receipt.support_alignment.plane_z.toFixed(6))+' · 待核验'),
            ...Object.entries(receipt.support_alignment.items).map(([name,row])=>
              el('p',{},name+' · 底面 '+Number(row.bottom_before_z.toFixed(6))+' → '+Number(row.bottom_after_z.toFixed(6)))),
            el('small',{},'本轮源稿：'+receipt.source_sha256+' · 台板未改')]
          : receipt.assembly ?
            [el('p',{},'组装 '+receipt.assembly.object_name+' · 世界坐标 '+receipt.assembly.position.join(' / ')+
                ' · 保留原 '+receipt.assembly.preserved_object_count+' 个对象 · 待核验'),
             el('small',{},'对象源稿：'+receipt.donor_native_sha256),el('small',{},'已核验独立对象：'+receipt.donor_asset_sha256),
             el('small',{},'场景源稿：'+receipt.source_sha256)]
          : receipt.camera_focal_length ?
            [el('p',{},receipt.camera_focal_length.camera_name+' · 焦距 '+
              Number(receipt.camera_focal_length.before_mm.toFixed(4))+' → '+
              Number(receipt.camera_focal_length.after_mm.toFixed(4))+' mm · 相机位置不变')]
          : receipt.material_roughness ?
            [el('p',{},receipt.material_roughness.object_name+' · 材质粗糙度 '+
              Number(receipt.material_roughness.before.toFixed(6))+' → '+Number(receipt.material_roughness.after.toFixed(6))+
              ' · 已另存材质副本')]
          : receipt.operation === 'set_material_color' ?
            [el('p',{},'Blender '+receipt.version+' · 底色确认 · 保存后读回'),
             ...Object.entries(receipt.material_colors??{}).map(([name,item])=>el('p',{},
               name+'：'+(item.before_material??'无材质')+' → '+item.color_hex+(item.material_link==='OBJECT'
                 ?'（仅此对象，保留共享几何 · '+item.shared_mesh_users+' 个对象）':'（独立材质副本）')))]
          : receipt.operation === 'set_render_visibility' ?
            [el('p',{},'Blender '+receipt.version+' · 渲染显示 · 保存后读回；编辑视图未改'),
             ...Object.entries(receipt.render_visibility??{}).map(([name,item])=>
               el('p',{},name+'：渲染'+(item.before?'显示':'隐藏')+' → '+(item.after?'显示':'隐藏')))]
          : receipt.operation === 'scale_wall_xy' ?
            [el('p', {}, 'Blender ' + receipt.version + ' · 世界 XY ×' + receipt.factor
              + ' · 支点 (' + receipt.pivot_xy?.join(', ') + ') · Z 深度不变 · 保存后读回'),
              ...Object.entries(receipt.meshes ?? {}).map(([name, m]) => {
                const size = (b:number[][]) => [0,1].map(i=>Number((b[1][i]-b[0][i]).toPrecision(5))).join(' × ');
                return el('p', {}, name + '：' + size(m.before_bounds) + ' → ' + size(m.after_bounds) + '（场景单位）');
              })]
          : [el('p', {}, 'Blender ' + receipt.version + ' · ' + receipt.axis + ' 轴 · 保存后读回' +
            (receipt.operation === 'move_mesh_axis' ? '（坐标）' : receipt.operation === 'rotate_mesh_euler_axis' ? '（角度）' : '')),
            ...Object.entries(receipt.after ?? {}).map(([name, dim]) =>
              el('p', {}, name + '：' + receipt.before?.[name]?.toPrecision(4) + ' → ' + dim.toPrecision(4)))])));
    }
    const native = result.raw.returnedNative;
    const isCad = native?.filename.endsWith('.FCStd');
    const isInk = native?.filename.endsWith('.svg') && receipt?.host === 'Inkscape';
    const isBlend = native?.filename.endsWith('.blend');
    const originalFormat = isInk ? ['Inkscape', 'svg'] : isCad ? ['FreeCAD', 'FCStd'] : ['Blender','blend'];
    const nativeDownload = native ? () => action('下载可编辑 .' + originalFormat[1], async () => {
      const read = await api<{native: NativeOriginal; content_base64: string}>(
        `/v1/results/${encodeURIComponent(result.result_id)}?view=native`);
      const bytes = Uint8Array.from(atob(read.content_base64), unit => unit.charCodeAt(0));
      const sha = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const digest = Array.from(sha, byte => byte.toString(16).padStart(2, '0')).join('');
      if (read.native.sha256 !== native.sha256 || bytes.length !== native.byte_size ||
          'sha256:' + digest !== native.sha256) throw new Error('可编辑原件与当前版本不符。');
      downloadFile(new Blob([bytes], {type:isInk ? 'image/svg+xml' : 'application/octet-stream'}),
        `${originalFormat[0]}-v${index + 1}.${originalFormat[1]}`);
    }) : undefined;
    const exportGlb = native && isBlend ? () => action('导出静态模型 GLB', async () => {
      const read = await api<{export:{format:string;sha256:string;source_sha256:string;byte_size:number};content_base64:string}>(
        `/v1/results/${encodeURIComponent(result.result_id)}/export-glb`,
        {source_sha256:native.sha256},{timeoutMs:125000});
      const bytes=Uint8Array.from(atob(read.content_base64), unit=>unit.charCodeAt(0));
      const sha=new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const digest=Array.from(sha, byte=>byte.toString(16).padStart(2,'0')).join('');
      if (read.export.format!=='glb'||read.export.source_sha256!==native.sha256||
          bytes.length!==read.export.byte_size||read.export.sha256!=='sha256:'+digest)
        throw new Error('GLB 与当前原件或保存摘要不符。');
      downloadFile(new Blob([bytes],{type:'model/gltf-binary'}), `Blender-v${index + 1}.glb`);
      notice.textContent='已保存 GLB。原 .blend 不变；GLB 仅含可见静态网格，不含灯光、相机或动画。';
    }) : undefined;
    const exportCadSvg = native && isCad && receipt?.host === 'FreeCAD' ? () =>
      action('下载可编辑俯视 SVG', async () => {
        const read = await api<{export:{format:string;projection:string;sha256:string;source_sha256:string;byte_size:number};content_base64:string}>(
          `/v1/results/${encodeURIComponent(result.result_id)}?view=cad-svg-v1&source_sha256=${encodeURIComponent(native.sha256)}`);
        const bytes = Uint8Array.from(atob(read.content_base64), unit => unit.charCodeAt(0));
        const sha = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        const digest = Array.from(sha, byte => byte.toString(16).padStart(2, '0')).join('');
        if (read.export.format !== 'svg' || read.export.projection !== 'cad-svg-v1' ||
            read.export.source_sha256 !== native.sha256 || bytes.length !== read.export.byte_size ||
            read.export.sha256 !== 'sha256:' + digest)
          throw new Error('SVG 与当前 FreeCAD 版本不符。');
        downloadFile(new Blob([bytes], {type:'image/svg+xml'}), `FreeCAD-v${index + 1}-top.svg`);
        notice.textContent = '已导出 1:1 毫米俯视矢量，可用于平面排版，不是施工图。';
      }) : undefined;
    const exportCadStep = native && isCad && receipt?.host === 'FreeCAD' ? () =>
      action('导出 STEP 实体', async () => {
        const read = await api<{export:{format:string;sha256:string;source_sha256:string;byte_size:number};content_base64:string}>(
          `/v1/results/${encodeURIComponent(result.result_id)}/export-step`, {source_sha256:native.sha256}, {timeoutMs:65000});
        const bytes = Uint8Array.from(atob(read.content_base64), unit => unit.charCodeAt(0));
        const sha = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        const digest = Array.from(sha, byte => byte.toString(16).padStart(2, '0')).join('');
        if (read.export.format !== 'step' || read.export.source_sha256 !== native.sha256 ||
            bytes.length !== read.export.byte_size || read.export.sha256 !== 'sha256:' + digest)
          throw new Error('STEP 与当前 FreeCAD 原件不符。');
        downloadFile(new Blob([bytes], {type:'model/step'}), `FreeCAD-v${index + 1}.step`);
        notice.textContent = '已导出 STEP 实体，可用于 CAD 交换。参数历史仍保存在 FCStd 原件。';
      }) : undefined;
    const exportInkPdf=native && isInk ? ()=>action('导出或下载矢量 PDF',async()=>{
      type InkPdf={export:{format:string; version:string; purpose:string; source_sha256:string;
        sha256:string; byte_size:number; review_id:string};content_base64:string};
      const scope={task_id:task.task_id,source_sha256:native.sha256};
      const path='/v1/results/'+encodeURIComponent(result.result_id);
      let read:InkPdf;
      try{
        read=await api<InkPdf>(path+'?'+new URLSearchParams({view:'inkscape-pdf-v1',...scope}).toString());
      }catch(error){
        if(!errMsg(error).includes('INKSCAPE_PDF_ABSENT'))throw error;
        const review=result.verifications.filter(row=>row.axis==='technical').at(-1);
        if(review?.outcome!=='PASS'||review.current_validity!=='CURRENT')
          throw new Error('请先对这一版 SVG 完成技术核验；未生成 PDF。');
        try{
          read=await api<InkPdf>(path+'/export-inkscape-pdf',{...scope,review_id:review.verification_id},{timeoutMs:65000});
        }catch(error){
          if(errMsg(error).includes('INKSCAPE_RUNTIME_NOT_AVAILABLE'))throw new Error('本机 Inkscape 不可用，且这版还没有已生成的 PDF。');
          if(errMsg(error).includes('INKSCAPE_PDF_REVIEW_CHANGED'))throw new Error('本版技术核验记录已变化，请刷新后确认。');
          throw error;
        }
      }
      const bytes=Uint8Array.from(atob(read.content_base64),x=>x.charCodeAt(0));
      const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      const digest='sha256:'+Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
      if(read.export.format!=='pdf'||read.export.purpose!=='LOCAL_VECTOR_REVIEW_ONLY'||
          read.export.source_sha256!==native.sha256||bytes.length!==read.export.byte_size||digest!==read.export.sha256)
        throw new Error('PDF 与这一版 SVG 不符，未下载。');
      downloadFile(new Blob([bytes],{type:'application/pdf'}),'Inkscape-v'+(index+1)+'-vector.pdf');
      notice.textContent='已下载本机矢量 PDF；未发送或打印，原 SVG 保持可编辑。';
    }):undefined;
    if(isBlend && native && receipt?.host==='Blender') {
      const select=el('select',{'aria-label':'Blender 可独立交接对象'},option('','先读取可交接对象'));
      const status=el('p',{'aria-live':'polite'});
      const assetPath='/v1/results/'+encodeURIComponent(result.result_id)+'/blender-object-asset';
      const identity=()=>{
        const review=result.verifications.filter(row=>row.axis==='technical').at(-1);
        if(review?.outcome!=='PASS'||review.current_validity!=='CURRENT')
          throw new Error('请先完成这版原件的技术核验。');
        return {task_id:task.task_id,source_sha256:native.sha256,review_id:review.verification_id};
      };
      history.append(fold('导出独立 Blender 对象',
        el('p',{},'把一个支持的独立网格另存为可继续编辑的 .blend，可打开或追加到其他项目。不含原场景的其他对象、灯光或相机。'),
        action('读取可交接对象',async()=>{
          const scope=identity();
          const loaded=await api<{source_sha256:string;review_id:string;catalog:{total:number;truncated:boolean;objects:{name:string;vertices:number}[]}}>
            (assetPath,{...scope,operation:'list'},{timeoutMs:95000});
          if(loaded.source_sha256!==scope.source_sha256||loaded.review_id!==scope.review_id)
            throw new Error('对象清单与原件版本不符。');
          select.replaceChildren(option('','请选择一个对象'),...loaded.catalog.objects.map(obj=>
            option(obj.name,obj.name+' · '+obj.vertices+' 顶点')));
          status.textContent=loaded.catalog.total?'可交接对象 '+loaded.catalog.total+' 个'+(loaded.catalog.truncated?'，显示前 200 个。':'。')
            :'本版没有符合条件的独立网格。';
        }),field('选取对象',select),status,
        action('下载独立对象 .blend',async()=>{
          const scope=identity();
          const target=needed(select.value,'请从源文件读取清单并选一个对象。');
          const read=await api<{export:{format:string;purpose:string;object_name:string;source_sha256:string;review_id:string;
                                      sha256:string;byte_size:number};content_base64:string}>
            (assetPath,{...scope,operation:'export',object_name:target},{timeoutMs:125000});
          const bytes=Uint8Array.from(atob(read.content_base64),x=>x.charCodeAt(0));
          const digest='sha256:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
            x=>x.toString(16).padStart(2,'0')).join('');
          if(read.export.format!=='blend'||read.export.purpose!=='LOCAL_EDITABLE_MESH_ASSET'||read.export.object_name!==target||
             read.export.source_sha256!==scope.source_sha256||read.export.review_id!==scope.review_id||
             bytes.length!==read.export.byte_size||digest!==read.export.sha256)
            throw new Error('对象副本未通过原件核对，未下载。');
          downloadFile(new Blob([bytes],{type:'application/octet-stream'}),'Blender-v'+(index+1)+'-object.blend');
          notice.textContent='已下载可编辑的独立 Blender 对象；原 .blend 保持不变。';
        })));
    }
    if(isInk && native && receipt?.source_result_id && receipt.source_review_id && receipt.source_sha256 &&
       task.results.some(row=>row.result_id===receipt.source_result_id &&
                             row.raw.controlReceipt?.host==='Inkscape' &&
                             row.raw.returnedNative?.sha256===receipt.source_sha256)){
      const readback=el('div',{'aria-live':'polite'});
      history.append(fold('与退回原件比较渲染差异',
        el('p',{},'同一个 Inkscape 重绘这版和对应退回原件。洋红色标出可见变化；使用本机字体，不代表技术核验或签收。'),
        action('计算 Inkscape 渲染差异',async()=>{
          readback.replaceChildren(el('p',{},'正在重新渲染两版…'));
          try {
            const out=await api<{comparison:{purpose:string;source_sha256:string;candidate_sha256:string;source_review_id:string;
                                source_result_id:string;overlay_sha256:string;version:string;pixel_size:number[];changed_pixels:number;bounds_px:number[]|null};
                               overlay_png_base64:string}>('/v1/results/'+encodeURIComponent(result.result_id)+'/inkscape-render-diff',
              {task_id:task.task_id,source_sha256:receipt.source_sha256,candidate_sha256:native.sha256,
                source_review_id:receipt.source_review_id},{timeoutMs:65000});
            const m=out.comparison;
            const bytes=Uint8Array.from(atob(out.overlay_png_base64),x=>x.charCodeAt(0));
            const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
            const digest='sha256:'+Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
            if(m.purpose!=='LOCAL_VISUAL_COMPARISON_NOT_VERDICT'||m.source_sha256!==receipt.source_sha256||
                m.candidate_sha256!==native.sha256||m.source_review_id!==receipt.source_review_id||
                m.source_result_id!==receipt.source_result_id||m.overlay_sha256!==digest)
              throw new Error('差异图与这次返稿的两个版本不符。');
            const pixels=(m.pixel_size[0]??0)*(m.pixel_size[1]??0);
            readback.replaceChildren(el('p',{},m.changed_pixels===0?'本次重绘未发现超过阈值的可见变化。':
              '变化 '+m.changed_pixels+' 像素 / '+pixels+'（'+(100*m.changed_pixels/pixels).toFixed(2)+'%）'),
              el('img',{class:'handoff-preview',alt:'Inkscape 渲染差异图，洋红色为变化像素',
                         src:'data:image/png;base64,'+out.overlay_png_base64}),
              el('small',{},m.version+' · '+m.pixel_size.join(' × ')+' px · 白底 · RGB 阈值 8 / 255 · 字体与抗锯齿影响结果'));
          } catch(error) {
            readback.replaceChildren();
            throw error;
          }
        }),readback));
    }
    if(isInk && native) history.append(fold('提取可编辑标题素材',
      el('p',{},'只导出这版标题活字，画板贴合文字边界。不带 CAD 轮廓、定位标记或字体文件，不改原稿。'),
      action('下载独立标题 SVG', async()=>{
        const review=result.verifications.filter(row=>row.axis==='technical').at(-1);
        if(review?.outcome!=='PASS'||review.current_validity!=='CURRENT')
          throw new Error('请先对这一版 SVG 完成技术核验；未导出标题。');
        const read=await api<{export:{format:string;purpose:string;target_id:string;source_sha256:string;
                                    review_id:string;sha256:string;byte_size:number};content_base64:string}>
          ('/v1/results/'+encodeURIComponent(result.result_id)+'/export-inkscape-title',{task_id:task.task_id,source_sha256:native.sha256,
            review_id:review.verification_id},{timeoutMs:95000});
        const bytes=Uint8Array.from(atob(read.content_base64),x=>x.charCodeAt(0));
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        const digest='sha256:'+Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
        if(read.export.format!=='svg'||read.export.purpose!=='LOCAL_EDITABLE_TITLE_ASSET'||read.export.target_id!=='awl-title'||
            read.export.source_sha256!==native.sha256||read.export.review_id!==review.verification_id||
            bytes.length!==read.export.byte_size||digest!==read.export.sha256)
          throw new Error('标题素材未通过这版原件的核对，未下载。');
        downloadFile(new Blob([bytes],{type:'image/svg+xml'}),'Inkscape-v'+(index+1)+'-title.svg');
        notice.textContent='已下载独立活字 SVG；字体未嵌入，原稿未改。';
      })));
    if(isInk&&native){
      const cadSources=task.results.flatMap((row,index)=>{
        const verify=row.verifications.filter(v=>v.axis==='technical').at(-1);
        const asset=row.raw.returnedNative;
        return row.raw.controlReceipt?.host==='FreeCAD' && asset?.filename.endsWith('.FCStd') &&
          verify?.outcome==='PASS' && verify.current_validity==='CURRENT' ?
          [{id:row.result_id,review:verify.verification_id,sha:asset.sha256,label:'v'+(index+1)+' · '+row.raw.summary}]:[];
      });
      if(cadSources.length){
        const donor=el('select',{'aria-label':'正视图的 FreeCAD 来源'},option('','选择已核验的 FreeCAD 版本'),
          ...cadSources.map(row=>option(row.id,row.label)));
        const coords=['X','Y'].map(axis=>el('input',{type:'number',min:'0',max:'100000',step:'any',
          'aria-label':'FreeCAD 正视放置 '+axis+' mm'}));
        const downloadFront=async(trim:boolean)=>{
            const vr=result.verifications.filter(row=>row.axis==='technical').at(-1);
            if(vr?.outcome!=='PASS'||vr.current_validity!=='CURRENT')throw new Error('先核验这版 Inkscape 目标稿。');
            const cad=cadSources.find(row=>row.id===donor.value);
            if(!cad)throw new Error('请选择 CAD 来源。');
            const xy=coords.map(input=>input.valueAsNumber);
            if(xy.some(n=>!Number.isFinite(n)||n<0||n>100000))throw new Error('请输入有效毫米坐标。');
            const out=await api<{export:{format:string;purpose:string;binding:{cad_result_id:string;cad_review_id:string;
                                    layout_result_id:string;layout_review_id:string};layout_sha256:string;cad_native_sha256:string;
                                    byte_size:number;sha256:string};content_base64:string}>
              ('/v1/results/'+encodeURIComponent(result.result_id)+'/export-inkscape-pdf',
                {task_id:task.task_id,source_sha256:native.sha256,review_id:vr.verification_id,
                  ...(trim?{trim_proof:true}:{}),cad_front:{donor_id:cad.id,donor_review_id:cad.review,donor_sha256:cad.sha,xy_mm:xy}},{timeoutMs:170000});
            const bytes=Uint8Array.from(atob(out.content_base64),ch=>ch.charCodeAt(0));
            const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
            const digest='sha256:'+Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
            const outBinding=out.export.binding;
            if(out.export.format!=='zip'||out.export.purpose!==(trim?'LOCAL_RGB_CAD_FRONT_TRIM_PROOF_NO_BLEED':'LOCAL_VISIBLE_FRONT_ELEVATION_REVIEW_ONLY')||
               outBinding.cad_result_id!==cad.id||outBinding.cad_review_id!==cad.review||
               outBinding.layout_result_id!==result.result_id||outBinding.layout_review_id!==vr.verification_id||
               out.export.cad_native_sha256!==cad.sha||out.export.layout_sha256!==native.sha256||
               out.export.sha256!==digest||out.export.byte_size!==bytes.length)
              throw new Error('审阅副本与选定的版本不符，未下载。');
            downloadFile(new Blob([bytes],{type:'application/zip'}),'Inkscape-v'+(index+1)+(trim?'-cad-front-trim-proof.zip':'-cad-front-review.zip'));
            notice.textContent=trim?'已下载含正视图的裁切审阅校样；原件不改，不生成出血，不代表印刷验收。':'已下载独立可编辑的正视审阅副本，原件不改。';
        };
        history.append(fold('放入 FreeCAD 1:1 正视轮廓',
          el('p',{},'从同任务已核验 CAD 取可见正视线，以指定毫米坐标放入本版 SVG 的独立可编辑审阅图层。不缩放，不改原件，不含 CAD 拓扑、隐线或验收。'),
          field('已核验的 FreeCAD 来源',donor),field('左侧 X（mm）',coords[0]!),field('顶部 Y（mm）',coords[1]!),
          action('下载含 FreeCAD 正视的 Inkscape 审阅 ZIP',()=>downloadFront(false)),
          ...(result===current&&!finished?[action('下载含正视图的裁切校样 ZIP',()=>downloadFront(true))]:[])));
      }
    }
    if(isInk&&native) history.append(fold('Inkscape 1:1 裁切校样',
      el('p',{},'校样在原画板外加可见裁切标记，原图形不缩放。ZIP 含原 SVG、可编辑校样 SVG 和矢量 PDF。没有生成出血，不是 CMYK、PDF/X 或印刷签收。'),
      action('下载 Inkscape 裁切校样 ZIP',async()=>{
        const review=result.verifications.filter(row=>row.axis==='technical').at(-1);
        if(review?.outcome!=='PASS'||review.current_validity!=='CURRENT')
          throw new Error('请先对本版完成技术核验。');
        const out=await api<{export:{format:string;purpose:string;source_sha256:string;review_id:string;byte_size:number;sha256:string};
                             content_base64:string}>('/v1/results/'+encodeURIComponent(result.result_id)+'/export-inkscape-pdf',
          {task_id:task.task_id,source_sha256:native.sha256,review_id:review.verification_id,trim_proof:true},{timeoutMs:95000});
        const bytes=Uint8Array.from(atob(out.content_base64),x=>x.charCodeAt(0));
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        const digest='sha256:'+Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
        if(out.export.format!=='zip'||out.export.purpose!=='LOCAL_RGB_TRIM_PROOF_NO_BLEED'||
           out.export.source_sha256!==native.sha256||out.export.review_id!==review.verification_id||
           bytes.length!==out.export.byte_size||digest!==out.export.sha256)
          throw new Error('校样与本版原件不符，未下载。');
        downloadFile(new Blob([bytes],{type:'application/zip'}),'Inkscape-v'+(index+1)+'-trim-proof.zip');
        notice.textContent='已下载本机裁切校样，不代表印刷或验收。';
      })));
    if(exportInkPdf)history.append(fold('矢量 PDF 审阅副本',
      el('p',{},'从这版经过技术核验的 SVG 导出，保留原页尺寸和可搜索文字。字体以本机可用字体为准；不是印前、CMYK 或施工验收。'),exportInkPdf()));
    if(isCad && native && receipt?.host==='FreeCAD') {
      const location=el('select',{'aria-label':'审阅标注视图'},option('top','俯视'),option('front','正视'),option('right','右视'));
      const coordinates=['X','Y'].map(axis=>el('input',{type:'number',min:'0',max:'100',step:'any',value:'50',
        'aria-label':'审阅标注 '+axis+' 百分比'}));
      const text=el('input',{type:'text',maxlength:70,'aria-label':'Inkscape 审阅备注',placeholder:'例如：请核对板件高度'});
      type ReviewArchive={export:{format:string;purpose:string;review_id:string;source_sha256:string;byte_size:number;
        sha256:string;annotated:boolean;blender_mesh:boolean};content_base64:string};
      const reviewRoute='/v1/results/'+encodeURIComponent(result.result_id);
      const cadReview=()=>result.verifications.filter(row=>row.axis==='technical').at(-1);
      const exactReview=()=>{
        const review=cadReview();
        if(review?.outcome!=='PASS'||review.current_validity!=='CURRENT')
          throw new Error('请先对这一版 FCStd 完成技术核验。');
        return review;
      };
      const calloutInput=()=>{
        const [x,y]=coordinates.map(input=>input.valueAsNumber);
        if(![x,y].every(n=>n!==undefined&&n>=0&&n<=100))throw new Error('标注坐标须在 0–100% 之间。');
        return {view:location.value,x_percent:x,y_percent:y,text:needed(text.value,'请填写审阅备注。')};
      };
      async function downloadReview(annotated:boolean, blenderMesh=false) {
        const review=exactReview();
        const callout=annotated?calloutInput():undefined;
        const out=await api<ReviewArchive>(reviewRoute+'/export-cad-review-package',
          {task_id:task.task_id,source_sha256:native!.sha256,review_id:review.verification_id,...(callout?{callout}:{}),...(blenderMesh?{blender_mesh:true}:{})},{timeoutMs:125000});
        await releaseArchive(out,review.verification_id,annotated,blenderMesh);
      }
      async function releaseArchive(out:ReviewArchive,reviewId:string,annotated:boolean,blenderMesh:boolean) {
        const bytes=Uint8Array.from(atob(out.content_base64),x=>x.charCodeAt(0));
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        const digest='sha256:'+Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
        if(out.export.format!=='zip'||out.export.purpose!==(blenderMesh?'LOCAL_EDITABLE_MESH_ONLY':'VISIBLE_GEOMETRY_REVIEW_ONLY')||
           out.export.blender_mesh!==blenderMesh||out.export.annotated!==annotated||
           out.export.source_sha256!==native!.sha256||out.export.review_id!==reviewId||
           bytes.length!==out.export.byte_size||digest!==out.export.sha256)
          throw new Error('交接包与该版原件不符，未下载。');
        downloadFile(new Blob([bytes],{type:'application/zip'}),'FreeCAD-v'+(index+1)+(blenderMesh?'-blender-mesh.zip':annotated?'-annotated-review.zip':'-review.zip'));
        notice.textContent=blenderMesh?'已下载 CAD 原件、STEP 与 Blender 网格副本；原 CAD 不变。':annotated?'已下载单独的 Inkscape 标注稿和未改原件，不代表签收。':'已下载原件与三视图，无外部发送。';
      }
      // Explicit local jobs only for these two current, exact CAD derivatives. Historical routes are unchanged.
      function nativeExportAction(mesh=false){
        const prepare=mesh?'生成 Blender 网格 ZIP':'生成标注审阅 ZIP';
        const check=mesh?'核对网格包状态':'核对标注包状态';
        const retrieve=mesh?'取回 Blender 网格 ZIP':'取回标注审阅 ZIP';
        if(result!==current||finished)return action(mesh?'下载 FreeCAD → Blender 网格 ZIP':'下载含 Inkscape 标注的交接 ZIP',()=>downloadReview(!mesh,mesh));
        const review=cadReview();
        const scope={project_id:project!.project_id,task_id:task.task_id,source_sha256:native!.sha256,
          review_id:review?.verification_id??''};
        const key=[scope.project_id,scope.task_id,result.result_id,scope.source_sha256,scope.review_id,mesh?'mesh':'annotation'].join('.');
        const output=el('p',{'aria-live':'polite'});
        const proceed=el('button',{type:'button',class:'handoff-action',onclick:()=>void operate()},prepare);
        const discard=el('button',{type:'button',class:'ghost-btn',onclick:()=>void skip()},'放弃取回');
        let busy=false;
        function paint(){
          const known=pendingCadExports.get(key);
          proceed.textContent=known?(known.ready?retrieve:check):prepare;
          proceed.disabled=busy;discard.disabled=busy;discard.hidden=!known;
        }
        function jobRoute(id:string){return reviewRoute+'/cad-annotation-job/'+encodeURIComponent(id);}
        function communicate(error:unknown){
          const code=errMsg(error);
          if(code==='CAD_BACKGROUND_NOT_FOUND'){
            forgetCadExportHint(key);
            output.textContent='本次启动未读到该生成记录，可能已重启或超过保留期。没有自动重做。';
          }else if(code==='CAD_BACKGROUND_SOURCE_CHANGED'){
            forgetCadExportHint(key);
            output.textContent='当前轮或原件技术核验已变化，旧包不会交付。请重新打开当前原件。';
          }else if(code==='CAD_BACKGROUND_BUSY'){
            output.textContent='本机已有 CAD 交接包在生成或等待取回；没有启动第二个。';
          }else output.textContent='没有确认本机交接包状态。可再次核对；不会自动生成或领取。';
        }
        async function operate(){
          if(busy)return;busy=true;paint();
          try{
            exactReview();
            const known=pendingCadExports.get(key);
            if(!known){
              const options=mesh?{blender_mesh:true}:{callout:calloutInput()};
              if(!scope.review_id)throw new Error('请先完成这版技术核验。');
              const id=crypto.randomUUID().replaceAll('-','');
              if(pendingCadExports.size>=8)pendingCadExports.delete(pendingCadExports.keys().next().value!);
              pendingCadExports.set(key,{id,ready:false});
              saveCadExportHints();
              try{
                const started=await api<{job_id:string;state:string}>(reviewRoute+'/export-cad-review-package',{
                  task_id:scope.task_id,source_sha256:scope.source_sha256,review_id:scope.review_id,...options,background_id:id,
                },{reconcileOnTransportLoss:true});
                if(started.job_id!==id)throw new WriteOutcomeUnknownError('未确认生成请求编号。');
                output.textContent='已请求本机后台生成，可先做其他工作。完成后请自己核对并取回。';
              }catch(error){
                if(!(error instanceof WriteOutcomeUnknownError))forgetCadExportHint(key);
                communicate(error);
              }
            }else if(known.ready){
              const archive=await api<ReviewArchive>(jobRoute(known.id)+'/claim',scope,{reconcileOnTransportLoss:true});
              forgetCadExportHint(key);
              if(!sameEntry())return;
              await releaseArchive(archive,scope.review_id,!mesh,mesh);
              output.textContent=mesh?'已取回该版网格副本；原件不变，不代表签收或施工精度。':'这版只读审阅包已取回，不代表签收或批准。';
            }else{
              const state=await api<{job_id:string;state:string;error_code?:string}>(jobRoute(known.id));
              if(state.job_id!==known.id)throw new Error('CAD_BACKGROUND_NOT_FOUND');
              known.restored=false;
              if(state.state==='RUNNING'){output.textContent='本机仍在生成；工作台可继续操作。';}
              else if(state.state==='READY'){known.ready=true;output.textContent='已生成。请明确点击取回；不会自动下载。';}
              else if(state.state==='FAILED'){
                forgetCadExportHint(key);
                output.textContent='本机已确认没有生成可取回的包（'+(state.error_code??'未提供原因')+'）。不会自动重试。';
              }else{
                forgetCadExportHint(key);
                output.textContent=state.state==='SERVED'?'本机已提供过该包，缓存已清理；浏览器是否保存需自行核对。':
                  '这次的包已放弃或不可取回。没有自动重新生成。';
              }
            }
          }catch(error){
            const known=pendingCadExports.get(key);
            if(known?.ready)known.ready=false; // Lost claim reply: read state before another claim.
            const code=errMsg(error);
            if(!code.startsWith('CAD_BACKGROUND_')&&!(error instanceof WriteOutcomeUnknownError)&&!known)output.textContent=code;
            else communicate(error);
          }finally{busy=false;paint();}
        }
        async function skip(){
          const known=pendingCadExports.get(key);
          if(busy||!known)return;busy=true;paint();
          try{
            const after=await api<{job_id:string;state:string}>(jobRoute(known.id)+'/discard',scope,{reconcileOnTransportLoss:true});
            if(after.job_id!==known.id||after.state!=='DISCARDED')throw new WriteOutcomeUnknownError('未确认已放弃。');
            forgetCadExportHint(key);
            output.textContent='已放弃取回；不会终止其他宿主任务，也不会保存生成的包。';
          }catch(error){communicate(error);}
          finally{busy=false;paint();}
        }
        paint();
        if(pendingCadExports.get(key)?.restored)output.textContent='此标签页找回了上次的请求编号。请先核对本机状态，不会自动重做或取回。';
        return el('div',{},proceed,discard,output);
      }
      history.append(fold('FreeCAD → Blender 可编辑网格',
        el('p',{},'需要本机 FreeCAD 和 Blender。ZIP 含原 FCStd、STEP 和可编辑 .blend 三角网格，毫米转换为米。网格不含 CAD 参数、精确曲面或施工公差。'),
        nativeExportAction(true)));
      history.append(fold('FreeCAD 三视图交接包',
        el('p',{},'ZIP 含未经修改的可编辑 FCStd、1:1 毫米的可编辑俯视/正视/右视 SVG 和版本指纹。只展示可见几何，不是施工图或打印缩放保证。'),
        action('下载 FreeCAD 三视图 ZIP',()=>downloadReview(false)),
        fold('通过 Inkscape 添加审阅标注',
          el('p',{},'需要本机 FreeCAD 和 Inkscape。X 从左向右、Y 从上向下。标注在独立图层，原三视图和原件不改，不代表签收或批准。'),
          field('标注视图',location),field('X（%）',coordinates[0]!),field('Y（%）',coordinates[1]!),field('备注',text),
          nativeExportAction())));
    }
    if (exportCadStep) history.append(exportCadStep());
    if (exportCadSvg) history.append(exportCadSvg());
    if (nativeDownload) history.append(nativeDownload());
    if (exportGlb) history.append(exportGlb());
    if (asset) {
      const identity: OriginalSelection = {
        projectId: project.project_id, taskId: task.task_id, resultId: result.result_id,
        assetId: asset.id, versionId: asset.version_id, sha256: asset.sha256,
      };
      const label = '版本 v' + (index + 1);
      versions.push({ label, identity });
      const preview = el('div', { class: 'handoff-original' });
      const open = el('button', { type: 'button', class: 'handoff-action', 'aria-expanded': 'false',
        onclick: () => { setInspector(false); canvasTitle.focus(); void showOriginal(); } }, '查看原件 · ' + (result.raw.filename || asset.id));
      const close = el('button', { type: 'button', class: 'ghost-btn', onclick: () => {
        requestVersion += 1;
        if (sameEntry()) saveSelection();
        clearVisible?.();
        clearVisible = undefined;
        repeatMark = undefined;
        canvasTitle.textContent = '成果审阅';
        canvasBody.replaceChildren(el('p', {}, '从任务栏选择要查看的原件。'));
        if (!right.hidden) open.focus();
        else canvasTools.querySelector('button')?.focus();
      } }, '关闭原件');
      async function showOriginal(restoring = false): Promise<void> {
        if (!sameEntry()) return;
        const request = ++requestVersion;
        clearVisible?.();
        repeatMark = undefined;
        if (!restoring) saveSelection();
        clearVisible = () => { preview.replaceChildren(); open.setAttribute('aria-expanded', 'false'); };
        open.setAttribute('aria-expanded', 'true');
        canvasTitle.textContent = '成果审阅 · ' + label;
        canvasBody.replaceChildren(preview);
        preview.replaceChildren(close, el('p', {}, '正在读取原件…'));
        try {
          const read = await readOriginal(identity);
          if (request !== requestVersion || !sameEntry()) return;
          const src = originalSrc(read);
          const image = el('img', { src, alt: result.raw.summary, class: 'handoff-preview' });
          const markable = result === current && !finished && !change;
          const editor = regionEditor(image, '返稿圈选', !markable);
          if (markable) repeatMark = {identity,editor};
          if (!markable && lastMark) editor.restore(lastMark.box);
          preview.replaceChildren(close, markable || lastMark ? editor.frame : image,
            el('a', { href: src, download: result.raw.filename || '原件' }, native ? '保存预览图' : '保存原件'),
            ...(nativeDownload ? [nativeDownload()] : []),
            ...(exportGlb ? [exportGlb()] : []),
            ...(exportCadSvg ? [exportCadSvg()] : []),
            ...(exportCadStep ? [exportCadStep()] : []),
            ...(markable ? [fold('圈选修改区域（随退回意见）',editor.controls)] :
              lastMark ? [el('p', {class:'handoff-mark-hint'}, '已显示该版本退回时保存的圈选。')] : []));
          saveSelection(identity);
        } catch (error) {
          if (request === requestVersion && sameEntry()) preview.replaceChildren(close, el('p', {}, errMsg(error)));
        }
      }
      history.append(open);
      if(pinnedReturn?.result.result_id===result.result_id)
        pinnedPreview.append(el('button',{type:'button',class:'ghost-btn',onclick:()=>open.click()},'打开这版原件预览'),
          el('button',{type:'button',class:'ghost-btn',onclick:()=>{setInspector(true);history.scrollIntoView();}},'查看这版核验选项'));
      latestOriginal = () => showOriginal(true);
      if (stored && typeof stored === 'object'
          && Object.entries(identity).every(([key, value]) => (stored as Record<string, unknown>)[key] === value)) {
        reopenOriginal = () => showOriginal(true);
      }
    }
    for (const review of result.verifications) {
      const label = review.checks?.revision_requested ? '已退回修改' :
        (review.axis === 'technical' ? (review.checks?.automatic_technical ? '自动技术核验' : '技术核验') : '专业验收')
        + ' · ' + review.outcome;
      history.append(el('p', { class: 'handoff-review' }, el('strong', {}, label),
        review.checks?.quality_scoring ? ` · 评分 ${review.checks.quality_scoring.score} 分` : '',
        '　' + (storedMarks.get(review.verification_id)?.note ?? review.detail ?? '')));
    }
    if (result !== current || finished || change) continue;
    const path = '/v1/results/' + result.result_id + '/verifications';
    history.append(action('运行技术核验', async () => { await api(path, { axis: 'technical' }); reload(); }));
    const reason = textBox('需要改哪里，下一版怎样才算合格');
    history.append(fold('退回此版本', field('修改意见', reason), action('保存退回意见', async () => {
      const message = needed(reason.value, '请填写修改意见。');
      const draft = repeatMark?.identity.resultId === result.result_id ? repeatMark : undefined;
      const bounds = draft?.editor.read();
      const annotation = draft && bounds ? markText({project_id:draft.identity.projectId,
        task_id:draft.identity.taskId,result_id:draft.identity.resultId,asset_id:draft.identity.assetId,
        version_id:draft.identity.versionId,sha256:draft.identity.sha256},bounds) : '';
      const statement = [message,annotation].filter(Boolean).join('\n\n');
      if (statement.length > 2000) throw new Error('修改意见与圈选说明合计不能超过 2000 字。');
      await api(path, { axis: 'professional', professional_verdict: 'REQUEST_CHANGES', statement });
      reload();
    })));
    if (task.acceptance.professional_required && technical?.outcome === 'PASS') {
      const approval = el('input', { placeholder: '本机签字回执编号' });
      const policy = task.acceptance.quality_scoring_policy;
      const scoreFields: HTMLElement[] = [];
      if (policy) {
        const scores = policy.dimensions.map(dimension => ({
          dimension,
          input: el('input', { type: 'number', min: 0, max: 100, step: 'any' }),
        }));
        const note = textBox('写下实际评阅结论');
        const blockers = textBox('每行一条，若没有可留空');
        const statement = el('textarea', { readonly: true, rows: 3 });
        scoreFields.push(el('p', {}, `政策 ${policy.gate_id} · 总分至少 ${policy.minimum_total}`),
          ...scores.map(({ dimension, input }) => field(
            `${dimension.title}（权重 ${dimension.weight}，最低 ${policy.minimum_dimensions[dimension.id] ?? 0}）`, input)),
          field('评阅结论', note), field('硬阻断', blockers), field('签字说明', statement),
          action('生成并选中签字说明', async () => {
            statement.value = '';
            if (scores.some(({ input }) => !input.value || !input.validity.valid))
              throw new Error('请为每项填写 0 到 100 的分数。');
            statement.value = JSON.stringify({
              note: needed(note.value, '请填写评阅结论。'),
              scores: Object.fromEntries(scores.map(({ dimension, input }) => [dimension.id, input.valueAsNumber])),
              blockers: blockers.value.split('\n').map(value => value.trim()).filter(Boolean),
            });
            notice.textContent = '请复制签字说明，粘贴到本机签字命令的说明提示中。';
            requestAnimationFrame(() => { statement.focus(); statement.select(); });
          }));
      }
      const acceptance=fold('登记专业验收', el('p', {}, '请由评阅人在本机运行以下命令。便携版用 runtime\\python.exe 替换 python；数据库和签字台账都在当前工作区。'),
        el('code', {}, `python -m backend.human_approval --store <数据库> --ledger <签字台账> --result-id ${result.result_id}`), ...scoreFields, field('签字回执编号', approval), action('登记通过', async () => {
          await api(path, { axis: 'professional', professional_verdict: 'PASS', approval_ref: needed(approval.value, '请填写回执编号。') });
          reload();
        }));
      history.append(acceptance);
      if(offerHumanReview&&result===current)acceptanceFocus=()=>{
        setInspector(true);
        acceptance.open=true;
        approval.focus();
      };
    }
  }
  const pair = versions.slice(-2);
  if (pair.length === 2) {
    const compare = el('button', { type: 'button', class: 'ghost-btn', onclick: async () => {
      if (!sameEntry()) return;
      const request = ++requestVersion;
      clearVisible?.();
      clearVisible = undefined;
      repeatMark = undefined;
      canvasTitle.textContent = '成果审阅 · 并排对照';
      canvasBody.replaceChildren(el('p', {}, '正在核对两版原件…'));
      try {
        const reads = await Promise.all(pair.map(item => readOriginal(item.identity)));
        if (request !== requestVersion || !sameEntry()) return;
        canvasBody.replaceChildren(el('div', { class: 'handoff-canvas-compare', 'aria-label': '两版原件并排' },
          ...reads.map((read, index) => el('figure', {}, el('figcaption', {}, pair[index]!.label),
            el('img', { alt: pair[index]!.label + '原件', src: originalSrc(read) })))));
      } catch (error) {
        if (request === requestVersion && sameEntry()) canvasBody.replaceChildren(el('p', {}, errMsg(error)));
      }
    } }, '对照最近两版');
    canvasTools.append(compare);
  }
  reopenOriginal ??= latestOriginal;
  // The shell renders off-DOM and commits in its promise continuation.
  // Reopen after that commit so the same-entry guard sees the live panel.
  if (!focusRequest && reopenOriginal) window.setTimeout(() => { void reopenOriginal?.(); }, 0);
}
