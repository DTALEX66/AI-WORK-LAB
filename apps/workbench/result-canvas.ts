// SPDX-License-Identifier: MIT
import { api, errMsg, PageReadCancelledError, WriteOutcomeUnknownError } from './workbench.js';
import { canvasCoordinate, canvasDigest, canvasPlacementLimit, layoutKey, readCanvasPresentation, writeCanvasPresentation,
  type CanvasPlacement, type CanvasPresentation, type CanvasReceipt } from './result-canvas-layout.js';
import { el } from './ui-primitives.js';
import Panzoom from './vendor/panzoom/panzoom.es.js';

const route = '#/result-canvas';
const id = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value) && value.length === 32;
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const digest = (value: unknown): value is string =>
  typeof value === 'string' && value.length === 71 && /^sha256:[0-9a-f]{64}$/.test(value);

interface Project { project_id: string; display_name: string; source: 'design' | 'work'; data_origin?: unknown; root_path?: unknown }
interface ImageRef { id: string; version_id: string; sha256: string }
interface VideoRef { role: 'returned_video'; media_type: 'video/mp4'; sha256:string; byte_size:number; duration_ms:number; width:number; height:number; codec:'h264'; inspection:'CONTAINER_PROBED' }
function validVideoRef(value: unknown): value is VideoRef {
  const bounded = (n: unknown, min: number, max: number) => typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max;
  return record(value) && value.role === 'returned_video' && value.media_type === 'video/mp4' && digest(value.sha256)
    && bounded(value.byte_size,16,8*1024*1024) && bounded(value.duration_ms,1,15*60*1000)
    && bounded(value.width,1,3840) && bounded(value.height,1,2160) && value.codec === 'h264' && value.inspection === 'CONTAINER_PROBED';
}
interface Result {
  id: string;
  task: string;
  contentHash: string | null;
  title: string;
  version: number;
  label: string;
  summary: string;
  image: ImageRef | null;
  video: boolean;
  videoRef: VideoRef | null;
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
const reviewHash = (project: string, result: Result) => '#/handoffs?' + new URLSearchParams({
  project, task: result.task, review: '1', focus: result.id,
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

export async function resolveUnifiedDesignProject(legacyId: string): Promise<string> {
  if (!id(legacyId)) throw new CanvasReadError('refused','旧项目编号无效。');
  const projects = await readProjects();
  const design = projects.filter(p => p.source === 'design');
  if (design.some(p => !id(p.root_path))) throw new CanvasReadError('failed','设计项目映射不完整。');
  const matches = design.filter(p => p.root_path === legacyId);
  if (matches.length !== 1) throw new CanvasReadError('refused', matches.length ? '此项目有重复映射，未打开目标。' : '未找到此项目的统一登记，未切换到其他项目。');
  return matches[0]!.project_id;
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
        const videoRef = validVideoRef(row.raw.returnedVideo) ? row.raw.returnedVideo : null;
        const video = videoRef !== null;
        if (image && video) throw new CanvasReadError('refused', '同一固定成果含有冲突的图片与视频原件引用。');
        const title = task.title;
        results.push({ id: row.result_id, task: taskId, title, version: i + 1,
          contentHash: canvasDigest(row.content_sha256) ? row.content_sha256 : null,
          label: text(row.raw.filename) || title, summary: text(row.raw.summary), image, video, videoRef,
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

async function readVideoStill(result: string, expected: VideoRef, alt: string, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const value=await api<unknown>('/v1/results/'+result+'?view=returned-video',undefined,{signal});
  if (!record(value) || value.result_id!==result || !validVideoRef(value.video) || typeof value.content_base64!=='string'
      || value.content_base64.length>4*Math.ceil((8*1024*1024)/3)) throw new Error('固定视频响应不完整或身份不符。');
  const actual=value.video;
  if (actual.sha256!==expected.sha256 || actual.byte_size!==expected.byte_size || actual.duration_ms!==expected.duration_ms
      || actual.width!==expected.width || actual.height!==expected.height) throw new Error('视频原件身份与固定版本不符。');
  const bytes=Uint8Array.from(atob(value.content_base64),byte=>byte.charCodeAt(0));
  if (bytes.length!==expected.byte_size) throw new Error('视频原件字节数不符。');
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if ('sha256:'+Array.from(hash,byte=>byte.toString(16).padStart(2,'0')).join('')!==expected.sha256) throw new Error('视频原件字节摘要不符。');
  if (signal.aborted) throw new Error('此版预览读取已取消。');
  const player=el('video',{preload:'auto'});player.muted=true;
  const url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
  try {
    await new Promise<void>((resolve,reject)=>{
      let timer:ReturnType<typeof setTimeout>;
      const dispose=()=>{clearTimeout(timer);player.removeEventListener('loadeddata',loaded);player.removeEventListener('error',failed);signal.removeEventListener('abort',aborted)};
      const loaded=()=>{dispose();resolve()};
      const failed=()=>{dispose();reject(new Error('浏览器无法解码该版原件。'))};
      const aborted=()=>{dispose();reject(new Error('此版预览读取已取消。'))};
      timer=setTimeout(failed,10000);
      player.addEventListener('loadeddata',loaded,{once:true});
      player.addEventListener('error',failed,{once:true});
      signal.addEventListener('abort',aborted,{once:true});
      if(signal.aborted){aborted();return}
      player.src=url;if(player.readyState>=2)loaded();
    });
    if(signal.aborted || player.readyState<2 || !Number.isFinite(player.duration) || player.duration<=0
      || player.videoWidth!==expected.width || player.videoHeight!==expected.height) throw new Error('未能核对该版的可解码画面。');
    // A leading black fade is often a poor board preview. Choose a bounded
    // source-relative sample timestamp instead of inventing a thumbnail.
    const sample=Math.min(1.25,player.duration/2);
    if(sample>0) await new Promise<void>((resolve,reject)=>{
      let timer:ReturnType<typeof setTimeout>;
      const cleanup=()=>{clearTimeout(timer);player.removeEventListener('seeked',ready);player.removeEventListener('error',failed);signal.removeEventListener('abort',failed)};
      const ready=()=>{cleanup();if(!signal.aborted&&player.readyState>=2&&Math.abs(player.currentTime-sample)<.125)resolve();else reject(new Error('指定静帧未读回。'))};
      const failed=()=>{cleanup();reject(new Error('指定静帧解码失败。'))};
      timer=setTimeout(failed,10000);player.addEventListener('seeked',ready,{once:true});player.addEventListener('error',failed,{once:true});signal.addEventListener('abort',failed,{once:true});
      if(signal.aborted){failed();return}try { player.currentTime=sample; } catch { failed(); }
    });
    if(signal.aborted || player.seeking || player.readyState<2) throw new Error('指定静帧未读回。');
    const scale=Math.min(1,480/Math.max(expected.width,expected.height));
    const canvas=el('canvas',{role:'img','aria-label':alt+' · '+player.currentTime.toFixed(3)+' 秒定位',dataset:{snapshotSeconds:player.currentTime.toFixed(3)},width:Math.max(1,Math.round(expected.width*scale)),height:Math.max(1,Math.round(expected.height*scale))});
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('浏览器无法创建固定静帧预览。');
    ctx.drawImage(player,0,0,canvas.width,canvas.height);return canvas;
  } finally {player.pause();player.removeAttribute('src');player.load();URL.revokeObjectURL(url)}
}
const missingPreview = new Set(['RESULT_NOT_FOUND', 'RESULT_PREVIEW_ABSENT', 'RETURNED_ASSET_UNREADABLE','VIDEO_RETURN_NOT_REGISTERED','VIDEO_RETURN_UNREADABLE']);

function resultCard(project: string, result: Result, select: () => void,
    enqueue: (read: () => Promise<void>) => void, signal: AbortSignal) {
  const name = `${result.title} · 返回版本 v${result.version}`;
  const label = `${result.label} · v${result.version}`;
  const toggle = button(label, select, {
    class: 'result-canvas-select', 'aria-pressed': 'false',
    'aria-label': result.label === result.title ? `选择 ${label}` : `选择 ${label} · ${result.title}`,
  });
  const kind = result.image ? '图片' : result.video ? '视频' : '缺少可预览原件';
  const media = el('div', { class: 'result-canvas-media', dataset: { state: result.image || result.videoRef ? 'unread' : 'missing', ...(result.image || result.videoRef ? { previewSlot: '' } : {}) } });
  const status = el('p', { role: 'status' }, result.image ? '尚未读取此版图片。'
    : result.video ? '视频待核验；可读取固定静帧或进入审片。' : result.missing);
  const link = el('a', { href: handoffHash(project, result), 'aria-label': `${result.video ? '审片' : '固定成果记录'} · ${name}` },
    result.video ? '进入固定版本审片' : '查看固定成果记录');
  const card = el('article', { class: 'result-canvas-card', 'aria-label': name, dataset: { resultId: result.id } },
    toggle, media, el('small', {class:'result-canvas-caption'}, el('span',{class:'result-canvas-task-name'}, result.title + ' · '), el('span',{class:'result-canvas-kind'},kind)), link,
    ...(result.summary ? [el('details', {class:'result-canvas-summary'}, el('summary', {}, '交付说明'), el('p', {}, result.summary))] : []));
  media.append(status);
  let visible = true;
  let release = () => {};
  if (result.image || result.videoRef) {
    const imageRef = result.image, videoRef = result.videoRef;
    const kindName = imageRef ? '图片' : '视频静帧';
    const preview = button('读取本版' + kindName, () => {
      if (preview.getAttribute('aria-disabled') === 'true') return;
      preview.setAttribute('aria-disabled', 'true');
      media.dataset.state = 'loading';
      status.textContent = '正在读取并核对此版原件…';
      enqueue(async () => {
        try {
          const image = imageRef ? await readImage(result.id, imageRef, `${name}的固定图片`, signal) : await readVideoStill(result.id, videoRef!, `${name}已核验视频的解码静帧`, signal);
          if (!media.isConnected || signal.aborted) return;
          media.dataset.previewSlot = '';
          media.prepend(image);
          media.dataset.state = 'ready';
          status.textContent = imageRef ? '已核对图片原件。' : '已核验固定视频；'+image.dataset.snapshotSeconds+' 秒定位预览，非专业验收。';
          setPreviewLabel('本版' + kindName + '已读取');
          release();
        } catch (error) {
          if (!media.isConnected || signal.aborted) return;
          const missing = missingPreview.has(errMsg(error));
          media.dataset.state = missing ? 'missing' : 'failed';
          status.textContent = (missing ? '此版登记的媒体原件缺失或不可读。' : '此版媒体读取或核验失败。')
            + ' 未显示替代文件。';
          setPreviewLabel('重试读取本版' + kindName);
          preview.removeAttribute('aria-disabled');
        }
      });
    }, { 'data-canvas-action': imageRef ? 'read-image' : 'read-video-still' });
    const setPreviewLabel = (value: string) => {
      preview.textContent = value;
      preview.setAttribute('aria-label', `${value} · ${name}`);
    };
    release = () => {
      if (visible || media.dataset.state !== 'ready' || card.contains(document.activeElement)) return;
      const image = media.querySelector('img');
      image?.removeAttribute('src');
      image?.remove();
      const canvas=media.querySelector('canvas');if(canvas){canvas.width=canvas.height=0;canvas.remove()}
      media.dataset.state = 'released';
      status.textContent = '已释放视野外的预览；可重新读取并核对。';
      setPreviewLabel('重新读取本版' + kindName);
      preview.removeAttribute('aria-disabled');
    };
    card.addEventListener('focusout', () => queueMicrotask(release));
    setPreviewLabel('读取本版' + kindName);
    media.append(preview);
  }
  return { card, toggle, setVisible: (value: boolean) => { visible = value; release(); } };
}

/** Fixed result metadata only; byte-read and review still use their established actions. */
function resultSelectionFacts(project: string, rows: Result[], selected: ReadonlySet<string>): HTMLElement {
  const chosen = rows.filter(row => selected.has(row.id));
  if (!chosen.length) return el('div', { class: 'rc-inspector-empty' },
    el('strong', {}, '选择固定成果'),
    el('p', {}, '在画布选择一个版本，可核对它的所属任务、登记媒体与固定身份。不改变审批状态。'));
  const fact = (label: string, content: string) => el('div', {}, el('dt', {}, label), el('dd', {}, content));
  return el('div', { class: 'rc-inspector-list' }, ...chosen.map(row => {
    const media = row.image ? '已登记图片'
      : row.videoRef ? '已登记 MP4 · ' + row.videoRef.width + ' × ' + row.videoRef.height
        + ' · ' + (row.videoRef.duration_ms/1000).toFixed(3) + ' 秒' : row.missing;
    // Keep the compact review panel useful without opening the complete identity ledger.
    // A prefix is only a visual hint; the exact IDs and hashes remain in the disclosure.
    const mediaHash = row.image?.sha256 ?? row.videoRef?.sha256;
    const mediaFixed = digest(mediaHash);
    const compactDigest = mediaFixed ? mediaHash.slice(7) : canvasDigest(row.contentHash) ? row.contentHash.replace(/^sha256:/,'') : undefined;
    return el('section', { class: 'rc-inspector-result', dataset: { fixedResult: row.id } },
      el('header', {}, el('span', { class: 'rc-version-badge' }, 'v' + row.version),
        el('strong', {}, row.label)),
      el('dl', {}, fact('所属任务', row.title), fact('登记媒介', media),
        ...(compactDigest ? [el('div', { class: 'rc-compact-digest' },
          el('dt', {}, mediaFixed ? '媒体摘要' : '成果摘要'),
          el('dd', {}, compactDigest.slice(0,12) + '…'))] : [])),
      el('details', { class: 'rc-fixed-identity' }, el('summary', {}, '固定编号与摘要'),
        el('dl', {}, fact('成果 ID',row.id), fact('成果内容摘要',row.contentHash || '未读回'),
          ...(row.image ? [fact('媒体版本',row.image.version_id),fact('媒体摘要',row.image.sha256)]
            : row.videoRef ? [fact('媒体摘要',row.videoRef.sha256)] : []))),
      ...(row.summary ? [el('details', { class: 'rc-fixed-summary' }, el('summary', {}, '交付说明'), el('p', {}, row.summary))] : []),
      el('div', { class: 'actions' },
        el('a', { class: 'primary-btn', href: reviewHash(project,row) }, row.video ? '进入专注审片' : '进入固定版本评审'),
        el('a', { class: 'ghost-btn', href: handoffHash(project,row) }, row.video ? '进入固定版本审片' : '打开固定成果记录')));
  }));
}

function createResultGroups(rows: Result[]) {
  const root=el('div',{class:'result-canvas-groups','aria-label':'按所属任务查看固定成果'});
  const groups=new Map<string,{section:HTMLElement;grid:HTMLElement;count:HTMLElement;total:number}>();
  for(const row of rows){
    let g=groups.get(row.task);
    if(!g){
      const count=el('span',{class:'result-canvas-group-count'});
      const grid=el('div',{class:'result-canvas-grid'});
      const section=el('section',{class:'result-canvas-group',dataset:{taskId:row.task},'aria-label':row.title||'未命名任务'},
        el('header',{class:'result-canvas-group-head'},el('h3',{},row.title||'未命名任务'),count),grid);
      g={section,grid,count,total:0};groups.set(row.task,g);root.append(section);
    }
    g.total++;
  }
  return {root,place(cards:ReadonlyMap<string,HTMLElement>,selected:ReadonlySet<string>,aligned:HTMLElement,alignmentActive:boolean,destination?:(row:Result,card:HTMLElement)=>HTMLElement|null){
    const remaining=new Map<string,number>();
    for(const row of rows){
      const card=cards.get(row.id)!;const g=groups.get(row.task)!;
      const floating=destination?.(row,card);
      if(alignmentActive&&selected.has(row.id))aligned.append(card);
      else if(floating)floating.append(card);
      else {g.grid.append(card);remaining.set(row.task,(remaining.get(row.task)??0)+1);}
    }
    for(const [task,g] of groups){
      const visible=remaining.get(task)??0;g.section.hidden=visible===0;
      g.count.textContent=visible===g.total?`${g.total} 个固定版本`:`${visible}/${g.total} 个固定版本 · 其余在${alignmentActive?'对齐区':'固定摆放区'}`;
      g.section.style.setProperty('--rc-group-cols',String(Math.min(3,Math.max(1,visible))));
    }
  }};
}
const localCanvasDrafts = new Map<string, { base: number; layout: CanvasPresentation }>();

const imageBatchLimit = 8;
type BatchImageCandidate = { id: string; selected: boolean; image: boolean; visible: boolean; state: string; blocked: boolean };
function chooseCanvasImageBatch(rows: readonly BatchImageCandidate[]) {
  const chosen = rows.filter(row => row.selected);
  const eligible = chosen.filter(row => row.image && row.visible);
  const pending = eligible.filter(row => !row.blocked && row.state !== 'ready' && row.state !== 'loading');
  return {
    pending: pending.length <= imageBatchLimit ? pending.map(row => row.id) : [],
    overLimit: pending.length > imageBatchLimit, available: pending.length, skipped: chosen.length - pending.length,
  };
}
function resultBoard(project: string, rows: Result[], initial: CanvasReceipt | string): HTMLElement {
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
  const batchStatus = el('p', { class: 'result-canvas-batch-status', role: 'status', 'aria-live': 'polite' });
  let batchActive = false;
  const aligned = el('div', { class: 'result-canvas-grid' });
  const alignment = el('section', { class: 'result-canvas-alignment', hidden: '', 'aria-label': '本次临时对齐区' },
    el('h3', {}, '本次临时对齐'), aligned);
  const groups=createResultGroups(rows);
  const placed = el('div', { class: 'result-canvas-placed', 'aria-label': '固定摆放的成果' });
  const scene = el('div', { class: 'result-canvas-scene' }, alignment, groups.root, placed);
  const box = el('div', { class: 'result-canvas-box', hidden: '', 'aria-hidden': 'true' });
  const viewport = el('div', { class: 'result-canvas-view', tabindex: 0, role: 'region',
    'aria-label': '项目成果画布视口', 'aria-describedby': 'result-canvas-help', dataset: { mode: 'pan' } }, scene, box);
  const inspectorContent = el('div', { class: 'rc-inspector-content' });
  const inspectorCount = el('small', { 'aria-live': 'polite' }, '未选择');
  const clearInspectorSelection = button('清除选择', () => {
    selected.clear();
    for (const tile of tiles) tile.toggle.setAttribute('aria-pressed', 'false');
    refreshTools();
    viewport.focus({ preventScroll: true });
  }, { hidden: '' });
  const inspector = el('aside', { class: 'result-canvas-inspector', 'aria-label': '固定成果检视器', hidden: '' },
    el('header', { class: 'rc-inspector-heading' }, el('div', {}, el('h3', {}, '成果检视'), inspectorCount), clearInspectorSelection),
    inspectorContent);
  const inspectToggle = button('成果检视', () => setInspectorOpen(inspector.hidden), {
    'data-canvas-action': 'inspector', 'aria-expanded': 'false' });
  function setInspectorOpen(open: boolean): void {
    const hadFocus = inspector.contains(document.activeElement);
    inspector.hidden = !open;
    inspectToggle.setAttribute('aria-expanded', String(open));
    inspectToggle.textContent = open ? '隐藏检视器' : '成果检视';
    if (!open && hadFocus) inspectToggle.focus({ preventScroll: true });
  }
  let inspectorKey: string | null = null;
  const refreshTools = () => {
    selection.textContent = selected.size ? `已选择 ${selected.size} 件` : '未选择成果';
    align.disabled = selected.size < 2;
    readSelectedImages.disabled = batchActive || !rows.some(row => selected.has(row.id) && Boolean(row.image));
    const key = [...selected].sort().join(',');
    if (key !== inspectorKey) {
      if (selected.size && !inspectorKey) setInspectorOpen(true);
      else if (!selected.size && inspectorKey) setInspectorOpen(false);
      inspectorKey = key;
      inspectorCount.textContent = selected.size ? '已选择 ' + selected.size + ' 件' : '未选择';
      clearInspectorSelection.hidden = selected.size === 0;
      inspectorContent.replaceChildren(resultSelectionFacts(project,rows,selected));
    }
    refreshPresentationTools();
  };
  const tiles = rows.map(row => resultCard(project, row, () => {
    if (!selected.delete(row.id)) selected.add(row.id);
    byId.get(row.id)?.toggle.setAttribute('aria-pressed', String(selected.has(row.id)));
    refreshTools();
  }, enqueue, signal));
  const cards=new Map(rows.map((r,i)=>[r.id,tiles[i]!.card]));
  const byId = new Map(rows.map((row, i) => [row.id, tiles[i]!]));
  const byCard = new Map(tiles.map(tile => [tile.card, tile]));
  // User-triggered batch of existing fixed-image reads. No new endpoint, no implicit selection, no video reads.
  const readSelectedImages = button('读取所选图片', () => {
    if (signal.aborted || batchActive) return;
    const view = viewport.getBoundingClientRect();
    const picks = rows.map(row => {
      const card = byId.get(row.id)!.card, rect = card.getBoundingClientRect();
      const media = card.querySelector<HTMLElement>('.result-canvas-media');
      const read = card.querySelector<HTMLButtonElement>('[data-canvas-action="read-image"]');
      return {id: row.id, selected: selected.has(row.id), image: Boolean(row.image),
        visible: !card.closest('[hidden]') && rect.width > 0 && rect.height > 0 &&
          rect.right > view.left && rect.left < view.right && rect.bottom > view.top && rect.top < view.bottom,
        state: media?.dataset.state ?? 'missing', blocked: !read || read.getAttribute('aria-disabled') === 'true'};
    });
    const pick = chooseCanvasImageBatch(picks);
    if (pick.overLimit) {
      batchStatus.textContent = '可读的所选可见图片有 ' + pick.available + ' 张；一次最多 ' + imageBatchLimit + ' 张，请缩小选择。';
      return;
    }
    if (!pick.pending.length) {
      batchStatus.textContent = '所选可见图片无需读取，或尚未选择可读图片。未读取视野外图片和视频。';
      return;
    }
    const entries = pick.pending.map(id => {
      const card = byId.get(id)!.card;
      return { media: card.querySelector<HTMLElement>('.result-canvas-media')!,
        read: card.querySelector<HTMLButtonElement>('[data-canvas-action="read-image"]')! };
    });
    batchActive = true; refreshTools();
    const skipped = pick.skipped ? '；另有 ' + pick.skipped + ' 项不需或不适合本次读取' : '';
    const observer = new MutationObserver(update);
    const abort = () => observer.disconnect();
    signal.addEventListener('abort', abort, { once: true });
    function update(): void {
      if (signal.aborted) return;
      const states = entries.map(entry => entry.media.dataset.state);
      if (states.some(value => value === 'loading')) {
        batchStatus.textContent = '正在核对 ' + entries.length + ' 张固定图片' + skipped + '。';
        return;
      }
      observer.disconnect(); signal.removeEventListener('abort', abort);
      batchActive = false;
      const count = (value: string) => states.filter(state => state === value).length;
      batchStatus.textContent = '本次读取：已核对 ' + count('ready') + ' 张，失败或缺失 ' +
        (count('failed') + count('missing')) + ' 张，已释放 ' + count('released') + ' 张' + skipped + '。';
      refreshTools();
    }
    for (const entry of entries) observer.observe(entry.media, {attributes:true,attributeFilter:['data-state']});
    for (const entry of entries) entry.read.click();
    update();
  }, { 'data-canvas-action': 'read-selected-images', title: '仅读取所选、当前可见、尚未读取的固定图片，一次最多8张；不读取视频' });
  const arrange = (alignSelection: boolean) => {
    const active = document.activeElement;
    groups.place(cards,selected,aligned,alignSelection,(row,card)=>{
      const point=positions.get(row.id);
      const floating=!alignSelection && Boolean(point && row.contentHash && point.content_sha256===row.contentHash && !unavailable.has(row.id));
      card.classList.toggle('result-canvas-card-placed',floating);
      card.style.left=floating&&point?point.x+'px':'';
      card.style.top=floating&&point?point.y+'px':'';
      return floating?placed:null;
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
  let extent = { left: 0, top: 0, width: 1, height: 1 };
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
        const s = surfaceBounds();
        extent = { left: s.left, top: s.top, width: s.right - s.left, height: s.bottom - s.top };
        mapArt.setAttribute('viewBox', `${extent.left} ${extent.top} ${extent.width} ${extent.height}`);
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
    const surface = surfaceBounds();
    const bound = (p: number, min: number, max: number, space: number) =>
      Math.max((pad - max * z) / z, Math.min((space - pad) / z - min, p));
    camera.pan(bound(x, surface.left, surface.right, viewport.clientWidth),
      bound(y, surface.top, surface.bottom, viewport.clientHeight));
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
    const s = surfaceBounds();
    const w = s.right - s.left, h = s.bottom - s.top;
    // Floating view controls are presentation chrome, not stored artwork positions.
    // Fit below the control so a readable top-right asset never sits under it.
    const topInset = floatingViewTools.getBoundingClientRect().height > 0 ?
      Math.ceil(Math.max(floatingViewTools.getBoundingClientRect().height, map.getBoundingClientRect().height)) + 16 : 0;
    const usableH = Math.max(1, viewport.clientHeight - topInset);
    const best = Math.min(1, (viewport.clientWidth - 16) / w, (usableH - 16) / h);
    const z = Math.max(minScale, best);
    camera.zoom(z);
    panTo((viewport.clientWidth / z - w) / 2 - s.left, (usableH / z - h) / 2 - s.top + topInset / z, z);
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
  // Initialize after the presentation controls and their state exist.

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
        || !(event.target instanceof Element) || event.target.closest('button,a,input,select,textarea,summary,[contenteditable]')) return;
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
    const x = extent.left + clamp((event.clientX - r.left) / r.width, 1) * extent.width;
    const y = extent.top + clamp((event.clientY - r.top) / r.height, 1) * extent.height;
    panTo(viewport.clientWidth / (2 * z) - x, viewport.clientHeight / (2 * z) - y);
  };
  map.addEventListener('keydown', event => { if (keyPan(event, 160)) event.preventDefault(); }, { signal });

  const presentationStatus = el('span', { role: 'status', class: 'result-canvas-layout-state' });
  const staleSummary = el('p', { hidden: '', class: 'result-canvas-layout-stale' });
  const positions = new Map<string, CanvasPlacement>();
  const byResult = new Map(rows.map(row => [row.id, row]));
  let loaded: CanvasReceipt | null = typeof initial === 'string' ? null : initial;
  let unavailable = new Set<string>();
  let pendingLayout = false, conflict = false;
  let baseline = '';
  function surfaceBounds() {
    let left = 0, top = 0, right = Math.max(1, scene.offsetWidth), bottom = Math.max(1, scene.offsetHeight);
    for (const point of positions.values()) {
      const card = byId.get(point.result_id)?.card;
      if (!card?.classList.contains('result-canvas-card-placed')) continue;
      left = Math.min(left, point.x); top = Math.min(top, point.y);
      right = Math.max(right, point.x + card.offsetWidth + 16);
      bottom = Math.max(bottom, point.y + card.offsetHeight + 16);
    }
    return { left, top, right, bottom };
  }
  function oneSelected(): Result | undefined {
    return selected.size === 1 ? byResult.get(selected.values().next().value!) : undefined;
  }
  function markStatus(message: string): void {
    presentationStatus.textContent = message;
  }
  function paintUnavailable(): void {
    staleSummary.hidden = !unavailable.size;
    staleSummary.textContent = unavailable.size ? `${unavailable.size} 个固定位置的原版已不可用；未替换为新版。` : '';
    dropMissing.hidden = !unavailable.size;
  }
  function setPlacements(receipt: CanvasReceipt | null, draft?: CanvasPresentation): void {
    positions.clear();
    unavailable = new Set(receipt?.unavailable_placements.map(item => item.result_id) ?? []);
    for (const point of draft?.placements ?? receipt?.layout.placements ?? []) {
      positions.set(point.result_id, { ...point });
      if (byResult.get(point.result_id)?.contentHash !== point.content_sha256) unavailable.add(point.result_id);
    }
    paintUnavailable();
  }
  function applyCamera(value: CanvasPresentation['camera']): void {
    if (!camera) return;
    if (!value) { homeView(); return; }
    const zoom = value.zoom_bp / 10000;
    camera.zoom(zoom);
    panTo(value.x, value.y, zoom);
    updateScale();
  }
  function snapshot(): CanvasPresentation {
    const view = camera?.getPan() ?? { x: 0, y: 0 };
    return {
      camera: { x: canvasCoordinate(view.x), y: canvasCoordinate(view.y),
        zoom_bp: Math.round((camera?.getScale() ?? 1) * 10000) },
      placements: Array.from(positions.values()).map(point => ({ ...point })),
    };
  }
  function savedStatus(receipt: CanvasReceipt): string {
    return receipt.revision ? '已恢复固定布局 · 修订 ' + receipt.revision : '尚未保存固定布局。';
  }
  const movePosition = (dx: number, dy: number) => {
    const row = oneSelected();
    if (!row?.contentHash) return;
    const old = positions.get(row.id);
    if (!old && positions.size >= canvasPlacementLimit) {
      markStatus('固定位置已达 60 件；先移除一个位置。');
      return;
    }
    const bounds = byId.get(row.id)!.card.getBoundingClientRect();
    const origin = scene.getBoundingClientRect();
    const x = old?.x ?? (bounds.left - origin.left) / painted.scale;
    const y = old?.y ?? (bounds.top - origin.top) / painted.scale;
    positions.set(row.id, { result_id: row.id, content_sha256: row.contentHash,
      x: canvasCoordinate(x + dx), y: canvasCoordinate(y + dy) });
    unavailable.delete(row.id);
    arrange(false);
    paintUnavailable();
    refreshPresentationTools();
    markStatus('固定位置已改，尚未保存。');
  };
  const goLeft = button('左移', () => movePosition(-32, 0), { 'aria-label': '固定位置左移' });
  const goRight = button('右移', () => movePosition(32, 0), { 'aria-label': '固定位置右移' });
  const goUp = button('上移', () => movePosition(0, -32), { 'aria-label': '固定位置上移' });
  const goDown = button('下移', () => movePosition(0, 32), { 'aria-label': '固定位置下移' });
  const pin = button('固定当前卡位置', () => movePosition(0, 0));
  const unpin = button('取消固定位置', () => {
    const row = oneSelected();
    if (!row) return;
    positions.delete(row.id);
    unavailable.delete(row.id);
    arrange(false); paintUnavailable(); refreshPresentationTools();
    markStatus('已移除此固定位置，尚未保存。');
  });
  const dropMissing = button('移除不可用位置', () => {
    for (const id of unavailable) positions.delete(id);
    unavailable.clear();
    arrange(false); paintUnavailable(); refreshPresentationTools();
    markStatus('已移除不可用的固定位置，尚未保存。');
  }, { hidden: '' });
  const savePresentation = button('保存画布布局', () => { void saveBoard(); });
  const loadPresentation = button('重新读取已保存布局', () => { void reloadBoard(); });
  function refreshPresentationTools(): void {
    const row = oneSelected();
    for (const control of [pin, goLeft, goRight, goUp, goDown]) control.disabled = !row?.contentHash || pendingLayout;
    unpin.disabled = !row || !positions.has(row.id) || pendingLayout;
    reapplyDraft.hidden = !loaded || !remembered || remembered.base === loaded.revision;
    dropMissing.disabled = pendingLayout;
    savePresentation.disabled = !loaded || pendingLayout || conflict || unavailable.size > 0;
    loadPresentation.disabled = pendingLayout;
  }
  function startStored(receipt: CanvasReceipt, draft?: CanvasPresentation): void {
    loaded = receipt;
    conflict = false;
    setPlacements(receipt);
    arrange(false);
    applyCamera(receipt.layout.camera);
    baseline = layoutKey(snapshot());
    if (draft) {
      setPlacements(receipt, draft);
      arrange(false);
      applyCamera(draft.camera);
      markStatus('已找回本窗口未保存草稿；服务器未被写入。');
    } else {
      markStatus(savedStatus(receipt));
    }
    refreshPresentationTools();
  }
  async function reloadBoard(): Promise<void> {
    if (pendingLayout) return;
    if (baseline && layoutKey(snapshot()) !== baseline
        && !window.confirm('重新读取会舍弃当前未保存的摆放与视角，继续吗？')) return;
    pendingLayout = true;
    refreshPresentationTools();
    try {
      const receipt = await readCanvasPresentation(project, signal);
      if (!signal.aborted) { localCanvasDrafts.delete(project); startStored(receipt); }
    } catch (error) {
      if (!signal.aborted) markStatus('布局未读回：' + errMsg(error));
    } finally {
      pendingLayout = false; refreshPresentationTools();
    }
  }
  async function saveBoard(): Promise<void> {
    if (!loaded || pendingLayout || conflict || unavailable.size) return;
    const expected = loaded.revision;
    const proposed = snapshot();
    const key = layoutKey(proposed);
    pendingLayout = true;
    markStatus('正在保存当前视角与固定成果位置…');
    refreshPresentationTools();
    function finish(receipt: CanvasReceipt) {
      if (layoutKey(receipt.layout) !== key || receipt.revision < expected || receipt.unavailable_placements.length)
        throw new Error('保存回执内容与本次布局不符。');
      loaded = receipt;
      baseline = key;
      if (!signal.aborted && layoutKey(snapshot()) === key) {
        localCanvasDrafts.delete(project);
        markStatus('布局已保存 · 修订 ' + receipt.revision);
      } else if (!signal.aborted) {
        markStatus('本次布局已保存；其后还有未保存的更改。');
      } else if (layoutKey(localCanvasDrafts.get(project)?.layout ?? proposed) === key) {
        localCanvasDrafts.delete(project);
      }
    }
    try {
      finish(await writeCanvasPresentation(project, expected, proposed));
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof WriteOutcomeUnknownError) {
        conflict = true; // No blind retry while the outcome remains pending.
        try {
          finish(await readCanvasPresentation(project, signal));
          conflict = false;
        } catch {
          markStatus('保存结果待核对，草稿仍在。请先重新读取，不会自动重发。');
        }
      } else {
        const message = errMsg(error);
        conflict = message.includes('CANVAS_REVISION_CONFLICT') || message.includes('回执内容');
        markStatus(conflict ? '布局可能已变化，当前草稿未被覆盖。请先重新读取。' : '未收到成功保存回执：' + message);
      }
    } finally {
      pendingLayout = false; refreshPresentationTools();
    }
  }
  const remembered = localCanvasDrafts.get(project);
  const startingDraft = remembered && loaded && remembered.base === loaded.revision ? remembered.layout : undefined;
  const reapplyDraft = button('重新应用本窗口草稿', () => {
    if (!loaded || !remembered) return;
    const draft = remembered.layout;
    if (!window.confirm('把旧草稿应用到当前画布？不会自动保存。')) return;
    startStored(loaded, draft);
  }, { hidden: '' });
  const controls = el('details', { class: 'result-canvas-layout-controls' },
    el('summary', {}, '固定摆放与保存'), el('div', { class: 'result-canvas-layout-actions' },
      el('div', { role: 'group', 'aria-label': '所选成果的位置' }, pin, goLeft, goRight, goUp, goDown, unpin),
      el('div', { role: 'group', 'aria-label': '保存与恢复布局' }, savePresentation, loadPresentation, reapplyDraft, dropMissing)),
    presentationStatus, staleSummary);
  setPlacements(loaded, startingDraft);
  if (loaded) markStatus(savedStatus(loaded));
  else markStatus('布局未读回，仍可浏览固定成果：' + initial);
  arrange(false); refreshTools(); updateScale();
  window.addEventListener('beforeunload', event => {
    if (!baseline || layoutKey(snapshot()) === baseline) return;
    event.preventDefault();
    event.returnValue = '';
  }, { signal });

  const floatingViewTools = el('div', {class:'result-canvas-floating-tools', role:'group','aria-label':'画布浮动缩放'},
    el('div', { class: 'rc-tools-cluster', role: 'group', 'aria-label': '缩放' }, smaller, scale, larger),
    el('div', { class: 'rc-tools-cluster', role: 'group', 'aria-label': '视口定位' }, home, fit));
  const workspace = el('div', { class: 'result-canvas-workspace' }, el('div', {
    class: 'result-canvas-tools', role: 'group', 'aria-label': '画布视图操作',
  }, selection,
    el('div', { class: 'rc-tools-cluster', role: 'group', 'aria-label': '选择与视图排列' }, boxMode, align, reset, inspectToggle),
    readSelectedImages), el('div', { class: 'result-canvas-feedback' }, actionState, batchStatus), controls, el('div', { class: 'result-canvas-stage' }, viewport, floatingViewTools, map, inspector),
  el('div', { class: 'result-canvas-foot' }, el('p', { id: 'result-canvas-help', class: 'result-canvas-help' },
    '拖动浏览 · Ctrl + 滚轮缩放 · Shift + 拖动框选。视口聚焦后可用方向键移动、+/− 缩放、Home 回原点；缩略图可点按或用方向键定位。')));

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
    if (loaded) startStored(loaded, startingDraft);
    else baseline = layoutKey(snapshot());
    const sizes = new ResizeObserver(() => { mapDirty = true; scheduleMap(); });
    sizes.observe(scene);
    sizes.observe(viewport);
    // Observe every row boundary: a shorter card can grow without changing the scene size.
    for (const tile of tiles) sizes.observe(tile.card);
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) byCard.get(entry.target as HTMLElement)?.setVisible(entry.isIntersecting);
    }, { root: viewport, rootMargin: '160px' });
    for (const [i, tile] of tiles.entries()) if (rows[i]!.image || rows[i]!.videoRef) visibility.observe(tile.card);
    const removed = new MutationObserver(() => {
      if (workspace.isConnected) return;
      stopDrag(false);
      if (loaded && baseline && layoutKey(snapshot()) !== baseline) {
        if (localCanvasDrafts.size >= 10) localCanvasDrafts.delete(localCanvasDrafts.keys().next().value!);
        localCanvasDrafts.set(project, { base: loaded.revision, layout: snapshot() });
      }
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
    el('div', { class: 'page-head creative-canvas-head' }, el('div', {},
      el('small', { class: 'creative-canvas-kicker' }, '创意制作 / 外部成果'), heading,
      el('p', {}, '成果保留原版本；临时对齐不会写入，固定摆放和视角需要明确保存。'))), status);
  target.append(page);
  const state = (key: string, message: string) => { page.dataset.state = key; status.textContent = message; };
  const choose = () => el('a', { href: route }, '返回设计项目列表');
  const start = (title: string, detail: string, entries: [string,string][]) => el('section', { class: 'result-canvas-entry' },
    el('div', { class: 'rc-empty-mark', 'aria-hidden': 'true' }, '▦'),
    el('div', {}, el('h3', {}, title), el('p', {}, detail),
      el('div', { class: 'actions' }, ...entries.map(([href,label],i) => el('a', { href, class: i === 0 ? 'primary-btn' : 'ghost-btn' }, label)))));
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
        const list = el('ul', { class: 'list rc-project-list' });
        for (const project of design) list.append(el('li', {}, el('a', { href: resultCanvasHash(project.project_id) },
          el('span', { class: 'rc-project-symbol', 'aria-hidden': 'true' }, '▦'),
          el('strong', {}, project.display_name || project.project_id),
          el('small', {}, '打开成果画布'), el('span', { 'aria-hidden':'true' }, '↗'))));
        page.append(list, el('a', { href: '#/handoffs', class: 'ghost-btn' }, '打开任务交接'));
      } else page.append(start('从设计项目开始', '成果画布只收录任务交接返回的文件与固定版本。先建立设计项目或打开交接，不创建示例作品。',
        [['#/projects','查看项目'],['#/handoffs','打开任务交接']]));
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
    page.append(el('nav', { class: 'result-canvas-tools creative-canvas-links', 'aria-label': '成果画布导航' },
      choose(), el('a', { href: handoffHash(projectId) }, '返回本项目交接')));
    const rows = await readResults(projectId);
    const source = project.data_origin === 'test' ? '测试项目 · ' : project.data_origin === 'demo' ? '演示项目 · ' : '';
    state(rows.length ? 'ready' : 'empty', source + (rows.length ? `已读回 ${rows.length} 件固定成果。`
      : '本项目尚无已返回的设计成果。'));
    const layout = await readCanvasPresentation(projectId).catch((error: unknown) => {
      if (error instanceof PageReadCancelledError) throw error;
      return errMsg(error);
    });
    if (rows.length || typeof layout !== 'string' && layout.revision > 0) page.append(resultBoard(projectId, rows, layout));
    else {
      page.append(start('等待第一份真实成果', '本项目已读回且暂无成果。交接专业工具制作的文件后，在这里选择固定版本进行核对或审片。',
        [[handoffHash(projectId),'返回本项目交接']]));
      if (typeof layout === 'string') page.append(el('p', { role: 'status' }, '画布布局未读回：' + layout));
    }
  } catch (error) {
    if (error instanceof PageReadCancelledError) return;
    const message = errMsg(error);
    const refusal = error instanceof CanvasReadError && error.state === 'refused';
    if (message === 'PROJECT_NOT_FOUND') state('no-project', '本项目已不可访问，未切换到其他项目。');
    else state(refusal ? 'refused' : 'failed', (refusal ? '已拒绝载入：' : '成果画布读取失败：') + message);
    if (!page.querySelector('nav')) page.append(choose());
  }
}
