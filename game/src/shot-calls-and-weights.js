// The skip's vocabulary: named weights, the shots that can be called, and the solver that turns
// a call ("draw to the four foot, clockwise") into a speed and a line that will make it.

import { SHEET, HOUSE } from './sheet-geometry.js';
import { ICE } from './stone-slide-and-curl.js';
import { deliverStone, stepSheet, restingPointAlone } from './simulate-shot.js';

export const WEIGHT_MIN = 1.70;
export const WEIGHT_MAX = 4.20;

/** The weights a skip calls, by release speed in m/s (on fresh ice). */
export const NAMED_WEIGHTS = [
  { name: 'Hog-line short', upTo: 1.86 },
  { name: 'Guard', upTo: 2.04 },
  { name: 'Top of the house', upTo: 2.135 },
  { name: 'Button draw', upTo: 2.19 },
  { name: 'Back of the house', upTo: 2.245 },
  { name: 'Through the house', upTo: 2.45 },
  { name: 'Hack weight', upTo: 2.75 },
  { name: 'Board weight', upTo: 3.05 },
  { name: 'Normal take-out', upTo: 3.45 },
  { name: 'Peel', upTo: 99 },
];

export function weightName(speed) {
  return NAMED_WEIGHTS.find((w) => speed <= w.upTo).name;
}

/** The kinds of shot a skip can call. Each is played by the opponent's planner too. */
export const SHOT_CALLS = {
  draw: 'Draw',
  guard: 'Centre guard',
  cornerGuard: 'Corner guard',
  freeze: 'Freeze',
  takeout: 'Take-out',
  hitAndRoll: 'Hit and roll',
  raise: 'Raise',
  peel: 'Peel the guard',
};

/** First guess of the release speed that stops a straight stone at x on fresh ice. */
function speedGuess(x) {
  return Math.sqrt(2 * ICE.decel * Math.max(0.5, x - SHEET.releaseX));
}

/** Lateral position where a lone stone's path reaches x (or where it stops, if short). */
export function pathYAtX(polish, shot, x) {
  const sheet = { stones: [], polish, time: 0, steps: 0, hits: [], moving: false };
  const s = deliverStone(sheet, 0, 0, shot);
  let n = 0;
  while (sheet.moving && s.x < x && n < 240 * 40) { stepSheet(sheet, null, false); n++; }
  return s.y;
}

/** Speed and line for a draw that comes to rest at (x, y) with the given turn. */
export function solveDraw(polish, target, spin) {
  let speed = speedGuess(target.x);
  let angle = 0;
  for (let i = 0; i < 6; i++) {
    const r = restingPointAlone(polish, { speed, angle, spin });
    const runX = Math.max(1, r.x - SHEET.releaseX);
    const wantX = target.x - SHEET.releaseX;
    speed *= Math.sqrt(wantX / runX);
    angle += Math.atan2(target.y - r.y, wantX);
  }
  return { speed, angle, spin };
}

/** Line for a hit at `speed` that strikes a stone at (x, y), offset by `contact` metres. */
export function solveHit(polish, target, speed, spin, contact = 0) {
  let angle = Math.atan2(target.y + contact, target.x - SHEET.releaseX);
  for (let i = 0; i < 4; i++) {
    const y = pathYAtX(polish, { speed, angle, spin }, target.x - 0.29);
    angle += Math.atan2(target.y + contact - y, target.x - SHEET.releaseX);
  }
  return { speed, angle, spin };
}

/** The point on the ice where a lone stone thrown with `shot` would come to rest (the called spot). */
export function calledSpot(polish, shot) {
  return restingPointAlone(polish, shot);
}

/** A few named targets in the house for draws, in metres. */
export const DRAW_SPOTS = {
  button: { x: SHEET.teeX, y: 0 },
  topFour: { x: SHEET.teeX - HOUSE.r4 * 0.8, y: 0 },
  backFour: { x: SHEET.teeX + HOUSE.r4 * 0.7, y: 0 },
  centreGuard: { x: SHEET.teeX - HOUSE.r12 - 2.4, y: 0 },
};
