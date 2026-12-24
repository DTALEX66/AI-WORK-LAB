// SPDX-License-Identifier: MIT
import { api, errMsg } from './workbench.js';
import { DEFAULT_CHAT_PANEL_WIDTH, MIN_CHAT_PANEL_WIDTH, MIN_WORKSPACE_PANEL_WIDTH, SPLIT_RESIZE_HANDLE_WIDTH,
  resolveProjectSplitLayout } from './vendor/open-design/project-split-layout.js';
import { cancelLargeOriginal, downloadLargeOriginal, NATIVE_LARGE_LIMIT, stageLargeOriginal } from './native-large-original.js';
import type { LargeOriginal } from './native-large-original.js';
import { el, SHAPE_MISSING, shapeNoticeRows } from './ui-primitives.js';
import { localTime } from './vendor/freeframe/compare-time.js';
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
interface VideoReference { role: string; media_type: string; sha256: string; byte_size: number; duration_ms: number; width: number; height: number }
interface VideoRange { start_ms: number; end_ms: number; sha256: string }
interface Review { verification_id: string; result_id?: string; subject_fingerprint?: string; current_validity?: string | null; identity_state?: string | null; approval_ref?: string | null; axis: string; outcome: string; detail: string; evidence_refs?: string[]; checks: { revision_requested?: boolean; video_range?: VideoRange; quality_scoring?: { score: number }; automatic_technical?: boolean; editable_original_host_validation?: string } }
interface NativeReference { id: string; sha256: string }
type NativeFormat = 'xcf' | 'psd';
function isNativeFormat(value: unknown): value is NativeFormat { return value === 'xcf' || value === 'psd'; }
interface Delivery {
  result_id: string; attempt_id: string; content_sha256: string; raw: { summary: string; filename?: string; returnedAsset?: Pick<AssetRecord, 'id' | 'version_id' | 'sha256'>; returnedEditableOriginal?: NativeReference; returnedPrintExport?: NativeReference; returnedDieline?: NativeReference; returnedVideo?: VideoReference };
  verifications: Review[]; binding?: { amends_result_id?: string };
}
interface TaskRow { task_id: string; project_id: string; title: string; kind: string; lifecycle: string; updated_at: string }
interface HandoffContractRef { pack_id: string; pack_version: string; contract_id: string;
  contract_version: string; sha256: string }
interface HandoffContractRole { name: string; format: string; required: boolean; state: string }
interface Task extends TaskRow {
  current_attempt_id: string | null; attempts: Attempt[]; results: Delivery[]; external_observation?: unknown;
  acceptance: { handoff_contract_snapshot?: { ref: HandoffContractRef }; delivery?: string; materials?: string; professional_required?: boolean; quality_scoring_policy?: ScoringPolicy; design_commands?: DesignCommand[]; design_project_state?: DesignState };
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
const reviewLink = (project: string, task: string, focus: string) =>
  '#/handoffs?' + new URLSearchParams({ project, task, review: '1', focus }).toString();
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

function resultCompletionReadback(task: Task, result: Delivery): { panel: HTMLElement; refresh: () => Promise<void> } {
  const current = handoffProgress(task).current;
  const status = el('p', { role: 'status', 'aria-live': 'polite' });
  const reasons = el('div', {});
  const historical = !current || current.result_id !== result.result_id || result.attempt_id !== task.current_attempt_id;
  const evidenceTitle = historical ? '历史版本记录' : '当前完成依据';
  const panel = el('section', { class: 'handoff-current-evidence', 'aria-label': evidenceTitle },
    el('h4', {}, evidenceTitle), status, reasons);
  if (historical) {
    panel.dataset.evidenceState = 'historical';
    status.textContent = '这是历史版本。以下核验与签收只记录当时事实，不代表当前任务的完成依据。';
    return { panel, refresh: async () => {} };
  }
  const reload = el('button', { type: 'button', class: 'ghost-btn', onclick: () => void refresh() }, '重新核对当前完成依据');
  panel.append(reload);
  let generation = 0;
  async function refresh(): Promise<void> {
    if (!panel.isConnected) return;
    const requested = ++generation;
    panel.dataset.evidenceState = 'loading';
    status.textContent = '正在读回当前固定版本的完成依据…';
    reasons.replaceChildren();
    reload.disabled = true;
    try {
      const read = await api<{ supported: boolean; historical_fact: boolean; problems: string[];
        chain: { task_id?: string; result_id?: string; attempt_id?: string } }>(
        '/v1/tasks/' + encodeURIComponent(task.task_id) + '/completion');
      if (requested !== generation || !panel.isConnected) return;
      if (typeof read?.supported !== 'boolean' || typeof read.historical_fact !== 'boolean'
          || !Array.isArray(read.problems) || read.problems.some(problem => typeof problem !== 'string')
          || !read.chain || read.chain.task_id !== task.task_id
          || read.chain.result_id !== result.result_id || read.chain.attempt_id !== task.current_attempt_id
          || (read.supported && read.problems.length)) throw new Error('当前依据的任务或固定版本未核对。');
      panel.dataset.evidenceState = read.supported ? 'current' : 'insufficient';
      status.textContent = read.supported ? '当前完成依据已读回。以下核验记录仍保留各自历史。'
        : read.historical_fact ? '有历史通过记录，当前完成依据不足。' : '当前完成依据不足。';
      if (read.problems.length) reasons.replaceChildren(el('ul', {}, ...read.problems.map(problem => {
        const code = problem.split(' ', 1)[0]!;
        const explanations: Record<string, string> = {
          RETURNED_ASSET_UNREADABLE: '本版本原件当前不可读取，请检查或恢复原始文件。',
          RETURNED_ASSET_BINDING_INVALID: '原件的固定版本身份无法核实，不能用其他版本替代。',
          RETURNED_ASSET_VERSION_MISMATCH: '原件版本或摘要与固定记录不一致。',
          DESIGN_PLAN_UNVERIFIABLE: '固定方案修订当前无法核实。',
          DESIGN_PLAN_SUPERSEDED: '当前方案已有新版，请明确处理旧版依据。',
        };
        return el('li', {}, ...(explanations[code] ? [el('span', {}, explanations[code]),
          el('small', { class: 'handoff-evidence-code', lang: 'en' }, problem)] : [el('span', {}, problem)]));
      })));
    } catch (error) {
      if (requested === generation && panel.isConnected) {
        panel.dataset.evidenceState = 'unknown';
        status.textContent = '当前完成依据未读回；不能沿用历史通过记录。' + errMsg(error);
      }
    } finally {
      if (requested === generation && panel.isConnected) reload.disabled = false;
    }
  }
  return { panel, refresh };
}

async function fixedResultImage(result: Delivery): Promise<string> {
  const asset = result.raw.returnedAsset;
  if (!asset) throw new Error('此返回版本没有登记栅格原件。');
  const read = await api<AssetContentResponse>('/v1/results/' + encodeURIComponent(result.result_id) + '?view=preview');
  if (read.asset.id !== asset.id || read.asset.sha256 !== asset.sha256 || read.asset.version_id !== asset.version_id)
    throw new Error('读回原件与所选返回版本不符。');
  if (!['image/jpeg', 'image/png'].includes(read.asset.media_type)) throw new Error('固定原件不是 PNG 或 JPEG。');
  const content = Uint8Array.from(atob(read.content_base64), b => b.charCodeAt(0));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', content));
  const digest = 'sha256:' + Array.from(hash, b => b.toString(16).padStart(2, '0')).join('');
  if (digest !== asset.sha256) throw new Error('固定原件的字节核验不符。');
  return 'data:' + read.asset.media_type + ';base64,' + read.content_base64;
}

/**
 * Move, don't rebuild, the existing review UI. DOM state, selected fixed
 * versions, the video clock and unsaved inputs survive returning to the task.
 * The browser's modal top layer makes the underlying workspace inert.
 */
let reviewReturn: { taskHash: string; result: string; scroll: ScrollToOptions } | null = null;
function moveReviewBody(parent: HTMLElement, body: HTMLElement, before: HTMLElement | null = null): void {
  // New Chromium can preserve active playback while relocating connected nodes.
  const host = parent as HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void };
  if (host.moveBefore) host.moveBefore(body, before);
  else host.insertBefore(body, before);
}
function openReviewStage(title: string, body: HTMLElement, opener: HTMLElement, notice?: HTMLElement): void {
  if (!body.isConnected || body.closest('dialog')) return;
  const scroll = { left: window.scrollX, top: window.scrollY };
  // Opening the modal moves the review body into the top layer, so the document
  // gets shorter and the browser clamps the window scroll. Remember where the
  // opener sat on screen and put it back by delta, not by absolute offset.
  const openerTop = opener.getBoundingClientRect().top;
  // The workbench shell scrolls inside #content, not the window. Saving only the
  // window offset lost the reader's place when the focused review closed.
  const scrollHost = (() => {
    let node = body.parentElement;
    while (node && node !== document.body) {
      const style = getComputedStyle(node);
      if (/(auto|scroll|overlay)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) return node;
      node = node.parentElement;
    }
    return null;
  })();
  const hostScroll = scrollHost ? { top: scrollHost.scrollTop, left: scrollHost.scrollLeft } : null;
  const restoreScroll = (): void => {
    const root = document.documentElement;
    const previousAnchor = root.style.overflowAnchor;
    root.style.overflowAnchor = 'none';
    if (opener.isConnected) {
      const delta = opener.getBoundingClientRect().top - openerTop;
      if (Math.abs(delta) > 0.5) window.scrollBy(0, delta);
      else window.scrollTo(scroll);
    } else {
      window.scrollTo(scroll);
    }
    if (scrollHost && hostScroll) {
      scrollHost.scrollTop = hostScroll.top;
      scrollHost.scrollLeft = hostScroll.left;
    }
    root.style.overflowAnchor = previousAnchor;
  };
  const anchor = el('div', { 'aria-hidden': 'true' });
  // Keep the original document extent while the preview is in a modal. Removing
  // a tall video frame otherwise clamps the page scroll before close can restore it.
  anchor.style.minHeight = body.getBoundingClientRect().height + 'px';
  body.before(anchor);
  const originalHash = window.location.hash;
  const noticeAnchor = notice ? document.createComment('review-notice-return') : null;
  if (noticeAnchor) notice?.before(noticeAnchor);
  const leave = el('button', { type: 'button', class: 'ghost-btn' }, '退出专注评审');
  const stage = el('div', { class: 'handoff-review-stage-content' }, ...(notice ? [notice] : []));
  const dialog = el('dialog', { class: 'handoff-review-stage', 'aria-label': title },
    el('header', { class: 'handoff-review-stage-header' },
      el('div', {}, el('small', { class: 'eyebrow' }, 'AIWORK / 专注评审'), el('h2', {}, title)), leave), stage);
  if (body.dataset.reviewResult) reviewReturn = { taskHash: originalHash, result: body.dataset.reviewResult, scroll };
  // Keep the modal under the route node so a true route change invalidates all
  // preview callbacks and existing per-result player cleanup still runs.
  anchor.parentElement?.append(dialog);
  moveReviewBody(stage, body);
  dialog.addEventListener('close', () => {
    const anchorWasConnected = anchor.isConnected;
    if (anchorWasConnected && anchor.parentElement) {
      moveReviewBody(anchor.parentElement, body, anchor);
      anchor.remove();
    }
    if (notice && noticeAnchor?.isConnected) noticeAnchor.replaceWith(notice);
    if (anchorWasConnected && reviewReturn?.taskHash === originalHash && reviewReturn?.result === body.dataset.reviewResult)
      reviewReturn = null;
    dialog.remove();
    if (opener.isConnected) {
      opener.focus({ preventScroll: true });
      restoreScroll();
      requestAnimationFrame(() => {
        if (opener.isConnected && !dialog.open && window.location.hash === originalHash) restoreScroll();
      });
    }
  }, { once: true });
  leave.onclick = () => dialog.close();
  dialog.showModal();
}
/** Zoom is relative to the fitted media frame, never an assertion of physical pixel scale. */
function imageReviewZoomFactor(value: string): number {
  return value === '125' ? 1.25 : value === '150' ? 1.5 : value === '200' ? 2 : 1;
}
/** Compare persisted results of exactly one task; ordinal is presentation only. */
function comparisonPositions(entries: { row: Delivery }[], focusedResult?: string): [number, number] {
  const latest = entries.length - 1;
  const focused = focusedResult ? entries.findIndex(entry => entry.row.result_id === focusedResult) : -1;
  if (focusedResult && focused < 0) throw new Error('指定版本不在当前对照列表，未改用其他版本。');
  if (focused < 0 || focused === latest) return [latest - 1, latest];
  return [focused, latest];
}
function resultComparison(project: Project, task: Task, focusedResult?: string): HTMLElement {
  const entries = task.results.map((row, i) => ({ row, label: '返回版本 v' + (i + 1) }))
    .filter(({ row }) => Boolean(row.raw.returnedAsset));
  const select = (label: string, position: number) => {
    const input = el('select', { 'aria-label': label }, ...entries.map(({ row, label }) =>
      option(row.result_id, label + (row.raw.filename ? ' · ' + row.raw.filename : ''))));
    input.value = entries[position]!.row.result_id;
    return input;
  };
  const positions = comparisonPositions(entries, focusedResult);
  const left = select('左侧固定版本', positions[0]);
  const right = select('右侧固定版本', positions[1]);
  const output = el('div', { class: 'handoff-compare-grid', 'aria-label': '固定版本对照记录' });
  const status = el('p', { role: 'status' }, '选择两版并读取登记原件。');
  const modeHint = el('p', { class: 'handoff-compare-hint', 'aria-live': 'polite' },
    '擦拭和透明叠加需要两版原件均核验成功，且解码像素尺寸相同。');
  const wipe = option('wipe', '擦拭');
  const overlay = option('overlay', '透明叠加');
  const mode = el('select', {}, option('side', '左右并排'), wipe, overlay);
  const makeZoom = (label: string) => el('select', { 'aria-label': label },
    option('fit', '适合窗口'), ...[100, 125, 150, 200].map(n => option(String(n), n + '%')));
  const zoom = makeZoom('同步缩放');
  const zoomLeft = makeZoom('左版缩放');
  const zoomRight = makeZoom('右版缩放');
  const sync = el('input', { type: 'checkbox' });
  sync.checked = true;
  const syncField = el('label', { class: 'handoff-compare-sync' }, sync, '联动两侧的缩放');
  const zoomField = field('同步缩放', zoom);
  const leftZoomField = field('左版缩放', zoomLeft);
  const rightZoomField = field('右版缩放', zoomRight);
  const amount = el('input', { type: 'range', min: '0', max: '100', step: '1', value: '50' });
  const amountLabel = el('span');
  const amountReadout = el('output', { class: 'review-clock', 'aria-hidden': 'true' });
  const amountField = el('label', { class: 'handoff-field handoff-compare-amount' },
    el('span', {}, amountLabel, ' · ', amountReadout), amount);
  const frame = el('div', { class: 'handoff-compare-frame' });
  const canvas = el('div', { class: 'handoff-compare-align' }, frame);
  const viewport = el('div', { class: 'handoff-compare-viewport', tabindex: '0', role: 'region',
    'aria-label': '固定原件重合预览，放大后可滚动' }, canvas);
  const stack = el('div', { class: 'handoff-compare-stack', hidden: '' }, viewport);
  type Pane = { card: HTMLElement; preview: HTMLElement; download: HTMLAnchorElement; image?: HTMLImageElement };
  let panes: Pane[] = [];
  let canStack = false;
  let wipePosition = '50';
  let overlayOpacity = '50';
  let generation = 0;

  const updateAmount = () => {
    if (mode.value === 'wipe') wipePosition = amount.value;
    if (mode.value === 'overlay') overlayOpacity = amount.value;
    amountReadout.value = amount.value + '%';
    amount.setAttribute('aria-valuetext', amountReadout.value);
    frame.style.setProperty('--review-wipe', wipePosition + '%');
    frame.style.setProperty('--review-opacity', String(Number(overlayOpacity) / 100));
  };
  amount.oninput = updateAmount;
  const updateZoom = (resetScroll = false) => {
    const stacked = mode.value !== 'side' && canStack;
    const linked = stacked || sync.checked;
    zoomField.hidden = !linked;
    leftZoomField.hidden = rightZoomField.hidden = linked;
    syncField.hidden = stacked;
    sync.disabled = !panes.some(pane => pane.image);
    zoom.disabled = !linked || sync.disabled;
    zoomLeft.disabled = linked || !panes[0]?.image;
    zoomRight.disabled = linked || !panes[1]?.image;
    panes.forEach(({ preview }, i) => {
      const value = linked ? zoom.value : i === 0 ? zoomLeft.value : zoomRight.value;
      preview.style.setProperty('--review-zoom', String(imageReviewZoomFactor(value)));
      if (resetScroll) preview.scrollTo(0, 0);
    });
    canvas.style.setProperty('--review-zoom', String(imageReviewZoomFactor(zoom.value)));
    if (resetScroll && viewport.isConnected) viewport.scrollTo(0, 0);
  };
  zoom.onchange = () => updateZoom(true);
  sync.onchange = () => updateZoom(true);
  zoomLeft.onchange = () => { updateZoom(); panes[0]?.preview.scrollTo(0, 0); };
  zoomRight.onchange = () => { updateZoom(); panes[1]?.preview.scrollTo(0, 0); };
  const updateMode = () => {
    if (!canStack) mode.value = 'side';
    const stacked = mode.value !== 'side';
    stack.hidden = amountField.hidden = !stacked;
    stack.dataset.mode = mode.value;
    wipe.disabled = overlay.disabled = !canStack;
    mode.disabled = !canStack;
    for (const { preview, image } of panes) {
      preview.hidden = stacked;
      if (stacked && image) frame.append(image);
      else if (image && image.parentElement !== preview) preview.append(image);
    }
    if (stacked) {
      amountLabel.textContent = mode.value === 'wipe' ? '擦拭：左版可见比例' : '透明叠加：右版不透明度';
      amount.value = mode.value === 'wipe' ? wipePosition : overlayOpacity;
      updateAmount();
    }
    updateZoom(true);
  };
  mode.onchange = updateMode;
  const clear = () => {
    canStack = false;
    panes = [];
    frame.replaceChildren();
    output.replaceChildren();
    updateMode();
    modeHint.textContent = '擦拭和透明叠加需要两版原件均核验成功，且解码像素尺寸相同。';
  };
  clear();
  left.onchange = right.onchange = () => {
    ++generation;
    clear();
    status.textContent = '选择已更改。请重新读取所选两版。';
  };
  const compare = el('button', { type: 'button', class: 'handoff-action', onclick: async () => {
    const requested = ++generation;
    clear();
    const a = entries.find(x => x.row.result_id === left.value);
    const b = entries.find(x => x.row.result_id === right.value);
    if (!a || !b || a.row.result_id === b.row.result_id) {
      status.textContent = '请选择两个不同的已登记返回版本。';
      return;
    }
    status.textContent = '正在读取两版原件并逐一核对内容…';
    panes = [a, b].map(({ row, label }, index) => {
      const preview = el('div', { class: 'handoff-compare-media', tabindex: '0', role: 'region',
        'aria-label': label + ' 原件预览（放大后可滚动）' }, '正在读取固定原件…');
      const download = el('a', { download: row.raw.filename || '原件', hidden: '' }, '保存本版原件');
      const checks = row.verifications.map(review => review.checks?.revision_requested
        ? el('li', {}, '该版已退回', ...(review.detail ? [' · ' + review.detail] : []))
        : el('li', {}, review.axis === 'technical' ? '技术核验 · ' : '专业验收 · ',
          el('span', { lang: 'en' }, review.outcome)));
      const card = el('article', { 'aria-label': label, dataset: { resultId: row.result_id } },
        el('h4', {}, label), el('p', { class: 'handoff-compare-origin', title: row.raw.filename || row.raw.returnedAsset!.id },
          `${index === 0 ? '左版' : '右版'} · 登记栅格原件 · ${row.raw.filename || row.raw.returnedAsset!.id}`), preview,
        el('p', {}, row.raw.summary), checks.length ? el('ul', {}, ...checks) : el('p', {}, '该版尚无核验记录。'),
        el('div', { class: 'actions' }, el('a', { href: resultLink(project.project_id, task.task_id, row.result_id) }, '查看该版记录'), download));
      return { card, preview, download };
    });
    const pair = panes;
    output.append(...pair.map(pane => pane.card));
    await Promise.all([a, b].map(async ({ row, label }, index) => {
      const pane = pair[index]!;
      try {
        const src = await fixedResultImage(row);
        if (generation !== requested || !output.isConnected) return;
        const image = el('img', { src, alt: label + ' · ' + row.raw.summary, class: 'handoff-preview' });
        await image.decode();
        if (generation !== requested || !output.isConnected) return;
        if (!image.naturalWidth || !image.naturalHeight) throw new Error('无法读取本版图像的解码尺寸。');
        pane.image = image;
        pane.preview.replaceChildren(image);
        pane.download.href = src;
        pane.download.hidden = false;
      } catch (error) {
        if (generation !== requested || !output.isConnected) return;
        pane.preview.textContent = '本版原件未通过读回。未替换为其他版本。' + errMsg(error);
      }
    }));
    if (generation !== requested || !output.isConnected) return;
    const first = pair[0]?.image;
    const second = pair[1]?.image;
    const count = pair.filter(pane => pane.image).length;
    const identical = count === 2 && a.row.raw.returnedAsset?.sha256 === b.row.raw.returnedAsset?.sha256;
    canStack = Boolean(first && second && first.naturalWidth === second.naturalWidth && first.naturalHeight === second.naturalHeight);
    if (first && second) {
      const size = (image: HTMLImageElement) => image.naturalWidth + ' × ' + image.naturalHeight;
      modeHint.textContent = canStack
        ? `两版解码尺寸相同：${size(first)}。擦拭和叠加为目视对照，两个版本总是同倍率。`
        : `解码尺寸不同：左版 ${size(first)}，右版 ${size(second)}。仅可并排，不自动拉伸或配准。`;
      if (canStack) canvas.style.setProperty('--review-stack-ratio', String(first.naturalWidth / first.naturalHeight));
    } else {
      modeHint.textContent = '缺少核验成功并可解码的第二份原件；擦拭和透明叠加不可用。';
    }
    status.textContent = '已核对 ' + count + '/2 份登记原件。' + (identical ? ' 两版的登记图像字节相同。' : '')
      + ' 对比只读，不改变验收或授权。';
    updateMode();
  } }, '并排读取固定版本');
  const body = el('div', { class: 'handoff-comparison-body handoff-image-comparison' },
    el('p', { class: 'handoff-image-comparison-notice' }, '只查看同一任务中已登记的外部成果，不继承其他版本的签收或退回意见。'),
    el('div', { class: 'handoff-compare-controls' }, field('左侧版本', left), field('右侧版本', right), compare),
    el('div', { class: 'handoff-compare-view-tools' }, field('对照方式', mode), syncField, zoomField,
      leftZoomField, rightZoomField, amountField), status, modeHint, stack, output,
    el('p', { class: 'handoff-compare-hint' }, '像素差异：暂不可用。当前无法验证同一色彩空间和像素对齐，不生成差异图。'));
  const focus = el('button', { type: 'button', class: 'ghost-btn',
    onclick: () => openReviewStage('固定版本并排评审', body, focus) }, '进入并排专注评审');
  return fold('对比两个返回版本', focus, body);
}

