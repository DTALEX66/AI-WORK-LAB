// SPDX-License-Identifier: MIT
// Derived from Techiebutler/freeframe, apps/web/lib/compare-time.ts,
// commit 38c8bf425d1ef3edb417095e896893ae56b00de6. See ./LICENSE-FreeFrame.
// Only elapsed-time helpers; no guessed FPS, frame stepping, or alignment offsets.

/** Pure time math for the version-compare overlay. All times in seconds. */

export interface SideTiming {
  /** Leading padding before this side starts on the shared timeline (>= 0). */
  offset: number
  /** Media duration of this side. */
  duration: number
}

/** Transport time -> this side's local media time (holds first/last frame). */
export function localTime(t: number, side: SideTiming): number {
  return Math.min(Math.max(t - side.offset, 0), side.duration)
}
