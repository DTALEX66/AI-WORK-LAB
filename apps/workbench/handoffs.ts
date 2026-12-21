// SPDX-License-Identifier: MIT
import { api, errMsg } from './workbench.js';
import { el, SHAPE_MISSING, shapeNoticeRows } from './ui-primitives.js';
import type { AssetRecord, AssetContentResponse, AssistancePlanListView } from './contracts.js';

interface Project { project_id: string; root_path: string; display_name: string; source: string; data_origin: string }
interface Pack { design_project_id: string; plan_id: string; plan_revision: number; plan_content_sha256: string; binding_sha256: string; binding: Record<string, unknown> }
interface Attempt { attempt_id: string; execution_state: string; pack_ref: Pack | null; data_origin: string; base_fingerprint: string; pack_plan_id: string | null }
interface WorkPackReadback {
  pack_id: string;
  status: string;
  version: number;
  readiness: { reasons: string[] };
  authorization_state?: 'PENDING' | 'ACTIVE' | 'UNAVAILABLE' | 'NOT_APPLICABLE';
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
interface ReusablePrompt {
  knowledge_entry_id: string; revision: number; entry_type: string; title: string;
  body: string; content_sha256: string;
  source: { licenseStatus: string; license: string; allowedUsage: string; citationScope: string };
}
interface PromptLibraryDetail {
  knowledge_entry_id: string; status: string; current: ReusablePrompt | null;
  source_state: { value: string } | null;
}
interface DesignCommand { command_id: string; capability: string; document: string }
interface ScoringPolicy {
  gate_id: string;
  minimum_total: number;
  minimum_dimensions: Record<string, number>;
  dimensions: { id: string; title: string; weight: number }[];
}
interface Review { verification_id: string; axis: string; outcome: string; detail: string; evidence_refs?: string[]; checks: { revision_requested?: boolean; quality_scoring?: { score: number }; automatic_technical?: boolean; editable_original_host_validation?: string } }
interface NativeReference { id: string; sha256: string }
interface Delivery {
  result_id: string; attempt_id: string; content_sha256: string; raw: { summary: string; filename?: string; returnedAsset?: Pick<AssetRecord, 'id' | 'version_id' | 'sha256'>; returnedEditableOriginal?: NativeReference };
  verifications: Review[]; binding?: { amends_result_id?: string };
}
interface TaskRow { task_id: string; project_id: string; title: string; kind: string; lifecycle: string; updated_at: string }
interface Task extends TaskRow {
  current_attempt_id: string | null; attempts: Attempt[]; results: Delivery[];
  acceptance: { delivery?: string; materials?: string; professional_required?: boolean; quality_scoring_policy?: ScoringPolicy; design_commands?: DesignCommand[]; design_project_state?: DesignState };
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
const resultLink = (project: string, task: string, result: string) =>
  pageLink(project, task) + '&' + new URLSearchParams({ result }).toString();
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
  const current = task.results.filter(result => result.attempt_id === attempt?.attempt_id).at(-1);
  const change = current?.verifications.filter(row => row.checks?.revision_requested).at(-1);
  const technical = current?.verifications.filter(row => row.axis === 'technical').at(-1);
  const finished = taskIsClosed(task);
  let nextStep = '查看当前尝试的记录。';
  if (finished) nextStep = '可查看历次交付。';
  else if (change) nextStep = '根据退回意见，生成下一轮任务包。';
  else if (current && technical?.outcome === 'FAIL') nextStep = '查看核验失败原因，再决定复核或退回修改。';
  else if (technical?.outcome === 'BLOCKED' && technical.checks?.editable_original_host_validation === 'NOT_RUN')
    nextStep = '固定工程已收回。宿主打开尚未验证，不可当作已验收。';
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

// Only carries unsaved text through the fresh-start route. It is not a saved
// draft, not in the URL or browser cache, and not shared with existing tasks.
let freshRequirement: { text: string; project: string | null } | null = null;

function freshStart(): HTMLElement {
  const requirement = textBox('例如：制作一张新品发布图，交回可编辑原件。');
  requirement.required = true;
  const error = el('p', { role: 'alert' });
  return el('section', { class: 'v2-fresh-start' },
    el('small', {}, '本地工作空间'),
    el('h3', {}, '从一条需求开始'),
    el('p', {}, '整理清楚想完成的工作，再交给合适的专业软件或协作者。'),
    el('form', { onsubmit: (event: SubmitEvent) => {
      event.preventDefault();
      const text = requirement.value.trim();
      if (!text) { error.textContent = '请填写要完成的事。'; requirement.focus(); return; }
      freshRequirement = { text, project: null };
      window.location.hash = '#/handoffs?create=1&fresh=1';
    } }, field('任务需求', requirement),
    el('div', { class: 'v2-fresh-actions' },
      el('a', { href: '#/handoffs?workCreate=1', class: 'ghost-btn' }, '新建维护任务'),
      el('button', { type: 'submit', class: 'primary-btn' }, '整理任务')),
    error));
}

export function handoffQueue(legacyProjectsKnownEmpty = false, setFirstUse?: (value: boolean) => void): HTMLElement {
  freshRequirement = null;
  const queue = el('div', { 'aria-live': 'polite' });
  const records = el('div', { 'aria-live': 'polite' });
  const projectFilter = el('select', { 'aria-label': '按项目筛选任务' }, option('', '全部项目'));
  const statusFilter = el('select', { 'aria-label': '按状态筛选任务' },
    option('', '全部状态'), option('DRAFT', '草稿'), option('READY', '待开始'),
    option('ACTIVE', '进行中'), option('closed', '已结束'));
  const focus = el('div', { 'aria-live': 'polite' });
  const load = el('button', { type: 'button', class: 'ghost-btn', onclick: refreshQueue }, '刷新跨项目待办');
  const regular = el('div', { class: 'v2-queue' }, focus,
    el('div', { class: 'v2-queue-filters' }, field('项目', projectFilter), field('状态', statusFilter), load),
    el('section', { class: 'panel' }, el('h3', {}, '设计交接待办'), queue),
    el('section', { class: 'panel' }, el('h3', {}, '工作与维护记录'), records));
  const first = el('div', { hidden: '', class: 'v2-start-route' }, freshStart());
  let previous: { unified: Project[]; tasks: TaskRow[] } | undefined;
  const matchesStatus = (task: TaskRow) => !statusFilter.value ||
    (statusFilter.value === 'closed' ? taskIsClosed(task) : statusFilter.value === task.lifecycle);
  const filterRows = () => { if (previous) renderRows(previous.unified, previous.tasks); };
  projectFilter.onchange = filterRows;
  statusFilter.onchange = filterRows;
  function renderRows(unified: Project[], tasks: TaskRow[]): void {
    const subset = unified.filter(project => !projectFilter.value || project.project_id === projectFilter.value);
    const ledger = { tasks: tasks.filter(task => (!projectFilter.value || task.project_id === projectFilter.value) && matchesStatus(task)) };
    const registry = { unified: subset };
    const latest = [...ledger.tasks].filter(task => !taskIsClosed(task) && subset.some(row => row.project_id === task.project_id))
      .sort((left, right) => (right.updated_at ?? '').localeCompare(left.updated_at ?? ''))[0];
    const project = latest && subset.find(row => row.project_id === latest.project_id);
    focus.replaceChildren(...(latest && project ? [el('section', { class: 'v2-current-task' },
      el('small', {}, '最近更新的未结束任务 · ' + project.display_name),
      el('h3', {}, latest.title),
      el('a', { class: 'primary-btn', href: latest.kind === 'design' ? pageLink(project.project_id, latest.task_id) :
        recordLink(project.project_id, latest.task_id) }, '继续任务'))] : []));
      const designProjects = registry.unified.filter(project => project.source === 'design');
      const projectById = new Map(registry.unified.map(project => [project.project_id, project]));
      const workRows = ledger.tasks.filter(isWorkRecord).reverse();
      records.replaceChildren(workRows.length ? el('ul', { class: 'list' }, ...workRows.map(task => {
        const project = projectById.get(task.project_id);
        return el('li', { class: 'list-item' }, el('div', {},
          project ? el('a', { href: recordLink(project.project_id, task.task_id) }, task.title) : el('strong', {}, task.title),
          el('small', {}, `${project?.display_name ?? '项目未读回'} · ${taskKinds[task.kind]} · ${lifecycleLabels[task.lifecycle] ?? task.lifecycle}`)));
      })) : el('p', {}, '当前没有工作、维护或改进任务记录。'));
      const byProject = new Map<string, TaskRow[]>();
      for (const task of ledger.tasks) {
        if (task.kind !== 'design' || (statusFilter.value !== 'closed' && taskIsClosed(task))) continue;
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
            : el('p', {}, statusFilter.value ? '此项目没有符合条件的设计任务。 ' : '此项目当前没有交接待办。 ',
              el('a', { href: pageLink(project.project_id, '', true) }, '新建交接任务')));
      })) : el('p', {}, '当前没有登记的设计项目。'));
  }

  async function refreshQueue() {
    load.disabled = true;
    previous = undefined;
    focus.replaceChildren();
    queue.replaceChildren(el('p', {}, '正在读取交接待办…'));
    records.replaceChildren(el('p', {}, '正在读取工作任务…'));
    try {
      const [registry, ledger] = await Promise.all([
        api<{ unified: Project[] }>('/v1/projects'),
        api<{ tasks: TaskRow[] }>('/v1/tasks'),
      ]);
      if (!Array.isArray(registry.unified) || !Array.isArray(ledger.tasks))
        throw new Error('服务返回的项目或任务列表不完整。');
      const before = projectFilter.value;
      projectFilter.replaceChildren(option('', '全部项目'),
        ...registry.unified.map(project => option(project.project_id, project.display_name)));
      if (registry.unified.some(project => project.project_id === before)) projectFilter.value = before;
      previous = { unified: registry.unified, tasks: ledger.tasks };
      renderRows(registry.unified, ledger.tasks);
      // Both registries must actually say empty. A rejected or malformed read
      // never silently becomes a first-use screen.
      const empty = legacyProjectsKnownEmpty && !registry.unified.length && !ledger.tasks.length;
      first.hidden = !empty;
      regular.hidden = empty;
      setFirstUse?.(empty);
    } catch (error) {
      queue.replaceChildren(el('p', {}, '交接待办未读回。' + errMsg(error)));
      records.replaceChildren(el('p', {}, '工作任务未读回。' + errMsg(error)));
    } finally {
      load.disabled = false;
    }
  }
  void refreshQueue();
  return el('div', {}, first, regular);
}

