// The rules a stone answers to after it is thrown.
//  - Side boards: a stone that touches the side boards is out of play.
//  - Back line: a stone wholly past the back line is out of play.
//  - Hog line: a thrown stone that comes to rest short of the far hog line is removed, unless it
//    touched a stone in play.
//  - Free guard zone (five-rock rule): until five stones of the end have been thrown, a stone in
//    the free guard zone may not be knocked out of play by the other side. If it is, the stones go
//    back where they were and the thrown stone is removed.

import { SHEET, STONE_RADIUS, isInFreeGuardZone } from './sheet-geometry.js';

export const FREE_GUARD_ZONE_STONES = 5;

/** True when a sliding stone has gone out of play over the side boards or past the back line. */
export function leavesPlay(stone) {
  if (Math.abs(stone.y) + STONE_RADIUS > SHEET.halfWidth) return 'boards';
  if (stone.x - STONE_RADIUS > SHEET.backX) return 'back line';
  return null;
}

/** A thrown stone at rest that did not clear the far hog line and hit nothing. */
export function shortOfHogLine(stone) {
  return stone.x - STONE_RADIUS <= SHEET.farHogX && !stone.touched;
}

/** Snapshot of where the stones in play lie, so a free-guard-zone breach can be put back. */
export function snapshotStones(stones) {
  return stones.map((s) => ({ id: s.id, x: s.x, y: s.y, inPlay: s.inPlay, guard: s.inPlay && isInFreeGuardZone(s) }));
}

/**
 * After a shot comes to rest: apply the hog line and the free guard zone.
 * `thrownBefore` is how many stones of the end were thrown before this one.
 * Returns the name of the rule applied, or null.
 */
export function applyDeliveryRules(stones, thrown, before, thrownBefore) {
  if (thrown.inPlay && shortOfHogLine(thrown)) {
    thrown.inPlay = false;
    return 'hog line';
  }
  if (thrownBefore < FREE_GUARD_ZONE_STONES) {
    const breached = before.some((b) => {
      if (!b.guard) return false;
      const s = stones.find((t) => t.id === b.id);
      return s && s.team !== thrown.team && !s.inPlay;
    });
    if (breached) {
      for (const b of before) {
        const s = stones.find((t) => t.id === b.id);
        if (!s) continue;
        s.x = b.x; s.y = b.y; s.inPlay = b.inPlay; s.vx = 0; s.vy = 0;
      }
      thrown.inPlay = false;
      return 'free guard zone';
    }
  }
  return null;
}
