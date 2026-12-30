// The hammer and the order of play over a match.
//  - The side without the hammer throws first; the sides alternate, so the hammer throws the
//    sixteenth and last stone of the end.
//  - The side that scores an end gives the hammer to the other side; after a blank end the hammer
//    stays where it was.
//  - After the last end, a tied match plays an extra end.

import { STONES_PER_END } from './sheet-geometry.js';
import { newSheet } from './simulate-shot.js';

export const TEAM_NAMES = ['Redcut Crew', 'Goldvein Rink'];

/** A new match of `ends` ends; `hammer` is the side holding the hammer in end 1. */
export function newMatch(ends, hammer) {
  return {
    ends, end: 1, hammer, stoneInEnd: 0,
    endScores: [], // [{ end, team, points, blank }]
    totals: [0, 0],
    sheet: newSheet(),
    over: false, extraEnds: 0,
    winner: null,
  };
}

/** Which side throws stone k (0..15) of an end. */
export function teamToThrow(match, k = match.stoneInEnd) {
  const first = 1 - match.hammer;
  return k % 2 === 0 ? first : match.hammer;
}

/** The side's own stone number (1..8) for stone k of the end. */
export function stoneNumberFor(k) {
  return Math.floor(k / 2) + 1;
}

/** Stones each side still has to throw this end. */
export function stonesLeft(match) {
  const thrown = match.stoneInEnd;
  const left = [0, 0];
  for (let k = thrown; k < STONES_PER_END; k++) left[teamToThrow(match, k)]++;
  return left;
}

/** The last stone of the end: the hammer's eighth. */
export function isLastStone(match) {
  return match.stoneInEnd === STONES_PER_END - 1;
}

export function endIsComplete(match) {
  return match.stoneInEnd >= STONES_PER_END;
}

/** Close the end with its score, pass the hammer, and decide whether the match goes on. */
export function closeEnd(match, result) {
  match.endScores.push({ end: match.end, team: result.team, points: result.points, blank: result.blank });
  if (!result.blank) {
    match.totals[result.team] += result.points;
    match.hammer = 1 - result.team;
  }
  if (match.end >= match.ends + match.extraEnds) {
    if (match.totals[0] === match.totals[1]) {
      match.extraEnds++;
    } else {
      match.over = true;
      match.winner = match.totals[0] > match.totals[1] ? 0 : 1;
      return match;
    }
  }
  match.end++;
  match.stoneInEnd = 0;
  match.sheet = newSheet();
  return match;
}
