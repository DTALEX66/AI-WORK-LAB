// SPDX-License-Identifier: MIT
import { api, token } from './workbench.js';
import { BoundedSha256 } from './incremental-integrity.js';

const BLOCK = 1024 * 1024;
export const NATIVE_LARGE_LIMIT = 64 * BLOCK;
const hex = (value: string, length: number) => new RegExp('^[0-9a-f]{' + length + '}$').test(value);
interface Stage { state: string; upload_id: string; next_offset: number; block_bytes: number;
  size: number; expected_sha256: string; format: string; amend_result_id: string | null }
export interface LargeOriginal { id: string; attempt_id: string; sha256: string; byte_size: number;
  transport?: string; format: 'psd' | 'xcf' | 'pdf'; amend_result_id?: string }

async function request(path: string, options: RequestInit, signal: AbortSignal): Promise<Response> {
  if (!token || !path.startsWith('/v1/')) throw new Error('本地会话不可用，请连接后重试。');
  const headers = new Headers(options.headers);
  headers.set('Authorization', 'Bearer ' + token);
  const response = await fetch('/api' + path, { ...options, headers, cache: 'no-store',
    redirect: 'error', signal });
  if (!response.ok) {
    const reported = await response.json().catch(() => ({}));
    throw new Error(String(reported.error || ('HTTP ' + response.status)));
  }
  return response;
}

export async function stageLargeOriginal(path: string, file: File, format: 'psd' | 'xcf' | 'pdf',
  binding: string, signal: AbortSignal, stagePath: (path: string) => void,
  progress: (message: string) => void, baseResultId?: string, dieline = false): Promise<LargeOriginal> {
  const hash = new BoundedSha256();
  for (let at = 0; at < file.size; at += BLOCK) {
    signal.throwIfAborted();
    hash.update(new Uint8Array(await file.slice(at, at + BLOCK).arrayBuffer()));
  }
  signal.throwIfAborted();
  const digest = 'sha256:' + hash.hex();
  const root = path + (dieline ? '/dieline-upload-staging' : format === 'pdf' ? '/print-upload-staging' : '/native-upload-staging');
  const stage = await api<Stage>(root, {confirmed: true, file_format: format, binding_sha256: binding,
    byte_size: file.size, expected_sha256: digest,
    ...(baseResultId ? {amend_result_id: baseResultId} : {})});
  if (stage.state !== 'STAGED_ONLY' || !hex(stage.upload_id, 32) || stage.block_bytes !== BLOCK
      || stage.expected_sha256 !== digest || stage.format !== format || stage.size !== file.size
      || stage.amend_result_id !== (baseResultId ?? null)
      || !Number.isSafeInteger(stage.next_offset) || stage.next_offset < 0 || stage.next_offset > file.size
      || (stage.next_offset !== file.size && stage.next_offset % BLOCK !== 0))
    throw new Error('续传会话与当前选中的文件不匹配。');
  const upload = root + '/' + stage.upload_id;
  stagePath(upload);
  for (let at = stage.next_offset; at < file.size; at += BLOCK) {
    const end = Math.min(file.size, at + BLOCK);
    const block: RequestInit = {method: 'PUT', headers: {
      'Content-Type': 'application/octet-stream', 'X-Upload-Offset': String(at)},
      body: file.slice(at, end)};
    let response: Response;
    try {
      response = await request(upload, block, signal);
    } catch (error) {
      // Only a rejected fetch can be retried. The unchanged upload ID/offset
      // and bytes are idempotently reconciled by the staging transaction.
      // Never retry after cancellation or a typed HTTP/business refusal.
      if (signal.aborted || !(error instanceof TypeError)) throw error;
      progress('本地连接暂时中断，正在重试同一分块；未登记。');
      response = await request(upload, block, signal);
    }
    const reply = await response.json() as Stage;
    if (reply.upload_id !== stage.upload_id || reply.next_offset !== end || reply.state !== 'STAGED_ONLY')
      throw new Error('暂存偏移无法确认。请重新选择同一文件，按真实进度续传。');
    progress('已暂存 ' + Math.round(end / file.size * 100) + '%；尚未登记。');
  }
  signal.throwIfAborted();
  const receipt = await api<{state: string; artifact: LargeOriginal}>(upload + '/seal', {confirmed: true});
  if (receipt.state !== 'REGISTERED_ARTIFACT_ONLY' || receipt.artifact.transport !== 'FIXED_BINARY_STREAM'
      || receipt.artifact.sha256 !== digest || receipt.artifact.byte_size !== file.size
      || receipt.artifact.format !== format || receipt.artifact.amend_result_id !== baseResultId
      || !(dieline ? /^dieline-return-[0-9a-f]{32}$/ : format === 'pdf' ? /^print-return-[0-9a-f]{32}$/ : /^native-return-[0-9a-f]{32}$/).test(receipt.artifact.id))
    throw new Error('封存回执与原件不匹配。');
  return receipt.artifact;
}

