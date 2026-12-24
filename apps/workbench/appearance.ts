// SPDX-License-Identifier: MIT
// Local visual preferences only. Do not couple this module to a project, route, or service.
import { el } from './ui-primitives.js';

const STORAGE_KEY = 'aiwork:appearance:v1';
const SCHEMA = 'aiwork.appearance';
const MAX_THEMES = 5;
const MAX_SOURCE = 3 * 1024 * 1024;
const MAX_IMAGE = 220 * 1024; // data URL characters, including base64 overhead
const MAX_CONFIG = (MAX_THEMES + 1) * MAX_IMAGE + 16 * 1024;
const JPEG_URL = 'data:image/jpeg;base64,';
const HEX = /^#[0-9a-f]{6}$/i;
const choices = {
  preset: { pearl: '珍珠白橙（默认）', graphite: '深石墨（专业审稿）', paper: '雾白' },
  background: { solid: '纯色', gradient: '渐变', image: '本地图片' },
  font: { '13': '13 px', '14': '14 px', '15': '15 px', '16': '16 px' },
  density: { compact: '紧凑', standard: '标准', comfortable: '舒展' },
  radius: { square: '方正', soft: '适中', round: '柔和' },
  shadow: { none: '无', subtle: '轻', medium: '中' },
  motion: { off: '关闭', subtle: '轻', standard: '标准' },
  review: { black: '近黑', charcoal: '深灰', gray: '中灰' },
} as const;

type ChoiceKey = keyof typeof choices;
type ColorKey = 'shell' | 'gradient' | 'nav' | 'side' | 'panel' | 'workspace' | 'accent';
const colors: Record<ColorKey, string> = {
  shell: '外壳底色', gradient: '渐变终点', nav: '顶栏', side: '侧栏',
  panel: '面板', workspace: '工作区', accent: '强调色',
};
type Theme = { [K in ChoiceKey]: keyof typeof choices[K] } & Record<ColorKey, string> & { image?: string };
type SavedTheme = { name: string; theme: Theme };
type Config = { schema: typeof SCHEMA; version: 1; active: Theme; themes: SavedTheme[] };
const palettes = {
  // 2026-12-22 owner 视觉决策：默认改为中性珍珠白 + 活力橙；深石墨降级为可选的
  // 专业审稿预设。色值按实际叠色实算过（见 .project-local/phase1-20261222-refine/
  // contrast-check.mjs），语义文字在所有不透明底色上 >= 4.5:1。
  pearl: {
    shell: '#f5f6f8', gradient: '#fff1e8', nav: '#ffffff', side: '#fbfcfd',
    panel: '#ffffff', workspace: '#f3f5f7', accent: '#f47c32', inkTarget: '#b3490f',
    text: '#211f1c', muted: '#625b51', line: '#dce1e6',
    success: '#1f6b4c', warning: '#8a5a00', danger: '#b3261e', info: '#1f5fa8',
  },
  graphite: {
    shell: '#151619', gradient: '#272a30', nav: '#151619', side: '#191b1f',
    panel: '#202227', workspace: '#101216', accent: '#eaa16f', inkTarget: '#f4a477',
    text: '#f1f2f4', muted: '#b6bbc5', line: '#3d4149',
    success: '#92d5b6', warning: '#edc47d', danger: '#ffadb4', info: '#a9c7ed',
  },
  paper: {
    shell: '#eeece8', gradient: '#dedbd6', nav: '#f7f6f4', side: '#eceae6',
    panel: '#fcfbf9', workspace: '#f2f0ed', accent: '#8b452a', inkTarget: '#8b452a',
    text: '#25272b', muted: '#52555d', line: '#cbc8c2',
    success: '#21624b', warning: '#785017', danger: '#933749', info: '#345981',
  },
};

function preset(p: Theme['preset'] = 'pearl'): Theme {
  const { shell, gradient, nav, side, panel, workspace, accent } = palettes[p];
  return { preset: p, shell, gradient, nav, side, panel, workspace, accent, background: 'solid',
    font: '14', density: 'standard', radius: 'soft', shadow: 'subtle', motion: 'standard', review: 'charcoal' };
}
function config(active = preset(), themes: SavedTheme[] = []): Config {
  return { schema: SCHEMA, version: 1, active, themes };
}

