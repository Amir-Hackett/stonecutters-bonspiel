// The rival skip: reads the house, lists the shots worth calling, tries each one on a copy of the
// sheet (with its own thrower's likely miss), and calls the one that leaves the best end for its
// side, weighing the hammer and the stones still to come. Three rival skips play three styles.

import { SHEET, HOUSE, STONE_RADIUS, distanceToButton, isInHouse, isInFreeGuardZone } from './sheet-geometry.js';
import { copySheet, deliverStone, runUntilRest } from './simulate-shot.js';
import { applyDeliveryRules, snapshotStones, FREE_GUARD_ZONE_STONES } from './rules-hog-backline-free-guard-zone.js';
import { scoreTheEnd } from './score-the-end.js';
import { solveDraw, solveHit, SHOT_CALLS, weightName } from './shot-calls-and-weights.js';
import { seededRandom } from './seeded-random.js';

export const RIVAL_SKIPS = [
  // A ladder: a loose thrower who misreads the house, a steady club skip, and a sharp skip with an
  // accurate thrower who also plans the other side's answer (lookahead: its best 4 calls).
  // Measured by work/tests/ladder-sim.mjs, a player taking every call: wins 7/8, 5/8, 0/8.
  { name: 'Gunnar Holm', level: 'Newcomer', style: 'Hitter', motto: 'Clear the house, take one.', hitBonus: 0.22, guardBonus: -0.1, drawBonus: 0, speedSigma: 0.042, lineSigma: 0.0026, misread: 0.3 },
  { name: 'Wren Ashby', level: 'Club', style: 'Finesse', motto: 'Freeze, tap, steal.', hitBonus: -0.05, guardBonus: 0.05, drawBonus: 0.16, speedSigma: 0.016, lineSigma: 0.001, lookahead: 2, misread: 0.25 },
  { name: 'Ox Mallory', level: 'Hard', style: 'Guard wall', motto: 'Guards up, come around.', hitBonus: -0.08, guardBonus: 0.3, drawBonus: 0.06, speedSigma: 0.01, lineSigma: 0.0006, lookahead: 4 },
];

const HAMMER_VALUE = 0.75;

/**
 * Value of the sheet for `team`, as the end would likely finish: counting stones now, the
 * nearness of every stone to the button, guards in front of the house, and the hammer.
 */
export function judgePosition(stones, team, hasHammer, stonesLeftMine, stonesLeftTheirs, skip) {
  const result = scoreTheEnd(stones);
  const sign = result.team === team ? 1 : -1;
  const finished = stonesLeftMine + stonesLeftTheirs === 0;
  let value = 0;
  if (result.blank) value = hasHammer ? 0 : -0.25;
  else if (result.team === team) value = result.points - (hasHammer ? HAMMER_VALUE : 0);
  else value = -result.points + (hasHammer ? 0 : HAMMER_VALUE);
  if (finished) return value;
  // Not over: points can still change hands, so count them at a discount and add the shape.
  const late = 1 - (stonesLeftMine + stonesLeftTheirs) / 16;
  value *= 0.1 + 0.85 * late;
  const theirsLeft = stonesLeftTheirs > 0;
  for (const s of stones) {
    if (!s.inPlay) continue;
    const mine = s.team === team ? 1 : -1;
    if (isInHouse(s)) {
      value += mine * (0.2 + 0.15 * late) * (1 - distanceToButton(s) / (HOUSE.r12 + STONE_RADIUS));
      // An open stone in the house can be hit; one tucked behind a guard is hard to reach.
      const covered = stones.some((c) => c !== s && c.inPlay && c.x > SHEET.farHogX && c.x < s.x - 0.45 && Math.abs(c.y - s.y) < 0.36);
      if (mine > 0 && theirsLeft) value += covered ? 0.16 : -0.2;
    } else if (isInFreeGuardZone(s)) {
      const centre = Math.abs(s.y) < 0.7;
      // A centre guard helps the side without the hammer; corner guards help the hammer.
      const helpful = (centre && !hasHammer) || (!centre && hasHammer);
      value += mine * (helpful ? 0.36 + (skip ? skip.guardBonus : 0) : 0.06) * (1 - late);
    }
  }
  // The hammer wants an open sheet; the side without it wants traffic to hide behind.
  const traffic = stones.filter((s) => s.inPlay && (isInHouse(s) || isInFreeGuardZone(s))).length;
  value += (hasHammer ? -0.07 : 0.07) * traffic * (1 - late);
  // The side with the last stone can often answer one stone; a lone shot stone is worth less.
  if (!result.blank && sign < 0 && hasHammer && stonesLeftMine > 0) value += 0.35;
  return value;
}

