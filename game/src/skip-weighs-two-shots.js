// The skip's decision, shown: of every shot worth calling, the best draw and the best hit, each
// played out on a copy of the sheet as thrown perfectly, with what it would leave in the house.
// The shadow is in the copy too, so a draw that finishes in the shade bends as it will for real.
// Press V while aiming to see the two; C takes the skip's own call.

import { copySheet, deliverStone, runUntilRest } from './simulate-shot.js';
import { applyDeliveryRules, snapshotStones } from './rules-hog-backline-free-guard-zone.js';
import { scoreTheEnd } from './score-the-end.js';
import { candidateShots, aimCall, judgePosition, describeCall } from './opponent-plans-its-end.js';

const DRAWS = ['draw', 'freeze'];
const HITS = ['takeout', 'hitAndRoll'];

/** Play one call out on a copy; returns its path, where the thrown stone rests, and the count after. */
export function playOutCall(sheet, call, team, number, thrownBefore) {
  const shot = aimCall(sheet, call);
  const copy = copySheet(sheet);
  const before = snapshotStones(copy.stones);
  const thrown = deliverStone(copy, team, number, shot);
  runUntilRest(copy, thrown, null, true, 45);
  applyDeliveryRules(copy.stones, thrown, before, thrownBefore);
  return { call, shot, label: describeCall(call), path: thrown.trail.concat([{ x: thrown.x, y: thrown.y }]), rest: thrown, stones: copy.stones, count: scoreTheEnd(copy.stones) };
}

/** The best draw and the best hit open to `team` now, each with what it would leave. */
export function bestDrawAndHit(sheet, ctx) {
  const calls = candidateShots(sheet, ctx.team, ctx.thrownBefore);
  const best = {};
  for (const call of calls) {
    const kind = DRAWS.includes(call.kind) ? 'draw' : HITS.includes(call.kind) ? 'hit' : null;
    if (!kind) continue;
    const out = playOutCall(sheet, call, ctx.team, ctx.number, ctx.thrownBefore);
    out.value = judgePosition(out.stones, ctx.team, ctx.hasHammer, ctx.stonesLeftMine - 1, ctx.stonesLeftTheirs, ctx.skip);
    if (!best[kind] || out.value > best[kind].value) best[kind] = out;
  }
  return [best.draw, best.hit].filter(Boolean);
}
