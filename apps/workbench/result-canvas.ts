// SPDX-License-Identifier: MIT
import { api, errMsg, PageReadCancelledError } from './workbench.js';
import { el } from './ui-primitives.js';
import Panzoom from './vendor/panzoom/panzoom.es.js';

const route = '#/result-canvas';
const id = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value) && value.length === 32;
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const digest = (value: unknown): value is string =>
  typeof value === 'string' && value.length === 71 && /^sha256:[0-9a-f]{64}$/.test(value);

interface Project { project_id: string; display_name: string; source: 'design' | 'work'; data_origin?: unknown }
interface ImageRef { id: string; version_id: string; sha256: string }
interface Result {
  id: string;
  task: string;
  title: string;
  version: number;
  label: string;
  summary: string;
  image: ImageRef | null;
  video: boolean;
  missing: string;
}

class CanvasReadError extends Error {
  constructor(readonly state: 'failed' | 'refused', message: string) { super(message); }
}

export function resultCanvasHash(project: string): string {
  return route + '?project=' + encodeURIComponent(project);
}

const handoffHash = (project: string, result?: Result) => '#/handoffs?' + new URLSearchParams({
  project, ...(result ? { task: result.task, result: result.id } : {}),
});
const button = (label: string, run: () => void, attrs: Record<string, unknown> = {}) =>
  el('button', { type: 'button', class: 'ghost-btn', onclick: run, ...attrs }, label);

function validProject(value: unknown): value is Project {
  return record(value) && id(value.project_id) && typeof value.display_name === 'string'
    && (value.source === 'design' || value.source === 'work');
}

async function readProjects(): Promise<Project[]> {
  const value = await api<unknown>('/v1/projects');
  if (!record(value) || !Array.isArray(value.unified) || !value.unified.every(validProject))
    throw new CanvasReadError('failed', '项目列表响应不完整。');
  if (new Set(value.unified.map(project => project.project_id)).size !== value.unified.length)
    throw new CanvasReadError('refused', '项目编号不唯一，无法确认项目身份。');
  return value.unified;
}

function imageRef(value: unknown): ImageRef | null {
  if (!record(value) || typeof value.id !== 'string' || !/^img-[0-9a-f]{64}$/.test(value.id) || value.id.length !== 68
      || typeof value.version_id !== 'string' || !value.version_id.startsWith('v-') || !id(value.version_id.slice(2))
      || !digest(value.sha256)) return null;
  return { id: value.id, version_id: value.version_id, sha256: value.sha256 };
}

