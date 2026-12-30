// The fixed-step simulation of the sheet: every stone in play, slid, curled, swept and struck at
// 240 steps a second. The same world and the same inputs always give the same result, so an end
// can be replayed exactly from its seed.

import { SHEET } from './sheet-geometry.js';
import { slideAndCurl, stoneSpeed } from './stone-slide-and-curl.js';
import { iceUnderStone, polishUnderBrooms, freshPolishMap, copyPolishMap, SWEEP } from './sweeping-bends-the-line.js';
import { resolveTakeoutContact } from './takeout-collisions.js';
import { leavesPlay } from './rules-hog-backline-free-guard-zone.js';

export const STEP = 1 / 240;
const TRAIL_EVERY = 12; // steps between trail points (20 per second)

/** A new empty sheet for an end. */
export function newSheet() {
  return { stones: [], polish: freshPolishMap(), time: 0, steps: 0, hits: [], moving: false };
}

/** A copy the planner can try shots on without touching the real sheet. */
export function copySheet(sheet) {
  return {
    stones: sheet.stones.map((s) => ({ ...s, trail: [] })),
    polish: copyPolishMap(sheet.polish),
    time: 0, steps: 0, hits: [], moving: false,
  };
}

/** Put a thrown stone on the ice at the release point with its speed, line and turn. */
export function deliverStone(sheet, team, number, shot) {
  const stone = {
    id: `${team}-${number}`, team, number,
    x: SHEET.releaseX, y: 0,
    vx: Math.cos(shot.angle) * shot.speed, vy: Math.sin(shot.angle) * shot.speed,
    spin: shot.spin, angle: 0, inPlay: true, touched: false, thrown: true,
    trail: [{ x: SHEET.releaseX, y: 0, swept: false }], out: null,
  };
  for (const s of sheet.stones) s.thrown = false;
  sheet.shotNo = (sheet.shotNo || 0) + 1;
  sheet.stones.push(stone);
  sheet.moving = true;
  return stone;
}

/**
 * One fixed step. `sweep` is {stoneId, on} for the stone the brooms follow (or null).
 * Returns the hits that happened in this step.
 */
export function stepSheet(sheet, sweep, recordTrail = true) {
  const dt = STEP;
  const live = sheet.stones.filter((s) => s.inPlay);
  let anyMoving = false;
  for (const s of live) {
    if (s.vx === 0 && s.vy === 0) continue;
    const swept = !!(sweep && sweep.on && sweep.stoneId === s.id && s.x < SHEET.backX);
    if (swept) polishUnderBrooms(sheet.polish, s.x, s.y, dt);
    const moving = slideAndCurl(s, dt, iceUnderStone(sheet.polish, s, swept));
    if (moving) anyMoving = true;
    s.sweptNow = swept;
    const out = leavesPlay(s);
    if (out) { s.inPlay = false; s.out = out; s.vx = 0; s.vy = 0; }
  }
  const hits = [];
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i];
      const b = live[j];
      if (!a.inPlay || !b.inPlay) continue;
      if (a.vx === 0 && a.vy === 0 && b.vx === 0 && b.vy === 0) continue;
      const speed = resolveTakeoutContact(a, b);
      if (speed > 0.02) {
        for (const s of [a, b]) {
          if (s.struckShot !== sheet.shotNo) { s.struckShot = sheet.shotNo; s.struckAt = s.trail.length; }
          s.trail.push({ x: s.x, y: s.y, swept: false });
        }
        hits.push({ a: a.id, b: b.id, speed, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, time: sheet.time });
        anyMoving = true;
      }
    }
  }
  sheet.steps++;
  sheet.time += dt;
  if (recordTrail && sheet.steps % TRAIL_EVERY === 0) {
    for (const s of live) {
      if (stoneSpeed(s) > 0 && s.inPlay) s.trail.push({ x: s.x, y: s.y, swept: !!s.sweptNow });
    }
  }
  if (hits.length) sheet.hits.push(...hits);
  sheet.moving = anyMoving || live.some((s) => s.inPlay && stoneSpeed(s) > 0);
  return hits;
}

/**
 * Run the sheet until every stone rests. `sweepPolicy(sheet, stone)` returns true to sweep
 * the thrown stone on this step. Returns the number of seconds it took.
 */
export function runUntilRest(sheet, thrown, sweepPolicy = null, recordTrail = false, maxSeconds = 60) {
  const sweep = { stoneId: thrown ? thrown.id : null, on: false, stamina: 1 };
  const t0 = sheet.time;
  while (sheet.moving && sheet.time - t0 < maxSeconds) {
    sweep.on = !!(sweepPolicy && thrown && thrown.inPlay && sweep.stamina > 0 && sweepPolicy(sheet, thrown));
    if (sweep.on) sweep.stamina -= SWEEP.staminaPerSecond * STEP;
    stepSheet(sheet, sweep, recordTrail);
  }
  return sheet.time - t0;
}

/** Where a lone stone already sliding (position, velocity, spin) comes to rest if nobody sweeps it. */
export function restingPointFrom(polish, stone) {
  const s = { ...stone, trail: [], inPlay: true, id: 'ghost' };
  const sheet = { stones: [s], polish, time: 0, steps: 0, hits: [], moving: true };
  const path = [{ x: s.x, y: s.y }];
  let n = 0;
  while (sheet.moving && s.inPlay && n < 240 * 70) {
    stepSheet(sheet, null, false);
    if (++n % 24 === 0) path.push({ x: s.x, y: s.y });
  }
  path.push({ x: s.x, y: s.y });
  return { x: s.x, y: s.y, inPlay: s.inPlay, path, seconds: sheet.time };
}

/** Where a lone stone thrown with `shot` comes to rest on this ice, ignoring other stones. */
export function restingPointAlone(polish, shot, sweptAll = false) {
  const sheet = { stones: [], polish, time: 0, steps: 0, hits: [], moving: false };
  const s = deliverStone(sheet, 0, 0, shot);
  const path = [{ x: s.x, y: s.y }];
  const sweep = { stoneId: s.id, on: sweptAll };
  let n = 0;
  const savedPolish = sweptAll ? copyPolishMap(polish) : null;
  if (savedPolish) sheet.polish = savedPolish;
  while (sheet.moving && n < 240 * 70) {
    stepSheet(sheet, sweep, false);
    if (++n % 24 === 0) path.push({ x: s.x, y: s.y });
    if (!s.inPlay) break;
  }
  path.push({ x: s.x, y: s.y });
  return { x: s.x, y: s.y, inPlay: s.inPlay, path, seconds: sheet.time };
}