function videoTime(ms: number): string {
  const minutes = Math.floor(ms / 60000).toString().padStart(2, '0');
  const seconds = ((ms % 60000) / 1000).toFixed(3).padStart(6, '0');
  return minutes + ':' + seconds;
}

// Normalized range mapping adapted from Media Chrome 4.19.5 (MIT),
// Mux, Inc., fb04cf2db4d1fea49eacf52d4e4ebb4668309e68,
// src/js/media-time-range.ts:302-335; src/js/media-chrome-range.ts:491-530.
// See vendor/media-chrome/LICENSE and PROVENANCE.md. Unlike generic chapters,
// these are fixed review facts; invalid boundaries are refused, not clamped.
interface FixedReviewMarker {
  id: string; start: number; end: number; left: number; width: number;
}
function fixedReviewMarkers(result: Delivery): { markers: FixedReviewMarker[]; rejected: number } {
  const markers: FixedReviewMarker[] = [];
  const reviews = Array.isArray(result.verifications) ? result.verifications.filter(row => row?.checks?.video_range != null) : [];
  const counts = new Map<string, number>();
  for (const row of reviews) counts.set(row.verification_id, (counts.get(row.verification_id) ?? 0) + 1);
  const ref = result.raw.returnedVideo;
  const duration = ref?.duration_ms ?? 0;
  let rejected = 0;
  for (const row of reviews) {
    const range = row.checks.video_range!;
    if (!ref || ref.role !== 'returned_video' || ref.media_type !== 'video/mp4'
        || !Number.isSafeInteger(duration) || duration <= 0
        || !/^sha256:[0-9a-f]{64}$/.test(ref.sha256)
        || !/^[0-9a-f]{32}$/.test(result.result_id) || !/^[0-9a-f]{64}$/.test(result.content_sha256)
        || typeof row.verification_id !== 'string' || !/^[0-9a-f]{32}$/.test(row.verification_id)
        || counts.get(row.verification_id) !== 1
        || row.axis !== 'professional' || row.outcome !== 'PENDING' || row.checks.revision_requested !== true
        || row.result_id !== result.result_id || row.subject_fingerprint !== result.content_sha256
        || range.sha256 !== ref.sha256 || !Number.isSafeInteger(range.start_ms)
        || !Number.isSafeInteger(range.end_ms) || range.start_ms < 0
        || range.end_ms < range.start_ms || range.end_ms > duration) {
      rejected++; continue;
    }
    const left = (range.start_ms / duration) * 100;
    const right = (range.end_ms / duration) * 100;
    markers.push({ id: row.verification_id, start: range.start_ms, end: range.end_ms, left, width: right - left });
  }
  markers.sort((a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id));
  return { markers, rejected };
}

function reviewMarkerSeekable(player: HTMLVideoElement, marker: FixedReviewMarker): boolean {
  if (player.hidden || !player.isConnected || player.readyState < 1 || !Number.isFinite(player.duration)
      || marker.end / 1000 > player.duration) return false;
  for (let i = 0; i < player.seekable.length; i++) {
    if (Number.isFinite(player.seekable.start(i)) && Number.isFinite(player.seekable.end(i))
        && marker.start / 1000 >= player.seekable.start(i)
        && marker.end / 1000 <= player.seekable.end(i)) return true;
  }
  return false;
}

const videoInspectorKey = 'aiwork:video-inspector:v1';
let videoInspectorPreference: boolean | undefined;
const videoInspectorWidthKey = 'aiwork:video-inspector-width:v1';
let videoInspectorWidthPreference: number | null | undefined;
function savedVideoInspectorWidth(): number | undefined {
  if (videoInspectorWidthPreference !== undefined) return videoInspectorWidthPreference ?? undefined;
  try {
    const saved = globalThis.localStorage?.getItem(videoInspectorWidthKey);
    const width = saved && /^\d+$/.test(saved) ? Number(saved) : Number.NaN;
    return Number.isSafeInteger(width) && width >= MIN_CHAT_PANEL_WIDTH ? width : undefined;
  } catch { return undefined; }
}
function videoInspectorCollapsed(): boolean {
  if (videoInspectorPreference !== undefined) return videoInspectorPreference;
  try { return globalThis.localStorage?.getItem(videoInspectorKey) === 'collapsed'; }
  catch { return false; }
}