async function readResults(project: string): Promise<Result[]> {
  const listing = await api<unknown>('/v1/tasks?' + new URLSearchParams({ project_id: project }));
  if (!record(listing) || !Array.isArray(listing.tasks)) throw new CanvasReadError('failed', '项目任务列表响应不完整。');
  const taskIds = new Set<string>();
  const designTasks: string[] = [];
  for (const value of listing.tasks) {
    if (!record(value) || !id(value.task_id) || !id(value.project_id) || typeof value.kind !== 'string')
      throw new CanvasReadError('failed', '任务列表缺少有效的项目或任务编号。');
    if (value.project_id !== project || taskIds.has(value.task_id))
      throw new CanvasReadError('refused', '任务列表包含跨项目或重复的记录。');
    taskIds.add(value.task_id);
    if (value.kind === 'design') designTasks.push(value.task_id);
  }
  const results: Result[] = [];
  const seen = new Set<string>();
  designTasks.reverse();
  // Bound the fan-out of detail reads. An incomplete read is not an empty board.
  for (let start = 0; start < designTasks.length; start += 4) {
    const batch = designTasks.slice(start, start + 4);
    const details = await Promise.all(batch.map(task => api<unknown>('/v1/tasks/' + task)));
    for (const [index, task] of details.entries()) {
      const taskId = batch[index]!;
      if (!record(task) || !id(task.task_id) || !id(task.project_id) || typeof task.title !== 'string'
          || !Array.isArray(task.attempts) || !Array.isArray(task.results))
        throw new CanvasReadError('failed', '任务详情响应不完整。');
      if (task.task_id !== taskId || task.project_id !== project || task.kind !== 'design')
        throw new CanvasReadError('refused', '任务详情与请求的项目或任务不符。');
      const attempts = new Set<string>();
      for (const attempt of task.attempts) {
        if (!record(attempt) || !id(attempt.attempt_id) || attempt.task_id !== taskId || attempts.has(attempt.attempt_id))
          throw new CanvasReadError('refused', '执行尝试与所属任务不符。');
        attempts.add(attempt.attempt_id);
      }
      // Labels follow the original insertion order used by the fixed handoff route.
      for (let i = task.results.length - 1; i >= 0; i--) {
        const row: unknown = task.results[i];
        if (!record(row) || !id(row.result_id) || !id(row.attempt_id) || !record(row.raw))
          throw new CanvasReadError('failed', '任务成果记录响应不完整。');
        if (row.task_id !== taskId || !attempts.has(row.attempt_id) || seen.has(row.result_id))
          throw new CanvasReadError('refused', '成果的任务、执行尝试或固定编号不符。');
        seen.add(row.result_id);
        const image = imageRef(row.raw.returnedAsset);
        const videoRef = row.raw.returnedVideo;
        const video = record(videoRef) && videoRef.role === 'returned_video' && digest(videoRef.sha256);
        const title = task.title;
        results.push({ id: row.result_id, task: taskId, title, version: i + 1,
          label: text(row.raw.filename) || title, summary: text(row.raw.summary), image, video,
          missing: 'returnedAsset' in row.raw || 'returnedVideo' in row.raw ? '登记的媒体引用不完整。'
            : row.raw.returnedEditableOriginal ? '此版只登记了工程原件，未登记图片或视频预览。'
            : '此版未登记图片或视频原件。' });
      }
    }
  }
  return results;
}

async function readImage(result: string, expected: ImageRef, alt: string, signal: AbortSignal): Promise<HTMLImageElement> {
  const value = await api<unknown>('/v1/results/' + result + '?view=preview', undefined, { signal });
  if (!record(value) || !record(value.asset) || typeof value.content_base64 !== 'string')
    throw new Error('原件响应不完整。');
  const { asset } = value;
  if (asset.id !== expected.id || asset.version_id !== expected.version_id || asset.sha256 !== expected.sha256)
    throw new Error('原件身份与固定版本不符。');
  const mime = asset.media_type;
  if (mime !== 'image/png' && mime !== 'image/jpeg') throw new Error('原件类型不是 PNG 或 JPEG。');
  const bytes = Uint8Array.from(atob(value.content_base64), byte => byte.charCodeAt(0));
  if (!bytes.length || bytes.length !== asset.byte_size) throw new Error('原件字节数不符。');
  const header = mime === 'image/png' ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255];
  if (!header.every((byte, index) => bytes[index] === byte)) throw new Error('原件字节与登记类型不符。');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if ('sha256:' + Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('') !== expected.sha256)
    throw new Error('原件字节摘要不符。');
  const image = el('img', { src: `data:${mime};base64,${value.content_base64}`, alt, draggable: 'false' });
  await image.decode();
  return image;
}

const missingPreview = new Set(['RESULT_NOT_FOUND', 'RESULT_PREVIEW_ABSENT', 'RETURNED_ASSET_UNREADABLE']);