/** List the shots worth calling for `team` on this sheet. */
export function candidateShots(sheet, team, thrownBefore) {
  const calls = [];
  const others = sheet.stones.filter((s) => s.inPlay && s.team !== team);
  const mine = sheet.stones.filter((s) => s.inPlay && s.team === team);
  const tee = SHEET.teeX;
  for (const spin of [1, -1]) {
    calls.push({ kind: 'draw', label: 'Button draw', target: { x: tee, y: 0 }, spin });
    calls.push({ kind: 'draw', label: 'Draw to the four foot', target: { x: tee - 0.45, y: -spin * 0.35 }, spin });
    calls.push({ kind: 'draw', label: 'Draw to the side', target: { x: tee - 0.2, y: spin * 0.95 }, spin });
    calls.push({ kind: 'guard', label: SHOT_CALLS.guard, target: { x: tee - HOUSE.r12 - 2.2, y: spin * 0.1 }, spin });
    calls.push({ kind: 'cornerGuard', label: SHOT_CALLS.cornerGuard, target: { x: tee - HOUSE.r12 - 1.6, y: spin * 1.15 }, spin });
    for (const g of mine.filter((s) => isInFreeGuardZone(s))) {
      calls.push({ kind: 'draw', label: 'Draw behind cover', target: { x: Math.min(tee + 0.3, g.x + 2.6), y: g.y }, spin });
    }
    for (const o of others) {
      const guardSafe = thrownBefore < FREE_GUARD_ZONE_STONES && isInFreeGuardZone(o);
      if (isInHouse(o)) {
        calls.push({ kind: 'freeze', label: SHOT_CALLS.freeze, target: { x: o.x - STONE_RADIUS * 2.05, y: o.y }, spin });
      }
      if (guardSafe) continue;
      if (isInHouse(o) || o.x > SHEET.farHogX) {
        calls.push({ kind: 'takeout', label: SHOT_CALLS.takeout, hit: o, speed: 3.15, contact: 0, spin });
        calls.push({ kind: 'hitAndRoll', label: SHOT_CALLS.hitAndRoll, hit: o, speed: 2.75, contact: spin * 0.09, spin });
        if (isInFreeGuardZone(o)) calls.push({ kind: 'peel', label: SHOT_CALLS.peel, hit: o, speed: 3.9, contact: 0, spin });
      }
    }
    for (const m of mine) {
      if (isInFreeGuardZone(m)) calls.push({ kind: 'raise', label: SHOT_CALLS.raise, hit: m, speed: 2.42, contact: 0, spin });
    }
  }
  return calls;
}

/** Turn a call into the speed and line that would make it on this ice. */
export function aimCall(sheet, call) {
  if (call.hit) return solveHit(sheet.polish, call.hit, call.speed, call.spin, call.contact);
  return solveDraw(sheet.polish, call.target, call.spin);
}

/** Play `shot` for `team` on a copy of the sheet and return the copy at rest. */
export function tryShot(sheet, team, number, shot, thrownBefore) {
  const copy = copySheet(sheet);
  const before = snapshotStones(copy.stones);
  const thrown = deliverStone(copy, team, number, shot);
  runUntilRest(copy, thrown, null, false, 45);
  applyDeliveryRules(copy.stones, thrown, before, thrownBefore);
  return copy;
}

/**
 * The rival skip's call for the next stone. `ctx` = { team, number, hasHammer, stonesLeftMine,
 * stonesLeftTheirs, thrownBefore, skip, rand }. Returns { call, shot, value, tried }.
 */