// The unified ledger and the legacy native-job tracker have different state
// vocabularies. Do not merge counts or treat a manual handoff as a running host.
const observedAttemptStates: Readonly<Record<string, string>> = {
  PREPARED: '已准备，尚未交出', WAITING_HANDOFF: '等待人工交接',
  HANDOFF_DECLARED: '已声明交接，未核验外部运行', QUEUED: '账本记录排队',
  RUNNING: '账本记录运行中，未核验宿主', WAITING_INPUT: '等待输入',
  WAITING_PERMISSION: '等待授权', DISCONNECTED_UNKNOWN: '连接中断，结果未知',
  CANCEL_REQUESTED: '已请求取消，尚未确认', CANCELLED: '账本记录已取消',
  RESULT_RECEIVED: '已收回结果，不代表验收', FAILED: '账本记录失败',
};
export function unifiedObservation(ongoingOnly: boolean): HTMLElement {
  type ObservationRow = TaskRow & { current_attempt_id: string | null };
  const projects = el('select', { 'aria-label': '观察项目', disabled: true }, option('', '全部项目'));
  const content = el('div', { 'aria-live': 'polite' });
  const reload = el('button', { type: 'button', class: 'ghost-btn', onclick: refresh }, '重新读取统一任务账本');
  const panel = el('section', { class: 'panel', 'aria-label': '统一任务观察' },
    el('h3', {}, ongoingOnly ? '统一任务 · 未结束' : '统一任务 · 全部记录'),
    el('p', {}, '仅观察本机账本，每条可按需核对当前尝试。不启动工具，不代替 Agent 状态或验收。'),
    el('div', { class: 'actions' }, field('观察项目', projects), reload), content);
  const id = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
  let request = 0;
  projects.onchange = () => { void refresh(); };
  async function refresh() {
    const generation = ++request;
    const selected = projects.value;
    reload.disabled = true;
    content.replaceChildren(el('p', {}, '正在读回统一任务账本…'));
    try {
      const [registry, ledger] = await Promise.all([
        api<{ unified: Project[] }>('/v1/projects'),
        api<{ tasks: ObservationRow[] }>('/v1/tasks' +
          (selected ? '?' + new URLSearchParams({ project_id: selected }).toString() : '')),
      ]);
      if (generation !== request) return;
      if (!Array.isArray(registry.unified) || !Array.isArray(ledger.tasks)
          || registry.unified.some(row => !id(row?.project_id) || typeof row.display_name !== 'string'))
        throw new Error('项目或任务账本回复不完整。');
      const byId = new Map(registry.unified.map(row => [row.project_id, row]));
      if (selected && !byId.has(selected)) throw new Error('已选项目未读回。');
      if (ledger.tasks.some(row => !id(row?.task_id) || !id(row.project_id)
          || typeof row.title !== 'string' || typeof row.kind !== 'string' || typeof row.lifecycle !== 'string'
          || (row.current_attempt_id !== null && !id(row.current_attempt_id))
          || !byId.has(row.project_id) || Boolean(selected && row.project_id !== selected)))
        throw new Error('任务与项目读回不匹配，请重新读取。');
      projects.replaceChildren(option('', '全部项目'), ...registry.unified.map(row => option(row.project_id, row.display_name)));
      projects.value = selected;
      projects.disabled = false;
      const displayed = ledger.tasks.filter(row => !ongoingOnly || !taskIsClosed(row)).slice().reverse();
      content.replaceChildren(displayed.length ? el('ul', { class: 'list' }, ...displayed.map(row => {
        const project = byId.get(row.project_id)!;
        const detail = el('small', { 'aria-live': 'polite' },
          row.current_attempt_id ? '当前尝试状态未读回' : '账本未记录当前尝试');
        const inspect = el('button', { type: 'button', class: 'ghost-btn',
          'aria-label': `读取当前尝试 · ${row.title}`, onclick: async () => {
            inspect.disabled = true;
            detail.replaceChildren('正在核对当前尝试…');
            try {
              const current = await api<Task>(`/v1/tasks/${encodeURIComponent(row.task_id)}`);
              if (current.task_id !== row.task_id || current.project_id !== row.project_id
                  || current.lifecycle !== row.lifecycle || current.current_attempt_id !== row.current_attempt_id) {
                detail.replaceChildren('任务或当前尝试已变化，请重新读取统一任务账本。');
                return;
              }
              const exact = current.attempts.find(attempt => attempt.attempt_id === row.current_attempt_id);
              if (!exact || typeof exact.execution_state !== 'string')
                throw new Error('缺少同一尝试的有效状态。');
              detail.replaceChildren(`${observedAttemptStates[exact.execution_state] ?? '未识别的尝试状态'} · ${exact.execution_state} · ${exact.attempt_id}`);
            } catch (error) {
              detail.replaceChildren('当前尝试未读回。' + errMsg(error));
            } finally {
              inspect.disabled = false;
            }
          } }, '读取当前尝试');
        const title = row.kind === 'design' ? pageLink(row.project_id, row.task_id)
          : isWorkRecord(row) ? recordLink(row.project_id, row.task_id) : undefined;
        return el('li', { class: 'list-item' }, el('div', {}, el('strong', {}, row.title),
          el('small', {}, `${project.display_name} · ${taskKinds[row.kind] ?? row.kind} · ${lifecycleLabels[row.lifecycle] ?? row.lifecycle}`),
          detail), el('div', { class: 'actions' },
          ...(row.current_attempt_id ? [inspect] : []),
          ...(title ? [el('a', { href: title, class: 'ghost-btn' }, '打开此任务')] : [])));
      })) : el('p', {}, ongoingOnly ? '已读回：此范围没有未结束任务。' : '已读回：此范围没有任务记录。'));
    } catch (error) {
      if (generation === request) content.replaceChildren(el('p', { class: 'error' },
        '统一任务账本未读回。' + errMsg(error)));
    } finally {
      if (generation === request) reload.disabled = false;
    }
  }
  void refresh();
  return panel;
}