function channels(hex: string): number[] {
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
}
function rgbHex(rgb: number[]): string {
  return '#' + rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('');
}
function mix(from: string, to: string, ratio: number): string {
  const end = channels(to);
  return rgbHex(channels(from).map((channel, i) => channel + (end[i] - channel) * ratio));
}
type ContrastColor = string | number[];
function luminance(color: ContrastColor): number {
  const [r, g, b] = (typeof color === 'string' ? channels(color) : color).map((byte) => {
    const n = byte / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: ContrastColor, b: ContrastColor): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function minimum(color: string, grounds: ContrastColor[]): number {
  return Math.min(...grounds.map((ground) => contrast(color, ground)));
}
function repair(color: string, toward: string, grounds: string[], target: number): string {
  for (let percent = 0; percent < 100; percent += 2) {
    const adjusted = mix(color, toward, percent / 100);
    if (minimum(adjusted, grounds) >= target) return adjusted;
  }
  return toward;
}
function semantic(t: Theme) {
  const p = palettes[t.preset];
  const dark = t.preset === 'graphite';
  const toward = dark ? '#ffffff' : '#000000';
  const input = mix(t.panel, toward, dark ? 0.045 : 0.03);
  const grounds = [t.nav, t.side, t.panel, t.workspace, input];
  // All role/background pairs use *opaque* surfaces, never the decorative image/gradient.
  for (const role of ['text', 'muted', 'success', 'warning', 'danger', 'info'] as const) {
    if (minimum(p[role], grounds) < 4.5) {
      throw new Error('顶栏、侧栏、面板或工作区底色与语义文字未达到 4.5:1，请选择同色阶且对比更高的底色。');
    }
  }
  // Two accent roles, measured separately. The brand fill stays the owner's orange
  // (a filled shape may carry it), while accentInk is the SAME hue carried toward
  // the theme's ink target until it is readable as text on every opaque surface.
  // Conflating them is what produced unreadable light-orange labels.
  const accent = t.accent;
  // The selected rail uses color-mix(in srgb, var(--primary) 10%, var(--surface)).
  // Keep the preset's approved ink; custom accents keep their own hue.
  const tinted = (ink: string): ContrastColor[] => {
    const mixed = channels(t.panel).map((value, i) => value * 0.9 + channels(ink)[i] * 0.1);
    // Evaluate both fractional sRGB and the rounded display color at the boundary.
    return [mixed, rgbHex(mixed)];
  };
  const preferred = accent === p.accent ? p.inkTarget : accent;
  const repairOnTint = (target: number, backgrounds: (candidate: string) => ContrastColor[]): string => {
    for (let percent = 0; percent <= 100; percent += 2) {
      const candidate = mix(preferred, toward, percent / 100);
      if (minimum(candidate, backgrounds(candidate)) >= target) return candidate;
    }
    throw new Error('强调色无法达到可读对比度，请调整底色。');
  };
  const accentInk = repairOnTint(4.5, (candidate) => [...grounds, ...tinted(candidate)]);
  const onAccent = contrast(accent, '#000000') >= contrast(accent, '#ffffff') ? '#000000' : '#ffffff';
  const focusGrounds = [...grounds, ...tinted(accentInk)];
  const focus = repairOnTint(3, () => focusGrounds);
  const control = repair(p.line, toward, grounds, 3);
  const soft = mix(t.accent, t.panel, dark ? 0.82 : 0.88);
  return { ...p, input, accent, accentInk, onAccent, focus, control, soft,
    textRatio: Math.min(...[p.text, p.muted, p.success, p.warning, p.danger, p.info].map((c) => minimum(c, grounds))),
    accentRatio: Math.min(minimum(accentInk, [...grounds, ...tinted(accentInk)]), contrast(onAccent, accent)),
    focusRatio: minimum(focus, focusGrounds) };
}

function record(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('配置格式不正确。');
  return raw as Record<string, unknown>;
}
function choice<K extends ChoiceKey>(key: K, value: unknown): Theme[K] {
  if (typeof value !== 'string' || !Object.hasOwn(choices[key], value)) throw new Error(`选项无效：${key}。`);
  return value as Theme[K];
}
function hex(raw: unknown, key: ColorKey): string {
  if (typeof raw !== 'string' || !HEX.test(raw)) throw new Error(`${colors[key]}不是有效颜色，需为 #RRGGBB。`);
  return raw.toLowerCase();
}
function themeName(raw: unknown): string {
  if (typeof raw !== 'string') throw new Error('请输入主题名称。');
  const name = raw.trim();
  if (!name || name.length > 32 || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(name)) {
    throw new Error('主题名称须为 1–32 字，且不能含控制字符。');
  }
  return name;
}
function readTheme(raw: unknown, imageFallback?: () => void): Theme {
  const value = record(raw);
  const t: Theme = {
    preset: choice('preset', value.preset), background: choice('background', value.background),
    font: choice('font', value.font), density: choice('density', value.density), radius: choice('radius', value.radius),
    shadow: choice('shadow', value.shadow), motion: choice('motion', value.motion), review: choice('review', value.review),
    shell: hex(value.shell, 'shell'), gradient: hex(value.gradient, 'gradient'), nav: hex(value.nav, 'nav'),
    side: hex(value.side, 'side'), panel: hex(value.panel, 'panel'), workspace: hex(value.workspace, 'workspace'),
    accent: hex(value.accent, 'accent'),
  };
  semantic(t);
  if (value.image !== undefined || t.background === 'image') {
    try {
      checkStoredImage(value.image);
      t.image = value.image;
    } catch (error) {
      if (!imageFallback) throw error;
      imageFallback();
      return withoutImage(t);
    }
  }
  return t;
}
function parseConfig(text: string, imageFallback?: () => void): Config {
  if (text.length > MAX_CONFIG) throw new Error('配置文件过大。');
  const raw = record(JSON.parse(text));
  if (raw.schema !== SCHEMA || raw.version !== 1) throw new Error('无法识别此外观配置版本（当前支持 v1）。');
  if (!Array.isArray(raw.themes) || raw.themes.length > MAX_THEMES) throw new Error(`配置最多含 ${MAX_THEMES} 个自定义主题。`);
  const themes = (raw.themes as unknown[]).map((item) => {
    const row = record(item);
    return { name: themeName(row.name), theme: readTheme(row.theme, imageFallback) };
  });
  if (new Set(themes.map(({ name }) => name)).size !== themes.length) throw new Error('自定义主题重名。');
  return config(readTheme(raw.active, imageFallback), themes);
}
function withoutImage(t: Theme): Theme {
  const { image: _image, ...rest } = t;
  return t.background === 'image' ? { ...rest, background: 'solid', shell: palettes[t.preset].shell } : rest;
}

// Check pixel dimensions from PNG IHDR or JPEG SOF before handing bytes to the browser decoder.
function imageHeader(bytes: Uint8Array): { mime: 'image/png' | 'image/jpeg'; width: number; height: number } {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length >= 24 && data.getUint32(0) === 0x89504e47 && data.getUint32(4) === 0x0d0a1a0a
      && data.getUint32(8) === 13 && data.getUint32(12) === 0x49484452) {
    return { mime: 'image/png', width: data.getUint32(16), height: data.getUint32(20) };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let offset = 2; offset + 4 <= bytes.length;) {
      if (bytes[offset++] !== 0xff) break;
      while (bytes[offset] === 0xff) offset++;
      const marker = bytes[offset++];
      if (offset + 2 > bytes.length || marker === 0xda || marker === 0xd9) break;
      const size = data.getUint16(offset);
      if (size < 2 || offset + size > bytes.length) break;
      if ([0xc0, 0xc1, 0xc2].includes(marker) && size >= 8) {
        return { mime: 'image/jpeg', width: data.getUint16(offset + 5), height: data.getUint16(offset + 3) };
      }
      offset += size;
    }
  }
  throw new Error('图片无效，仅支持可解码的 PNG 或 JPEG，不接受 SVG、远程地址或其他格式。');
}
function checkStoredImage(raw: unknown): asserts raw is string {
  if (typeof raw !== 'string' || raw.length > MAX_IMAGE || !raw.startsWith(JPEG_URL)) {
    throw new Error('外观配置缺少本地背景图，或图片格式 / 大小不符合限制。');
  }
  const base64 = raw.slice(JPEG_URL.length);
  if (!/^[a-z0-9+/]+={0,2}$/i.test(base64) || base64.length % 4 !== 0) throw new Error('本地背景图编码无效。');
  const { mime, width, height } = imageHeader(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));
  if (mime !== 'image/jpeg' || !width || !height || width > 1280 || height > 1280) {
    throw new Error('本地背景图须为最长边不超过 1280 px 的 JPEG。');
  }
}
function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('无法读取图片。'));
    reader.onerror = reader.onabort = () => reject(new Error('无法读取图片。'));
    reader.readAsDataURL(blob);
  });
}
async function decodeImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src; // Only locally generated or validated raster data URLs are passed here.
  try { await image.decode(); } catch { throw new Error('本地背景图解码失败。'); }
  if (!image.naturalWidth || !image.naturalHeight) throw new Error('本地背景图为空。');
  return image;
}
async function readLocalImage(file: File, backdrop: string): Promise<string> {
  if (!file.size || file.size > MAX_SOURCE) throw new Error('图片文件须在 3 MiB 内。');
  const bytes = await file.arrayBuffer();
  const { mime, width, height } = imageHeader(new Uint8Array(bytes));
  const bounded = (w: number, h: number) => w > 0 && h > 0 && Math.max(w, h) <= 4096 && w * h <= 12_000_000;
  if (!bounded(width, height)) throw new Error('图片须在 4096 px / 1200 万像素内。');
  const image = await decodeImage(await dataUrl(new Blob([bytes], { type: mime })));
  if (!bounded(image.naturalWidth, image.naturalHeight)) throw new Error('图片须在 4096 px / 1200 万像素内。');
  // Flatten transparencies and remove source metadata; the original file is never modified.
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法生成本地背景副本。');
  for (const [edge, quality] of [[1280, 0.8], [1024, 0.68], [768, 0.55]]) {
    const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL('image/jpeg', quality);
    if (result.startsWith(JPEG_URL) && result.length <= MAX_IMAGE) return result;
  }
  throw new Error('背景副本仍超过大小限制，请改用较小图片。');
}

