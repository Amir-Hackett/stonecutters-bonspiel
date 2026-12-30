// Scoring an end by the sport's rule: only stones in the house can count. The side with the stone
// nearest the button scores one point for each of its stones nearer than the other side's
// nearest stone. No stone in the house: a blank end, no score.

import { distanceToButton, isInHouse } from './sheet-geometry.js';

/** Stones in the house, nearest the button first, each with its measured distance in metres. */
export function measureHouse(stones) {
  return stones
    .filter((s) => s.inPlay && isInHouse(s))
    .map((s) => ({ stone: s, team: s.team, distance: distanceToButton(s) }))
    .sort((a, b) => a.distance - b.distance);
}

/**
 * Score the end as the stones lie now. Returns
 * { team, points, counting: [ids], measured: [...], blank } — team is null on a blank end.
 */
export function scoreTheEnd(stones) {
  const measured = measureHouse(stones);
  if (measured.length === 0) return { team: null, points: 0, counting: [], measured, blank: true };
  const team = measured[0].team;
  const counting = [];
  for (const m of measured) {
    if (m.team !== team) break;
    counting.push(m.stone.id);
  }
  return { team, points: counting.length, counting, measured, blank: false };
}

/** The shot stone: the single stone nearest the button in the house, or null. */
export function shotStone(stones) {
  const m = measureHouse(stones);
  return m.length ? m[0].stone : null;
}