function resultCard(project: string, result: Result, select: () => void,
    enqueue: (read: () => Promise<void>) => void, signal: AbortSignal) {
  const name = `${result.title} · 返回版本 v${result.version}`;
  const label = `${result.label} · v${result.version}`;
  const toggle = button(label, select, {
    class: 'result-canvas-select', 'aria-pressed': 'false',
    'aria-label': result.label === result.title ? `选择 ${label}` : `选择 ${label} · ${result.title}`,
  });
  const kind = result.image ? '图片' : result.video ? '视频' : '缺少可预览原件';
  const media = el('div', { class: 'result-canvas-media', dataset: { state: result.image ? 'unread' : result.video ? 'video' : 'missing' } });
  const status = el('p', { role: 'status' }, result.image ? '尚未读取此版图片。'
    : result.video ? '已登记视频；在固定版本页核验与播放。' : result.missing);
  const link = el('a', { href: handoffHash(project, result), 'aria-label': `${result.video ? '审片' : '固定成果记录'} · ${name}` },
    result.video ? '进入固定版本审片' : '查看固定成果记录');
  const card = el('article', { class: 'result-canvas-card', 'aria-label': name, dataset: { resultId: result.id } },
    toggle, el('small', {}, `${result.title} · ${kind}`), media,
    ...(result.summary ? [el('p', {}, result.summary)] : []), link);
  media.append(status);
  let visible = true;
  let release = () => {};
  if (result.image) {
    const expected = result.image;
    const preview = button('读取本版图片', () => {
      if (preview.getAttribute('aria-disabled') === 'true') return;
      preview.setAttribute('aria-disabled', 'true');
      media.dataset.state = 'loading';
      status.textContent = '正在读取并核对此版原件…';
      enqueue(async () => {
        try {
          const image = await readImage(result.id, expected, `${name}的固定图片`, signal);
          if (!media.isConnected || signal.aborted) return;
          media.dataset.previewSlot = '';
          media.prepend(image);
          media.dataset.state = 'ready';
          status.textContent = '已核对图片原件。';
          setPreviewLabel('本版图片已读取');
          release();
        } catch (error) {
          if (!media.isConnected || signal.aborted) return;
          const missing = missingPreview.has(errMsg(error));
          media.dataset.state = missing ? 'missing' : 'failed';
          status.textContent = (missing ? '此版登记的图片原件缺失或不可读。' : '此版图片读取或核验失败。')
            + ' 未显示替代文件。';
          setPreviewLabel('重试读取本版图片');
          preview.removeAttribute('aria-disabled');
        }
      });
    }, { 'data-canvas-action': 'read-image' });
    const setPreviewLabel = (value: string) => {
      preview.textContent = value;
      preview.setAttribute('aria-label', `${value} · ${name}`);
    };
    release = () => {
      if (visible || media.dataset.state !== 'ready' || card.contains(document.activeElement)) return;
      const image = media.querySelector('img');
      image?.removeAttribute('src');
      image?.remove();
      media.dataset.state = 'released';
      status.textContent = '已释放视野外的图片；可重新读取并核对。';
      setPreviewLabel('重新读取本版图片');
      preview.removeAttribute('aria-disabled');
    };
    card.addEventListener('focusout', () => queueMicrotask(release));
    setPreviewLabel('读取本版图片');
    media.append(preview);
  }
  return { card, toggle, setVisible: (value: boolean) => { visible = value; release(); } };
}