function downloadFile(blob: Blob, filename: string): void {
  const href = URL.createObjectURL(blob);
  const link = el('a', { href, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
}

async function downloadDesignTaskPack(task: Task, attempt: Attempt, pack: Pack): Promise<void> {
  const revision = pack.plan_revision;
  const pinned = await api<{document: unknown; content_sha256: string}>(
    `/v1/design/plans/${encodeURIComponent(pack.plan_id)}/revisions/${revision}`);
  if (pinned.content_sha256 !== pack.plan_content_sha256) throw new Error('方案修订与交接包记录不符。');
  const lastReview = task.results.flatMap(r => r.verifications).find(v => v.verification_id === attempt.base_fingerprint);
  const body = { title: task.title, plan_document: pinned.document, acceptance: task.acceptance,
    requested_changes: lastReview?.detail, target_version: 'plan-r' + revision, pack_ref: pack,
    return_instructions: '请交回 PNG 或 JPEG 原件，并说明本次修改。' };
  downloadFile(new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' }),
    'AIWORKLAB-' + attempt.attempt_id + '.json');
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
  return el('div', { class: 'handoff-page' }, el('div', { class: 'page-head' },
    el('h2', {}, '新建维护任务'), el('a', { href: '#/dashboard' }, '返回总览')), newProject, form);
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
    controls.append(action('生成维护任务包', async () => {
      const prepared = attempt ?? await api<Attempt>(`/v1/tasks/${task.task_id}/attempts`,
        { idempotency_key: 'initial-work-handoff' });
      await api(`/v1/attempts/${prepared.attempt_id}/pack`, { manual: true });
    }));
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
    action(!finished && attempt.execution_state === 'WAITING_HANDOFF' && pack.authorization_state !== 'ACTIVE'
      ? '下载维护任务包草稿（仅供审阅）' : '下载维护任务包', async () => {
      downloadFile(new Blob([pack.handoff_text], { type: 'text/markdown' }), `AIWORKLAB-${pack.pack_id}.md`);
    }, false));
  if (finished) return controls;
  const renewal = pack.status === 'APPROVED' && pack.authorization_state === 'UNAVAILABLE';
  if (attempt.execution_state === 'WAITING_HANDOFF' && (pack.authorization_state === 'PENDING' || renewal)) {
    const grant = el('input', { maxlength: 200 });
    if (renewal) controls.append(el('p', {}, '历史审批仍保留，但当前授权已不可用。请取得覆盖此任务包的新授权，再确认交出。'));
    controls.append(field(renewal ? '新的本机授权编号' : '已获授权编号', grant),
      action(renewal ? '重新登记维护授权' : '登记维护授权', async () => {
      await api(endpoint + '/approval', { authorization_ref: needed(grant.value, '请填写已有本机授权编号。'),
        expected_version: pack.version });
    }));
  } else if (attempt.execution_state === 'WAITING_HANDOFF' && pack.authorization_state === 'ACTIVE') {
    const version = el('input', { maxlength: 200 });
    controls.append(field('交付目标版本', version), action('确认已交出维护任务包', async () => {
      await api(endpoint + '/handoff-declarations', {
        claim: 'copiedByUser', target_version: needed(version.value, '请填写与执行者约定的目标版本。'),
        channel: 'manual-file', actor: attempt.data_origin === 'live' ? 'user' : 'test-user',
        expected_version: pack.version,
      });
    }), action('重新读取授权状态', async () => {}));
  } else if (attempt.execution_state === 'WAITING_HANDOFF' && pack.status === 'APPROVED') {
    controls.append(el('p', {}, '未能确认当前授权，暂不能确认交出。'),
      action('重新读取授权状态', async () => {}));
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
    const latest = task.results.filter(result => result.attempt_id === attempt.attempt_id).at(-1);
    if (latest) controls.append(action('运行维护技术核验', async () => {
      await api(`/v1/results/${encodeURIComponent(latest.result_id)}/verifications`, { axis: 'technical' });
    }));
  }
  return controls;
}

function nativeReturnForm(prefix: string, attempt: Attempt, pack: Pack,
                          action: (label: string, run: () => Promise<void>) => HTMLElement,
                          amendment?: { taskId: string; base: Delivery; reload: () => void }):
    { panel: HTMLElement; selected: () => NativeReference | undefined } {
  const file = el('input', { type: 'file', accept: '.xcf' });
  const confirm = el('input', { type: 'checkbox' });
  const link = el('input', { type: 'checkbox', disabled: true });
  let registration: NativeReference | undefined;
  file.addEventListener('change', () => { link.checked = false; link.disabled = true; registration = undefined; });
  const status = el('p', { role: 'status' }, '仅登记字节。不会打开 GIMP、改变轮次或生成验收结果。');
  const panel = fold(amendment ? '补交本轮可编辑原件（XCF）' : '单独保全 GIMP 原件（XCF）', field('本轮 XCF 文件', file),
    field('确认只登记到这轮，不提交验收', confirm),
    ...(amendment ? [el('p', {}, '保留旧版及其核验记录。补交会生成同轮新版本，仍需单独核验。')]
      : [field('将已登记的 XCF 附到本轮成果', link)]),
    action('登记本轮 XCF 文件', async () => {
      const selected = file.files?.[0];
      if (!selected || !/\.xcf$/i.test(selected.name) || !selected.size || selected.size > 8 * 1024 * 1024)
        throw new Error('请选择 8 MiB 以内的非空 XCF 文件。');
      if (!confirm.checked) throw new Error('请先确认只登记到这轮。');
      const bytes = new Uint8Array(await selected.arrayBuffer());
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const digest = Array.from(hash, b => b.toString(16).padStart(2, '0')).join('');
      let binary = '';
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      const current = encodeURIComponent(attempt.attempt_id);
      const endpoint = prefix + '/attachments/editable-original';
      const reply = await api<{ state: string; artifact: { id: string; attempt_id: string; sha256: string; byte_size: number } }>(
        endpoint, { confirmed: true, file_format: 'xcf', binding_sha256: pack.binding_sha256,
          expected_sha256: 'sha256:' + digest, content_base64: btoa(binary),
          ...(amendment ? { amend_result_id: amendment.base.result_id } : {}) });
      const asset = reply.artifact;
      if (reply.state !== 'REGISTERED_ARTIFACT_ONLY' || asset.attempt_id !== attempt.attempt_id
          || asset.sha256 !== 'sha256:' + digest || asset.byte_size !== bytes.length)
        throw new Error('返回的登记回执与本轮原件不符。先核对，不要重新导入。');
      registration = { id: asset.id, sha256: asset.sha256 };
      link.disabled = false;
      status.replaceChildren(el('span', {}, '本轮 XCF 字节已登记。是否附到成果由你选择，登记不是验收。'),
        action('按登记回执取回本轮 XCF', async () => {
          if (!endpoint.includes('/attempts/' + current + '/')) throw new Error('读取目标与当前轮不符。');
          const read = await api<{ state: string; asset: typeof asset; content_base64: string }>(
            endpoint + '?' + new URLSearchParams({ id: asset.id, sha256: asset.sha256 }).toString());
          if (read.state !== 'REGISTERED_ARTIFACT_ONLY' || read.asset.id !== asset.id
              || read.asset.sha256 !== asset.sha256 || read.asset.attempt_id !== asset.attempt_id)
            throw new Error('读回的原件不是本轮登记文件。');
          const contents = Uint8Array.from(atob(read.content_base64), b => b.charCodeAt(0));
          const verified = new Uint8Array(await crypto.subtle.digest('SHA-256', contents));
          if (contents.length !== bytes.length || !verified.every((b, i) => hash[i] === b))
            throw new Error('读回的 XCF 内容与原登记字节不符。');
          const url = URL.createObjectURL(new Blob([contents], { type: 'application/octet-stream' }));
          const anchor = el('a', { href: url, download: 'registered-' + asset.id + '.xcf' });
          document.body.append(anchor); anchor.click(); anchor.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }));
    }), status);
  if (amendment) {
    const match = (row: Delivery | undefined, ref: NativeReference) => row?.attempt_id === attempt.attempt_id
      && row.binding?.amends_result_id === amendment.base.result_id
      && row.raw.returnedEditableOriginal?.id === ref.id && row.raw.returnedEditableOriginal.sha256 === ref.sha256;
    let pending: NativeReference | undefined;
    const readBack = async () => {
      if (!pending) throw new Error('没有待核对的补件。');
      const data = await api<Task>('/v1/tasks/' + encodeURIComponent(amendment.taskId));
      if (data.task_id !== amendment.taskId || !Array.isArray(data.results)) throw new Error('成果未核对，不能重发。');
      const rows = data.results.filter(row => row.attempt_id === attempt.attempt_id);
      if (rows.some(row => match(row, pending!))) { amendment.reload(); return; }
      if (data.current_attempt_id !== attempt.attempt_id || rows.at(-1)?.result_id !== amendment.base.result_id
          || taskIsClosed(data) || rows.at(-1)?.verifications.some(row => row.checks?.revision_requested)) {
        amendment.reload(); return;
      }
      pending = undefined;
      status.textContent = '仍是原版本，没有读到这份补件。不会自动重发。确认后可再次提交。';
    };
    panel.append(action('确认补交，生成同轮新版本', async () => {
      if (pending) throw new Error('眼下仍有一笔待核对，请先核对补交结果。');
      if (!registration || !confirm.checked) throw new Error('请先确认并登记本轮 XCF。');
      pending = registration;
      try {
        const receipt = await api<{ result: Delivery }>(prefix + '/results',
          { amend_result_id: amendment.base.result_id, editable_original_ref: pending });
        if (!match(receipt.result, pending)) throw new Error('补交回执与预期不符。');
        amendment.reload();
      } catch {
        status.textContent = '补交结果待核对，尚不能确认。请用「核对补交结果」，不要重新上传。';
      }
    }), action('核对补交结果', readBack));
  }
  return { panel, selected: () => link.checked ? registration : undefined };
}
async function importImage(project: Project, file: File): Promise<AssetRecord> {
  if (!['image/jpeg', 'image/png'].includes(file.type) || !file.size || file.size > 32 * 1024 * 1024)
    throw new Error('请选择 32 MiB 以内的 PNG 或 JPEG 原件。');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const key = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const { asset } = await api<{asset: AssetRecord}>(`/projects/${project.root_path}/assets`,
    { idempotency_key: key, content_base64: btoa(binary) });
  if (asset.sha256 !== 'sha256:' + key) throw new Error('保存后的原件与所选文件摘要不一致。');
  return asset;
}

export async function renderHandoffs(target: HTMLElement): Promise<void> {
  const params = new URLSearchParams(window.location.hash.split('?')[1]);
  const exactResult = params.get('result');
  const { unified } = await api<{ unified: Project[] }>('/v1/projects');
  if (!Array.isArray(unified)) {
    target.append(el('h2', {}, '任务交接'), ...shapeNoticeRows({ [SHAPE_MISSING]: ['unified'] }));
    return;
  }
  if (exactResult !== null && (params.getAll('result').length !== 1 || params.getAll('project').length !== 1
      || params.getAll('task').length !== 1 || !/^[0-9a-f]{32}$/.test(exactResult)
      || [...params.keys()].some(key => !['project', 'task', 'result'].includes(key)))) {
    target.append(section('无法打开固定成果', el('p', {}, '此链接缺少唯一的项目、任务或结果编号。'),
      el('a', { href: '#/handoffs' }, '打开任务交接')));
    return;
  }
  if (params.get('workCreate') === '1') {
    target.append(workTaskForm(unified, params.get('project')));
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
    if (task.project_id !== project.project_id || !isWorkRecord(task)) {
      target.append(section('工作任务记录', el('p', {}, '此任务不属于链接中的工作记录。'), back));
      return;
    }
    const support = await api<{ supported: boolean; historical_fact: boolean; problems: string[] }>(
      `/v1/tasks/${encodeURIComponent(task.task_id)}/completion`);
    const state = support.supported ? '当前完成依据已读回' : support.historical_fact
      ? '有历史通过记录，当前完成依据不足' : '当前完成依据不足';
    const workControls = await workHandoffControls(task);
    const { delivery, materials } = task.acceptance;
    const workBrief = delivery || materials ? section('任务要求',
      ...(materials ? [el('h4', {}, '复现与材料'), el('p', { style: 'white-space: pre-wrap;' }, materials)] : []),
      ...(delivery ? [el('h4', {}, '验收要求'), el('p', { style: 'white-space: pre-wrap;' }, delivery)] : []),
      el('button', { type: 'button', class: 'ghost-btn', onclick: () => {
        const body = `# ${task.title}\n\n## 复现与材料\n${materials || '未填写'}\n\n## 验收要求\n${delivery || '未填写'}\n`;
        downloadFile(new Blob([body], { type: 'text/markdown' }), `AIWORKLAB-${task.task_id}-brief.md`);
      } }, '下载任务说明')) : null;
    const resultPanels = task.results.map((result, index) => {
      const verificationRows = result.verifications.map(review => el('li', {},
        el('strong', {}, `${review.axis === 'technical' ? '技术核验' : '专业验收'} · ${review.outcome}`),
        el('p', {}, review.detail), ...(review.evidence_refs ?? []).map(ref => el('small', {}, ref))));
      return section(`结果 ${index + 1}`, el('p', {}, result.raw.summary || '未提供结果说明。'),
        el('small', {}, result.content_sha256), verificationRows.length ? el('ul', {}, ...verificationRows)
          : el('p', {}, '暂无核验记录。'));
    });
    target.append(el('div', { class: 'page-head' }, el('div', {}, el('h2', {}, task.title),
      el('p', {}, `${project.display_name} · ${taskKinds[task.kind]} · ${lifecycleLabels[task.lifecycle] ?? task.lifecycle} · ${originLabel(project)}`)), back),
    section('账本完成依据', el('p', {}, state),
      ...(support.problems.length ? [el('ul', {}, ...support.problems.map(problem => el('li', {}, problem)))] : [])),
    ...(workBrief ? [workBrief] : []),
    ...(workControls ? [workControls] : []),
    section('尝试记录', task.attempts.length ? el('ul', { class: 'list' }, ...task.attempts.map(attempt =>
      el('li', { class: 'list-item' }, el('div', {}, el('strong', {}, attempt.execution_state),
        el('small', {}, attempt.attempt_id)), attempt.attempt_id === task.current_attempt_id ? '当前尝试' : '历史尝试')))
      : el('p', {}, '尚无尝试记录。')),
    ...(resultPanels.length ? resultPanels : [section('结果', el('p', {}, '尚无结果记录。'))]));
    return;
  }
  const projects = unified.filter(row => row.source === 'design');
  const projectId = params.get('project');
  const designProject = params.get('designProject');
  const creating = params.get('create') === '1';
  const fresh = params.get('fresh') === '1';
  if (!fresh) freshRequirement = null;
  const project = projectId !== null ? projects.find(row => row.project_id === projectId)
    : designProject !== null ? projects.find(row => row.root_path === designProject)
    // `?create=1` means "open the create form", so no project is selected and
    // the create fold is opened. It used to be `creating && projects.length > 1`,
    // which made the route behave differently depending on how many projects
    // happened to exist: with none, or with two or more, the form opened; with
    // exactly ONE it silently selected that project instead and left the form
    // folded -- the same URL, two different screens, decided by a count.
    : fresh || creating ? undefined : projects[0];
  const notice = el('p', { role: 'status', 'aria-live': 'polite', class: 'handoff-notice' });
  const panel = el('fieldset', { class: 'handoff-board', 'aria-label': '任务交接' });
  const left = el('div', { class: 'handoff-index' });
  const right = el('div', { class: 'handoff-detail' });
  panel.append(left, right);
  target.append(el('div', { class: 'handoff-page' }, el('h2', {}, '任务交接'), notice, panel));

  function refresh(projectId = project?.project_id ?? '', taskId = params.get('task') ?? '', create = false) {
    if (!panel.isConnected) return;
    const next = pageLink(projectId, taskId, create) + (create && fresh ? '&fresh=1' : '');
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
  if (exactResult !== null) {
    left.hidden = true;
    panel.classList.add('handoff-exact');
    if (!project) {
      right.append(section('固定成果未找到', el('p', {}, '链接中的项目不存在或不可访问。未切换到其他项目。'),
        el('a', { href: '#/handoffs' }, '打开任务交接')));
      return;
    }
    const taskId = params.get('task') ?? '';
    const back = el('a', { href: pageLink(project.project_id, taskId) }, '返回此任务');
    if (!/^[0-9a-f]{32}$/.test(taskId)) {
      right.append(section('固定成果未找到', el('p', {}, '链接中的任务编号无效。'), back));
      return;
    }
    try {
      const task = await api<Task>('/v1/tasks/' + encodeURIComponent(taskId));
      const position = Array.isArray(task.results) ? task.results.findIndex(result => result.result_id === exactResult) : -1;
      if (task.task_id !== taskId || task.project_id !== project.project_id || task.kind !== 'design' || position === -1) {
        right.append(section('固定成果未找到', el('p', {}, '这个结果不属于链接中的任务，未改用最新版本。'), back));
        return;
      }
      const heading = el('h3', { tabindex: '-1', 'data-route-focus': 'true' }, '固定成果 · ' + task.title);
      right.append(el('section', { class: 'handoff-card' }, heading,
        el('p', {}, `本页只读，显示返回版本 v${position + 1}。不会替换为最新版。`), back));
      renderResultHistory(project, task, exactResult, () => {});
    } catch (error) {
      right.append(section('固定成果未读回', el('p', {}, '没有切换到其他版本。' + errMsg(error)), back));
    }
    return;
  }
  const name = el('input', { maxlength: 120, placeholder: '项目名称' });
  const createProject = action('创建项目', async () => {
    const created = await api<Project>('/v1/projects', { source: 'design', name: needed(name.value, '请填写项目名称。') });
    if (fresh && freshRequirement && !freshRequirement.project) freshRequirement.project = created.project_id;
    refresh(created.project_id, '', creating);
  });
  const projectBox = el('select', { 'aria-label': '选择设计项目', onchange: () => refresh(projectBox.value, '', creating) },
    ...projects.map(p => option(p.project_id, p.display_name)));
  const createProjectFold = fold('新建设计项目', field('项目名称', name), createProject);
  left.append(section('设计项目', ...(projects.length ? [projectBox] : []), createProjectFold));
  if (!project) {
    if (projects.length) projectBox.selectedIndex = -1;
    right.append(el('p', {}, designProject !== null ? '未找到本项目的统一交接记录。'
      : projects.length ? '请选择现有项目。' : '创建一个设计项目，开始第一次任务交接。'));
    // `?create=1` MEANS "open the create form". Arriving with the form folded
    // away makes the route say one thing and the page do another: the person
    // who followed a "新建" link lands on a collapsed summary and has to
    // guess that it opens anything. The form is therefore opened whenever the
    // route asked for it -- and the fold is addressed directly, not through
    // `left.querySelector('details')`, which picks the FIRST details in the
    // column and so silently opens some other card when one is added above.
    if (creating || !projects.length || fresh) createProjectFold.open = true;
    if (fresh && freshRequirement) right.append(el('p', {}, '本次需求（尚未保存）：', freshRequirement.text));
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
    const review = el('div', {}, el('p', {}, '用当前工作区的数据库与签字台账运行以下命令参数，签字后粘贴回执。'),
      instructions, field('阶段签字回执编号', approval));
    const syncReview = () => {
      const selected = modes[mode.value];
      review.hidden = ![...modes[currentMode].human_approval_points, ...selected.human_approval_points].includes(stage.value);
      const signoff = selected.human_approval_points.length
        ? '需要阶段签字：' + selected.human_approval_points.map(value => stageLabels[value] ?? value).join('、')
        : '该模式无额外阶段签字要求。';
      modeHint.textContent = signoff + (selected.auto_quality_gate ? ' 导入成果后自动核验。' : ' 导入成果后手动核验。');
      instructions.textContent = 'scripts/human_approval.py --store <数据库> --ledger <签字台账>'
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
      task.title, el('small', {}, taskIsClosed(task) ? terminalLabels[task.lifecycle] : '进行中'))));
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
  const freshText = fresh && freshRequirement?.project === project.project_id ? freshRequirement.text : '';
  if (freshText) objective.value = freshText;
  const output = el('select', {}, ...types.output_types.map(t => option(t.value, t.label)));
  const promptText = textBox('可以修改带入的提示词；不会改动库中条目。', 8000);
  const promptFilter = el('input', { maxlength: 160, placeholder: '本机标题或正文关键词' });
  const promptList = el('select', { 'aria-label': '选择提示词' }, option('', '先检索本机提示词'));
  const selectedPrompt = el('div', { 'aria-live': 'polite' });
  let promptReference: ReusablePrompt | undefined;
  const promptSearch = action('检索本机提示词', async () => {
    const params = new URLSearchParams({ type: 'PROMPT', limit: '50' });
    if (promptFilter.value.trim()) params.set('q', promptFilter.value.trim());
    promptList.replaceChildren(option('', '正在查询…'));
    const result = await api<{entries: { knowledge_entry_id: string; entry_type: string; title: string }[];
      filters: { type: string }; next_offset: number | null}>(`/knowledge-entries/search?${params.toString()}`);
    if (result.filters?.type !== 'PROMPT' || !Array.isArray(result.entries) ||
        result.entries.some(row => row.entry_type !== 'PROMPT'))
      throw new Error('服务未返回可信的提示词筛选。');
    promptList.replaceChildren(option('', result.entries.length ? '请选择一条提示词' : '未找到提示词'),
      ...result.entries.map(row => option(row.knowledge_entry_id, row.title)));
    if (result.next_offset !== null) notice.textContent = '显示前 50 条，请缩小关键词范围。';
  });
  const approval = el('input', { type: 'checkbox' });
  let preview: ReusablePrompt | undefined;
  const reviewPrompt = action('查看版本与许可', async () => {
    const id = needed(promptList.value, '请先选择一条提示词。');
    preview = undefined;
    approval.checked = false;
    selectedPrompt.replaceChildren();
    const data = await api<PromptLibraryDetail>(`/knowledge-entries/${encodeURIComponent(id)}`);
    const entry = data.current;
    if (data.status !== 'ACTIVE' || data.source_state?.value === 'INVALID' ||
        !entry || entry.entry_type !== 'PROMPT' || entry.knowledge_entry_id !== id)
      throw new Error('该条目已失效、被替代或无法读回，未带入正文。');
    const source = entry.source;
    selectedPrompt.append(el('p', {}, `${entry.title} · r${entry.revision}`),
      el('p', {}, `许可：${source.license} · 已记录用途：${source.allowedUsage} · 引用范围：${source.citationScope}`));
    if (source.licenseStatus !== 'reviewed' ||
        [source.license, source.allowedUsage, source.citationScope].some(value => !value || value === 'UNKNOWN')) {
      selectedPrompt.append(el('p', {}, '许可未核或用途／引用范围不明，不能把正文加入交接内容。'));
      return;
    }
    preview = entry;
    selectedPrompt.append(field('我确认这次任务属于上面记录的用途与引用范围', approval));
  });
  const importPrompt = action('带入当前方案', async () => {
    if (!preview || preview.knowledge_entry_id !== promptList.value || !approval.checked)
      throw new Error('请先核对这条提示词的版本、用途和许可，再明确确认。');
    if (promptText.value.trim()) throw new Error('已有正在编辑的正文。请先另存或清空，再带入，不会覆盖。');
    if (preview.body.length > promptText.maxLength) throw new Error('正文超过方案可保存长度，不自动截断。');
    promptReference = preview;
    promptText.value = preview.body;
    notice.textContent = `已带入 r${preview.revision} 的副本；请检查或编辑，再保存到本项目。`;
  });
  const clearPrompt = action('只移除提示词绑定', async () => {
    if (promptText.value.trim())
      throw new Error('仍有带入的正文；先另存或清空正文才可解除来源，避免无来源交接。');
    promptReference = undefined;
    preview = undefined;
    approval.checked = false;
    selectedPrompt.replaceChildren();
  });
  const promptReuse = fold('从提示词库选用', field('检索提示词', promptFilter), promptSearch,
    field('选择提示词', promptList), reviewPrompt, selectedPrompt,
    importPrompt, clearPrompt, field('本轮提示词正文（可编辑）', promptText));
  promptList.onchange = () => {
    preview = undefined;
    approval.checked = false;
    selectedPrompt.replaceChildren();
  };
  const planForm = fold('新建方案', field('方案目标', objective), field('输出类型', output), promptReuse,
    action('保存方案', async () => {
      if (promptReference && !promptText.value.trim()) throw new Error('已选的提示词正文为空，请补上或移除绑定。');
      if (!promptReference && promptText.value.trim()) throw new Error('请先选择并确认提示词来源。');
      const saved = await api<{plan: {plan_id: string}, revision: number}>(`/projects/${project.root_path}/assistance-plans`,
        { objective: needed(objective.value, '请填写方案目标。'), output_type: output.value, created_by: 'user',
          neutral_creative: promptReference ? promptText.value.trim() : null, brand_constraints: [], role_constraints: [], lens: null, sound: null,
          references: promptReference ? [{ kind: 'KNOWLEDGE', id: promptReference.knowledge_entry_id,
            expected_revision: promptReference.revision, expected_sha256: promptReference.content_sha256 }] : [],
          external_steps: [], known_gaps: [], limits: [] });
      plans.append(option(saved.plan.plan_id, objective.value.trim()));
      plans.value = saved.plan.plan_id;
      if (promptReference) pin = { plan: saved.plan.plan_id, revision: saved.revision };
      const promptSaved = Boolean(promptReference);
      promptReference = undefined;
      promptText.value = '';
      preview = undefined;
      approval.checked = false;
      selectedPrompt.replaceChildren();
      objective.value = '';
      planForm.open = false;
      notice.textContent = promptSaved ? '方案正文与提示词来源已保存，此次创建任务会固定该方案修订。'
        : '方案已保存，可创建任务。';
    }));
  const title = el('input', { maxlength: 180, placeholder: '例如：修改启动页视觉',
    'data-route-focus': creating ? 'true' : null });
  const criteria = textBox('收到成果时，你会检查什么');
  const materials = textBox('写下供执行者参考的材料、要求或说明');
  if (freshText) materials.value = freshText;
  const scoringPolicy = textBox('粘贴质量门政策 JSON', 16000);
  const designCommands = textBox('粘贴命令数组 JSON', 16000);
  const newTask = fold('新建交接任务', planForm, field('交接方案', plans),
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
      const created = await api<TaskRow>('/v1/tasks', {
        project_id: project.project_id, kind: 'design', title: needed(title.value, '请填写任务名称。'),
        input_refs: [{ kind: 'design_plan_ref', design_project_id: project.root_path, plan_id: id }],
        acceptance: { professional_required: true, returned_asset_required: true, materials: materials.value.trim(),
          ...(commands ? { design_commands: commands } : {}),
          ...(policy !== undefined ? { quality_scoring_policy: policy } : {}),
          ...(pin?.plan === id ? { revision_policy: 'IMMUTABLE_PIN', plan_revision: pin.revision } : {}),
          delivery: needed(criteria.value, '请填写验收要求。'), data_origin: project.data_origin },
      });
      if (fresh) freshRequirement = null;
      refresh(project.project_id, created.task_id);
    }));
  newTask.open = creating || requestedPlan !== null || !tasks.length;
  planForm.open = !planList.plans.length;
  left.append(newTask);
  if (!selected) { right.append(el('p', {}, '创建或选择任务后，可以导出交接包并接回原件。')); return; }

  const task = await api<Task>('/v1/tasks/' + selected.task_id);
  const { attempt, current, change, technical, finished, nextStep } = handoffProgress(task);
  const reload = () => refresh(project.project_id, task.task_id);
  const origin = originLabel(project);
  right.append(section(task.title, el('p', {}, task.acceptance.delivery || '未填写交付要求'),
    el('small', {}, (finished ? terminalLabels[task.lifecycle] : '人工交接') + ' · ' + origin),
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
    right.append(section(change ? '再次交接' : '准备交接', action(change ? '生成下一轮任务包' : '生成任务包', async () => {
      const prepared = attempt?.execution_state === 'PREPARED' ? attempt : await api<Attempt>(
        `/v1/tasks/${task.task_id}/attempts`, { idempotency_key: change?.verification_id ?? 'initial-handoff',
          base_fingerprint: change?.verification_id ?? '' });
      await api(`/v1/attempts/${prepared.attempt_id}/pack`, {});
      reload();
    })));
  }
  const pack = attempt?.pack_ref;
  if (!finished && attempt && pack && (attempt.execution_state === 'WAITING_HANDOFF' || attempt.execution_state === 'HANDOFF_DECLARED')) {
    const prefix = '/v1/attempts/' + attempt.attempt_id;
    const revision = pack.plan_revision;
    const version = 'plan-r' + revision;
    const exportPack = action('下载任务包', async () => {
      await downloadDesignTaskPack(task, attempt, pack);
      notice.textContent = '任务包已导出。';
    });
    if (attempt.execution_state === 'WAITING_HANDOFF') {
      right.append(section('等待人工交接', exportPack, action('我已交给执行者', async () => {
        await api(prefix + '/handoff-declarations', { claim: 'userDeclaredHandoff', actor: attempt.data_origin === 'test' ? 'test-user' : 'user',
          channel: 'manual-file', target_version: version });
        reload();
      })));
    } else {
      const file = el('input', { type: 'file', accept: 'image/png,image/jpeg' });
      const summary = textBox('这次交回了什么');
      const native = nativeReturnForm(prefix, attempt, pack, action);
      right.append(native.panel);
      right.append(section('等待外部结果', exportPack, field('返回原件（PNG / JPEG）', file), field('交付说明', summary),
        action('导入这一版', async () => {
          const selectedFile = file.files?.[0];
          if (!selectedFile) throw new Error('请选择返回的原件。');
          const description = needed(summary.value, '请填写交付说明。');
          const attachment = native.selected();
          const asset = await importImage(project, selectedFile);
          await api(prefix + '/results', { data_origin: attempt.data_origin,
            ...(attachment ? { editable_original_ref: attachment } : {}), result: {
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

  renderResultHistory(project, task, null, reload);

  function renderResultHistory(fixedProject: Project, task: Task, fixedResult: string | null, reload: () => void) {
    const { attempt: reviewAttempt, current, change, technical, finished } = handoffProgress(task);
    const reviewPack = reviewAttempt?.pack_ref;
    for (const [index, result] of task.results.entries()) {
      if (fixedResult !== null && result.result_id !== fixedResult) continue;
      const asset = result.raw.returnedAsset;
      const history = section('返回版本 v' + (index + 1), el('p', {}, result.raw.summary));
      if (fixedResult === null) history.append(el('a', { href: resultLink(fixedProject.project_id, task.task_id, result.result_id) },
        '打开此固定版本'));
      right.append(history);
      if (result.binding?.amends_result_id) {
        const oldIndex = task.results.findIndex(row => row.result_id === result.binding?.amends_result_id);
        history.append(el('p', {}, oldIndex >= 0 ? `同轮补件 · 基于返回版本 v${oldIndex + 1} · 旧版不变`
          : '同轮补件 · 未读回旧版'));
      }
      if (fixedResult === null && result === current && !finished && !change
          && reviewAttempt?.execution_state === 'RESULT_RECEIVED' && reviewPack && !result.raw.returnedEditableOriginal) {
        history.append(nativeReturnForm('/v1/attempts/' + encodeURIComponent(reviewAttempt.attempt_id), reviewAttempt, reviewPack,
          action, { taskId: task.task_id, base: result, reload }).panel);
      }
      const owner = task.attempts.find(row => row.attempt_id === result.attempt_id);
      const frozenPack = owner?.pack_ref;
      if (owner && frozenPack) {
        history.append(action('下载该轮交接包', async () => {
          await downloadDesignTaskPack(task, owner, frozenPack);
          notice.textContent = '已导出该轮固定交接包。';
        }));
      } else {
        history.append(el('p', {}, '该轮交接包未读回。不会改用另一轮的记录。'));
      }
      const roleNotice = el('div', { role: 'status' }, '尚未核对本版本的登记文件。');
      history.append(action('核对本轮文件', async () => {
        type FileRole = { state: string; host_validation?: string };
        roleNotice.textContent = '正在核对本版本的文件…';
        try {
          const files = await api<{ result_id: string; roles: Record<string, FileRole> }>(
            `/v1/results/${result.result_id}?view=attachments`);
          if (files.result_id !== result.result_id) throw new Error('文件清单与当前轮次不符。');
          const stateText = (role?: FileRole, native = false): string => {
            if (role?.state === 'AVAILABLE') {
              if (!native) return '登记版本的栅格字节可读';
              if (role.host_validation === 'NOT_RUN') return '登记原件字节可读，未用专业软件打开验证';
              return '登记原件字节可读，未确认专业软件验证状态';
            }
            if (role?.state === 'UNREADABLE') return '登记过，但本版本文件当前不可读';
            if (role?.state === 'NOT_REGISTERED') return '本版本未登记';
            return '未读回';
          };
          const exchange = files.roles.exchange?.state === 'NOT_REGISTERED'
            ? '未登记；当前没有交换件登记通道，交接说明中的文件名不是已登记文件'
            : stateText(files.roles.exchange);
          roleNotice.replaceChildren(el('ul', {},
            el('li', {}, '栅格预览：' + stateText(files.roles.preview)),
            el('li', {}, '可编辑原件：' + stateText(files.roles.editable_original, true)),
            el('li', {}, '交换件：' + exchange)),
          el('p', {}, '这里只核对本版本的登记文件，不判定交付要求是否齐全，不代表技术验收或专业签收。'));
        } catch (error) {
          roleNotice.textContent = '本版本文件状态未读回，请重试。';
          throw error;
        }
      }), roleNotice);
      const linked = result.raw.returnedEditableOriginal;
      if (linked) history.append(action('取回该成果的固定 XCF', async () => {
        const read = await api<{ role: string; asset: NativeReference & {attempt_id: string};
          host_validation: string; content_base64: string }>(
          `/v1/results/${result.result_id}?view=editable-original`);
        if (read.role !== 'editable_original' || read.asset.id !== linked.id || read.asset.sha256 !== linked.sha256
            || read.asset.attempt_id !== result.attempt_id) throw new Error('读回的工程不是该轮绑定原件。');
        const content = Uint8Array.from(atob(read.content_base64), b => b.charCodeAt(0));
        const val = new Uint8Array(await crypto.subtle.digest('SHA-256', content));
        const sha = 'sha256:' + Array.from(val, b => b.toString(16).padStart(2, '0')).join('');
        if (sha !== linked.sha256) throw new Error('固定工程的字节核验不符。');
        const url = URL.createObjectURL(new Blob([content], { type: 'application/octet-stream' }));
        const a = el('a', { href: url, download: 'historical-' + linked.id + '.xcf' });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        notice.textContent = '已取回固定原件。未通过宿主打开验证，不代表可编辑或已验收。';
      }));
      if (asset) {
        const preview = el('div');
        history.append(action('查看原件 · ' + (result.raw.filename || asset.id), async () => {
          const read = await api<AssetContentResponse>(`/v1/results/${result.result_id}?view=preview`);
          if (read.asset.id !== asset.id || read.asset.sha256 !== asset.sha256 || read.asset.version_id !== asset.version_id)
            throw new Error('当前原件与收到的版本不符。');
          const src = 'data:' + read.asset.media_type + ';base64,' + read.content_base64;
          preview.replaceChildren(el('img', { src, alt: result.raw.summary, class: 'handoff-preview' }),
            el('a', { href: src, download: result.raw.filename || '原件' }, '保存原件'));
        }), preview);
      }
      for (const review of result.verifications) {
        const label = review.checks?.revision_requested ? '已退回修改' :
          (review.axis === 'technical' ? (review.checks?.automatic_technical ? '自动技术核验' : '技术核验') : '专业验收')
          + ' · ' + review.outcome;
        history.append(el('p', { class: 'handoff-review' }, el('strong', {}, label),
          review.checks?.quality_scoring ? ` · 评分 ${review.checks.quality_scoring.score} 分` : '',
          '　' + (review.detail || '')));
      }
      if (fixedResult !== null || result !== current || finished || change) continue;
      const path = '/v1/results/' + result.result_id + '/verifications';
      history.append(action('运行技术核验', async () => { await api(path, { axis: 'technical' }); reload(); }));
      const reason = textBox('需要改哪里，下一版怎样才算合格');
      history.append(fold('退回此版本', field('修改意见', reason), action('保存退回意见', async () => {
        await api(path, { axis: 'professional', professional_verdict: 'REQUEST_CHANGES',
          statement: needed(reason.value, '请填写修改意见。') });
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
        history.append(fold('登记专业验收', el('p', {}, '请在本机运行 scripts/human_approval.py，为此版本签字。'),
          el('code', {}, result.result_id), ...scoreFields, field('签字回执编号', approval), action('登记通过', async () => {
            await api(path, { axis: 'professional', professional_verdict: 'PASS', approval_ref: needed(approval.value, '请填写回执编号。') });
            reload();
          })));
      }
    }
  }
}