export function planNextShot(sheet, ctx) {
  const { team, skip, rand } = ctx;
  const calls = candidateShots(sheet, team, ctx.thrownBefore);
  let best = null;
  const ranked = [];
  const samples = 3;
  for (const call of calls) {
    const shot = aimCall(sheet, call);
    let total = 0;
    for (let i = 0; i < samples; i++) {
      // Try the shot as the thrower might really throw it: a little heavy, light, wide or narrow.
      const miss = [{ ds: 0, da: 0 }, { ds: skip.speedSigma, da: skip.lineSigma }, { ds: -skip.speedSigma, da: -skip.lineSigma }][i];
      const tried = tryShot(sheet, team, ctx.number, { ...shot, speed: shot.speed + miss.ds, angle: shot.angle + miss.da }, ctx.thrownBefore);
      total += judgePosition(tried.stones, team, ctx.hasHammer, ctx.stonesLeftMine - 1, ctx.stonesLeftTheirs, skip);
    }
    let value = total / samples;
    if (call.hit) value += skip.hitBonus * 0.5;
    else if (call.kind === 'draw' || call.kind === 'freeze') value += skip.drawBonus * 0.5;
    // Break ties the same way on the same seed; a newcomer skip also misreads the house a little.
    value += (rand() - 0.5) * (0.02 + (skip.misread || 0));
    ranked.push({ call, shot, value });
    if (!best || value > best.value) best = { call, shot, value };
  }
  // The hard skip looks one stone further: for its best few calls, the other side's best answer.
  if (skip.lookahead && ctx.stonesLeftTheirs > 0) best = lookAhead(sheet, ctx, ranked, skip.lookahead) || best;
  best.tried = calls.length;
  best.weightName = weightName(best.shot.speed);
  return best;
}

/**
 * One stone deeper: play each of the `n` best calls, let the other side plan its best answer on
 * the result (as this skip would play it), and keep the call that is still best after that answer.
 */
function lookAhead(sheet, ctx, ranked, n) {
  const { team, skip } = ctx;
  const answerRand = seededRandom(97 + ctx.thrownBefore);
  let best = null;
  for (const c of ranked.sort((a, b) => b.value - a.value).slice(0, n)) {
    const after = tryShot(sheet, team, ctx.number, c.shot, ctx.thrownBefore);
    const reply = planNextShot(after, {
      team: 1 - team, number: Math.floor((ctx.thrownBefore + 1) / 2) + 1, hasHammer: !ctx.hasHammer,
      stonesLeftMine: ctx.stonesLeftTheirs, stonesLeftTheirs: ctx.stonesLeftMine - 1,
      thrownBefore: ctx.thrownBefore + 1, skip: { ...skip, lookahead: 0, misread: 0 }, rand: answerRand,
    });
    const answered = tryShot(after, 1 - team, ctx.number, reply.shot, ctx.thrownBefore + 1);
    const value = judgePosition(answered.stones, team, ctx.hasHammer, ctx.stonesLeftMine - 1, ctx.stonesLeftTheirs - 1, skip) * 0.7 + c.value * 0.3;
    if (!best || value > best.value) best = { call: c.call, shot: c.shot, value };
  }
  return best;
}

/** What the rival thrower actually delivers: the called shot with a seeded miss. */
export function throwWithError(shot, skip, rand) {
  return {
    speed: shot.speed + rand.gauss() * skip.speedSigma,
    angle: shot.angle + rand.gauss() * skip.lineSigma,
    spin: shot.spin,
  };
}

/** A sentence for the slate: the plan for the end, from the hammer and the score. */
export function planForTheEnd(hasHammer, scoreDiff, endsLeft) {
  if (hasHammer) {
    if (scoreDiff < 0 && endsLeft <= 2) return 'Plan: hammer, behind: fill the house, take 2';
    return 'Plan: hammer: corners open, take 2 or blank';
  }
  if (scoreDiff > 0 && endsLeft <= 2) return 'Plan: no hammer, ahead: hit, force them to 1';
  return 'Plan: no hammer: centre guard, steal or force 1';
}

/** The plan in a few words for one line: "take 2 or blank". */
export function shortPlan(hasHammer, scoreDiff, endsLeft) {
  if (hasHammer) return scoreDiff < 0 && endsLeft <= 2 ? 'Fill the house, take 2' : 'Corners open, take 2';
  return scoreDiff > 0 && endsLeft <= 2 ? 'Hit everything, force 1' : 'Centre guard, steal';
}

/** Short label for a call, as the slate shows it. */
export function describeCall(call) {
  if (call.hit) {
    const who = call.hit.id ? `${call.hit.team === 0 ? 'Red' : 'Gold'} ${call.hit.number}` : 'the stone';
    return `${call.label} on ${who}`;
  }
  return call.label;
}