function resultBoard(project: string, rows: Result[]): HTMLElement {
  const selected = new Set<string>();
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  const pending: (() => Promise<void>)[] = [];
  let reading = 0;
  const readNext = () => {
    while (!signal.aborted && reading < 2 && pending.length) {
      reading++;
      void pending.shift()!().finally(() => { reading--; readNext(); });
    }
  };
  const enqueue = (read: () => Promise<void>) => { pending.push(read); readNext(); };
  const selection = el('span', { role: 'status' }, '未选择成果');
  const scale = el('output', { 'aria-label': '画布缩放比例', 'aria-live': 'off' }, '100%');
  const actionState = el('p', { class: 'result-canvas-action-state', role: 'status' });
  const aligned = el('div', { class: 'result-canvas-grid' });
  const alignment = el('section', { class: 'result-canvas-alignment', hidden: '', 'aria-label': '本次临时对齐区' },
    el('h3', {}, '本次临时对齐'), aligned);
  const grid = el('div', { class: 'result-canvas-grid', 'aria-label': '已读回的固定成果' });
  const scene = el('div', { class: 'result-canvas-scene' }, alignment, grid);
  const box = el('div', { class: 'result-canvas-box', hidden: '', 'aria-hidden': 'true' });
  const viewport = el('div', { class: 'result-canvas-view', tabindex: 0, role: 'region',
    'aria-label': '项目成果画布视口', 'aria-describedby': 'result-canvas-help', dataset: { mode: 'pan' } }, scene, box);
  const refreshTools = () => {
    selection.textContent = selected.size ? `已选择 ${selected.size} 件` : '未选择成果';
    align.disabled = selected.size < 2;
  };
  const tiles = rows.map(row => resultCard(project, row, () => {
    if (!selected.delete(row.id)) selected.add(row.id);
    byId.get(row.id)?.toggle.setAttribute('aria-pressed', String(selected.has(row.id)));
    refreshTools();
  }, enqueue, signal));
  const byId = new Map(rows.map((row, i) => [row.id, tiles[i]!]));
  const byCard = new Map(tiles.map(tile => [tile.card, tile]));
  const arrange = (alignSelection: boolean) => {
    const active = document.activeElement;
    rows.forEach((row, index) => {
      (alignSelection && selected.has(row.id) ? aligned : grid).append(tiles[index]!.card);
    });
    alignment.hidden = !alignSelection;
    if (active instanceof HTMLElement && scene.contains(active)) active.focus({ preventScroll: true });
    mapDirty = true;
    scheduleMap();
  };

  const minScale = .02, maxScale = 2;
  let camera: ReturnType<typeof Panzoom> | undefined;
  let painted = { x: 0, y: 0, scale: 1 };
  let mapDirty = true, mapFrame = 0;
  let extent = { width: 1, height: 1 };
  const svg = <T extends keyof SVGElementTagNameMap>(tag: T) => document.createElementNS('http://www.w3.org/2000/svg', tag);
  const mapArt = svg('svg'), mapItems = svg('path'), mapWindow = svg('rect');
  mapArt.setAttribute('preserveAspectRatio', 'none');
  mapArt.setAttribute('aria-hidden', 'true');
  mapItems.setAttribute('class', 'result-canvas-map-items');
  mapWindow.setAttribute('class', 'result-canvas-map-window');
  mapArt.append(mapItems, mapWindow);
  const map = button('缩略导航', () => {}, {
    class: 'ghost-btn result-canvas-map', 'data-canvas-action': 'minimap',
    'aria-label': '缩略导航', 'aria-describedby': 'result-canvas-help',
  });
  map.append(mapArt);
  function scheduleMap() {
    if (!camera || signal.aborted || mapFrame) return;
    mapFrame = requestAnimationFrame(() => {
      mapFrame = 0;
      if (!viewport.isConnected) return;
      const { x, y, scale: z } = painted;
      if (mapDirty) {
        extent = { width: Math.max(1, scene.offsetWidth), height: Math.max(1, scene.offsetHeight) };
        mapArt.setAttribute('viewBox', `0 0 ${extent.width} ${extent.height}`);
        const origin = scene.getBoundingClientRect();
        mapItems.setAttribute('d', tiles.map(({ card }) => {
          const r = card.getBoundingClientRect();
          return `M${(r.left - origin.left) / z},${(r.top - origin.top) / z}h${r.width / z}v${r.height / z}h${-r.width / z}Z`;
        }).join(''));
        mapDirty = false;
      }
      mapWindow.setAttribute('x', String(-x));
      mapWindow.setAttribute('y', String(-y));
      mapWindow.setAttribute('width', String(viewport.clientWidth / z));
      mapWindow.setAttribute('height', String(viewport.clientHeight / z));
    });
  }
  const panTo = (x: number, y: number, z = camera?.getScale() ?? 1) => {
    if (!camera) return;
    // Always leave some of the work surface recoverable by dragging, even with extreme zoom.
    const pad = Math.min(48, scene.offsetWidth * z / 2, scene.offsetHeight * z / 2);
    const bound = (p: number, size: number, space: number) =>
      Math.max((pad - size * z) / z, Math.min((space - pad) / z, p));
    camera.pan(bound(x, scene.offsetWidth, viewport.clientWidth), bound(y, scene.offsetHeight, viewport.clientHeight));
  };
  const zoomAt = (value: number, px = viewport.clientWidth / 2, py = viewport.clientHeight / 2) => {
    if (!camera) return;
    const z = Math.max(minScale, Math.min(maxScale, value));
    const previous = camera.getScale();
    const { x, y } = camera.getPan();
    if (z === previous) return;
    camera.zoom(z);
    panTo(x + px / z - px / previous, y + py / z - py / previous, z);
    updateScale();
  };
  const zoomStep = (step: number) => zoomAt(Math.round((camera?.getScale() ?? 1) * 100 + step) / 100);
  const updateScale = () => {
    const current = camera?.getScale() ?? 1;
    scale.value = `${Math.round(current * 100)}%`;
    smaller.setAttribute('aria-disabled', String(current <= minScale));
    larger.setAttribute('aria-disabled', String(current >= maxScale));
  };
  const homeView = () => {
    camera?.reset({ animate: false });
    updateScale();
  };
  const fitView = () => {
    if (!camera || !viewport.clientWidth || !viewport.clientHeight) return;
    const w = scene.offsetWidth, h = scene.offsetHeight;
    const best = Math.min(1, (viewport.clientWidth - 16) / w, (viewport.clientHeight - 16) / h);
    const z = Math.max(minScale, best);
    camera.zoom(z);
    panTo((viewport.clientWidth / z - w) / 2, (viewport.clientHeight / z - h) / 2, z);
    updateScale();
    actionState.textContent = best < minScale ? '已缩至最小比例；其余成果可用缩略导航定位。' : '已缩放至适合视口。';
  };
  const align = button('临时对齐所选', () => {
    arrange(true);
    homeView();
    actionState.textContent = `已将 ${selected.size} 件成果移到顶部对齐区，仅本次页面有效。`;
  }, { 'data-canvas-action': 'align' });
  const smaller = button('缩小', () => zoomStep(-10), { 'data-canvas-action': 'zoom-out' });
  const larger = button('放大', () => zoomStep(10), { 'data-canvas-action': 'zoom-in' });
  const home = button('回到原点', () => {
    homeView();
    actionState.textContent = '已回到原点（100%），保留选择和排列。';
  }, { 'data-canvas-action': 'home' });
  const fit = button('适合视口', fitView, { 'data-canvas-action': 'fit' });
  const setBoxMode = (enabled: boolean) => {
    viewport.dataset.mode = enabled ? 'box' : 'pan';
    boxMode.setAttribute('aria-pressed', String(enabled));
  };
  const boxMode = button('框选', () => setBoxMode(viewport.dataset.mode !== 'box'),
    { 'aria-pressed': 'false', 'data-canvas-action': 'box-select' });
  const reset = button('复位画布', () => {
    selected.clear();
    for (const tile of tiles) tile.toggle.setAttribute('aria-pressed', 'false');
    arrange(false);
    homeView();
    refreshTools();
    setBoxMode(false);
    actionState.textContent = '已恢复初始排列与 100% 缩放，并清除选择。';
  }, { 'data-canvas-action': 'reset' });
  arrange(false);
  refreshTools();
  updateScale();

  const nudge = (dx: number, dy: number) => {
    if (!camera) return;
    const z = camera.getScale(), { x, y } = camera.getPan();
    panTo(x + dx / z, y + dy / z, z);
  };
  const localPoint = (event: MouseEvent) => {
    const r = viewport.getBoundingClientRect();
    return { x: event.clientX - r.left - viewport.clientLeft, y: event.clientY - r.top - viewport.clientTop };
  };
  let drag: { id: number; x: number; y: number; currentX: number; currentY: number;
    viewX: number; viewY: number; box: boolean; moved: boolean } | undefined;
  let dragFrame = 0;
  const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));
  const boxBounds = (gesture: NonNullable<typeof drag>) => {
    const endX = clamp(gesture.currentX, viewport.clientWidth), endY = clamp(gesture.currentY, viewport.clientHeight);
    return { left: Math.min(gesture.x, endX), right: Math.max(gesture.x, endX),
      top: Math.min(gesture.y, endY), bottom: Math.max(gesture.y, endY) };
  };
  const paintDrag = () => {
    dragFrame = 0;
    if (!drag?.moved || !camera) return;
    const { x, y, currentX, currentY } = drag;
    if (drag.box) {
      const r = boxBounds(drag);
      box.hidden = false;
      box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.right - r.left}px;height:${r.bottom - r.top}px`;
    } else {
      const z = camera.getScale();
      panTo(drag.viewX + (currentX - x) / z, drag.viewY + (currentY - y) / z, z);
    }
  };
  const stopDrag = (selectBox: boolean) => {
    const gesture = drag;
    if (!gesture) return;
    cancelAnimationFrame(dragFrame);
    if (selectBox && !gesture.box) paintDrag();
    dragFrame = 0;
    drag = undefined;
    if (viewport.hasPointerCapture(gesture.id)) viewport.releasePointerCapture(gesture.id);
    delete viewport.dataset.dragging;
    box.hidden = true;
    if (!selectBox || !gesture.box || !gesture.moved) return;
    const r = boxBounds(gesture), origin = viewport.getBoundingClientRect();
    const left = origin.left + viewport.clientLeft, top = origin.top + viewport.clientTop;
    selected.clear();
    rows.forEach(({ id }, i) => {
      const tile = tiles[i]!, b = tile.card.getBoundingClientRect();
      const intersects = b.right > left + r.left && b.left < left + r.right
        && b.bottom > top + r.top && b.top < top + r.bottom;
      if (intersects) selected.add(id);
      tile.toggle.setAttribute('aria-pressed', String(intersects));
    });
    refreshTools();
  };
  viewport.addEventListener('pointerdown', event => {
    if (!camera || drag || event.pointerType !== 'mouse' || event.button !== 0
        || !(event.target instanceof Element) || event.target.closest('button,a,input,select,textarea,[contenteditable]')) return;
    const { x, y } = localPoint(event);
    const view = camera.getPan();
    drag = { id: event.pointerId, x, y, currentX: x, currentY: y, viewX: view.x, viewY: view.y,
      box: event.shiftKey || viewport.dataset.mode === 'box', moved: false };
    viewport.focus({ preventScroll: true });
    viewport.setPointerCapture(event.pointerId);
    event.preventDefault();
  }, { signal });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const { x, y } = localPoint(event);
    drag.currentX = x; drag.currentY = y;
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 4) return;
    drag.moved = true;
    viewport.dataset.dragging = 'true';
    if (!dragFrame) dragFrame = requestAnimationFrame(paintDrag);
  }, { signal });
  viewport.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const p = localPoint(event);
    drag.currentX = p.x; drag.currentY = p.y;
    stopDrag(true);
  }, { signal });
  for (const type of ['pointercancel', 'lostpointercapture']) viewport.addEventListener(type, () => stopDrag(false), { signal });
  viewport.addEventListener('wheel', event => {
    if (!event.ctrlKey || !camera) return;
    event.preventDefault();
    if (drag) return;
    const { x, y } = localPoint(event);
    const dy = event.deltaY || event.deltaX;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 200 : 1;
    zoomAt(camera.getScale() * Math.exp(-Math.max(-160, Math.min(160, dy * unit)) / 580), x, y);
  }, { passive: false, signal });
  const keyPan = (event: KeyboardEvent, step: number) => {
    switch (event.key) {
      case 'ArrowLeft': nudge(step, 0); break;
      case 'ArrowRight': nudge(-step, 0); break;
      case 'ArrowUp': nudge(0, step); break;
      case 'ArrowDown': nudge(0, -step); break;
      default: return false;
    }
    return true;
  };
  viewport.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (drag || viewport.dataset.mode === 'box')) {
      stopDrag(false); setBoxMode(false); event.preventDefault(); return;
    }
    if (event.target !== viewport || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!keyPan(event, event.shiftKey ? 192 : 56)) {
      switch (event.key) {
        case '+': case '=': zoomStep(10); break;
        case '-': zoomStep(-10); break;
        case '0': case 'Home': homeView(); break;
        default: return;
      }
    }
    event.preventDefault();
  }, { signal });
  viewport.addEventListener('focusin', event => {
    if (!camera || !(event.target instanceof HTMLElement) || !scene.contains(event.target)) return;
    const control = event.target.getBoundingClientRect(), bounds = viewport.getBoundingClientRect();
    const margin = 10;
    const shift = (start: number, end: number, lo: number, hi: number) => {
      if (start < lo || end - start > hi - lo) return lo - start;
      return end > hi ? hi - end : 0;
    };
    const dx = shift(control.left, control.right, bounds.left + margin, bounds.right - margin);
    const dy = shift(control.top, control.bottom, bounds.top + margin, bounds.bottom - margin);
    if (dx || dy) {
      // Read against the DOM's currently painted transform, not a queued Panzoom update.
      const { x, y, scale: z } = painted;
      camera.pan(x + dx / z, y + dy / z);
    }
  }, { signal });
  map.onclick = event => {
    if (!camera) return;
    if (event.detail === 0) { fitView(); return; }
    const r = mapArt.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const z = camera.getScale();
    const x = clamp((event.clientX - r.left) / r.width, 1) * extent.width;
    const y = clamp((event.clientY - r.top) / r.height, 1) * extent.height;
    panTo(viewport.clientWidth / (2 * z) - x, viewport.clientHeight / (2 * z) - y);
  };
  map.addEventListener('keydown', event => { if (keyPan(event, 160)) event.preventDefault(); }, { signal });

  const workspace = el('div', { class: 'result-canvas-workspace' }, el('div', {
    class: 'result-canvas-tools', role: 'group', 'aria-label': '画布视图操作',
  }, selection, smaller, scale, larger, home, fit, boxMode, align, reset), actionState, viewport,
  el('div', { class: 'result-canvas-foot' }, el('p', { id: 'result-canvas-help', class: 'result-canvas-help' },
    '拖动浏览 · Ctrl + 滚轮缩放 · Shift + 拖动框选。视口聚焦后可用方向键移动、+/− 缩放、Home 回原点；缩略图可点按或用方向键定位。'), map));

  // The router first renders into a detached stage and commits it before the next frame.
  requestAnimationFrame(() => {
    if (!workspace.isConnected) return;
    camera = Panzoom(scene, {
      origin: '0 0', noBind: true, overflow: 'clip', cursor: 'inherit', touchAction: 'pan-y',
      minScale, maxScale, animate: false, silent: true,
      setTransform: (node: HTMLElement | SVGElement, frame: { x: number; y: number; scale: number }) => {
        if (signal.aborted || !workspace.isConnected || !camera) return;
        // Apply the frame as given. Panzoom updates its own x/y/scale synchronously and
        // then queues one frame per change, so the LAST queued frame always carries the
        // newest state. An earlier guard that dropped a frame when it disagreed with
        // camera.getPan() could therefore leave the DOM untransformed for good: the
        // following pan was clamped to the same position, produced no new frame, and
        // the zoom label changed while the artwork stayed still.
        const { x, y, scale: z } = frame;
        node.style.transform = `scale(${z}) translate(${x}px, ${y}px)`;
        painted = { x, y, scale: z };
        const step = 24 * Math.max(z, .5);
        viewport.style.setProperty('--rc-grid-step', `${step}px`);
        viewport.style.setProperty('--rc-grid-x', `${(x * z) % step}px`);
        viewport.style.setProperty('--rc-grid-y', `${(y * z) % step}px`);
        scheduleMap();
      },
    });
    const sizes = new ResizeObserver(() => { mapDirty = true; scheduleMap(); });
    sizes.observe(scene);
    sizes.observe(viewport);
    // Observe every row boundary: a shorter card can grow without changing the scene size.
    for (const tile of tiles) sizes.observe(tile.card);
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) byCard.get(entry.target as HTMLElement)?.setVisible(entry.isIntersecting);
    }, { root: viewport, rootMargin: '160px' });
    for (const [i, tile] of tiles.entries()) if (rows[i]!.image) visibility.observe(tile.card);
    const removed = new MutationObserver(() => {
      if (workspace.isConnected) return;
      stopDrag(false);
      lifecycle.abort();
      pending.length = 0;
      cancelAnimationFrame(mapFrame);
      sizes.disconnect();
      visibility.disconnect();
      removed.disconnect();
      camera?.destroy();
      camera?.resetStyle();
      camera = undefined;
    });
    for (let parent = workspace.parentElement; parent; parent = parent.parentElement)
      removed.observe(parent, { childList: true });
    scheduleMap();
  });
  return workspace;
}

export async function renderResultCanvas(target: HTMLElement, hash: string): Promise<void> {
  const heading = el('h2', { tabindex: '-1', 'data-route-focus': 'true' }, '项目成果画布');
  const status = el('p', { role: 'status', class: 'view-hint' });
  const page = el('section', { class: 'result-canvas' },
    el('div', { class: 'page-head' }, el('div', {}, heading,
      el('p', {}, '只读 · 选择、缩放和对齐仅在本次页面生效，刷新后归位；不修改原件或验收状态。'))), status);
  target.append(page);
  const state = (key: string, message: string) => { page.dataset.state = key; status.textContent = message; };
  const choose = () => el('a', { href: route }, '返回设计项目列表');
  const projectId = hash.slice(route.length + '?project='.length);
  if (hash !== route && (!id(projectId) || hash !== resultCanvasHash(projectId))) {
    state('invalid', '项目画布地址无效，未打开任何项目。');
    page.append(choose());
    return;
  }
  state('loading', '正在读取已登记项目…');
  try {
    const projects = await readProjects();
    if (hash === route) {
      const design = projects.filter(project => project.source === 'design');
      state(design.length ? 'choose-project' : 'no-project', design.length ? '请选择一个设计项目。' : '尚无已登记的设计项目。');
      if (design.length) {
        const list = el('ul', { class: 'list' });
        for (const project of design) list.append(el('li', {}, el('a', { href: resultCanvasHash(project.project_id) },
          project.display_name || project.project_id)));
        page.append(list);
      }
      page.append(el('a', { href: '#/handoffs' }, '打开任务交接'));
      return;
    }
    const project = projects.find(row => row.project_id === projectId);
    if (!project) {
      state('no-project', '链接中的项目不存在或不可访问，未切换到其他项目。');
      page.append(choose());
      return;
    }
    if (project.source !== 'design') throw new CanvasReadError('refused', '链接指向非设计项目。');
    heading.textContent += ` · ${project.display_name || projectId}`;
    state('loading', '正在读取本项目的任务与固定成果…');
    page.append(el('nav', { class: 'result-canvas-tools', 'aria-label': '成果画布导航' },
      choose(), el('a', { href: handoffHash(projectId) }, '返回本项目交接')));
    const rows = await readResults(projectId);
    const source = project.data_origin === 'test' ? '测试项目 · ' : project.data_origin === 'demo' ? '演示项目 · ' : '';
    state(rows.length ? 'ready' : 'empty', source + (rows.length ? `已读回 ${rows.length} 件固定成果。`
      : '本项目尚无已返回的设计成果。'));
    if (rows.length) page.append(resultBoard(projectId, rows));
  } catch (error) {
    if (error instanceof PageReadCancelledError) return;
    const message = errMsg(error);
    const refusal = error instanceof CanvasReadError && error.state === 'refused';
    if (message === 'PROJECT_NOT_FOUND') state('no-project', '本项目已不可访问，未切换到其他项目。');
    else state(refusal ? 'refused' : 'failed', (refusal ? '已拒绝载入：' : '成果画布读取失败：') + message);
    if (!page.querySelector('nav')) page.append(choose());
  }
}