let committed: Config | undefined;
let warning = '';
let liveRevision = 0;
let previewOwner: { cancel: () => void } | undefined;
const verifiedImages = new Set<string>();
const decoding = new Map<string, Promise<void>>();
function verifyImage(src: string): Promise<void> {
  if (verifiedImages.has(src)) return Promise.resolve();
  const prior = decoding.get(src);
  if (prior) return prior;
  const pending = decodeImage(src).then(() => { rememberImage(src); }).finally(() => { decoding.delete(src); });
  decoding.set(src, pending);
  return pending;
}
function rememberImage(image: string): void {
  verifiedImages.add(image);
  if (verifiedImages.size > MAX_THEMES + 1) verifiedImages.delete(verifiedImages.values().next().value!);
}

function paint(t: Theme): void {
  const root = document.documentElement;
  if (!root?.style?.setProperty || !root.dataset) return; // workbench's legacy VM smoke has no CSSOM
  const s = semantic(t);
  const dark = t.preset === 'graphite';
  const mode = t.background === 'image' && !t.image ? 'solid' : t.background;
  const tone = t.shadow === 'medium' ? (dark ? '0 8px 24px #0006' : '0 8px 24px #20242b29')
    : t.shadow === 'subtle' ? (dark ? '0 2px 10px #0005' : '0 2px 10px #20242b17') : 'none';
  const gap = { compact: 8, standard: 12, comfortable: 16 }[t.density];
  const radius = { square: 2, soft: 7, round: 12 }[t.radius];
  const motion = { off: ['0ms', '0ms'], subtle: ['100ms', '130ms'], standard: ['120ms', '180ms'] }[t.motion];
  const decoration = mode === 'gradient' ? `linear-gradient(135deg, ${t.shell}, ${t.gradient})`
    : mode === 'image' ? `linear-gradient(${t.shell}b8, ${t.shell}b8), url("${t.image}")` : 'none';
  Object.assign(root.dataset, { appearance: t.preset, appearanceBackground: mode, appearanceDensity: t.density,
    appearanceMotion: t.motion, appearanceReview: t.review });
  const variables = {
    shell: t.shell, decoration, nav: t.nav, side: t.side, panel: t.panel, workspace: t.workspace, input: s.input,
    'color-scheme': dark ? 'dark' : 'light', text: s.text, muted: s.muted, line: s.line, control: s.control,
    accent: s.accent, 'accent-ink': s.accentInk, 'accent-soft': s.soft,
    'on-accent': s.onAccent, focus: s.focus, success: s.success, warning: s.warning,
    danger: s.danger, info: s.info, 'font-size': `${t.font}px`, gap: `${gap}px`, radius: `${radius}px`, shadow: tone,
    'motion-fast': motion[0], motion: motion[1], review: { black: '#080808', charcoal: '#202020', gray: '#6b6b6b' }[t.review],
  };
  for (const [key, value] of Object.entries(variables)) root.style.setProperty(`--aw-${key}`, value);
}

