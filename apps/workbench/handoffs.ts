// SPDX-License-Identifier: MIT
import { api, errMsg } from './workbench.js';
import { el, SHAPE_MISSING, shapeNoticeRows } from './ui-primitives.js';
import type { AssetRecord, AssetContentResponse, AssistancePlanListView } from './contracts.js';

interface Project { project_id: string; root_path: string; display_name: string; source: string; data_origin: string }
interface Pack { design_project_id: string; plan_id: string; plan_revision: number; plan_content_sha256: string; binding_sha256: string; binding: Record<string, unknown> }
interface Attempt { attempt_id: string; execution_state: string; pack_ref: Pack | null; data_origin: string; base_fingerprint: string }
interface Review { verification_id: string; axis: string; outcome: string; detail: string; checks: { revision_requested?: boolean } }
interface Delivery {
  result_id: string; attempt_id: string; raw: { summary: string; filename?: string; returnedAsset?: Pick<AssetRecord, 'id' | 'version_id' | 'sha256'> };
  verifications: Review[];
}
interface TaskRow { task_id: string; title: string; kind: string; lifecycle: string }
interface Task extends TaskRow {
  current_attempt_id: string | null; attempts: Attempt[]; results: Delivery[];
  acceptance: { delivery?: string; materials?: string; professional_required?: boolean };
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
const pageLink = (project: string, task = '') =>
  '#/handoffs?' + new URLSearchParams({ project, ...(task ? { task } : {}) }).toString();

const terminalLabels: Readonly<Record<string, string>> = {
  COMPLETED: '已完成', CANCELLED: '已取消', ARCHIVED: '已归档',
};
const taskIsClosed = (task: TaskRow) => Object.hasOwn(terminalLabels, task.lifecycle);

export function handoffQueue(): HTMLElement {
  const queue = el('div', { 'aria-live': 'polite' });
  const load = el('button', { type: 'button', class: 'ghost-btn', onclick: async () => {
    load.disabled = true;
    queue.replaceChildren(el('p', {}, '正在读取交接待办…'));
    try {
      const [registry, ledger] = await Promise.all([
        api<{ unified: Project[] }>('/v1/projects'),
        api<{ tasks: (TaskRow & { project_id: string })[] }>('/v1/tasks'),
      ]);
      if (!Array.isArray(registry.unified) || !Array.isArray(ledger.tasks))
        throw new Error('服务返回的项目或任务列表不完整。');
      const designProjects = new Map(registry.unified.filter(p => p.source === 'design').map(p => [p.project_id, p]));
      const rows = ledger.tasks.filter(task => task.kind === 'design' && !taskIsClosed(task) && designProjects.has(task.project_id));
      queue.replaceChildren(rows.length ? el('ul', { class: 'list' }, ...rows.reverse().map(task =>
        el('li', { class: 'list-item' }, el('div', {},
          el('a', { href: pageLink(task.project_id, task.task_id) }, task.title),
          el('small', {}, designProjects.get(task.project_id)!.display_name)))))
        : el('p', {}, '当前没有设计交接待办。'));
    } catch (error) {
      queue.replaceChildren(el('p', {}, '交接待办未读回。' + errMsg(error)));
    } finally {
      load.disabled = false;
    }
  } }, '读取跨项目待办');
  return el('section', { class: 'panel' }, el('h3', {}, '设计交接待办'), load, queue);
}

function downloadFile(blob: Blob, filename: string): void {
  const href = URL.createObjectURL(blob);
  const link = el('a', { href, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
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
  const { unified } = await api<{ unified: Project[] }>('/v1/projects');
  if (!Array.isArray(unified)) {
    target.append(el('h2', {}, '任务交接'), ...shapeNoticeRows({ [SHAPE_MISSING]: ['unified'] }));
    return;
  }
  const projects = unified.filter(row => row.source === 'design');
  const projectId = params.get('project');
  const designProject = params.get('designProject');
  const project = projectId !== null ? projects.find(row => row.project_id === projectId)
    : designProject !== null ? projects.find(row => row.root_path === designProject)
    : projects[0];
  const notice = el('p', { role: 'status', 'aria-live': 'polite', class: 'handoff-notice' });
  const panel = el('fieldset', { class: 'handoff-board', 'aria-label': '任务交接' });
  const left = el('div', { class: 'handoff-index' });
  const right = el('div', { class: 'handoff-detail' });
  panel.append(left, right);
  target.append(el('div', { class: 'handoff-page' }, el('h2', {}, '任务交接'), notice, panel));

  function refresh(projectId = project?.project_id ?? '', taskId = params.get('task') ?? '') {
    if (!panel.isConnected) return;
    const next = pageLink(projectId, taskId);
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
    refresh(created.project_id, '');
  });
  const projectBox = el('select', { 'aria-label': '选择设计项目', onchange: () => refresh(projectBox.value, '') },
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
    ?? (params.has('task') ? undefined : unfinished.at(-1) ?? completed.at(-1));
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
  const title = el('input', { maxlength: 180, placeholder: '例如：修改启动页视觉' });
  const criteria = textBox('收到成果时，你会检查什么');
  const materials = textBox('写下供执行者参考的材料、要求或说明');
  const newTask = fold('新建交接任务', planForm, field('交接方案', plans),
    el('p', {}, pin ? `链接中的方案将固定使用 r${pin.revision}；改选其他方案时，生成任务包使用该方案的最新修订。`
      : '生成任务包时绑定该方案的最新修订。'), morePlans, field('任务名称', title),
    field('交接材料', materials), field('验收要求', criteria), action('创建任务', async () => {
      const id = needed(plans.value, '请先创建或选择方案。');
      const created = await api<TaskRow>('/v1/tasks', {
        project_id: project.project_id, kind: 'design', title: needed(title.value, '请填写任务名称。'),
        input_refs: [{ kind: 'design_plan_ref', design_project_id: project.root_path, plan_id: id }],
        acceptance: { professional_required: true, returned_asset_required: true, materials: materials.value.trim(),
          ...(pin?.plan === id ? { revision_policy: 'IMMUTABLE_PIN', plan_revision: pin.revision } : {}),
          delivery: needed(criteria.value, '请填写验收要求。'), data_origin: project.data_origin },
      });
      refresh(project.project_id, created.task_id);
    }));
  newTask.open = requestedPlan !== null || !tasks.length;
  planForm.open = !planList.plans.length;
  left.append(newTask);
  if (!selected) { right.append(el('p', {}, '创建或选择任务后，可以导出交接包并接回原件。')); return; }

  const task = await api<Task>('/v1/tasks/' + selected.task_id);
  const attempt = task.attempts.find(a => a.attempt_id === task.current_attempt_id);
  const current = task.results.find(result => result.attempt_id === attempt?.attempt_id);
  const reload = () => refresh(project.project_id, task.task_id);
  const finished = taskIsClosed(task);
  const origin = project.data_origin === 'test' ? '测试项目' : project.data_origin === 'demo' ? '演示项目' : '本机项目';
  const change = current?.verifications.filter(v => v.checks?.revision_requested).at(-1);
  const technical = current?.verifications.filter(v => v.axis === 'technical').at(-1);
  let nextStep = '查看当前尝试的记录。';
  if (finished) nextStep = '可查看历次交付。';
  else if (change) nextStep = '根据退回意见，生成下一轮任务包。';
  else if (current && technical?.outcome === 'FAIL') nextStep = '查看核验失败原因，再决定复核或退回修改。';
  else if (current && technical?.outcome !== 'PASS') nextStep = '运行当前返回版本的技术核验。';
  else if (current && task.acceptance.professional_required) nextStep = '登记评阅人的签字，或退回修改。';
  else if (!attempt || attempt.execution_state === 'PREPARED') nextStep = '生成任务包，准备人工交接。';
  else if (attempt.execution_state === 'WAITING_HANDOFF') nextStep = '下载任务包，交给执行者后确认交接。';
  else if (attempt.execution_state === 'HANDOFF_DECLARED') nextStep = '收到原件后，导入文件并填写交付说明。';
  right.append(section(task.title, el('p', {}, task.acceptance.delivery || '未填写交付要求'),
    el('small', {}, (finished ? terminalLabels[task.lifecycle] : '人工交接') + ' · ' + origin),
    el('p', {}, el('strong', {}, '下一步　'), nextStep)));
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

  for (const [index, result] of task.results.entries()) {
    const asset = result.raw.returnedAsset;
    const history = section('返回版本 v' + (index + 1), el('p', {}, result.raw.summary));
    right.append(history);
    if (asset) {
      const preview = el('div');
      history.append(action('查看原件 · ' + (result.raw.filename || asset.id), async () => {
        const read = await api<AssetContentResponse>(`/v1/results/${result.result_id}?view=original`);
        if (read.asset.sha256 !== asset.sha256 || read.asset.version_id !== asset.version_id)
          throw new Error('当前原件与收到的版本不符。');
        const src = 'data:' + read.asset.media_type + ';base64,' + read.content_base64;
        preview.replaceChildren(el('img', { src, alt: result.raw.summary, class: 'handoff-preview' }),
          el('a', { href: src, download: result.raw.filename || '原件' }, '保存原件'));
      }), preview);
    }
    for (const review of result.verifications) {
      const label = review.checks?.revision_requested ? '已退回修改' :
        (review.axis === 'technical' ? '技术核验' : '专业验收') + ' · ' + review.outcome;
      history.append(el('p', { class: 'handoff-review' }, el('strong', {}, label), '　' + (review.detail || '')));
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
      history.append(fold('登记专业验收', el('p', {}, '请在本机运行 scripts/human_approval.py，为此版本签字。'),
        el('code', {}, result.result_id), field('签字回执编号', approval), action('登记通过', async () => {
          await api(path, { axis: 'professional', professional_verdict: 'PASS', approval_ref: needed(approval.value, '请填写回执编号。') });
          reload();
        })));
    }
  }
}
