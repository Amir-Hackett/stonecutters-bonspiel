// Sweeping, and the ice that remembers it.
//
// While the brooms work in front of a stone the ice under it is warmed: friction drops to 86% and
// the curl to 60%, so a swept stone runs farther and straighter. Every stroke also polishes the
// pebble in a grid of 20 cm cells; polish stays for the rest of the end, so any later stone that
// crosses a polished lane runs a little faster and straighter there too (at full polish, friction
// 94% and curl 78%). The ice is re-pebbled, polish wiped, between ends.

import { SHEET } from './sheet-geometry.js';

export const SWEEP = {
  friction: 0.86,
  curl: 0.60,
  polishFriction: 0.06,   // friction lost at full polish
  polishCurl: 0.22,       // curl lost at full polish
  polishPerSecond: 0.9,   // how fast a cell polishes under the brooms
  staminaPerSecond: 0.11, // a full sweep reserve lasts about 9 s of brushing
  recoverPerStone: 0.55,
};

const CELL = 0.2;
const X0 = SHEET.nearHogX;
const COLS = Math.ceil((SHEET.boardsX - X0) / CELL);
const ROWS = Math.ceil((SHEET.halfWidth * 2) / CELL);

/** A fresh polish map for a new end: every cell unpolished. */
export function freshPolishMap() {
  return { cell: CELL, x0: X0, cols: COLS, rows: ROWS, polish: new Float32Array(COLS * ROWS) };
}

function cellIndex(map, x, y) {
  const c = Math.floor((x - map.x0) / map.cell);
  const r = Math.floor((y + SHEET.halfWidth) / map.cell);
  if (c < 0 || r < 0 || c >= map.cols || r >= map.rows) return -1;
  return r * map.cols + c;
}

/** Polish (0..1) of the ice at a point. */
export function polishAt(map, x, y) {
  const i = cellIndex(map, x, y);
  return i < 0 ? 0 : map.polish[i];
}

/** Brooms working ahead of a stone at (x, y): polish the cells across its path. */
export function polishUnderBrooms(map, x, y, dt) {
  for (let dy = -0.2; dy <= 0.2001; dy += 0.1) {
    for (let dx = 0.1; dx <= 0.4001; dx += 0.15) {
      const i = cellIndex(map, x + dx, y + dy);
      if (i >= 0) map.polish[i] = Math.min(1, map.polish[i] + SWEEP.polishPerSecond * dt * (1 - Math.abs(dy) * 2));
    }
  }
}

/** Friction and curl factors for the ice under a stone: swept now, polished earlier, or fresh. */
export function iceUnderStone(map, stone, sweptNow) {
  const p = polishAt(map, stone.x, stone.y);
  let friction = 1 - SWEEP.polishFriction * p;
  let curl = 1 - SWEEP.polishCurl * p;
  if (sweptNow) {
    friction *= SWEEP.friction;
    curl *= SWEEP.curl;
  }
  return { friction, curl };
}

/** How much polish an end has built up: the share of cells polished past half. */
export function polishedShare(map) {
  let n = 0;
  for (let i = 0; i < map.polish.length; i++) if (map.polish[i] > 0.5) n++;
  return n / map.polish.length;
}

/** Copy a polish map (the opponent's planner tries shots on a copy). */
export function copyPolishMap(map) {
  return { ...map, polish: new Float32Array(map.polish) };
}