function videoInspectorLayout(content: HTMLElement, inspector: HTMLElement, version: string) {
  inspector.id = 'handoff-video-inspector-' + content.dataset.reviewResult;
  const toggle = el('button', { type: 'button', class: 'ghost-btn', 'aria-controls': inspector.id });
  const slider = el('input', { type: 'range', min: MIN_CHAT_PANEL_WIDTH, step: 1,
    'aria-label': '审片检查器宽度', 'aria-controls': inspector.id });
  const widthLabel = el('span', {}, '检查器宽度');
  const reset = el('button', { type: 'button', class: 'ghost-btn' }, '恢复默认宽度');
  const widthControls = el('div', { class: 'handoff-review-width' }, widthLabel, slider, reset);
  let lastMeasuredMax: number | undefined;
  const measure = () => {
    if (!content.isConnected || !content.closest('.handoff-review-stage,.handoff-focused-page')) {
      widthControls.hidden = true;
      return;
    }
    const style = getComputedStyle(content);
    const gap = Number.parseFloat(style.columnGap) || 0;
    const w = content.clientWidth - (Number.parseFloat(style.paddingLeft) || 0)
      - (Number.parseFloat(style.paddingRight) || 0) - gap + SPLIT_RESIZE_HANDLE_WIDTH;
    const horizontal = Number.isFinite(w) && w >= MIN_CHAT_PANEL_WIDTH + SPLIT_RESIZE_HANDLE_WIDTH + MIN_WORKSPACE_PANEL_WIDTH
      && style.display === 'grid';
    content.dataset.inspectorLayout = horizontal ? 'split' : 'stacked';
    widthControls.hidden = !horizontal || inspector.hidden;
    if (!horizontal) {
      content.style.removeProperty('--aiwork-review-inspector-width');
      lastMeasuredMax = undefined;
      return;
    }
    const saved = savedVideoInspectorWidth();
    const layout = resolveProjectSplitLayout(w, {
      width: saved ?? DEFAULT_CHAT_PANEL_WIDTH, customized: true,
    });
    lastMeasuredMax = layout.chatPanelMaxWidth;
    content.style.setProperty('--aiwork-review-inspector-width', layout.chatPanelWidth + 'px');
    slider.max = String(layout.chatPanelMaxWidth);
    slider.value = String(layout.chatPanelWidth);
    slider.setAttribute('aria-valuetext', layout.chatPanelWidth + ' 像素');
    slider.disabled = layout.chatPanelMaxWidth <= MIN_CHAT_PANEL_WIDTH;
    reset.disabled = saved === undefined;
  };
  widthControls.hidden = true;
  slider.oninput = () => {
    const width = Number(slider.value);
    if (lastMeasuredMax === undefined || !Number.isSafeInteger(width)
      || width < MIN_CHAT_PANEL_WIDTH || width > lastMeasuredMax || inspector.hidden) return;
    videoInspectorWidthPreference = width;
    try { globalThis.localStorage?.setItem(videoInspectorWidthKey, String(width)); } catch { /* Session only. */ }
    measure();
  };
  reset.onclick = () => {
    videoInspectorWidthPreference = null;
    try { globalThis.localStorage?.removeItem(videoInspectorWidthKey); } catch { /* Session only. */ }
    measure();
  };
  const apply = (collapsed = videoInspectorCollapsed()) => {
    if (collapsed && inspector.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    inspector.hidden = collapsed;
    content.dataset.inspector = collapsed ? 'collapsed' : 'expanded';
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.textContent = collapsed ? '展开审片检查器' : '收起审片检查器';
    widthControls.hidden = collapsed;
    measure();
  };
  toggle.onclick = () => {
    const collapsed = !inspector.hidden;
    videoInspectorPreference = collapsed;
    try { globalThis.localStorage?.setItem(videoInspectorKey, collapsed ? 'collapsed' : 'expanded'); }
    catch { /* This session can still change its local layout. */ }
    apply(collapsed);
  };
  content.prepend(el('div', { class: 'handoff-review-toolbar' },
    el('span', {}, '审片 · ' + version), widthControls, toggle));
  apply();
  if (typeof requestAnimationFrame === 'function' && typeof ResizeObserver === 'function'
      && typeof MutationObserver === 'function') {
    requestAnimationFrame(() => {
      if (!content.isConnected) return;
      const observer = new ResizeObserver(measure);
      const lifecycle = new MutationObserver(() => {
        if (!content.isConnected) { observer.disconnect(); lifecycle.disconnect(); }
        else if (Boolean(content.closest('.handoff-review-stage,.handoff-focused-page')) !== wasFocused) {
          wasFocused = !wasFocused;
          measure();
        }
      });
      let wasFocused = Boolean(content.closest('.handoff-review-stage,.handoff-focused-page'));
      lifecycle.observe(document.body, { childList: true, subtree: true });
      observer.observe(content);
      measure();
    });
  }
  return apply;
}

function fixedVideoPlayer(result: Delivery, action: (label: string, callback: () => Promise<void>) => HTMLElement, comparison = false,
    versionLabel = '固定版本') {
  const ref = result.raw.returnedVideo!;
  const player = el('video', { controls: '', preload: 'metadata', tabindex: '0',
    class: 'handoff-fixed-video', 'aria-label': '固定版本视频' });
  player.hidden = true;
  const scrub = el('input', { type: 'range', min: '0', max: String(ref.duration_ms), step: '1', value: '0',
    'aria-label': '本版播放位置', disabled: true });
  const clock = el('span', { class: 'review-clock' }, '00:00.000 / ' + videoTime(ref.duration_ms));
  const timeline = el('div', { class: 'review-video-timeline', hidden: '' }, field('审片时间轴', scrub), clock);
  const showTime = () => {
    const ms = Math.min(ref.duration_ms, Math.max(0, Math.round(player.currentTime * 1000)));
    if (!Number.isFinite(ms)) return;
    scrub.value = String(ms);
    scrub.setAttribute('aria-valuetext', videoTime(ms));
    clock.textContent = videoTime(ms) + ' / ' + videoTime(ref.duration_ms);
  };
  scrub.oninput = () => { if (!scrub.disabled && player.readyState >= 1) player.currentTime = Number(scrub.value) / 1000; };
  let metadataReady = false;
  let readiness = () => {};
  const markerFacts = fixedReviewMarkers(result);
  const markerFeedback = el('p', { class: 'review-marker-message', role: 'status' }, '原件核验并可定位后，选择历史退回时码。');
  const markerButtons = markerFacts.markers.map(marker => {
    const time = videoTime(marker.start) + (marker.end === marker.start ? ' · 单点' : ' – ' + videoTime(marker.end));
    const fill = el('span', { class: 'review-marker-fill', 'aria-hidden': 'true' });
    fill.style.setProperty('--review-marker-left', marker.left + '%');
    fill.style.setProperty('--review-marker-width', marker.width + '%');
    const button = el('button', { type: 'button', class: 'ghost-btn review-marker', disabled: true,
      'data-review-marker': marker.id, 'data-review-start-ms': String(marker.start),
      'data-review-end-ms': String(marker.end), 'aria-label': '定位本版历史退回意见 ' + time,
      onclick: () => {
        if (!url || !metadataReady || button.disabled || !button.isConnected || !reviewMarkerSeekable(player, marker)) return;
        try {
          player.pause();
          player.currentTime = marker.start / 1000;
          markerFeedback.textContent = '已请求定位至 ' + videoTime(marker.start) + '；以本机播放位置读回为准。';
        } catch {
          markerFeedback.textContent = '当前浏览器未接受该时码的定位请求。';
        }
      } }, el('span', { class: 'review-marker-time' }, time),
    el('span', { class: 'review-marker-track', 'aria-hidden': 'true' }, fill));
    return { marker, button };
  });
  const markerPanel = markerButtons.length || markerFacts.rejected
    ? el('section', { class: 'review-marker-panel', 'aria-label': '本版历史退回时码' },
      el('h4', {}, versionLabel + ' · 历史退回时码 · ' + markerButtons.length),
      ...(markerFacts.rejected ? [el('p', { class: 'view-hint' }, '有 ' + markerFacts.rejected + ' 条时码未核对，未提供定位。')] : []),
      ...markerButtons.map(row => row.button), ...(markerButtons.length ? [markerFeedback] : [])) : null;
  const refreshMarkers = () => {
    for (const { marker, button } of markerButtons)
      button.disabled = !url || !metadataReady || !reviewMarkerSeekable(player, marker);
  };
  player.onprogress = player.oncanplay = player.ondurationchange = refreshMarkers;
  player.onloadedmetadata = () => {
    if (!url) return;
    metadataReady = true;
    scrub.disabled = false; timeline.hidden = false; showTime();
    refreshMarkers();
    readiness();
  };
  player.ontimeupdate = player.onseeked = showTime;
  const status = el('p', { role: 'status' }, '外部送审代理：' + ref.width + ' × ' + ref.height + ' · ' + videoTime(ref.duration_ms)
    + '。容器已探查，不等于专业签收。');
  const start = el('input', { type: 'number', min: 0, max: ref.duration_ms / 1000, step: '.001' });
  const end = el('input', { type: 'number', min: 0, max: ref.duration_ms / 1000, step: '.001' });
  const capture = (label: string, field: HTMLInputElement) => el('button', { type: 'button', class: 'ghost-btn',
    onclick: () => {
      if (!player.hidden && player.readyState >= 1)
        field.value = Math.min(player.currentTime, ref.duration_ms / 1000).toFixed(3);
      else status.textContent = '请先读取、播放并定位到固定版本的时间点。';
    } }, label);
  const rangeFields = el('div', { class: 'handoff-video-range' },
    el('p', {}, '时码可选；填同一点记录单点意见。单位：秒，使用本版来源。'),
    field('起点（秒）', start), capture('取当前为起点', start),
    field('终点（秒）', end), capture('取当前为终点', end));
  let url: string | undefined;
  let observer: MutationObserver | undefined;
  const frameStatus = el('small', { class: 'handoff-video-frame-proof', 'data-frame-state': 'unavailable' }, '尚未读取固定视频');
  let frameGeneration = 0;
  let frameHandle: number | undefined;
  let lastFrameUpdate = -Infinity;
  const resetFrame = (state: string, message: string) => {
    ++frameGeneration;
    if (frameHandle !== undefined && typeof player.cancelVideoFrameCallback === 'function')
      player.cancelVideoFrameCallback(frameHandle);
    frameHandle = undefined; lastFrameUpdate = -Infinity;
    delete frameStatus.dataset.frameMs;
    frameStatus.dataset.frameState = state;
    frameStatus.textContent = message;
  };
  const refreshFrameEvidence = () => {
    if (!comparison) return;
    resetFrame('pending', '等待实际呈现帧');
    if (!url) { resetFrame('unavailable', '尚未读取固定视频'); return; }
    if (typeof player.requestVideoFrameCallback !== 'function' || typeof player.cancelVideoFrameCallback !== 'function') {
      resetFrame('unsupported', '此浏览器不支持呈现帧回执'); return;
    }
    const generation = frameGeneration, source = url;
    const next = () => {
      frameHandle = player.requestVideoFrameCallback((now, metadata) => {
        if (generation !== frameGeneration || source !== url) return;
        frameHandle = undefined;
        const ms = Math.round(metadata.mediaTime * 1000);
        if (player.readyState >= 2 && Number.isSafeInteger(ms) && ms >= 0
            && ms <= ref.duration_ms && (player.paused || now - lastFrameUpdate >= 250)) {
          frameStatus.dataset.frameState = 'presented';
          frameStatus.dataset.frameMs = String(ms);
          frameStatus.textContent = '呈现帧回执：' + videoTime(ms);
          lastFrameUpdate = now;
        }
        next();
      });
    };
    next();
  };
  if (comparison) player.addEventListener('seeking', () => { if (frameStatus.dataset.frameState !== 'pending') refreshFrameEvidence(); });
  const cleanup = () => {
    if (comparison) resetFrame('unavailable', '尚未读取固定视频');
    observer?.disconnect();
    if (url) URL.revokeObjectURL(url);
    url = undefined;
    player.removeAttribute('src');
    player.hidden = true;
    timeline.hidden = true;
    scrub.disabled = true;
    metadataReady = false;
    refreshMarkers();
    markerFeedback.textContent = '原件核验并可定位后，选择历史退回时码。';
    readiness();
  };
  const disposePreview = () => {
    const hadSource = url !== undefined;
    player.pause();
    cleanup();
    if (hadSource) player.load();
  };
  const readVideo = action('读取此固定视频', async () => {
    if (comparison) disposePreview(); else cleanup();
    status.textContent = '正在核验该版视频字节…';
    try {
      const read = await api<{result_id: string; video: VideoReference; content_base64: string}>(
        '/v1/results/' + encodeURIComponent(result.result_id) + '?view=returned-video');
      if (read.result_id !== result.result_id || read.video.role !== 'returned_video'
          || read.video.media_type !== 'video/mp4' || read.video.sha256 !== ref.sha256
          || read.video.byte_size !== ref.byte_size || read.video.duration_ms !== ref.duration_ms
          || read.content_base64.length > 4 * Math.ceil((8 * 1024 * 1024) / 3))
        throw new Error('读回与固定视频版本不符。');
      const bytes = Uint8Array.from(atob(read.content_base64), b => b.charCodeAt(0));
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const digest = 'sha256:' + Array.from(hash, b => b.toString(16).padStart(2, '0')).join('');
      if (bytes.byteLength !== ref.byte_size || digest !== ref.sha256) throw new Error('固定视频字节核验不符。');
      if (!panel.isConnected) return;
      url = URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }));
      player.onerror = () => {
        if (!url) return;
        cleanup();
        status.textContent = '本机无法播放该版。没有改用其他视频。';
      };
      player.src = url;
      player.hidden = false;
      refreshFrameEvidence();
      status.textContent = '已核对原始字节。本机播放仅作审稿，不代表交付或专业验收。';
      requestAnimationFrame(() => {
        if (player.isConnected && !player.hidden && document.activeElement === document.body)
          player.focus({ preventScroll: true });
      });
      observer = new MutationObserver(() => { if (!panel.isConnected) { if (comparison) disposePreview(); else cleanup(); } });
      observer.observe(document.body, { childList: true, subtree: true });
    } catch (error) {
      status.textContent = '该版视频未读回。没有改用其他视频。';
      throw error;
    }
  });
  const panel = comparison
    ? el('div', { class: 'handoff-video-panel handoff-video-comparison-player' },
      el('div', { class: 'handoff-video-compare-viewport' }, player),
      el('div', { class: 'handoff-video-controls' }, readVideo, status, frameStatus),
      el('details', { class: 'handoff-video-independent-track' }, el('summary', {}, '独立时间轴', ...(markerPanel ? [' · 历史时码'] : [])), timeline,
        ...(markerPanel ? [markerPanel] : [])))
    : el('div', { class: 'handoff-video-panel' }, player, timeline,
      ...(markerPanel ? [markerPanel] : []),
      el('div', { class: 'handoff-video-controls' }, readVideo, status));
  return { panel, rangeFields, previewPlayer: player, disposePreview, refreshFrameEvidence, onPreviewReadiness: (callback: () => void) => { readiness = callback; },
    previewDuration: (): number | undefined => {
    const duration = Math.floor(player.duration * 1000);
    if (!url || !metadataReady || player.hidden || player.readyState < 1
        || !Number.isSafeInteger(duration) || duration <= 0
        || !Number.isSafeInteger(ref.duration_ms) || ref.duration_ms <= 0) return undefined;
    // Only share the continuous seekable range starting at zero, not a guessed frame count.
    if (!player.seekable.length || player.seekable.start(0) > 0) return undefined;
    const seekableEnd = Math.floor(player.seekable.end(0) * 1000);
    if (!Number.isSafeInteger(seekableEnd) || seekableEnd <= 0) return undefined;
    return Math.min(duration, ref.duration_ms, seekableEnd);
  }, selectedRange: (): VideoRange | undefined => {
    if (!start.value && !end.value) return;
    const a = Math.round(start.valueAsNumber * 1000);
    const b = Math.round(end.valueAsNumber * 1000);
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < a || b > ref.duration_ms)
      throw new Error('请输入本版时长内有效的起止时间。');
    return { start_ms: a, end_ms: b, sha256: ref.sha256 };
  } };
}