function apply(t: Theme, imageFailure: () => void, imageReady?: () => void): void {
  const revision = ++liveRevision;
  if (t.background !== 'image' || !t.image || verifiedImages.has(t.image)) { paint(t); return; }
  const src = t.image;
  paint(withoutImage(t));
  void verifyImage(src).then(() => {
    if (revision === liveRevision) { paint(t); imageReady?.(); }
  }, () => { if (revision === liveRevision) imageFailure(); });
}
function savedConfig(): Config {
  if (committed) return committed;
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (raw !== null && raw !== undefined) return committed = parseConfig(raw, () => { warning = '部分本地图片缺失或无效，已改用纯色。'; });
    if (!globalThis.localStorage) warning = '本地存储不可用，当前使用默认外观。';
  } catch (error) {
    warning = error instanceof SyntaxError || !(error instanceof DOMException)
      ? '本地外观配置损坏或不受支持，已回到默认外观；保存新配置才会替换旧记录。'
      : '无法读取本地存储，当前使用默认外观。';
  }
  return committed = config();
}

/** Call once at workbench startup. Updates only root CSSOM and data attributes. */
export function restoreAppearance(): void {
  if (typeof document === 'undefined') return;
  const current = savedConfig();
  apply(current.active, () => {
    committed = config(withoutImage(current.active), current.themes);
    warning = '本地背景图无法解码，已改用中性纯色；原保存记录未被覆盖。';
    const notice = document.getElementById('appearance-storage-notice');
    if (notice) notice.textContent = warning;
  });
}

