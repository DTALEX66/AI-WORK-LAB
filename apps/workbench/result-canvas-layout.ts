// SPDX-License-Identifier: MIT
import { api } from './workbench.js';

export interface CanvasPlacement { result_id: string; content_sha256: string; x: number; y: number }
export interface CanvasCamera { x: number; y: number; zoom_bp: number }
export interface CanvasPresentation { camera: CanvasCamera | null; placements: CanvasPlacement[] }
export interface CanvasReceipt {
  schema_version: 'aiwork/result-canvas-layout/v1';
  project_id: string;
  revision: number;
  layout: CanvasPresentation;
  unavailable_placements: { result_id: string; reason: string }[];
}
export const canvasPlacementLimit = 60;
export const canvasCoordinate = (n: number): number => Math.min(10000, Math.max(-10000, Math.round(n)));
export const canvasDigest = (v: unknown): v is string => typeof v === 'string' && /^(?:sha256:)?[0-9a-f]{64}$/.test(v);
const ident = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v);
const rec = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const integer = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
const pos = (v: Record<string, unknown>) => integer(v.x, -10000, 10000) && integer(v.y, -10000, 10000);
const route = (project: string) => '/v1/projects/' + project + '/result-canvas';
export const layoutKey = (layout: CanvasPresentation) => JSON.stringify([
  layout.camera ? [layout.camera.x, layout.camera.y, layout.camera.zoom_bp] : null,
  layout.placements.map(t => [t.result_id, t.content_sha256, t.x, t.y]),
]);

function receipt(v: unknown, project: string): CanvasReceipt {
  if (!rec(v) || v.schema_version !== 'aiwork/result-canvas-layout/v1' || v.project_id !== project
      || !integer(v.revision, 0, Number.MAX_SAFE_INTEGER)
      || !rec(v.layout) || !Array.isArray(v.layout.placements) || !Array.isArray(v.unavailable_placements)
      || v.layout.placements.length > canvasPlacementLimit) throw new Error('画布回执不完整或项目不匹配。');
  const viewpoint = v.layout.camera;
  if (viewpoint !== null && (!rec(viewpoint) || !pos(viewpoint) || !integer(viewpoint.zoom_bp, 200, 20000)))
    throw new Error('画布视角不可读。');
  const ids = new Set<string>();
  for (const p of v.layout.placements) {
    if (!rec(p) || !ident(p.result_id) || !canvasDigest(p.content_sha256) || !pos(p) || ids.has(p.result_id))
      throw new Error('画布固定成果位置不可读。');
    ids.add(p.result_id);
  }
  const unavailable = new Set<string>();
  for (const row of v.unavailable_placements) {
    if (!rec(row) || !ident(row.result_id) || !ids.has(row.result_id) || unavailable.has(row.result_id)
        || !['CANVAS_RESULT_VERSION_MISMATCH', 'CANVAS_RESULT_OUT_OF_PROJECT'].includes(String(row.reason)))
      throw new Error('画布固定成果状态不可读。');
    unavailable.add(row.result_id);
  }
  return v as unknown as CanvasReceipt;
}

export async function readCanvasPresentation(project: string, signal?: AbortSignal): Promise<CanvasReceipt> {
  return receipt(await api<unknown>(route(project), undefined, { signal }), project);
}
export async function writeCanvasPresentation(project: string, expected_revision: number,
  layout: CanvasPresentation): Promise<CanvasReceipt> {
  return receipt(await api<unknown>(route(project), { expected_revision, layout }), project);
}