/** Compare two explicitly selected returned-video versions, not mutable latest results. */
function fixedVideoComparison(task: Task, action: (label: string, callback: () => Promise<void>) => HTMLElement,
    focusedResult?: string): HTMLElement {
  const entries = task.results.map((row, i) => ({ row, label: '返回版本 v' + (i + 1) }))
    .filter(({ row }) => Boolean(row.raw.returnedVideo));
  const choose = (name: string, position: number) => {
    const select = el('select', { 'aria-label': name }, ...entries.map(({ row, label }) => option(row.result_id, label)));
    select.value = entries[position]!.row.result_id;
    return select;
  };
  const positions = comparisonPositions(entries, focusedResult);
  const left = choose('左侧固定视频', positions[0]);
  const right = choose('右侧固定视频', positions[1]);
  const status = el('p', { role: 'status' }, '选择两版并打开，分别读取固定视频。');
  const output = el('div', { class: 'handoff-video-compare-grid', 'data-zoom': '100' });
  const zoom = el('select', { 'aria-label': '双版预览缩放' }, ...[100,125,150,200].map(n=>option(String(n), n + '%')));
  zoom.onchange = () => {
    if (!['100','125','150','200'].includes(zoom.value)) return;
    output.dataset.zoom = zoom.value;
    output.style.setProperty('--review-video-zoom', String(Number(zoom.value) / 100));
  };
  const shared = el('input', { type: 'range', min: '0', max: '0', step: '1', value: '0',
    'aria-label': '两版共同经过时间（毫秒）' });
  shared.disabled = true;
  const requested = el('output', { class: 'review-clock' });
  const actual = el('p', { class: 'handoff-compare-hint' });
  const readouts = el('div', { class: 'handoff-video-controls' }, field('两版共同经过时间', shared), requested);
  let pair: ReturnType<typeof fixedVideoPlayer>[] = [];
  let requestedMs: number | null = null;
  let seekFailure = false;
  const durations = () => {
    const values = pair.map(side => side.previewDuration());
    return values.length === 2 && values.every((n): n is number => n !== undefined)
      ? values as [number, number] : undefined;
  };
  const update = () => {
    const times = durations();
    shared.disabled = !times;
    if (!times) {
      requestedMs = null;
      requested.textContent = '未就绪';
      actual.textContent = '两版均须通过固定字节核验并读回可播放时长，才可共同定位。';
      return;
    }
    const commonMs = Math.min(...times);
    shared.max = String(commonMs);
    shared.value = String(Math.min(requestedMs ?? 0, commonMs));
    shared.setAttribute('aria-valuetext', videoTime(Number(shared.value)));
    requested.textContent = requestedMs === null ? '尚未共同定位' : videoTime(Number(shared.value)) + '（请求）';
    const observed = pair.map(side => side.previewPlayer.currentTime);
    const timeline = '共同经过时间至 ' + videoTime(commonMs) + '。';
    const values = observed.every(Number.isFinite) ? '左 ' + videoTime(Math.round(observed[0]! * 1000))
      + ' / 右 ' + videoTime(Math.round(observed[1]! * 1000)) : '当前时刻未读回';
    actual.textContent = timeline + values + '。'
      + (seekFailure ? ' 至少一侧没有接受定位请求。' : '')
      + (pair.some(side => side.previewPlayer.seeking) ? ' 正在定位。' :
        pair.some(side => !side.previewPlayer.paused) ? ' 独立播放中。' : ' 已暂停或独立定位。')
      + '共同定位仅对齐经过时间，不证明画面或帧同步。';
  };
  const clear = () => {
    const previous = pair;
    pair = [];
    for (const side of previous) side.disposePreview();
    requestedMs = null;
    seekFailure = false;
    output.replaceChildren();
    shared.value = '0';
    shared.max = '0';
    update();
  };
  left.onchange = right.onchange = () => {
    clear();
    status.textContent = '版本选择已更改。请打开并重新读取这一组固定视频。';
  };
  shared.oninput = () => {
    const times = durations();
    const ms = Number(shared.value);
    if (!times || shared.disabled || !Number.isSafeInteger(ms) || ms < 0 || ms > Math.min(...times)) {
      update();
      return;
    }
    requestedMs = ms;
    seekFailure = false;
    for (const [index, side] of pair.entries()) {
      const player = side.previewPlayer;
      try {
        player.pause();
        const t = localTime(ms / 1000, { offset: 0, duration: times[index]! / 1000 });
        if (Math.abs(player.currentTime - t) > .0005) {
          side.refreshFrameEvidence();
          player.currentTime = t;
        }
      } catch { seekFailure = true; }
    }
    update();
  };
  const open = el('button', { type: 'button', class: 'ghost-btn', onclick: () => {
    clear();
    const a = entries.find(entry => entry.row.result_id === left.value), b = entries.find(entry => entry.row.result_id === right.value);
    if (!a || !b || a.row.result_id === b.row.result_id) {
      status.textContent = '请选择同一任务中的两个不同固定视频版本。';
      return;
    }
    const selected = [a, b];
    pair = selected.map(({ row, label }) => fixedVideoPlayer(row, action, true, label));
    for (const [index, side] of pair.entries()) {
      const { row, label } = selected[index]!;
      side.previewPlayer.setAttribute('aria-label', label + ' 固定视频');
      side.onPreviewReadiness(() => { if (pair.includes(side)) update(); });
      for (const event of ['timeupdate', 'seeking', 'seeked', 'play', 'pause', 'error', 'emptied', 'progress', 'canplay', 'loadeddata', 'durationchange'])
        side.previewPlayer.addEventListener(event, () => { if (pair.includes(side)) update(); });
      const ref = row.raw.returnedVideo!;
      output.append(el('section', { class: 'handoff-video-compare-pane' },
        el('header', { class: 'handoff-video-compare-head' }, el('h4', {}, label),
          el('small', {}, (row.raw.filename || row.result_id) + ' · ' + ref.width + ' × ' + ref.height + ' · ' + videoTime(ref.duration_ms)),
          el('details', { class: 'handoff-video-checksum' }, el('summary', {}, ref.sha256.slice(0,19) + '…'), el('code', {}, ref.sha256))), side.panel));
    }
    status.textContent = '已选中两个固定成果；请分别读取。只读对照，不改变审批、授权或交付状态。';
    update();
  } }, '打开两版审片');
  const body = el('div', { class: 'handoff-comparison-body handoff-media-first' },
    el('div', { class: 'handoff-compare-controls' }, field('左侧版本', left), field('右侧版本', right), open, field('预览缩放', zoom)),
    status, readouts, actual, output);
  const focus = el('button', { type: 'button', class: 'ghost-btn handoff-compare-focus',
    onclick: () => openReviewStage('固定视频并排审片', body, focus) }, '进入双版专注审片');
  update();
  return el('details', { class: 'handoff-card handoff-video-comparison-card' },
    el('summary', {}, '对比两个固定视频版本'), focus, body);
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

function bindFreshRequirement(projectId: string): void {
  if (freshRequirement && freshRequirement.project === null)
    freshRequirement = { ...freshRequirement, project: projectId };
}
function freshRequirementText(projectId: string): string {
  return freshRequirement?.project === projectId ? freshRequirement.text : '';
}

function freshDemandForm(): HTMLFormElement {
  const requirement = textBox('例如：制作一张新品发布图，交回可编辑原件。');
  requirement.required = true;
  const error = el('p', { role: 'alert' });
  const form = el('form', { onsubmit: (event: SubmitEvent) => {
    event.preventDefault();
    const text = requirement.value.trim();
    if (!text) { error.textContent = '请填写要完成的事。'; requirement.focus(); return; }
    freshRequirement = { text, project: null };
    window.location.hash = '#/handoffs?create=1&fresh=1';
  } }, field('任务需求', requirement),
  el('div', { class: 'v2-fresh-actions' },
    el('a', { href: '#/handoffs?workCreate=1', class: 'ghost-btn' }, '新建维护任务'),
    el('button', { type: 'submit', class: 'primary-btn' }, '整理任务')),
  error);
  return form;
}

function freshStart(): HTMLElement {
  const form = freshDemandForm();
  const isV3 = typeof document !== 'undefined'
    && document.documentElement?.getAttribute?.('data-palette') === 'aiwork-v3';
  if (!isV3) return el('section', { class: 'v2-fresh-start' },
    el('small', {}, '本地工作空间'),
    el('h3', {}, '从一条需求开始'),
    el('p', {}, '整理清楚想完成的工作，再交给合适的专业软件或协作者。'), form);
  // 首启不制造示例作品，也不放大标题：给出真实入口，让用户先看真实内容。
  const entry = (href: string, title: string, note: string, icon: string) => el('a', { class: 'v3-home-entry', href },
    el('span', { class: 'v3-home-entry-icon', 'aria-hidden': 'true' }, icon),
    el('span', { class: 'v3-home-entry-title' }, title),
    el('small', {}, note),
    el('span', { class: 'v3-home-entry-arrow', 'aria-hidden': 'true' }, '↗'));
  return el('section', { class: 'v2-fresh-start v3-home-start' },
    el('header', { class: 'v3-home-head' },
      el('div', {}, el('small', { class: 'v3-home-kicker' }, 'AIWORK · 本机工作台'),
        el('h3', { tabindex: '-1', 'data-route-focus': 'true' }, '从这里开始'),
        el('p', {}, '先浏览灵感、资料与专业工具，再决定需要交付什么。需求成形以后再整理任务。')),
      el('div', { class: 'v3-home-tool-shortcut' },
        el('a', { href: '#/tools', class: 'ghost-btn' }, '浏览专业软件与连接'),
        el('a', { href: '#/current-work', class: 'ghost-btn' }, '进入 Agent 治理'),
        el('small', {}, '浏览登记与授权依据，不启动软件。'))),
    el('section', { class: 'v3-home-entries' },
      el('div', { class: 'v3-home-directory-group' },
        el('h4', {}, '探索与创意资源'),
        entry('#/intake', '灵感', '登记想法与线索', '✦'),
        entry('#/knowledge', '资料与规范', '检索本机资料、方法与专家规则', '≡'),
        entry('#/brand-systems', '品牌与系统', '已登记的品牌系统与设计规范', '◇')),
      el('div', { class: 'v3-home-directory-group' },
        el('h4', {}, '项目与交付'),
        entry('#/knowledge?scope=prompt', '提示词资产', '浏览可复用提示词与固定修订', '⌘'),
        entry('#/projects', '项目', '本机项目与素材', '▤'),
        entry('#/result-canvas', '成果画布', '按项目索引外部产物与固定版本', '▦'))),
    el('details', { class: 'v3-home-demand' },
      el('summary', {}, '已有明确需求？整理任务'),
      form));

}

export function handoffQueue(legacyProjectsKnownEmpty = false, setFirstUse?: (value: boolean) => void,
    homeSections: HTMLElement[] = []): HTMLElement {
  freshRequirement = null;
  const queue = el('div', { 'aria-live': 'polite' });
  const records = el('div', { 'aria-live': 'polite' });
  const projectFilter = el('select', { 'aria-label': '按项目筛选任务' }, option('', '全部项目'));
  const statusFilter = el('select', { 'aria-label': '按状态筛选任务' },
    option('', '全部状态'), option('DRAFT', '草稿'), option('READY', '待开始'),
    option('ACTIVE', '进行中'), option('closed', '已结束'));
  const focus = el('div', { 'aria-live': 'polite' });
  const load = el('button', { type: 'button', class: 'ghost-btn', onclick: refreshQueue }, '刷新跨项目待办');
  const queueContents = [
    el('div', { class: 'v2-queue-filters' }, field('项目', projectFilter), field('状态', statusFilter), load),
    el('section', { class: 'panel' }, el('h3', {}, '设计交接待办'), queue),
    el('section', { class: 'panel' }, el('h3', {}, '工作与维护记录'), records),
  ];
  const regular = el('div', { class: 'v2-queue v3-home-flow' }, focus, ...homeSections,
    ...(typeof document !== 'undefined' && document.documentElement?.getAttribute?.('data-palette') === 'aiwork-v3'
      ? [el('details', { class: 'v3-home-demand v3-new-demand' }, el('summary', {}, '从一条新需求开始'), freshDemandForm())] : []),
    ...(homeSections.length > 1 ? [] : [el('nav', { class: 'v3-home-shortcuts', 'aria-label': '工作台常用入口' },
      el('a', { class: 'ghost-btn', href: '#/knowledge' }, '浏览灵感与提示词'),
      el('a', { class: 'ghost-btn', href: '#/result-canvas' }, '查找项目成果'))]),
    el('details', { class: 'v3-home-task-list' },
      el('summary', {}, '展开交接待办与维护记录'), ...queueContents));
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
    const compact = (value: string, length: number): string => {
      const points = Array.from(value);
      return points.length > length ? points.slice(0, length).join('') + '…' : value;
    };
    focus.replaceChildren(...(latest && project ? [el('section', { class: 'v3-home-resume', 'aria-label': '最近任务' },
      el('div', { class: 'v3-home-resume-summary' },
        el('div', { class: 'v3-home-resume-meta' }, el('h3', {}, '继续上次任务'),
          el('span', { class: 'tag neutral' }, lifecycleLabels[latest.lifecycle] ?? latest.lifecycle)),
        el('p', { class: 'v3-home-resume-title' }, compact(latest.title, 80)),
        el('small', {}, compact(project.display_name, 48))),
      el('div', { class: 'v3-home-resume-actions' },
        el('a', { class: 'primary-btn', href: latest.kind === 'design' ? pageLink(project.project_id, latest.task_id) :
          recordLink(project.project_id, latest.task_id) }, '继续任务'),
        ...(project.source === 'design' ? [el('a', { class: 'ghost-btn', href: '#/result-canvas?' + new URLSearchParams({ project: project.project_id }) }, '浏览本项目成果')] : [])),
      el('details', { class: 'v3-home-resume-details' }, el('summary', {}, '展开完整任务名'),
        el('p', {}, latest.title), el('small', {}, '项目：' + project.display_name)))] : []));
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
  const kindFilter = el('select', { 'aria-label': '任务类型筛选', disabled: true }, option('', '全部类型'));
  const lifecycleFilter = el('select', { 'aria-label': '账本状态筛选', 'data-observation-lifecycle': '', disabled: true }, option('', '全部状态'));
  const since = el('input', { type: 'date', 'aria-label': '本地时间起始日期', 'data-observation-since': '', disabled: true });
  const until = el('input', { type: 'date', 'aria-label': '本地时间结束日期', 'data-observation-until': '', disabled: true });
  const attemptReadStatus = el('small', { class: 'observation-read-status', role: 'status' }, '');
  let listRead: AbortController | undefined;
  const content = el('div', { class: 'observation-queue' });
  const inspectorTitle = el('h4', { tabindex: '-1' }, '任务核对');
  const inspectorStatus = el('div', { role: 'status' });
  const inspectorBody = el('div', {});
  const close = el('button', { type: 'button', class: 'ghost-btn', onclick: () => clearSelection(true) }, '清除选择');
  const inspector = el('aside', { class: 'observation-inspector', 'aria-label': '任务核对', hidden: true },
    el('header', { class: 'observation-inspector-head' }, inspectorTitle, close), inspectorStatus, inspectorBody);
  const reload = el('button', { type: 'button', class: 'ghost-btn', onclick: refresh }, '重新读取统一任务账本');
  const tally = el('small', { class: 'observation-count', role: 'status' }, '任务数量未核对');
  const scopeFacts = el('dl', { class: 'observation-scope-facts', 'aria-label': '本次筛选账本摘要', hidden: true });
  const displayKind = (kind: string) => kind === 'design' ? '设计' : taskKinds[kind] ?? kind;
  // A ledger timestamp is not an external runtime observation. No fake relative time.
  const updatedAt = (row: ObservationRow): HTMLElement => {
    const value = typeof row.updated_at === 'string' ? Date.parse(row.updated_at) : NaN;
    return Number.isFinite(value)
      ? el('time', { datetime: row.updated_at }, new Date(value).toLocaleString('zh-CN'))
      : el('span', {}, '时间未核对');
  };
  const inspectionBlank = el('aside', { class: 'studio-inspection-empty observation-empty-inspector', 'aria-label': '任务核对入口' },
    el('span', { class: 'studio-detail-kicker' }, 'TASK RECORD / 核对工作区'),
    el('h4', {}, '选择一条任务'),
    el('p', {}, '左侧保留全部匹配任务；右侧独立查看该任务的固定记录。'),
    el('ol', { class: 'studio-inspection-guide' }, el('li', {}, '任务与当前尝试'), el('li', {}, '固定回件、授权与核验'), el('li', {}, '已登记的历史与事实')),
    el('p', { class: 'view-hint' }, '未观察外部运行时不会推定已执行或产生费用。'));
  const workspace = el('div', { class: 'observation-workspace', 'data-inspecting': 'false' }, content, inspector, inspectionBlank);
  const panel = el('section', { class: 'panel observation-panel', 'aria-label': '统一任务观察' },
    el('div', { class: 'observation-overview' },
      el('div', {}, el('h3', {}, ongoingOnly ? '统一任务 · 未结束' : '统一任务 · 全部记录'),
        el('p', {}, '选中任务核对执行、授权与返回版本。本页只读。')), scopeFacts),
    el('div', { class: 'observation-toolbar' }, field('观察项目', projects), field('任务类型', kindFilter), field('账本状态', lifecycleFilter), field('更新起（本地日）', since), field('更新止（本地日）', until), reload),
    el('div', { class: 'observation-meta-row' }, attemptReadStatus, tally),
    workspace,
    el('details', { class: 'v3-governance-summary' }, el('summary', {}, '费用与策略候选'),
      el('p', {}, '当前任务账本不提供实际费用或策略候选读回；未读回不等于零费用或没有候选，也不会改变权限。')));
  const id = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
  const decisionLabels: Readonly<Record<string, string>> = {
    PASS: '通过', FAIL: '未通过', BLOCKED: '阻塞', NOT_RUN: '未运行', PENDING: '待处理', RUNNING: '处理中',
  };
  const permission: Readonly<Record<string, string>> = { PENDING: '等待执行授权', ACTIVE: '当前授权有效',
    UNAVAILABLE: '当前授权不可用（可能已撤销、过期或不覆盖此包）', NOT_APPLICABLE: '当前任务包状态不适用' };
  let request = 0;
  let selection = 0;
  let active: HTMLButtonElement | undefined;
  projects.onchange = () => { void refresh(); };
  function clearSelection(restore = false) {
    selection++;
    const trigger = active;
    active?.setAttribute('aria-pressed', 'false');
    active = undefined;
    inspectorTitle.textContent = '任务核对';
    inspectorStatus.textContent = '选择一条任务，核对当前尝试和已收回的固定版本。';
    inspectorBody.replaceChildren();
    close.hidden = true;
    inspector.hidden = true;
    inspector.scrollTop = 0;
    inspectionBlank.hidden = false;
    workspace.setAttribute('data-inspecting', 'false');
    if (restore) trigger?.focus();
  }
  const fact = (label: string, value: string | HTMLElement, wide = false) =>
    el('div', wide ? { class: 'observation-fact-wide' } : {}, el('dt', {}, label), el('dd', {}, value));
  const externalSummary = (value: unknown, task: ObservationRow): string => {
    const unavailable = '外部运行证据未读回；不能据此确认运行、费用或授权。';
    if (value === undefined || value === null) return unavailable;
    if (typeof value !== 'object' || Array.isArray(value)) return '外部观察未核对：读回格式无效。';
    const data = value as Record<string, unknown>;
    if (data.schema !== 'aiwork.external-agent-observation/v1' || data.project_id !== task.project_id
        || data.task_id !== task.task_id || data.attempt_id !== task.current_attempt_id)
      return '外部观察未核对：任务或固定尝试身份不符。';
    if (data.state === 'NOT_READ' && data.origin === null && Array.isArray(data.spans) && !data.spans.length)
      return unavailable;
    if ((data.state !== 'OBSERVED' && data.state !== 'PARTIAL') || !task.current_attempt_id
        || typeof data.origin !== 'string' || !['live', 'test', 'demo'].includes(data.origin)
        || !Array.isArray(data.spans) || data.spans.length > 500)
      return '外部观察未核对：读回格式无效。';
    const seen = new Set<string>();
    const operations = new Set(['invoke_agent', 'invoke_workflow', 'execute_tool', 'retrieval',
      'chat', 'generate_content', 'text_completion', 'embeddings', 'UNKNOWN']);
    const inference = new Set(['chat', 'generate_content', 'text_completion', 'embeddings']);
    const counts = (v: unknown): v is number =>
      typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 1e15;
    let calls = 0, input = 0, output = 0, inRead = true, outRead = true;
    for (const row of data.spans) {
      if (!row || typeof row !== 'object' || Array.isArray(row)
          || typeof row.span_ref !== 'string' || row.span_ref.length !== 64 || !/^[0-9a-f]{64}$/.test(row.span_ref)
          || seen.has(row.span_ref) || !operations.has(row.operation)
          || !(row.input_tokens === null || counts(row.input_tokens))
          || !(row.output_tokens === null || counts(row.output_tokens)))
        return '外部观察未核对：事件身份重复或计量格式无效。';
      seen.add(row.span_ref);
      if (inference.has(row.operation)) {
        calls++;
        if (row.input_tokens === null) inRead = false; else input += row.input_tokens;
        if (row.output_tokens === null) outRead = false; else output += row.output_tokens;
      } else if (row.input_tokens !== null || row.output_tokens !== null) {
        return '外部观察未核对：汇总事件不能重复计量。';
      }
    }
    const source = data.origin === 'live' ? '外部读回' : data.origin === 'test' ? '测试读回' : '演示读回';
    const suffix = '；实际费用未读回，不代表已验收。';
    if (data.state === 'PARTIAL') return source + ' · 已读回 ' + seen.size + ' 条（部分事件，token 总量未读回）' + suffix;
    if (!calls) return source + ' · 已读回 ' + seen.size + ' 条；此范围未记录推理调用' + suffix;
    const inText = inRead && Number.isSafeInteger(input) ? String(input) : '未读回';
    const outText = outRead && Number.isSafeInteger(output) ? String(output) : '未读回';
    return source + ' · 已读回 ' + seen.size + ' 条；推理输入 ' + inText + ' / 输出 ' + outText + ' tokens' + suffix;
  };
  const reviewStatus = (review: Review | undefined, fixed: Delivery | undefined, missing: string): string => {
    if (!review) return missing;
    if (!fixed || review.result_id !== fixed.result_id || typeof fixed.content_sha256 !== 'string'
        || !fixed.content_sha256 || review.subject_fingerprint !== fixed.content_sha256)
      return '核验记录与当前固定成果不符；未确认判定。';
    if (review.checks?.revision_requested) return '已退回修改 · 账本记录';
    const recorded = (decisionLabels[review.outcome] ?? '未识别判定') + ` · ${review.outcome}`;
    if (review.outcome === 'PASS') {
      if (review.current_validity !== 'CURRENT')
        return '记录通过 · PASS · ' + (review.current_validity || '有效性未读回') + '；未确认当前通过。';
      if (!Array.isArray(review.evidence_refs) || !review.evidence_refs.length)
        return '记录通过 · PASS，但证据引用未读回；未确认当前通过。';
      if (review.axis === 'professional' && (review.identity_state !== 'ATTESTED_AT_LOCAL_GATE' || !review.approval_ref))
        return '记录通过 · PASS，但本地人工签收未核对；未确认当前通过。';
    }
    return recorded + '（账本记录；当前完成支持未核对）';
  };
  async function inspect(row: ObservationRow, project: Project, trigger: HTMLButtonElement) {
    const sameSelection = active === trigger;
    const previousScroll = inspector.scrollTop;
    clearSelection();
    const selected = ++selection;
    active = trigger;
    trigger.setAttribute('aria-pressed', 'true');
    inspector.hidden = false;
    inspector.scrollTop = 0;
    inspectionBlank.hidden = true;
    workspace.setAttribute('data-inspecting', 'true');
    inspectorTitle.textContent = row.title;
    if (!sameSelection) inspectorTitle.focus({ preventScroll: true });
    inspectorStatus.textContent = '正在核对所选任务…';
    close.hidden = false;
    try {
      const current = await api<Task>(`/v1/tasks/${encodeURIComponent(row.task_id)}`);
      if (selected !== selection) return;
      if (current.task_id !== row.task_id || current.project_id !== row.project_id || current.kind !== row.kind
          || current.lifecycle !== row.lifecycle || current.current_attempt_id !== row.current_attempt_id) {
        inspectorStatus.textContent = '任务或当前尝试已变化，请重新读取统一任务账本。';
        return;
      }
      if (!Array.isArray(current.attempts) || !Array.isArray(current.results))
        throw new Error('服务未返回完整的尝试或结果记录。');
      const matching = current.attempts.filter(attempt => attempt.attempt_id === row.current_attempt_id);
      const exact = matching.at(0);
      if (row.current_attempt_id && (matching.length !== 1 || typeof exact?.execution_state !== 'string'))
        throw new Error('缺少同一尝试的有效状态。');
      const exactResults = exact ? current.results.filter(result => result.attempt_id === exact.attempt_id) : [];
      const fixed = exactResults.at(-1);
      if (fixed && (!id(fixed.result_id) || !Array.isArray(fixed.verifications)))
        throw new Error('固定结果编号或核验记录不完整。');
      const technical = fixed?.verifications.filter(review => review.axis === 'technical').at(-1);
      const professional = fixed?.verifications.filter(review => review.axis === 'professional').at(-1);
      const auth = el('span', {}, exact?.pack_plan_id && isWorkRecord(row)
        ? '正在读回维护授权…' : row.kind === 'design'
          ? '设计交接属于人工记录；此处未读回外部执行授权证据。'
          : '此处没有可核对的维护授权读回；不能推定获准执行。');
      const taskUrl = row.kind === 'design' ? pageLink(row.project_id, row.task_id)
        : isWorkRecord(row) ? recordLink(row.project_id, row.task_id) : undefined;
      inspectorStatus.textContent = `${project.display_name} · ${displayKind(row.kind)}`;
      const eventList: HTMLElement[] = [];
      let unreadHistory = 0;
      const history = current.acceptance?.design_project_state?.history;
      if (Array.isArray(history)) for (const event of history) {
        if (!event || typeof event.from_stage !== 'string' || typeof event.to_stage !== 'string' || typeof event.reason !== 'string'
            || typeof event.at !== 'string' || !Number.isFinite(Date.parse(event.at))) { unreadHistory++; continue; }
        eventList.push(el('li', {}, el('time', { datetime: event.at }, new Date(event.at).toLocaleString('zh-CN')),
          el('strong', {}, `${stageLabels[event.from_stage] ?? event.from_stage} → ${stageLabels[event.to_stage] ?? event.to_stage}`), el('small', {}, event.reason)));
      }
      const attempts = current.attempts.filter(a => a && id(a.attempt_id) && typeof a.execution_state === 'string');
      const unreadAttempts = current.attempts.length - attempts.length;
      const registered = el('ul', { class: 'studio-record-events' }, ...attempts.map(a => {
        const results = current.results.filter(r => r && r.attempt_id === a.attempt_id && id(r.result_id));
        return el('li', {}, el('strong', {}, observedAttemptStates[a.execution_state] ?? a.execution_state),
          el('small', {}, a.attempt_id + (a.attempt_id === row.current_attempt_id ? ' · 当前尝试' : ' · 历史尝试') + (a.data_origin === 'test' ? ' · 测试记录' : a.data_origin === 'demo' ? ' · 演示记录' : '')),
          ...results.map(r => el('div', { class: 'studio-record-receipt' }, el('b', {}, '固定回件'), el('small', {}, r.result_id),
            el('small', {}, '摘要 ' + (r.content_sha256 || '未核对')),
            ...((Array.isArray(r.verifications) ? r.verifications : []).map(v => el('span', {class:'studio-record-verification'},
              !v || typeof v.axis !== 'string' || !['technical','professional'].includes(v.axis)
                ? '此条历史核验格式未核对。' : `${v.axis === 'technical' ? '技术核验' : '专业验收'} · ${reviewStatus(v, r, '未核对')}`))),
            ...(!Array.isArray(r.verifications) ? [el('small', {}, '历史核验未读回。')] : []))));
      }));
      inspectorBody.replaceChildren(el('div', { class:'studio-detail-status' }, el('span', {class:'studio-detail-kicker'}, 'TASK RECORD / 账本事实'), el('strong', {}, lifecycleLabels[row.lifecycle] ?? row.lifecycle),
        el('small', {}, exact ? (observedAttemptStates[exact.execution_state] ?? exact.execution_state) : '未登记当前尝试')),
        el('div', { class: 'actions observation-inspector-actions' },
          ...(taskUrl ? [el('a', { href: taskUrl, class: 'primary-btn' }, '打开此任务')] : []),
          ...(fixed && row.kind === 'design'
            ? [el('a', { href: resultLink(row.project_id, row.task_id, fixed.result_id), class: 'ghost-btn' }, '打开当前固定结果')] : [])),
        el('dl', { class: 'observation-facts' },
        fact('任务编号', row.task_id, true),
        fact('账本更新时间', updatedAt(row)),
        fact('任务账本', lifecycleLabels[row.lifecycle] ?? row.lifecycle),
        fact('当前尝试', exact ? `${observedAttemptStates[exact.execution_state] ?? '未识别的尝试状态'} · ${exact.execution_state}` : '账本未记录当前尝试'),
        fact('执行授权', auth),
        fact('固定回件', fixed ? '已读回固定结果，不代表通过验收' : '当前尝试未登记回件；不影响追踪任务'),
        fact('外部运行观察', externalSummary(current.external_observation, row), true),
        fact('技术核验', reviewStatus(technical, fixed, fixed ? '此版本尚无技术判定' : '无当前回件可核对')),
        fact('专业验收', reviewStatus(professional, fixed, fixed ? '此版本尚无专业裁决' : '无当前回件可核对'))),
        el('section', { class: 'studio-history-section' }, el('h4', {}, '登记记录与来源'),
          el('p', { class: 'view-hint' }, '仅展示服务真实记录：尝试顺序来自账本，未提供时间的记录不构造时间。'),
          ...(attempts.length ? [registered] : [el('p', {}, unreadAttempts ? '尝试格式未核对，不能判断有无记录。' : '未登记尝试与回件。')]),
          ...(unreadAttempts ? [el('p', { class:'view-hint' }, `${unreadAttempts} 条尝试无法核对，未显示为已执行。`)] : []),
          ...(eventList.length ? [el('h5', {}, '设计阶段历史'), el('ol', { class:'studio-record-events' }, ...eventList)] : []),
          ...(unreadHistory ? [el('p', { class:'view-hint' }, `${unreadHistory} 条阶段记录格式或时间未核对；不补写日期。`)] : [])),
        );
      if (sameSelection) inspector.scrollTop = previousScroll;
      if (exact?.pack_plan_id && isWorkRecord(row)) {
        try {
          const pack = await api<WorkPackReadback>(`/v1/attempts/${encodeURIComponent(exact.attempt_id)}?view=manual-pack`);
          if (pack.pack_id !== exact.pack_plan_id) throw new Error('任务包编号不匹配。');
          if (selected === selection) auth.textContent = (pack.authorization_state && permission[pack.authorization_state]
            || '当前授权状态未读回') + ` · 任务包 ${pack.status}`;
        } catch (error) {
          if (selected === selection) auth.textContent = '授权未读回；不能据此确认可执行。' + errMsg(error);
        }
      }
    } catch (error) {
      if (selected === selection) inspectorStatus.textContent = '任务未读回。' + errMsg(error);
    }
  }
  async function refresh() {
    const generation = ++request;
    listRead?.abort(); attemptReadStatus.textContent = '';
    lifecycleFilter.disabled = since.disabled = until.disabled = true;
    const selected = projects.value;
    clearSelection();
    tally.textContent = '';
    kindFilter.disabled = true;
    kindFilter.onchange = null;
    reload.disabled = true;
    tally.textContent = '正在读取账本数量…';
    scopeFacts.hidden = true;
    scopeFacts.replaceChildren();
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
      if (byId.size !== registry.unified.length || (selected && !byId.has(selected)))
        throw new Error('项目重复或已选项目未读回。');
      if (new Set(ledger.tasks.map(row => row?.task_id)).size !== ledger.tasks.length
          || ledger.tasks.some(row => !id(row?.task_id) || !id(row.project_id)
          || typeof row.title !== 'string' || typeof row.kind !== 'string' || typeof row.lifecycle !== 'string'
          || (row.current_attempt_id !== null && !id(row.current_attempt_id))
          || !byId.has(row.project_id) || Boolean(selected && row.project_id !== selected)))
        throw new Error('任务与项目读回不匹配，请重新读取。');
      projects.replaceChildren(option('', '全部项目'), ...registry.unified.map(row => option(row.project_id, row.display_name)));
      projects.value = selected;
      projects.disabled = false;
      const displayed = ledger.tasks.filter(row => !ongoingOnly || !taskIsClosed(row)).slice().reverse();
      const selectedKind = kindFilter.value;
      const kinds = Array.from(new Set(displayed.map(row => row.kind)));
      kindFilter.replaceChildren(option('', '全部类型'), ...kinds.map(kind => option(kind, displayKind(kind))));
      kindFilter.value = kinds.includes(selectedKind) ? selectedKind : '';
      kindFilter.disabled = !kinds.length;
      const previousLifecycle = lifecycleFilter.value;
      const lifecycles = [...new Set(displayed.map(row => row.lifecycle))];
      lifecycleFilter.replaceChildren(option('', '全部状态'), ...lifecycles.map(value => option(value, lifecycleLabels[value] ?? value)));
      lifecycleFilter.value = lifecycles.includes(previousLifecycle) ? previousLifecycle : '';
      lifecycleFilter.disabled = !lifecycles.length; since.disabled = until.disabled = false;
      function renderRows(): void {
        clearSelection(); listRead?.abort();
        const start = since.value ? Date.parse(since.value + 'T00:00:00') : null;
        const stopDate = until.value ? new Date(until.value + 'T00:00:00') : null;
        if (stopDate) stopDate.setDate(stopDate.getDate() + 1); // local calendar day, including DST
        const stop = stopDate?.getTime() ?? null;
        if (start !== null && stop !== null && start >= stop) {
          content.replaceChildren(el('p', {class:'error'}, '起始日期不能晚于结束日期。'));
          tally.textContent = '日期范围无效'; scopeFacts.hidden = true; attemptReadStatus.textContent = ''; return;
        }
        const visible = displayed.filter(row => (!kindFilter.value || row.kind === kindFilter.value)
          && (!lifecycleFilter.value || row.lifecycle === lifecycleFilter.value)
          && (start === null || (Number.isFinite(Date.parse(row.updated_at)) && Date.parse(row.updated_at) >= start))
          && (stop === null || (Number.isFinite(Date.parse(row.updated_at)) && Date.parse(row.updated_at) < stop)));
      tally.textContent = `此范围 · 显示 ${visible.length}/${displayed.length} 条账本记录`;
      const withAttempt = visible.filter(row => row.current_attempt_id !== null).length;
      scopeFacts.replaceChildren(...[['匹配任务',visible.length],['有当前尝试',withAttempt],['尚无当前尝试',visible.length-withAttempt]].map(([label,count]) =>
        el('div', {}, el('dt', {}, String(label)), el('dd', {}, String(count)))));
      scopeFacts.hidden = false;
      content.replaceChildren(visible.length ? el('div', { class: 'observation-ledger-list' },
        el('div', { class: 'observation-ledger-columns', 'aria-hidden': 'true' },
          el('span', {}, '任务 / 项目'), el('span', {}, '账本状态'), el('span', {}, '账本更新时间'), el('span', {}, '当前尝试')),
        el('ul', { class: 'list', 'aria-label': '任务账本记录' }, ...visible.map(row => {
        const project = byId.get(row.project_id)!;
        const trigger = el('button', { type: 'button', class: 'ghost-btn observation-task', 'aria-pressed': 'false',
          'data-task-id': row.task_id, onclick: () => void inspect(row, project, trigger) },
          el('div', { class: 'observation-task-identity' }, el('strong', {}, row.title),
            el('small', {}, `${project.display_name} · ${displayKind(row.kind)} · ${row.task_id.slice(0,8)}…`)),
          el('span', { class: 'observation-ledger-state', dataset: { lifecycle: row.lifecycle } }, '账本 · ' + (lifecycleLabels[row.lifecycle] ?? row.lifecycle)),
          el('small', { class: 'observation-ledger-time' }, updatedAt(row)),
          el('small', { class: 'observation-ledger-attempt' }, row.current_attempt_id ? '尝试待核对' : '尚无当前尝试'));
        return el('li', {}, trigger);
      }))) : el('div', { class: 'observation-empty' },
        el('strong', {}, displayed.length ? '没有符合所选类型的任务' : ongoingOnly ? '当前没有未结束任务' : '当前没有任务记录'),
        el('p', {}, displayed.length ? '已读回：当前类型没有匹配记录。' : ongoingOnly ? '已读回：此范围没有未结束任务。' : '已读回：此范围没有任务记录。'),
        el('div', { class: 'actions' },
          el('a', { class: 'ghost-btn', href: '#/handoffs' }, '打开任务交接'),
          el('a', { class: 'ghost-btn', href: '#/projects' }, '查看项目'))));
        const candidates = visible.filter(row => row.current_attempt_id !== null).slice(0,12);
        const pendingTotal = visible.filter(row => row.current_attempt_id !== null).length;
        attemptReadStatus.textContent = candidates.length ? '正在核对本次匹配列表中的尝试（最多12条）。账本状态不代表外部运行。' : '本范围无可核对尝试；实际外部运行及费用未读取。';
        if (!candidates.length) return;
        const controller = new AbortController(); listRead = controller;
        const {signal} = controller;
        let checked = 0, unread = 0, index = 0;
        // Cancel route-unmounted and filtered-out reads. Same-origin ledger read only; no execution.
        const watcher = new MutationObserver(() => { if (!panel.isConnected) controller.abort(); });
        watcher.observe(document.body, { childList: true, subtree: true });
        async function worker(): Promise<void> {
          while (!signal.aborted && panel.isConnected && index < candidates.length) {
            const row = candidates[index++]!;
            const cell = content.querySelector<HTMLElement>('[data-task-id="' + row.task_id + '"] .observation-ledger-attempt');
            try {
              const current = await api<Task>('/v1/tasks/' + encodeURIComponent(row.task_id), undefined, { signal });
              if (signal.aborted || listRead !== controller || !cell?.isConnected) return;
              if (current.task_id !== row.task_id || current.project_id !== row.project_id || current.kind !== row.kind ||
                  current.lifecycle !== row.lifecycle || current.current_attempt_id !== row.current_attempt_id ||
                  !Array.isArray(current.attempts) || !Array.isArray(current.results)) throw new Error('固定任务身份不符');
              const exact = current.attempts.filter(a => a.attempt_id === row.current_attempt_id);
              const state = exact[0]?.execution_state;
              if (exact.length !== 1 || !state || !observedAttemptStates[state]) throw new Error('尝试状态未知');
              const fixed = current.results.filter(r => r.attempt_id === row.current_attempt_id).at(-1);
              const returned = fixed?.verifications?.find(v => v.axis === 'professional' && v.checks?.revision_requested &&
                v.result_id === fixed.result_id && v.subject_fingerprint === fixed.content_sha256);
              cell.textContent = observedAttemptStates[state] + (returned ? ' · 已记录退回' : '');
              cell.dataset.attemptState = state; cell.title = state + ' · 账本记录，不代表外部实际执行'; checked++;
            } catch {
              if (signal.aborted || listRead !== controller || !cell?.isConnected) return;
              cell.textContent = '尝试状态未核对'; cell.dataset.attemptState = 'UNREAD'; unread++;
            }
          }
        }
        void Promise.all([worker(),worker(),worker()]).finally(() => {
          watcher.disconnect();
          if (!signal.aborted && listRead === controller && panel.isConnected && candidates.length)
            attemptReadStatus.textContent = '尝试已核对 ' + checked + ' 条，未核对 ' + (unread + pendingTotal - candidates.length) +
              ' 条。账本不代表外部实际执行，费用未读取。';
        });
       }
       lifecycleFilter.onchange = renderRows; since.onchange = until.onchange = renderRows;
       kindFilter.onchange = renderRows;
       renderRows();
    } catch (error) {
      if (generation === request) {
        tally.textContent = '任务数量未核对';
        content.replaceChildren(el('p', { class: 'error' }, '统一任务账本未读回。' + errMsg(error)));
      }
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
  if (attempt.base_fingerprint && (!lastReview?.checks?.revision_requested || !lastReview.detail?.trim())) {
    throw new Error('未能从任务历史核对本轮退回意见，未导出任务包。请刷新后重试。');
  }
  const body = { title: task.title, plan_document: pinned.document, acceptance: task.acceptance,
    requested_changes: lastReview?.detail, target_version: 'plan-r' + revision, pack_ref: pack,
    return_instructions: '请交回 PNG 或 JPEG 原件，并说明本次修改。' };
  downloadFile(new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' }),
    'AIWORKLAB-' + attempt.attempt_id + '.json');
}

function workTaskForm(projects: Project[], requested: string | null): HTMLElement {
  const available = projects.filter(project => project.source === 'work');
  const prereq = el('p', { role: 'status' }, available.length ? '' : '先登记一个已有的本机工作项目，再填写维护要求。设计项目不能代替工作项目。');
  const projectPick = el('select', { 'aria-label': '工作项目', required: true }, option('', '请选择本机工作项目'),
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
    field('维护验收要求', delivery), fold('补充复现与材料（可选）', field('复现与材料', materials)),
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
  } }, controls);
  form.hidden = !available.length;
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
      if (project.source !== 'work' || !/^[0-9a-f]{32}$/.test(project.project_id))
        throw new Error('未确认工作项目身份，请回到列表重新读回。');
      available.push(project);
      projectPick.append(option(project.project_id, project.display_name));
      projectPick.value = project.project_id;
      status.textContent = '工作项目已登记。';
      prereq.textContent = '';
      form.hidden = false;
      controls.disabled = false;
      newProject.open = false;
      projectPick.focus();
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
    el('h2', {}, '新建维护任务'), el('a', { href: '#/dashboard' }, '返回总览')), prereq, newProject, form, status);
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
  const file = el('input', { type: 'file', accept: '.xcf,.psd' });
  const confirm = el('input', { type: 'checkbox' });
  const link = el('input', { type: 'checkbox', disabled: true });
  let registration: NativeReference | undefined;
  let staging: string | undefined;
  let running: AbortController | undefined;
  file.addEventListener('change', () => {
    running?.abort();
    link.checked = false; link.disabled = true; registration = undefined;
  });
  const status = el('p', { role: 'status' }, '只保全原件字节，不打开 Photoshop 或 GIMP，不生成预览或验收结果。');
  const panel = fold(amendment ? '补交本轮可编辑原件' : '单独保全可编辑原件', field(amendment ? '本轮 PSD 或 XCF 补件（最多 64 MiB）' : '本轮 PSD 或 XCF 文件（最多 64 MiB）', file),
    field('确认只登记到这轮，不提交验收', confirm),
    ...(amendment ? [el('p', {}, '保留旧版及其核验记录。补交会生成同轮新版本，仍需单独核验。')]
      : [field('将已登记的原件附到本轮成果', link)]),
    action('登记本轮原件', async () => {
      const selected = file.files?.[0];
      const format = selected?.name.split('.').at(-1)?.toLowerCase();
      if (!selected || !/\.(xcf|psd)$/i.test(selected.name) || !isNativeFormat(format)
          || !selected.size || selected.size > NATIVE_LARGE_LIMIT)
        throw new Error('请选择 64 MiB 内的 PSD（不含 PSB）或 XCF 文件。');
      if (!confirm.checked) throw new Error('请先确认只登记到这轮。');
      if (selected.size > 8 * 1024 * 1024) {
        if (running) throw new Error('已有大原件操作在进行。');
        const current = new AbortController();
        running = current;
        status.textContent = '正在逐块计算文件摘要。';
        try {
          const asset = await stageLargeOriginal(prefix, selected, format, pack.binding_sha256, current.signal,
            path => { staging = path; }, message => { status.textContent = message; },
            amendment?.base.result_id);
          if (asset.attempt_id !== attempt.attempt_id || file.files?.[0] !== selected)
            throw new Error('回执与当前选择不匹配。');
          registration = {id: asset.id, sha256: asset.sha256};
          staging = undefined;
          link.disabled = false;
          status.textContent = amendment
            ? '大原件已按该版本登记。确认补交后才生成新版；旧版和验收记录不变。'
            : '大原件已核对摘要并登记。附到成果后，才能从固定版本取回；登记不是验收。';
        } catch (error) {
          status.textContent = '未确认登记。重新选择同一文件可按真实偏移续传；也可以取消暂存。';
          throw error;
        } finally { running = undefined; }
        return;
      }
      const bytes = new Uint8Array(await selected.arrayBuffer());
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const digest = Array.from(hash, b => b.toString(16).padStart(2, '0')).join('');
      let binary = '';
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      const current = encodeURIComponent(attempt.attempt_id);
      const endpoint = prefix + '/attachments/editable-original';
      const reply = await api<{ state: string; artifact: { id: string; attempt_id: string; sha256: string; byte_size: number; format: NativeFormat } }>(
        endpoint, { confirmed: true, file_format: format, binding_sha256: pack.binding_sha256,
          expected_sha256: 'sha256:' + digest, content_base64: btoa(binary),
          ...(amendment ? { amend_result_id: amendment.base.result_id } : {}) });
      const asset = reply.artifact;
      if (reply.state !== 'REGISTERED_ARTIFACT_ONLY' || asset.attempt_id !== attempt.attempt_id
          || asset.format !== format || asset.sha256 !== 'sha256:' + digest || asset.byte_size !== bytes.length)
        throw new Error('返回的登记回执与本轮原件不符。先核对，不要重新导入。');
      if (file.files?.[0] !== selected) throw new Error('本轮已经登记前一份文件，当前所选文件未登记。');
      registration = { id: asset.id, sha256: asset.sha256 };
      link.disabled = false;
      status.replaceChildren(el('span', {}, '本轮 ' + format.toUpperCase() + ' 字节已登记。是否附到成果由你选择，登记不是验收。'),
        action('按登记回执取回本轮原件', async () => {
          if (!endpoint.includes('/attempts/' + current + '/')) throw new Error('读取目标与当前轮不符。');
          const read = await api<{ state: string; asset: typeof asset; content_base64: string }>(
            endpoint + '?' + new URLSearchParams({ id: asset.id, sha256: asset.sha256 }).toString());
          if (read.state !== 'REGISTERED_ARTIFACT_ONLY' || read.asset.id !== asset.id
              || read.asset.format !== format || read.asset.sha256 !== asset.sha256 || read.asset.attempt_id !== asset.attempt_id)
            throw new Error('读回的原件不是本轮登记文件。');
          const contents = Uint8Array.from(atob(read.content_base64), b => b.charCodeAt(0));
          const verified = new Uint8Array(await crypto.subtle.digest('SHA-256', contents));
          if (contents.length !== bytes.length || !verified.every((b, i) => hash[i] === b))
            throw new Error('读回的原件内容与登记字节不符。');
          const url = URL.createObjectURL(new Blob([contents], { type: 'application/octet-stream' }));
          const anchor = el('a', { href: url, download: 'registered-' + asset.id + '.' + format });
          document.body.append(anchor); anchor.click(); anchor.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }));
    }), status);
  panel.append(action('取消大原件暂存', async () => {
    running?.abort();
    if (!staging) {
      status.textContent = '没有已知的暂存会话。';
      return;
    }
    await cancelLargeOriginal(staging);
    staging = undefined;
    status.textContent = '未登记的大原件暂存已取消。';
  }));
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
      if (!registration || !confirm.checked) throw new Error('请先确认并登记本轮原件。');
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
function printExportForm(prefix: string, attempt: Attempt, pack: Pack,
                         action: (label: string, run: () => Promise<void>) => HTMLElement, dieline = false) {
  const input = el('input', {type: 'file', accept: '.pdf,application/pdf'});
  const confirm = el('input', {type: 'checkbox'});
  const attach = el('input', {type: 'checkbox', disabled: true});
  const status = el('p', {role: 'status'}, dieline
    ? '保全独立刀线 PDF，不替代印刷 PDF 或预览；不打开文件、不验证可编辑性。'
    : '保全印刷交付 PDF，不替代 PNG/JPEG 预览、PSD/XCF 原件，也不做 PDF/X 验收。');
  let registered: NativeReference | undefined;
  let session: string | undefined;
  let active: AbortController | undefined;
  input.addEventListener('change', () => {
    active?.abort();
    registered = undefined; attach.disabled = true; attach.checked = false;
  });
  const panel = fold(dieline ? '独立刀线 PDF' : 'PDF 印刷交付档',
    field(dieline ? '刀线 PDF 原件（最多 64 MiB）' : 'PDF 交付原件（最多 64 MiB）', input),
    field(dieline ? '确认只登记本轮刀线 PDF' : '确认只登记本轮印刷交付档', confirm),
    field(dieline ? '把已登记的刀线附到本轮成果' : '把已登记的 PDF 附到本轮成果', attach),
    action(dieline ? '登记独立刀线 PDF' : '登记 PDF 印刷交付档', async () => {
      const file = input.files?.[0];
      if (!file || !/\.pdf$/i.test(file.name) || file.size < 64 || file.size > NATIVE_LARGE_LIMIT || !confirm.checked)
        throw new Error('请选择 64 MiB 内的 PDF 并确认只登记本轮。');
      if (active) throw new Error('已有 PDF 暂存进行中。');
      const controller = new AbortController();
      active = controller;
      try {
        const record = await stageLargeOriginal(prefix, file, 'pdf', pack.binding_sha256, controller.signal,
          value => { session = value; }, message => { status.textContent = message; }, undefined, dieline);
        if (record.attempt_id !== attempt.attempt_id || input.files?.[0] !== file)
          throw new Error('PDF 回执与当前轮次或文件不符。');
        registered = {id: record.id, sha256: record.sha256};
        attach.disabled = false;
        session = undefined;
        status.textContent = dieline
          ? '刀线 PDF 字节已核对并登记。勾选后才绑定此版；可编辑性未验证。'
          : 'PDF 字节已核对并登记。勾选后才能随本轮成果交付；未做 PDF/X 验收。';
      } finally { active = undefined; }
    }), action(dieline ? '取消刀线暂存' : '取消 PDF 暂存', async () => {
      active?.abort();
      if (session) { await cancelLargeOriginal(session); session = undefined; }
      status.textContent = '没有待保留的 PDF 暂存。';
    }), status);
  return { panel, selected: () => attach.checked ? registered : undefined };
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

// Layout only: controls keep their DOM state when hidden.
function handoffNavigator(panel: HTMLElement, left: HTMLElement, projectName: string,
    onLayout?: (apply: (open: boolean) => void) => void): HTMLButtonElement {
  left.id = 'handoff-project-navigation';
  const toggle = el('button', { type: 'button', class: 'ghost-btn handoff-nav-toggle', 'aria-controls': left.id });
  const apply = (open: boolean) => {
    if (!open && left.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    left.hidden = !open;
    panel.classList.toggle('handoff-nav-collapsed', !open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '收起项目导航' : '展开项目导航';
    toggle.setAttribute('aria-label', toggle.textContent + ' · ' + projectName);
  };
  toggle.onclick = () => apply(left.hidden);
  apply(true);
  onLayout?.(apply);
  return toggle;
}
function handoffStartLayout(panel: HTMLElement, left: HTMLElement, right: HTMLElement, message: string, freshText?: string): void {
  panel.classList.add('handoff-start');
  right.hidden = true;
  left.prepend(el('p', { class: 'handoff-start-intro' }, message));
  if (freshText) left.append(el('p', { class: 'handoff-start-intro' }, '本次需求（尚未保存）：', freshText));
}
export async function renderHandoffs(target: HTMLElement): Promise<void> {
  const params = new URLSearchParams(window.location.hash.split('?')[1]);
  const exactResult = params.get('result');
  const focusedResult = params.get('focus');
  const reviewing = params.get('review') === '1';
  if (params.has('review') || params.has('focus')) {
    const keys = ['project', 'task', 'review', 'focus'];
    if (!reviewing || keys.some(key => params.getAll(key).length !== 1)
        || [...params.keys()].some(key => !keys.includes(key))
        || ['project', 'task', 'focus'].some(key => !/^[0-9a-f]{32}$/.test(params.get(key) ?? ''))) {
      target.append(section('无法打开专注评审', el('p', {}, '未收到唯一且完整的项目、任务与成果编号。没有切换到其他版本。'),
        el('a', { href: '#/handoffs' }, '打开任务交接')));
      return;
    }
  }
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
    const matched = unified.filter(row => row.project_id === params.get('project'));
    const project = params.getAll('project').length === 1 && matched.length === 1 ? matched[0] : undefined;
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
  const explicit = projectId !== null || designProject !== null;
  const candidates = projectId !== null ? projects.filter(row => row.project_id === projectId)
    : designProject !== null ? projects.filter(row => row.root_path === designProject) : [];
  if (explicit && (params.getAll('project').length > 1 || params.getAll('designProject').length > 1
      || (projectId !== null && designProject !== null) || candidates.length > 1)) {
    target.append(section('项目身份未核对', el('p', {}, '链接身份或统一登记不唯一，未切换到其他项目。'),
      el('a', { href: '#/projects', class: 'ghost-btn' }, '返回项目列表')));
    return;
  }
  const project = explicit ? candidates[0]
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
  let setNavigatorOpen: ((open: boolean) => void) | undefined;
  const navigator = project && !reviewing && exactResult === null
    ? handoffNavigator(panel, left, project.display_name, apply => { setNavigatorOpen = apply; }) : null;
  const composeV3 = typeof document !== 'undefined'
    && document.documentElement?.getAttribute?.('data-palette') === 'aiwork-v3';
  const pageHeading = el('h2', { tabindex: '-1' }, reviewing ? '专注评审' : '任务交接');
  const mediaContext = el('small', { class: 'handoff-media-route-context', hidden: '' });
  const page = el('div', { class: reviewing ? 'handoff-page handoff-focused-page' : 'handoff-page' },
    el('header', { class: 'handoff-page-title' }, pageHeading, mediaContext,
      ...(navigator ? [navigator] : [])), notice, panel);
  target.append(page);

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
  if (reviewing && focusedResult) {
    left.hidden = true;
    panel.classList.add('handoff-exact');
    const taskId = params.get('task')!;
    const taskHash = project ? pageLink(project.project_id, taskId) : '#/handoffs';
    const returnHash = reviewReturn?.result === focusedResult && reviewReturn.taskHash.startsWith('#/handoffs?')
      && new URLSearchParams(reviewReturn.taskHash.split('?')[1]).get('project') === project?.project_id
      && new URLSearchParams(reviewReturn.taskHash.split('?')[1]).get('task') === taskId
      ? reviewReturn.taskHash : taskHash;
    const back = el('a', { class: 'ghost-btn', href: returnHash }, '返回任务交接');
    if (!project) {
      right.append(section('未找到固定成果', el('p', {}, '链接中的项目不存在或不可访问。未切换到其他项目。'), back));
      return;
    }
    try {
      const task = await api<Task>('/v1/tasks/' + encodeURIComponent(taskId));
      const version = Array.isArray(task.results) ? task.results.find(row => row.result_id === focusedResult) : undefined;
      if (task.task_id !== taskId || task.project_id !== project.project_id || task.kind !== 'design' || !version) {
        right.append(section('未找到固定成果', el('p', {}, '该成果不属于链接中的任务，未改用最新版本。'), back));
        return;
      }
      right.append(el('header', { class: 'handoff-review-page-header' },
        el('div', {}, el('small', { class: 'eyebrow' }, version.raw.returnedVideo ? '固定视频 / 审片' : '固定成果 / 评审'),
          el('h3', { tabindex: '-1', 'data-route-focus': 'true' }, task.title),
          el('p', {}, '主评审绑定指定成果；对照区可选同任务其他固定版本，历史版本不沿用其他版本的签收。')),
        el('div', { class: 'actions' },
          el('a', { class: 'ghost-btn', href: '#/result-canvas?' + new URLSearchParams({ project: project.project_id }) }, '返回项目成果画布'), back)));
      if (version.raw.returnedAsset && task.results.filter(row => row.raw.returnedAsset).length >= 2)
        right.append(resultComparison(project, task, focusedResult));
      if (version.raw.returnedVideo && new Set(task.results.filter(row => row.raw.returnedVideo).map(row => row.result_id)).size >= 2)
        right.append(fixedVideoComparison(task, action, focusedResult));
      renderResultHistory(project, task, null, () => {
        if (window.location.hash === reviewLink(project.project_id, taskId, focusedResult))
          window.dispatchEvent(new Event('hashchange'));
      }, focusedResult);
    } catch (error) {
      right.append(section('固定成果未读回', el('p', {}, '没有切换到其他版本。' + errMsg(error)), back));
    }
    return;
  }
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
    if (fresh && created.source === 'design' && /^[0-9a-f]{32}$/.test(created.project_id))
      bindFreshRequirement(created.project_id);
    refresh(created.project_id, '', creating);
  });
  const projectBox = el('select', { 'aria-label': '选择设计项目', onchange: () => {
    if (!projects.some(p => p.project_id === projectBox.value)) return;
    if (fresh && creating) bindFreshRequirement(projectBox.value);
    refresh(projectBox.value, '', creating);
  } },
    ...projects.map(p => option(p.project_id, p.display_name)));
  const createProjectFold = fold('新建设计项目', field('项目名称', name), createProject);
  left.append(section('设计项目', ...(projects.length ? [projectBox] : []), createProjectFold));
  if (!project) {
    if (composeV3) pageHeading.setAttribute('data-route-focus', 'true');
    if (projects.length) projectBox.selectedIndex = -1;
    handoffStartLayout(panel, left, right, designProject !== null ? '未找到本项目的统一交接记录。'
      : projects.length ? '请选择现有项目。' : '创建一个设计项目，开始第一次任务交接。',
      fresh && freshRequirement ? freshRequirement.text : undefined);
    // `?create=1` MEANS "open the create form". Arriving with the form folded
    // away makes the route say one thing and the page do another: the person
    // who followed a "新建" link lands on a collapsed summary and has to
    // guess that it opens anything. The form is therefore opened whenever the
    // route asked for it -- and the fold is addressed directly, not through
    // `left.querySelector('details')`, which picks the FIRST details in the
    // column and so silently opens some other card when one is added above.
    if (creating || !projects.length || fresh) createProjectFold.open = true;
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
  const list = el('nav', { 'aria-label': '项目任务', class: 'handoff-tasks' }, ...[...unfinished].reverse().concat([...completed].reverse()).map(task => {
    const title = el('span', { class: 'handoff-task-title', id: 'handoff-task-title-' + task.task_id }, task.title);
    // A saved idea or draft is not a running task. Use the exact lifecycle and distinguish same-title records.
    if (typeof task.task_id !== 'string' || !task.task_id) return el('div', { class: 'handoff-task-row' },
      el('span', {}, typeof task.title === 'string' ? task.title : '任务名称未读回'), el('small', { class: 'handoff-task-state' }, '任务编号未读回，无法打开任务'));
    const state = Object.hasOwn(lifecycleLabels, task.lifecycle) ? lifecycleLabels[task.lifecycle] : '状态未核对';
    let prefixLength = Math.min(8, task.task_id.length);
    while (prefixLength < task.task_id.length && tasks.some(other =>
      other !== task && typeof other.task_id === 'string' && other.task_id.startsWith(task.task_id.slice(0, prefixLength)))) prefixLength += 1;
    const shortIdentity = task.task_id.slice(0, prefixLength) + (prefixLength < task.task_id.length ? '…' : '');
    const identity = el('span', { class: 'handoff-task-identity' }, title,
      el('small', { class: 'handoff-task-id', title: task.task_id }, '编号 ' + shortIdentity));
    const link = el('a', { class: 'handoff-task-link', href: pageLink(project.project_id, task.task_id),
      'aria-label': task.title + ' · ' + state + ' · 编号 ' + task.task_id,
      'aria-current': selected === task ? 'page' : null }, identity,
      el('small', { class: 'handoff-task-state', title: task.lifecycle }, state));
    const row = el('div', { class: 'handoff-task-row', dataset: { taskId: task.task_id } }, link);
    if (Array.from(task.title).length > 16) {
      const expand = el('button', { class: 'ghost-btn handoff-task-expand', type: 'button',
        'aria-expanded': 'false', 'aria-controls': title.id, 'aria-describedby': title.id, onclick: () => {
          const expanded = expand.getAttribute('aria-expanded') === 'true';
          expand.setAttribute('aria-expanded', String(!expanded));
          expand.textContent = expanded ? '展开全名' : '收起全名';
        } }, '展开全名');
      row.append(expand);
    }
    return row;
  }));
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
  const freshText = fresh ? freshRequirementText(project.project_id) : '';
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
    'data-route-focus': creating && !composeV3 ? 'true' : null });
  const criteria = textBox('收到成果时，你会检查什么');
  const materials = textBox('写下供执行者参考的材料、要求或说明');
  if (freshText) materials.value = freshText;
  const scoringPolicy = textBox('粘贴质量门政策 JSON', 16000);
  const designCommands = textBox('粘贴命令数组 JSON', 16000);
  let pickedContract: HandoffContractRef | undefined;
  const contractNotice = el('div', {role: 'status'}, '默认不绑定行业交付合同。只有主动确认时才锁定版本。');
  const contractOptIn = fold('包装交付合同（可选）', contractNotice,
    action('查看正式包装合同', async () => {
      const read = await api<{packagingHandoffContract?: {state:string; ref?:HandoffContractRef;
        deliverables?:HandoffContractRole[]}}>('/domains');
      const contract = read.packagingHandoffContract;
      if (!contract || contract.state !== 'AVAILABLE' || !contract.ref || !Array.isArray(contract.deliverables)) {
        pickedContract = undefined;
        contractNotice.textContent = '正式合同未能读回，当前任务不会绑定。';
        return;
      }
      const ref = contract.ref;
      contractNotice.replaceChildren(el('span', {}, '包装设计 ' + ref.pack_version + ' · 合同 ' + ref.contract_version),
        el('ul', {}, ...contract.deliverables.filter(role => role.required).map(role =>
          el('li', {}, role.name + '（' + role.format + '）'))),
        el('p', {}, '可核对 PSD、独立刀线及印刷 PDF 字节；ZIP 未接入，刀线可编辑性与 PDF/X 未验证。'),
        action('确认锁定此合同', async () => {
          pickedContract = ref;
          contractNotice.textContent = '已选择包装合同 ' + ref.contract_version + '。创建任务后固定此版本。';
        }),
        action('不绑定合同', async () => {
          pickedContract = undefined;
          contractNotice.textContent = '当前任务不绑定行业合同。';
        }));
    }));
  const taskCompose = el('div', { class: 'handoff-task-compose' }, field('交接方案', plans),
    el('p', {}, pin ? `链接中的方案将固定使用 r${pin.revision}；改选其他方案时，生成任务包使用该方案的最新修订。`
      : '生成任务包时绑定该方案的最新修订。'), morePlans, field('任务名称', title),
    field('交接材料', materials), field('验收要求', criteria), contractOptIn,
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
          ...(pickedContract ? { handoff_contract_ref: pickedContract } : {}),
          ...(pin?.plan === id ? { revision_policy: 'IMMUTABLE_PIN', plan_revision: pin.revision } : {}),
          delivery: needed(criteria.value, '请填写验收要求。'), data_origin: project.data_origin },
      });
      if (fresh) freshRequirement = null;
      refresh(project.project_id, created.task_id);
    }));
  const newTask = fold('新建交接任务', el('div', { class: 'handoff-compose-grid' }, planForm, taskCompose));
  newTask.open = creating || requestedPlan !== null || !tasks.length;
  planForm.open = !planList.plans.length || Boolean(freshText && requestedPlan === null);
  if (freshText && requestedPlan === null) plans.selectedIndex = -1;
  if (!selected && composeV3) {
    panel.classList.add('handoff-compose');
    pageHeading.setAttribute('data-route-focus', 'true');
    const context = freshText
      ? '本次需求已带入方案目标与交接材料；尚未创建交接任务。请按需保存方案，再填写验收要求。'
      : fresh && freshRequirement?.project && freshRequirement.project !== project.project_id
        ? '本次需求已绑定另一项目，未自动复制到当前项目。返回原项目可继续编辑。'
        : '先选择已有方案或新建方案，再填写必要交接要求。创建任务前不会对外派发。';
    right.append(el('section', { class: 'handoff-compose-context' },
      el('h3', {}, project.display_name + ' · 开工'), el('p', {}, context)), newTask);
    return;
  }
  left.append(newTask);
  if (!selected) {
    right.append(el('section', { class: 'handoff-select-hint' }, el('h3', {}, '选择一项任务'),
      el('p', {}, '创建或选择任务后，可以导出交接包并接回原件。')));
    return;
  }

  const task = await api<Task>('/v1/tasks/' + selected.task_id);
  const mediaRoute = composeV3 && typeof window.matchMedia === 'function' && window.matchMedia('(min-width:900px)').matches && !creating && params.get('task') === task.task_id
    && task.project_id === project.project_id && Array.isArray(task.results)
    && task.results.some(row => Boolean(row.raw?.returnedVideo || row.raw?.returnedAsset));
  if (mediaRoute) {
    page.classList.add('handoff-media-route');
    mediaContext.hidden = false;
    mediaContext.textContent = '任务交接 / ' + project.display_name + ' · ' + originLabel(project);
    pageHeading.textContent = task.title;
    pageHeading.setAttribute('data-route-focus', 'true');
    setNavigatorOpen?.(false);
  }
  const { attempt, current, change, technical, finished, nextStep } = handoffProgress(task);
  const reload = () => refresh(project.project_id, task.task_id);
  const origin = originLabel(project);
  const taskIntro = mediaRoute
    ? el('details', { class: 'handoff-card handoff-media-context-detail' },
      el('summary', {}, el('strong', {}, '下一步　'), nextStep),
      el('p', {}, el('strong', {}, '交付要求　'), task.acceptance.delivery || '未填写交付要求'),
      el('small', {}, (finished ? terminalLabels[task.lifecycle] : '人工交接') + ' · ' + origin))
    : section(task.title, el('p', {}, task.acceptance.delivery || '未填写交付要求'),
      el('small', {}, (finished ? terminalLabels[task.lifecycle] : '人工交接') + ' · ' + origin),
      el('p', {}, el('strong', {}, '下一步　'), nextStep));
  const taskOverview = mediaRoute ? el('div', { class: 'handoff-task-overview' }, taskIntro) : null;
  right.append(taskOverview ?? taskIntro);
  if (task.acceptance.handoff_contract_snapshot) {
    const ref = task.acceptance.handoff_contract_snapshot.ref;
    const roleLabels: Record<string, string> = {'source-editable': '可编辑源稿', 'die-cut-template': '独立刀线模板',
      'export-print': 'PDF 印刷交付档', 'handoff-package': 'ZIP 交付包'};
    const states: Record<string, string> = {MISSING:'未附本版', NOT_IMPLEMENTED:'目前未接入；此项必需',
      BYTES_VERIFIED:'固定字节已核对', BYTES_VERIFIED_PDF_X_NOT_RUN:'固定字节已核对；PDF/X 未验证',
      BYTES_VERIFIED_EDITABILITY_NOT_RUN:'刀线 PDF 字节已核对；可编辑性未验证',
      UNREADABLE:'已登记，但本版不可读', FORMAT_NOT_IN_CONTRACT:'已附原件不符合该合同所列格式'};
    const proof = el('div', {role:'status'}, '正在读回固定合同及缺件…');
    right.append(section('固定的包装交付合同', el('small', {}, ref.contract_id + ' · ' + ref.contract_version), proof));
    try {
      const support = await api<{handoff_contract?: {state: string; roles:HandoffContractRole[]}}>(
        '/v1/tasks/' + task.task_id + '/completion');
      const contract = support.handoff_contract;
      if (contract?.state !== 'INCOMPLETE' || !Array.isArray(contract.roles)) {
        proof.textContent = '固定合同未能核实。不得视为完整交付。';
      } else {
        proof.replaceChildren(el('ul', {}, ...contract.roles.map(role => el('li', {},
          (roleLabels[role.name] ?? role.name) + '：' + (states[role.state] ?? '未核实')))),
          el('p', {}, 'PDF/X 与专业验收未运行；整份合同未完成。'));
      }
    } catch { proof.textContent = '固定合同状态未能读回，不代表通过。'; }
  }
  const snapshot = task.acceptance.design_project_state;
  if (snapshot) right.append(section('任务固定阶段',
    el('p', {}, `${stageLabels[snapshot.stage] ?? snapshot.stage} · r${snapshot.revision}`),
    ...(snapshot.user_mode ? [el('small', {}, modeLabels[snapshot.user_mode] ?? snapshot.user_mode)] : [])));
  if (task.acceptance.design_commands?.length) {
    right.append(fold('任务能力命令', el('ul', {}, ...task.acceptance.design_commands.map(command =>
      el('li', {}, command.command_id, ' · ', el('code', {}, command.capability), ' · ', command.document)))));
  }

  if (!finished && (!attempt || attempt.execution_state === 'PREPARED' || change)) {
    const nextAction = action(change ? '生成下一轮任务包' : '生成任务包', async () => {
      const prepared = attempt?.execution_state === 'PREPARED' ? attempt : await api<Attempt>(
        `/v1/tasks/${task.task_id}/attempts`, { idempotency_key: change?.verification_id ?? 'initial-handoff',
          base_fingerprint: change?.verification_id ?? '' });
      await api(`/v1/attempts/${prepared.attempt_id}/pack`, {});
      reload();
    });
    if (composeV3 && !mediaRoute) {
      taskIntro.append(el('div', { class: 'handoff-next-inline' },
        el('strong', {}, change ? '再次交接' : '准备交接'), nextAction));
    } else {
      const nextCard = section(change ? '再次交接' : '准备交接', nextAction);
      if (mediaRoute) nextCard.classList.add('handoff-media-next-action');
      (taskOverview ?? right).append(nextCard);
    }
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
      const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,video/mp4,.mp4' });
      const summary = textBox('这次交回了什么');
      const native = nativeReturnForm(prefix, attempt, pack, action);
      const pdf = printExportForm(prefix, attempt, pack, action);
      const dieline = task.acceptance.handoff_contract_snapshot ? printExportForm(prefix, attempt, pack, action, true) : null;
      right.append(native.panel, pdf.panel);
      if (dieline) right.append(dieline.panel);
      right.append(section('等待外部结果', exportPack, field('返回原件（PNG / JPEG，或不超过 8 MiB 的 MP4）', file), field('交付说明', summary),
        action('导入这一版', async () => {
          const selectedFile = file.files?.[0];
          if (!selectedFile) throw new Error('请选择返回的原件。');
          const description = needed(summary.value, '请填写交付说明。');
          const attachment = native.selected();
          const print = pdf.selected();
          const cutting = dieline?.selected();
          if (selectedFile.type === 'video/mp4' || /[.]mp4$/i.test(selectedFile.name)) {
            if (attachment || print || cutting) throw new Error('本轮视频不能同时绑定原件或印刷交付档。');
            if (!selectedFile.size || selectedFile.size > 8 * 1024 * 1024)
              throw new Error('请选择不超过 8 MiB 的本机 MP4 代理。母版保留在外部软件。');
            const content = new Uint8Array(await selectedFile.arrayBuffer());
            let binary = '';
            for (let i = 0; i < content.length; i += 8192) binary += String.fromCharCode(...content.subarray(i, i + 8192));
            await api(prefix + '/video-result', { data_origin: attempt.data_origin,
              video: { media_type: 'video/mp4', content_base64: btoa(binary) }, result: {
                schemaVersion: 'ai-work-lab/design-result/v1', resultId: 'video-' + attempt.attempt_id,
                taskId: task.task_id, attemptId: attempt.attempt_id, designProjectId: pack.design_project_id,
                planId: pack.plan_id, planRevision: revision, targetVersion: version, filename: selectedFile.name,
                summary: description, evidenceRefs: [],
              } });
            reload();
            return;
          }
          const asset = await importImage(project, selectedFile);
          await api(prefix + '/results', { data_origin: attempt.data_origin,
            ...(attachment ? { editable_original_ref: attachment } : {}),
            ...(print ? { print_export_ref: print } : {}),
            ...(cutting ? { dieline_ref: cutting } : {}), result: {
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

  if (task.results.filter(row => row.raw.returnedAsset).length >= 2) right.append(resultComparison(project, task));
  if (new Set(task.results.filter(row => row.raw.returnedVideo).map(row => row.result_id)).size >= 2)
    right.append(fixedVideoComparison(task, action));
  renderResultHistory(project, task, null, reload);
  if (reviewReturn?.taskHash === window.location.hash) {
    const saved = reviewReturn;
    reviewReturn = null;
    requestAnimationFrame(() => {
      if (!panel.isConnected || saved.taskHash !== window.location.hash) return;
      Array.from(panel.querySelectorAll<HTMLElement>('button[data-review-open]'))
        .find(button => button.dataset.reviewOpen === saved.result)?.focus({ preventScroll: true });
      window.scrollTo(saved.scroll);
    });
  }

  function renderResultHistory(fixedProject: Project, task: Task, fixedResult: string | null, reload: () => void,
      focusedId: string | null = null) {
    const { attempt: reviewAttempt, current, change, technical, finished } = handoffProgress(task);
    const reviewPack = reviewAttempt?.pack_ref;
    for (const [index, result] of task.results.entries()) {
      if (fixedResult !== null && result.result_id !== fixedResult || focusedId !== null && result.result_id !== focusedId) continue;
      const asset = result.raw.returnedAsset;
      const packagingFiles = !!(task.acceptance.handoff_contract_snapshot
        || result.raw.returnedPrintExport || result.raw.returnedDieline);
      const version = '返回版本 v' + (index + 1);
      const video = result.raw.returnedVideo ? fixedVideoPlayer(result, action, false, version) : null;
      const heading = el('h3', {}, version);
      const content = el('div', { class: video ? 'handoff-review-result handoff-video-review' : 'handoff-review-result',
        dataset: { reviewResult: result.result_id, ...(packagingFiles ? { packagingFiles: 'true' } : {}) } });
      const media = el('div', { class: 'handoff-review-source' });
      const completion = resultCompletionReadback(task, result);
      const history = el('div', { class: 'handoff-review-inspector' }, completion.panel, el('p', {}, result.raw.summary));
      const box = el('section', { class: 'handoff-card' }, heading);
      if (asset || video) content.append(media);
      content.append(history);
      const syncVideoLayout = video ? videoInspectorLayout(content, history, version) : null;
      if (fixedResult === null && focusedId === null) {
        const focus = el('button', { type: 'button', class: 'ghost-btn', dataset: { reviewOpen: result.result_id },
          onclick: () => {
            syncVideoLayout?.();
            openReviewStage((video ? '审片' : '成果评审') + ' · ' + version, content, focus, notice);
          } },
          video ? '进入专注审片' : '进入专注评审');
        box.append(el('div', { class: 'handoff-review-entry' },
          el('a', { href: resultLink(fixedProject.project_id, task.task_id, result.result_id) }, '打开此固定版本'),
          ...(asset || video ? [focus] : [])));
      }
      box.append(content);
      right.append(box);
      // Route rendering stages a detached tree and mounts it after the render promise.
      // Start the scoped read only after that mount; abandoned trees never make a request.
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => void completion.refresh());
      else void completion.refresh();
      if (result.binding?.amends_result_id) {
        const oldIndex = task.results.findIndex(row => row.result_id === result.binding?.amends_result_id);
        history.append(el('p', {}, oldIndex >= 0 ? `同轮补件 · 基于返回版本 v${oldIndex + 1} · 旧版不变`
          : '同轮补件 · 未读回旧版'));
      }
      if (fixedResult === null && result === current && !finished && !change
          && reviewAttempt?.execution_state === 'RESULT_RECEIVED' && reviewPack && !result.raw.returnedEditableOriginal && !result.raw.returnedVideo) {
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
            ? '本版本未登记；交接说明中的文件名不是已登记文件'
            : files.roles.exchange?.state === 'AVAILABLE' ? '登记版本的 PDF 字节可读；PDF/X 未验证' : stateText(files.roles.exchange);
          const cut = files.roles.dieline;
          const cutState = cut?.state === 'AVAILABLE' ? '登记版本的 PDF 字节可读；可编辑性未验证'
            : cut ? stateText(cut) : '本版本未登记';
          roleNotice.replaceChildren(el('ul', packagingFiles ? { class: 'handoff-fixed-files' } : {},
            el('li', {}, '栅格预览：' + stateText(files.roles.preview)),
            el('li', {}, '可编辑原件：' + stateText(files.roles.editable_original, true)),
            el('li', {}, '印刷交付 PDF：' + exchange),
            ...(packagingFiles ? [el('li', {}, '刀线 PDF：' + cutState)] : []),
            ...(result.raw.returnedVideo ? [el('li', {}, '视频原件：' + (files.roles.returned_video?.state === 'AVAILABLE' ? '固定字节可读' : '该版当前不可读'))] : [])),
          el('p', {}, '这里只核对本版本的登记文件，不判定交付要求是否齐全，不代表技术验收或专业签收。'));
        } catch (error) {
          roleNotice.textContent = '本版本文件状态未读回，请重试。';
          throw error;
        }
      }), roleNotice);
      const cutting = result.raw.returnedDieline;
      if (cutting) history.append(action('下载此版本刀线 PDF', async () => {
        const read = await api<{ role: string; asset: LargeOriginal; editability_validation: string; content_state: string }>(
          '/v1/results/' + result.result_id + '?view=dieline');
        if (read.role !== 'dieline_template' || read.asset?.id !== cutting.id || read.asset.sha256 !== cutting.sha256
            || read.asset.attempt_id !== result.attempt_id || read.asset.format !== 'pdf'
            || read.content_state !== 'REQUIRES_FIXED_RESULT_STREAM')
          throw new Error('刀线文件不是此版本带回的原件。');
        await downloadLargeOriginal(result.result_id, read.asset, true);
        notice.textContent = '固定刀线 PDF 已核对字节并发起下载；未验证可编辑性。';
      }));
      const print = result.raw.returnedPrintExport;
      if (print) history.append(action('下载此版本 PDF 印刷交付档', async () => {
        const read = await api<{ role: string; asset: LargeOriginal; pdf_x_validation: string; content_state: string }>(
          '/v1/results/' + result.result_id + '?view=exchange');
        if (read.role !== 'print_export' || read.asset?.id !== print.id || read.asset.sha256 !== print.sha256
            || read.asset.attempt_id !== result.attempt_id || read.asset.format !== 'pdf'
            || read.content_state !== 'REQUIRES_FIXED_RESULT_STREAM')
          throw new Error('PDF 不是此版本的固定交付档。');
        await downloadLargeOriginal(result.result_id, read.asset);
        notice.textContent = '固定 PDF 已核对摘要并发起下载；未做 PDF/X 或专业印刷验收。';
      }));
      const linked = result.raw.returnedEditableOriginal;
      if (linked) history.append(action(packagingFiles ? '下载此版本可编辑原稿' : '取回该成果的固定原件', async () => {
        const read = await api<{ role: string; asset: LargeOriginal;
          host_validation: string; content_base64?: string; content_state?: string }>(
          `/v1/results/${result.result_id}?view=editable-original`);
        if (read.role !== 'editable_original' || read.asset.id !== linked.id || read.asset.sha256 !== linked.sha256
            || read.asset.attempt_id !== result.attempt_id) throw new Error('读回的工程不是该轮绑定原件。');
        if (!isNativeFormat(read.asset.format)) throw new Error('固定原件格式无法确认。');
        if (read.content_state === 'REQUIRES_FIXED_RESULT_STREAM' && read.asset.transport === 'FIXED_BINARY_STREAM') {
          await downloadLargeOriginal(result.result_id, read.asset);
          notice.textContent = '已核对固定原件完整字节并发起下载。未通过宿主打开验证，不代表可编辑或已验收。';
          return;
        }
        if (typeof read.content_base64 !== 'string') throw new Error('固定原件内容未读回。');
        const content = Uint8Array.from(atob(read.content_base64), b => b.charCodeAt(0));
        const val = new Uint8Array(await crypto.subtle.digest('SHA-256', content));
        const sha = 'sha256:' + Array.from(val, b => b.toString(16).padStart(2, '0')).join('');
        if (sha !== linked.sha256) throw new Error('固定工程的字节核验不符。');
        const url = URL.createObjectURL(new Blob([content], { type: 'application/octet-stream' }));
        const a = el('a', { href: url, download: 'historical-' + linked.id + '.' + read.asset.format });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        notice.textContent = '已取回固定原件。未通过宿主打开验证，不代表可编辑或已验收。';
      }));
      if (asset) {
        const preview = el('div');
        media.append(action((packagingFiles ? '查看本版栅格预览 · ' : '查看原件 · ')
          + (result.raw.filename || asset.id), async () => {
          preview.replaceChildren();
          const src = await fixedResultImage(result);
          preview.replaceChildren(el('img', { src, alt: result.raw.summary, class: 'handoff-preview' }),
            el('a', { href: src, download: result.raw.filename || (packagingFiles ? '栅格预览' : '原件') },
              packagingFiles ? '下载本版栅格预览' : '保存原件'));
        }), preview);
      }
      if (video) media.append(video.panel);
      for (const review of result.verifications) {
        const label = review.checks?.revision_requested ? '已退回修改' :
          (review.axis === 'technical' ? (review.checks?.automatic_technical ? '自动技术核验' : '技术核验') : '专业验收')
          + ' · 历史记录 ' + review.outcome;
        history.append(el('p', { class: 'handoff-review' }, el('strong', {}, label),
          review.checks?.quality_scoring ? ` · 评分 ${review.checks.quality_scoring.score} 分` : '',
          '　' + (review.detail || ''),
          ...(review.checks?.video_range ? [el('small', {}, ' · ' + videoTime(review.checks.video_range.start_ms)
            + ' – ' + videoTime(review.checks.video_range.end_ms))] : [])));
      }
      if (fixedResult !== null || result !== current || finished || change) continue;
      const path = '/v1/results/' + result.result_id + '/verifications';
      const reloadReview = () => {
        if (content.closest('dialog[open]')) window.location.hash = reviewLink(fixedProject.project_id, task.task_id, result.result_id);
        else reload();
      };
      history.append(action('运行技术核验', async () => { await api(path, { axis: 'technical' }); reloadReview(); }));
      const reason = textBox('需要改哪里，下一版怎样才算合格');
      history.append(fold('退回此版本', field('修改意见', reason), ...(video ? [video.rangeFields] : []),
        action('保存退回意见', async () => {
        const range = video?.selectedRange();
        await api(path, { axis: 'professional', professional_verdict: 'REQUEST_CHANGES',
          statement: needed(reason.value, '请填写修改意见。'), ...(range ? { video_range: range } : {}) });
        reloadReview();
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
            reloadReview();
          })));
      }
    }
  }
}