/** Optional when a host hides the panel without removing its DOM. */
export function discardAppearancePreview(): void { previewOwner?.cancel(); }

function optionSelect<K extends ChoiceKey>(key: K): HTMLSelectElement {
  return el('select', { id: `appearance-${key}`, class: 'input' }, ...Object.entries(choices[key]).map(
    ([value, label]) => el('option', { value }, label),
  ));
}
function label(text: string, field: HTMLElement): HTMLLabelElement {
  return el('label', { class: 'appearance-field' }, el('span', {}, text), field);
}
function button(text: string, handler: () => void, primary = false): HTMLButtonElement {
  return el('button', { type: 'button', class: primary ? 'primary-btn' : 'ghost-btn', onclick: handler }, text);
}
function message(error: unknown): string { return error instanceof Error ? error.message : '操作未完成。'; }

export function renderAppearancePanel(): HTMLElement {
  let draft = savedConfig();
  let work = 0;
  let pendingWork = -1;
  let observer: MutationObserver | undefined;
  const notice = el('p', { class: 'view-hint', id: 'appearance-storage-notice', role: 'status' }, warning);
  const feedback = el('p', { class: 'view-hint appearance-status', role: 'status' });
  const ratios = el('p', { class: 'view-hint appearance-contrast' });
  const status = (text: string, error = false): void => {
    feedback.textContent = text;
    feedback.classList.toggle('error', error);
  };
  const panel = el('section', { class: 'panel appearance-panel', id: 'settings-appearance', 'aria-labelledby': 'appearance-title' });
  panel.tabIndex = -1;
  const present = Object.fromEntries((Object.keys(choices) as ChoiceKey[]).map((key) => [key, optionSelect(key)])) as Record<ChoiceKey, HTMLSelectElement>;
  const presetChoice = present.preset;
  presetChoice.prepend(el('option', { value: '' }, '选择并载入预设'));
  const paintFields = Object.fromEntries((Object.keys(colors) as ColorKey[]).map((key) => [key,
    el('input', { type: 'color', id: `appearance-${key}` }),
  ])) as Record<ColorKey, HTMLInputElement>;
  const names = el('select', { class: 'input', id: 'appearance-saved-themes' });
  const name = el('input', { type: 'text', class: 'input', id: 'appearance-theme-name', maxlength: 32, placeholder: '例如：日间审稿' });
  const upload = el('input', { type: 'file', id: 'appearance-image', accept: 'image/png,image/jpeg' });
  const importFile = el('input', { type: 'file', id: 'appearance-import', accept: '.json,application/json' });
  const sample = el('img', { alt: '本地外壳背景副本（可点击取色）', decoding: 'async', class: 'appearance-image-sample' });
  const gradientField = label(colors.gradient, paintFields.gradient);
  const copySample = button('取中心色作强调', () => sampleColor(0.5, 0.5));
  const imageControls = el('div', { class: 'appearance-image-controls' }, label('选择本地背景图', upload),
    el('p', { class: 'view-hint' }, 'PNG / JPEG · 3 MiB 内 · 最长边 4096 px · 最多 1200 万像素；保存的是缩小后的本机副本。'),
    sample, el('div', { class: 'kb-actions' }, copySample, button('清除背景图', () => update(withoutImage(draft.active), '已移除草稿中的背景图。'))));

  function syncFields(): void {
    const t = draft.active;
    for (const key of Object.keys(present) as ChoiceKey[]) present[key].value = key === 'preset' ? '' : t[key];
    for (const key of Object.keys(paintFields) as ColorKey[]) paintFields[key].value = t[key];
    gradientField.hidden = t.background !== 'gradient';
    imageControls.hidden = t.background !== 'image';
    if (t.background === 'image' && t.image && verifiedImages.has(t.image)) {
      if (sample.getAttribute('src') !== t.image) sample.src = t.image;
      sample.hidden = false;
      copySample.disabled = false;
    } else {
      sample.removeAttribute('src');
      sample.hidden = true;
      copySample.disabled = true;
    }
    const s = semantic(t);
    ratios.textContent = `底色实算最低对比度：语义文字 ${s.textRatio.toFixed(2)}:1 · 强调 ${s.accentRatio.toFixed(2)}:1 · 焦点 ${s.focusRatio.toFixed(2)}:1。`
      + (s.accent !== t.accent ? ` 已将强调色从 ${t.accent.toUpperCase()} 调整为 ${s.accent.toUpperCase()}。` : '');
  }
  function syncNames(selected = ''): void {
    names.replaceChildren(el('option', { value: '' }, `已存主题（${draft.themes.length}/${MAX_THEMES}）`),
      ...draft.themes.map((row) => el('option', { value: row.name }, row.name)));
    names.value = selected;
  }
  function stopWatching(): void {
    observer?.disconnect();
    observer = undefined;
    if (previewOwner === owner) previewOwner = undefined;
  }
  function cancel(text = '已取消未保存的更改。'): void {
    ++work;
    stopWatching();
    restoreAppearance();
    draft = savedConfig();
    name.value = '';
    notice.textContent = warning;
    syncFields();
    syncNames();
    status(text);
  }
  const owner = { cancel: () => cancel() };
  function watch(): boolean {
    if (!panel.isConnected) return false;
    if (previewOwner !== owner) {
      previewOwner?.cancel();
      previewOwner = owner;
      observer = new MutationObserver(() => { if (!panel.isConnected) cancel(); });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    return true;
  }
  function preview(text: string): void {
    if (!watch()) return;
    const current = draft.active;
    apply(current, () => {
      draft = config(withoutImage(current), draft.themes);
      syncFields();
      status('本地背景图无法解码，草稿已回到中性纯色。', true);
    }, () => { if (panel.isConnected && draft.active === current) syncFields(); });
    syncFields();
    status(text);
  }
  function update(next: Theme, text = '正在预览；保存后才会记住。'): void {
    ++work;
    try { semantic(next); } catch (error) { syncFields(); status(message(error), true); return; }
    draft = config(next, draft.themes);
    preview(text);
  }

  for (const key of Object.keys(present) as ChoiceKey[]) {
    present[key].onchange = () => {
      if (key === 'preset') {
        if (presetChoice.value) update(preset(choice(key, presetChoice.value)), '正在预览所选预设。');
      } else update({ ...draft.active, [key]: choice(key, present[key].value) });
    };
  }
  for (const key of Object.keys(paintFields) as ColorKey[]) {
    paintFields[key].oninput = () => {
      try { update({ ...draft.active, [key]: hex(paintFields[key].value, key) }); }
      catch (error) { status(message(error), true); }
    };
  }
  names.onchange = () => {
    const row = draft.themes.find((item) => item.name === names.value);
    if (!row) return;
    name.value = '';
    update({ ...row.theme }, `正在预览「${row.name}」；输入新名称可另存。`);
  };
  function sampleColor(x: number, y: number): void {
    if (!sample.naturalWidth || !sample.naturalHeight) { status('背景副本尚未载入。', true); return; }
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) { status('当前无法从背景副本取色。', true); return; }
    const px = Math.max(0, Math.min(sample.naturalWidth - 1, Math.floor(x * sample.naturalWidth)));
    const py = Math.max(0, Math.min(sample.naturalHeight - 1, Math.floor(y * sample.naturalHeight)));
    ctx.drawImage(sample, px, py, 1, 1, 0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    update({ ...draft.active, accent: rgbHex([r, g, b]) }, '已从本机背景副本取色，仅改变强调色草稿。');
  }
  // Use an unstretched, unpadded image box in integration CSS so the click maps to the visible pixel.
  sample.onclick = (event) => {
    const rect = sample.getBoundingClientRect();
    if (rect.width && rect.height) sampleColor((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  };
  upload.onchange = () => {
    const file = upload.files?.[0];
    upload.value = '';
    if (!file || !watch()) return;
    const token = pendingWork = ++work;
    status('正在读取并缩小本地图片…');
    void readLocalImage(file, draft.active.shell).then((image) => {
      if (!panel.isConnected || token !== work) return;
      rememberImage(image);
      update({ ...draft.active, background: 'image', image }, '正在预览本机背景副本。');
    }, (error) => {
      if (panel.isConnected && token === work) { pendingWork = -1; status(message(error), true); }
    });
  };
  importFile.onchange = () => {
    const file = importFile.files?.[0];
    importFile.value = '';
    if (!file || !watch()) return;
    ++work;
    if (file.size > MAX_CONFIG) { status('配置文件过大。', true); return; }
    const token = pendingWork = work;
    status('正在校验本地外观配置…');
    const read = async (): Promise<Config> => {
      let imported: Config;
      try { imported = parseConfig(await file.text()); }
      catch (error) { throw error instanceof SyntaxError ? new Error('JSON 无法解析。') : error; }
      const images = new Set([imported.active, ...imported.themes.map((row) => row.theme)].map((t) => t.image));
      for (const src of images) {
        if (token !== work || !panel.isConnected) break;
        if (src) await verifyImage(src);
      }
      return imported;
    };
    void read().then((imported) => {
      if (!panel.isConnected || token !== work) return;
      pendingWork = -1;
      draft = imported;
      syncNames();
      preview('已导入草稿；保存将替换本机外观与自定义主题清单。');
    }, (error) => {
      if (panel.isConnected && token === work) { pendingWork = -1; status(`导入失败：${message(error)}`, true); }
    });
  };

  const save = () => {
    if (pendingWork === work) { status('正在读取本地文件，请完成后再保存。', true); return; }
    if (draft.active.background === 'image' && (!draft.active.image || !verifiedImages.has(draft.active.image))) {
      status('请选择可解码的本地图片，或改用纯色 / 渐变再保存。', true);
      return;
    }
    try {
      const json = JSON.stringify(draft);
      if (json.length > MAX_CONFIG) throw new Error('外观配置超过大小限制。');
      globalThis.localStorage.setItem(STORAGE_KEY, json);
    } catch (error) {
      status(error instanceof DOMException && error.name === 'QuotaExceededError'
        ? '本地存储空间不足，未保存。可移除背景图或自定义主题后重试。'
        : '本地存储不可写，未保存。可以先导出当前草稿。', true);
      return;
    }
    ++work;
    committed = draft;
    stopWatching();
    warning = '';
    notice.textContent = '';
    status('外观已保存在此浏览器，不影响项目数据。');
  };
  const copy = () => {
    try {
      if (pendingWork === work) throw new Error('正在读取本地文件，请完成后再另存。');
      const title = themeName(name.value);
      if (draft.themes.some((row) => row.name === title)) throw new Error('主题名称已存在，请换一个名称。');
      if (draft.themes.length >= MAX_THEMES) throw new Error(`最多 ${MAX_THEMES} 个主题，请先移除不需要的主题。`);
      if (draft.active.background === 'image' && (!draft.active.image || !verifiedImages.has(draft.active.image))) {
        throw new Error('请先选择可解码的背景图，或改用纯色 / 渐变。');
      }
      ++work;
      draft = config(draft.active, [...draft.themes, { name: title, theme: { ...draft.active } }]);
      syncNames(title);
      name.value = '';
      preview(`已复制为「${title}」；保存后保留。`);
    } catch (error) { status(message(error), true); }
  };
  const remove = () => {
    const selected = names.value;
    if (!selected) { status('请先选择要移除的自定义主题。', true); return; }
    ++work;
    draft = config(draft.active, draft.themes.filter((row) => row.name !== selected));
    syncNames();
    preview(`已从草稿清单移除「${selected}」；保存后生效，当前预览不变。`);
  };
  const exportConfig = () => {
    try {
      if (pendingWork === work) throw new Error('正在读取本地文件，请完成后再导出。');
      if (draft.active.background === 'image' && (!draft.active.image || !verifiedImages.has(draft.active.image))) {
        throw new Error('请先选择可解码的背景图，或改用纯色 / 渐变。');
      }
      const content = JSON.stringify(draft, null, 2);
      if (content.length > MAX_CONFIG || new Blob([content]).size > MAX_CONFIG) throw new Error('配置文件过大。');
      const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
      const link = el('a', { href: url, download: 'aiwork-appearance-v1.json' });
      panel.append(link);
      try { link.click(); }
      finally { link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
      status('已请求下载 v1 外观草稿；若含背景图，副本也在 JSON 内，请妥善保管。');
    } catch (error) { status(`无法导出：${message(error)}`, true); }
  };

  panel.append(
    el('h3', { id: 'appearance-title' }, '外观'),
    el('p', { class: 'view-hint' }, '仅调整本机界面，不修改项目、固定版本或素材像素。离开此区时，未保存的预览会还原。'),
    notice,
    el('div', { class: 'kb-actions appearance-actions' }, button('保存外观', save, true), button('取消预览', () => cancel()),
      button('恢复默认外观', () => update(preset(), '默认外观（珍珠白橙）正在预览；保存后生效，自定义主题不删除。'))),
    el('fieldset', { class: 'appearance-group' }, el('legend', {}, '主题与副本'),
      el('div', { class: 'appearance-fields' }, label('载入内置预设', presetChoice), label('自定义主题', names), label('另存名称', name)),
      el('div', { class: 'kb-actions' }, button('复制 / 另存主题', copy), button('移除所选主题', remove))),
    el('fieldset', { class: 'appearance-group' }, el('legend', {}, '外壳与审稿'),
      el('div', { class: 'appearance-fields' }, label('外壳背景', present.background), label(colors.shell, paintFields.shell),
        gradientField, label(colors.accent, paintFields.accent), label('审稿中性基底', present.review)),
      imageControls,
      el('details', {}, el('summary', {}, '导航和面板底色'), el('div', { class: 'appearance-fields' },
        ...(['nav', 'side', 'panel', 'workspace'] as const).map((key) => label(colors[key], paintFields[key])))), ratios),
    el('fieldset', { class: 'appearance-group' }, el('legend', {}, '阅读与层次'),
      el('div', { class: 'appearance-fields' }, label('字号', present.font), label('密度', present.density),
        label('圆角', present.radius), label('阴影', present.shadow), label('动效', present.motion))),
    el('details', { class: 'appearance-portability' }, el('summary', {}, '导入／导出外观配置'),
      el('p', { class: 'view-hint' }, 'JSON v1 包含当前草稿、所有自定义主题及其背景副本。不访问网络。导入先预览，只有保存才会覆盖。'),
      el('div', { class: 'kb-actions' }, label('从本地 JSON 导入', importFile), button('导出 JSON', exportConfig))),
    feedback,
  );
  syncFields();
  syncNames();
  const initial = draft.active;
  if (initial.background === 'image' && initial.image && !verifiedImages.has(initial.image)) {
    void verifyImage(initial.image).then(() => {
      if (draft.active === initial) syncFields();
    }, () => {
      if (draft.active === initial) {
        draft = config(withoutImage(initial), draft.themes);
        syncFields();
        notice.textContent = '本地背景图无法解码，已改用中性纯色。';
      }
    });
  }
  return panel;
}
