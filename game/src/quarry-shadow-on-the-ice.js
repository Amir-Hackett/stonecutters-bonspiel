// The quarry's shadow: the sun sets behind the rim of the pit, and the rim's jagged shadow creeps
// across the sheet stone by stone and end by end. In the shade the pebble freezes hard, so a stone
// running there curls more and runs a touch keener than one still in the last of the sun.
// Early in an end the sunlit side runs straight; late stones bend hard in the shade.

import { SHEET } from './sheet-geometry.js';

export const SHADE = {
  curl: 1.45,        // curl in the shade, against 1 in the sun
  friction: 0.97,    // keener: hard pebble drags a little less
  startDepth: 0.5,   // m of sheet in shade at the first stone of the match
  fullDepth: 4.3,    // m of sheet in shade at the last stone of the match
  softEdge: 0.12,    // m over which sun turns to shade
};

/** How far the shadow reaches into the sheet (m from the rim-side boards) at this point of the match. */
export function shadowDepth(endIndex, stoneInEnd, ends) {
  const f = Math.min(1, (endIndex + stoneInEnd / 16) / Math.max(1, ends));
  return SHADE.startDepth + (SHADE.fullDepth - SHADE.startDepth) * f;
}

/** The rim's skyline: the shadow's edge is ragged where the cut blocks step up and down. */
export function rimJag(x) {
  return 0.22 * Math.sin(x * 0.61) + 0.14 * Math.sin(x * 1.73 + 1.1) + 0.1 * Math.sign(Math.sin(x * 0.37 + 0.4));
}

/** The sheet y where the shadow ends at x (shade lies on the -y side, under the rim). */
export function shadowEdgeY(depth, x) {
  return -SHEET.halfWidth + depth + rimJag(x);
}

/** 0 in full sun, 1 in full shade, for a point on the sheet. depth null or 0: no shadow. */
export function shadeAt(depth, x, y) {
  if (!depth) return 0;
  const d = shadowEdgeY(depth, x) - y;
  return Math.max(0, Math.min(1, 0.5 + d / (2 * SHADE.softEdge)));
}

/** Friction and curl factors from the shade under a stone. */
export function shadeOnIce(depth, x, y) {
  const k = shadeAt(depth, x, y);
  return { friction: 1 + (SHADE.friction - 1) * k, curl: 1 + (SHADE.curl - 1) * k };
}
