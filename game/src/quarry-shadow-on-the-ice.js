// The quarry's shadow: the sun sets behind the rim of the pit, and the rim's jagged shadow creeps
// across the sheet stone by stone and end by end. In the shade the pebble freezes hard, so a stone
// running there curls more and runs a touch keener than one still in the last of the sun.
// Early in the match the sunlit approach runs straight; late stones bend hard in the shade.
// The edge is the outline of what casts it: the rim's cut blocks, the crowd, the derrick's arm.

import { SHEET } from './sheet-geometry.js';

export const SHADE = {
  curl: 1.45,        // curl in the shade, against 1 in the sun
  friction: 0.97,    // keener: hard pebble drags a little less
  startDepth: -0.8,  // the first stone: the shadow only just reaches the back of the house
  fullDepth: 5.0,    // the last stone: all but the near end of the sheet is in shade
  softEdge: 0.12,    // m over which sun turns to shade
};

/** How far the shadow reaches into the sheet (m from the rim-side boards) at this point of the match. */
export function shadowDepth(endIndex, stoneInEnd, ends) {
  const f = Math.min(1, (endIndex + stoneInEnd / 16) / Math.max(1, ends));
  return SHADE.startDepth + (SHADE.fullDepth - SHADE.startDepth) * f;
}

// The low sun stands behind the rim beyond the far boards, so the shadow lies on the slant: the house
// goes into shade first and the edge walks back toward the hack as the match goes on.
export const SUN = { slope: 0.35, pivotX: 34, dirX: 0.45, dirY: 1 };

const hash = (k) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** The rim's skyline thrown on the ice: square-cut blocks stepping up and down, and the heads and
 *  raised arms of the crowd standing on them, each thrown long toward the sun's far side. */
export function rimJag(x) {
  const block = Math.floor((x + 0.37) / 1.15);
  let y = [0, 0.18, 0.36, 0.5][Math.floor(hash(block) * 4)];
  const slot = Math.floor(x / 0.72);
  for (const k of [slot - 1, slot, slot + 1]) {
    if (hash(k + 50) < 0.35) continue; // a gap in the crowd
    const cx = k * 0.72 + 0.36 + (hash(k + 90) - 0.5) * 0.2;
    const u = (x - cx) / 0.15;
    if (Math.abs(u) < 1) y = Math.max(y, 0.5 + 0.45 * Math.sqrt(1 - u * u)); // a head
    if (hash(k + 130) > 0.6 && Math.abs(x - cx - 0.22) < 0.035) y = Math.max(y, 1.15); // an arm up
  }
  return y;
}

/** The sheet y where the shadow ends at x (shade lies on the -y side, under the rim). */
export function shadowEdgeY(depth, x) {
  return -SHEET.halfWidth + depth + SUN.slope * (x - SUN.pivotX) + rimJag(x);
}

export const DERRICK = { x: 34.55, arm: 2.1, width: 0.11, rope: 0.55 };

/** The derrick's arm and its hook, thrown long out of the rim's shadow, as polygons in sheet metres. */
export function derrickShadow(depth) {
  const bx = DERRICK.x; const by = shadowEdgeY(depth, bx) - 0.1;
  const n = Math.hypot(SUN.dirX, SUN.dirY); const ux = SUN.dirX / n; const uy = SUN.dirY / n;
  const tx = bx + ux * DERRICK.arm; const ty = by + uy * DERRICK.arm;
  const w = DERRICK.width / 2;
  const arm = [[bx - uy * w * 3, by + ux * w * 3], [tx - uy * w, ty + ux * w], [tx + uy * w, ty - ux * w], [bx + uy * w * 3, by - ux * w * 3]];
  // The rope hangs off the tip, and the hook block swings at its end
  const hx = tx + 0.05; const hy = ty + DERRICK.rope;
  const rope = [[tx - 0.018, ty], [hx - 0.018, hy], [hx + 0.018, hy], [tx + 0.018, ty]];
  const hook = [[hx - 0.1, hy], [hx + 0.1, hy], [hx + 0.07, hy + 0.17], [hx - 0.07, hy + 0.17]];
  return [arm, rope, hook];
}

function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** 0 in full sun, 1 in full shade, for a point on the sheet. depth null or 0: no shadow. */
export function shadeAt(depth, x, y) {
  if (depth == null) return 0;
  const d = shadowEdgeY(depth, x) - y;
  const k = Math.max(0, Math.min(1, 0.5 + d / (2 * SHADE.softEdge)));
  if (k === 1 || Math.abs(x - DERRICK.x - 0.6) > 1.6) return k;
  return derrickShadow(depth).some((p) => inside(p, x, y)) ? 1 : k;
}

/** Friction and curl factors from the shade under a stone. */
export function shadeOnIce(depth, x, y) {
  const k = shadeAt(depth, x, y);
  return { friction: 1 + (SHADE.friction - 1) * k, curl: 1 + (SHADE.curl - 1) * k };
}
