// SPDX-License-Identifier: Apache-2.0
// Derived from OpenDesign (nexu-io/open-design), project-split-layout.ts,
// commit 7f5c0c0d96313388847a0a3aa66a87b7fb6b020d; original blob 93bc72dfaa6ee8922e7615430289a3d72c230ee0.
// Adaptation: omit React styles and OpenDesign storage APIs; retain geometry verbatim.
// License: ./LICENSE-OpenDesign

export const DEFAULT_CHAT_PANEL_WIDTH = 460;
export const MIN_CHAT_PANEL_WIDTH = 345;
export const FALLBACK_MAX_CHAT_PANEL_WIDTH = 720;
export const MIN_WORKSPACE_PANEL_WIDTH = 400;
export const SPLIT_RESIZE_HANDLE_WIDTH = 4;

const MIN_NORMAL_SPLIT_WIDTH =
  MIN_CHAT_PANEL_WIDTH + SPLIT_RESIZE_HANDLE_WIDTH + MIN_WORKSPACE_PANEL_WIDTH;

export interface SavedChatPanelWidth {
  width: number;
  /** True when the user dragged the handle at some point: their width wins
   * over the equal-split default at every container size. */
  customized: boolean;
}

export function workspacePanelMinWidthForSplit(splitWidth: number): number {
  if (!Number.isFinite(splitWidth) || splitWidth <= 0) return MIN_WORKSPACE_PANEL_WIDTH;
  return splitWidth < MIN_NORMAL_SPLIT_WIDTH ? 0 : MIN_WORKSPACE_PANEL_WIDTH;
}

export function maxChatPanelWidthForSplit(splitWidth: number): number {
  if (!Number.isFinite(splitWidth) || splitWidth <= 0) return FALLBACK_MAX_CHAT_PANEL_WIDTH;
  const workspaceMinWidth = workspacePanelMinWidthForSplit(splitWidth);
  const viewportAwareMax = splitWidth - SPLIT_RESIZE_HANDLE_WIDTH - workspaceMinWidth;
  // Keep the established 720px drag ceiling on ordinary windows, widening it
  // only as far as the equal split on larger project workspaces. That makes
  // 1:1 reachable without letting the chat drag past and dominate preview.
  const equalSplitWidth = Math.floor((splitWidth - SPLIT_RESIZE_HANDLE_WIDTH) / 2);
  const responsiveMax = Math.max(FALLBACK_MAX_CHAT_PANEL_WIDTH, equalSplitWidth);
  return Math.max(0, Math.min(responsiveMax, Math.floor(viewportAwareMax)));
}

export function clampPreferredChatPanelWidth(width: number): number {
  return Math.max(MIN_CHAT_PANEL_WIDTH, Math.round(width));
}

export function clampChatPanelWidth(
  width: number,
  maxWidth = FALLBACK_MAX_CHAT_PANEL_WIDTH,
): number {
  const effectiveMax = Math.max(0, Math.floor(maxWidth));
  const effectiveMin = Math.min(MIN_CHAT_PANEL_WIDTH, effectiveMax);
  return Math.min(effectiveMax, Math.max(effectiveMin, Math.round(width)));
}

export function defaultChatPanelWidthForSplit(splitWidth: number): number {
  if (!Number.isFinite(splitWidth) || splitWidth <= 0) return DEFAULT_CHAT_PANEL_WIDTH;
  const equalHalf = (splitWidth - SPLIT_RESIZE_HANDLE_WIDTH) / 2;
  return clampChatPanelWidth(equalHalf, maxChatPanelWidthForSplit(splitWidth));
}

export function workspacePanelTrackForMinWidth(workspacePanelMinWidth: number): string {
  return workspacePanelMinWidth === 0
    ? 'minmax(0, 1fr)'
    : `minmax(${workspacePanelMinWidth}px, 1fr)`;
}

export interface ProjectSplitLayout {
  chatPanelWidth: number;
  chatPanelMaxWidth: number;
  workspacePanelMinWidth: number;
  workspacePanelTrack: string;
}

/**
 * The chat-column width a project split shows for a container of
 * `splitWidth` pixels, given the user's saved preference.
 *
 * Invariant: every surface that paints a project's `.split` — ProjectView and
 * the creation frame that precedes it — must resolve its first-paint width
 * through this function with the same inputs, so the column does not move
 * when one surface hands over to the other (OPEND-3207). A saved width wins
 * at every container size; otherwise the column takes the equal split,
 * clamped to what the container allows.
 */
export function resolveProjectSplitLayout(
  splitWidth: number,
  saved: SavedChatPanelWidth,
): ProjectSplitLayout {
  const workspacePanelMinWidth = workspacePanelMinWidthForSplit(splitWidth);
  const chatPanelMaxWidth = maxChatPanelWidthForSplit(splitWidth);
  const preferredWidth = saved.customized
    ? saved.width
    : defaultChatPanelWidthForSplit(splitWidth);
  return {
    chatPanelWidth: clampChatPanelWidth(preferredWidth, chatPanelMaxWidth),
    chatPanelMaxWidth,
    workspacePanelMinWidth,
    workspacePanelTrack: workspacePanelTrackForMinWidth(workspacePanelMinWidth),
  };
}
