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
interface Review { verification_id: string; axis: string; outcome: string; detail: string; evidence_refs?: string[]; checks: { revision_requested?: boolean; quality_scoring?: { score: number }; automatic_technical?: boolean } }
interface Delivery {
  result_id: string; attempt_id: string; content_sha256: string; raw: { summary: string; filename?: string; returnedAsset?: Pick<AssetRecord, 'id' | 'version_id' | 'sha256'> };
  verifications: Review[];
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
  }
  return controls;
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
  const routeHash = window.location.hash;
  const params = new URLSearchParams(routeHash.split('?')[1]);
  const { unified } = await api<{ unified: Project[] }>('/v1/projects');
  if (!Array.isArray(unified)) {
    target.append(el('h2', {}, '任务交接'), ...shapeNoticeRows({ [SHAPE_MISSING]: ['unified'] }));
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
    const lifecycleState = task.lifecycle === 'COMPLETED' && support.supported !== true
      ? '当前完成依据不足' : lifecycleLabels[task.lifecycle] ?? task.lifecycle;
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
      el('p', {}, `${project.display_name} · ${taskKinds[task.kind]} · ${lifecycleState} · ${originLabel(project)}`)), back),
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
  const project = projectId !== null ? projects.find(row => row.project_id === projectId)
    : designProject !== null ? projects.find(row => row.root_path === designProject)
    : creating && projects.length > 1 ? undefined : projects[0];
  const notice = el('p', { role: 'status', 'aria-live': 'polite', class: 'handoff-notice' });
  const panel = el('fieldset', { class: 'handoff-board', 'aria-label': '任务交接' });
  const left = el('div', { class: 'handoff-index' });
  const right = el('div', { class: 'handoff-detail' });
  panel.append(left, right);
  target.append(el('div', { class: 'handoff-page' }, el('h2', {}, '任务交接'), notice, panel));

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
    const lastReview = task.results.flatMap(r => r.verifications).find(v => v.verification_id === attempt.base_fingerprint);
    const exportPack = action('下载任务包', async () => {
      const pinned = await api<{document: unknown; content_sha256: string}>(`/v1/design/plans/${pack.plan_id}/revisions/${revision}`);
      if (pinned.content_sha256 !== pack.plan_content_sha256) throw new Error('方案修订与交接包记录不符。');
      const body = { title: task.title, plan_document: pinned.document, acceptance: task.acceptance,
        requested_changes: lastReview?.detail, target_version: version, pack_ref: pack,
        return_instructions: '请交回 PNG 或 JPEG 原件，并说明本次修改。' };
      downloadFile(new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' }), 'AIWORKLAB-' + attempt.attempt_id + '.json');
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
      right.append(section('等待外部结果', exportPack, field('返回原件（PNG / JPEG）', file), field('交付说明', summary),
        action('导入这一版', async () => {
          const selectedFile = file.files?.[0];
          if (!selectedFile) throw new Error('请选择返回的原件。');
          const description = needed(summary.value, '请填写交付说明。');
          const asset = await importImage(project, selectedFile);
          await api(prefix + '/results', { data_origin: attempt.data_origin, result: {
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
  for (const [index, result] of task.results.entries()) {
    const asset = result.raw.returnedAsset;
    const history = section('返回版本 v' + (index + 1), el('p', {}, result.raw.summary));
    right.append(history);
    if (asset) {
      const identity: OriginalSelection = {
        projectId: project.project_id, taskId: task.task_id, resultId: result.result_id,
        assetId: asset.id, versionId: asset.version_id, sha256: asset.sha256,
      };
      const preview = el('div', { class: 'handoff-original', 'aria-live': 'polite' });
      const open = el('button', { type: 'button', class: 'handoff-action', 'aria-expanded': 'false',
        onclick: () => { void showOriginal(); } }, '查看原件 · ' + (result.raw.filename || asset.id));
      const close = el('button', { type: 'button', class: 'ghost-btn', onclick: () => {
        requestVersion += 1;
        if (sameEntry()) saveSelection();
        clearVisible?.();
        clearVisible = undefined;
        open.focus();
      } }, '关闭原件');
      async function showOriginal(restoring = false): Promise<void> {
        if (!sameEntry()) return;
        const request = ++requestVersion;
        clearVisible?.();
        if (!restoring) saveSelection();
        clearVisible = () => { preview.replaceChildren(); open.setAttribute('aria-expanded', 'false'); };
        open.setAttribute('aria-expanded', 'true');
        preview.replaceChildren(close, el('p', {}, '正在读取原件…'));
        try {
          const read = await api<AssetContentResponse>(`/v1/results/${encodeURIComponent(identity.resultId)}?view=original`);
          if (request !== requestVersion || !sameEntry()) return;
          if (read.asset.id !== identity.assetId || read.asset.version_id !== identity.versionId
              || read.asset.sha256 !== identity.sha256) {
            saveSelection();
            throw new Error('当前原件与收到的版本不符。');
          }
          const src = 'data:' + read.asset.media_type + ';base64,' + read.content_base64;
          preview.replaceChildren(close, el('img', { src, alt: result.raw.summary, class: 'handoff-preview' }),
            el('a', { href: src, download: result.raw.filename || '原件' }, '保存原件'));
          saveSelection(identity);
        } catch (error) {
          if (request === requestVersion && sameEntry()) preview.replaceChildren(close, el('p', {}, errMsg(error)));
        }
      }
      history.append(open, preview);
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
        '　' + (review.detail || '')));
    }
    if (result !== current || finished || change) continue;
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
      history.append(fold('登记专业验收', el('p', {}, '请由评阅人在本机运行以下命令。便携版用 runtime\\python.exe 替换 python；数据库和签字台账都在当前工作区。'),
        el('code', {}, `python -m backend.human_approval --store <数据库> --ledger <签字台账> --result-id ${result.result_id}`), ...scoreFields, field('签字回执编号', approval), action('登记通过', async () => {
          await api(path, { axis: 'professional', professional_verdict: 'PASS', approval_ref: needed(approval.value, '请填写回执编号。') });
          reload();
        })));
    }
  }
  // The shell renders off-DOM and commits in its promise continuation.
  // Reopen after that commit so the same-entry guard sees the live panel.
  if (reopenOriginal) window.setTimeout(() => { void reopenOriginal?.(); }, 0);
}