export async function cancelLargeOriginal(upload: string): Promise<void> {
  await request(upload, {method: 'DELETE'}, AbortSignal.timeout(10000));
}

export async function downloadLargeOriginal(resultId: string, original: LargeOriginal, dieline = false): Promise<void> {
  if (!hex(resultId, 32) || !navigator.storage?.getDirectory ||
      original.byte_size < (original.format === 'pdf' ? 64 : 8 * BLOCK + 1) || original.byte_size > NATIVE_LARGE_LIMIT)
    throw new Error('当前环境不能流式保存这份原件。不会改为大内存下载。');
  const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('aiwork-fixed-downloads', {create: true});
  // Remove only aged artifacts from this feature's private staging namespace.
  const ownDirectory = dir as FileSystemDirectoryHandle & { keys?: () => AsyncIterable<string> };
  if (ownDirectory.keys) {
    let scanned = 0;
    for await (const name of ownDirectory.keys()) {
      if (++scanned > 64) break;
      const match = /^(\d{13})-[0-9a-f-]{36}[.]part$/.exec(name);
      if (match && Date.now() - Number(match[1]) > 24 * 60 * 60_000)
        await dir.removeEntry(name).catch(() => {});
    }
  }
  const temp = Date.now() + '-' + crypto.randomUUID() + '.part';
  const handle = await dir.getFileHandle(temp, {create: true});
  let writer: FileSystemWritableFileStream | undefined;
  let link: string | undefined;
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 120_000);
  try {
    const suffix = dieline ? '/dieline-content' : original.format === 'pdf' ? '/print-export-content' : '/editable-original-content';
    const response = await request('/v1/results/' + resultId + suffix, {method: 'GET'}, controller.signal);
    if (!response.body || response.headers.get('X-Content-SHA256') !== original.sha256
        || response.headers.get('Content-Type') !== 'application/octet-stream'
        || response.headers.get('Content-Length') !== String(original.byte_size))
      throw new Error('固定原件流响应与登记摘要或大小不符。');
    writer = await handle.createWritable();
    const reader = response.body.getReader();
    const hash = new BoundedSha256();
    let size = 0;
    try {
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        size += part.value.byteLength;
        if (size > original.byte_size) throw new Error('原件字节超出登记大小。');
        hash.update(part.value);
        await writer.write(part.value);
      }
    } finally { reader.releaseLock(); }
    if (size !== original.byte_size || 'sha256:' + hash.hex() !== original.sha256)
      throw new Error('原件流未收到完整验证字节。');
    await writer.close();
    writer = undefined;
    link = URL.createObjectURL(await handle.getFile());
    const a = document.createElement('a');
    a.href = link;
    a.download = 'historical-' + original.id + '.' + original.format;
    document.body.append(a); a.click(); a.remove();
  } finally {
    clearTimeout(deadline);
    controller.abort();
    if (writer) await writer.abort().catch(() => {});
    const cleanup = async () => {
      if (link) URL.revokeObjectURL(link);
      await dir.removeEntry(temp).catch(() => {});
    };
    if (link) setTimeout(() => { void cleanup(); }, 60_000);
    else await cleanup();
  }
}
