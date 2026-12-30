// Last-stone problems: real late-end positions where you hold the hammer with one stone to throw,
// each with a target (score two, take one, blank it). The same physics, rules and quarry shadow as
// a match; the end is scored by the rule. work/tests/last-stone-problems.test.mjs finds a winning
// shot for every one, and checks that throwing the stone away does not win it.

import { SHEET } from './sheet-geometry.js';
import { newSheet } from './simulate-shot.js';
import { newMatch } from './hammer-and-last-stone.js';

/** A stone at rest, `dx` metres past the tee (negative: in front of it) and `y` across. */
function at(team, number, dx, y) {
  return { id: `${team}-${number}`, team, number, x: SHEET.teeX + dx, y, vx: 0, vy: 0, spin: 0, angle: 0, inPlay: true, touched: false, thrown: false, trail: [], out: null };
}

const R = 0; // Red, you, with the hammer
const G = 1; // Gold

export const LAST_STONE_PROBLEMS = [
  {
    title: 'Draw for two', target: { score: 2 }, end: 6, ends: 6, totals: [3, 4],
    story: 'Last end, down one. Your stone sits second: put one inside it to win.',
    stones: [at(R, 1, 0.45, 0.42), at(G, 1, -0.75, -0.62), at(G, 2, -3.6, 0.15), at(G, 3, 1.25, 0.9)],
  },
  {
    title: 'Hit and stick', target: { score: 1 }, end: 5, ends: 6, totals: [2, 2],
    story: 'Gold is on the button. Take it out and stay for one.',
    stones: [at(G, 1, 0.05, -0.08), at(G, 2, 1.3, -0.9), at(R, 1, 1.45, 0.75)],
  },
  {
    title: 'Blank it', target: { blank: true }, end: 4, ends: 6, totals: [3, 1],
    story: 'Ahead by two. One Gold stone in the house: hit it, roll out, keep the hammer.',
    stones: [at(G, 1, -0.55, 1.05), at(R, 1, -4.4, -1.6)],
  },
  {
    title: 'Around the guard', target: { score: 1 }, end: 6, ends: 6, totals: [4, 4],
    story: 'Tied, last end. Gold is shot behind a centre guard: curl around it for the win.',
    stones: [at(G, 1, -0.1, 0.12), at(G, 2, -3.4, 0.05), at(G, 3, 0.9, -0.85)],
  },
  {
    title: 'Draw for three', target: { score: 3 }, end: 3, ends: 6, totals: [1, 3],
    story: 'Two Red stones count already. Draw a third inside Gold\'s best.',
    stones: [at(R, 1, 0.6, -0.35), at(R, 2, -0.75, 0.55), at(G, 1, 1.35, 0.25), at(G, 2, -3.2, -0.9)],
  },
  {
    title: 'Double for two', target: { score: 2 }, end: 6, ends: 6, totals: [5, 6],
    story: 'Down one. Two Gold stones sit side by side: take both out and your two count.',
    stones: [at(G, 1, 0.0, 0.1), at(G, 2, 0.05, -0.24), at(R, 1, 0.95, 0.8), at(R, 2, -1.1, -0.95)],
  },
];

/** What the target means in words, for the banner and the hint. */
export function targetText(p, short = false) {
  if (p.target.blank) return short ? 'Blank the end' : 'Blank the end (no stone in the house)';
  return p.target.score === 1 ? 'Score one' : `Score ${p.target.score === 2 ? 'two' : 'three'}`;
}

/** Did the end's result meet the problem's target? */
export function problemSolved(p, result) {
  if (p.target.blank) return result.blank;
  return !result.blank && result.team === R && result.points >= p.target.score;
}

/**
 * The ends before the problem, for the club board, adding up to the match score: the sides take
 * ends in turn (Gold first, as Red holds the hammer now), each side's points spread over its ends,
 * a blank where a side has nothing left to score.
 */
export function earlierEnds(n, totals) {
  const turns = [];
  for (let e = 1; e <= n; e++) turns.push(e % 2 === 1 ? G : R);
  const left = totals.slice();
  return turns.map((team, i) => {
    const mineLeft = turns.slice(i).filter((t) => t === team).length;
    const points = Math.ceil(left[team] / mineLeft);
    left[team] -= points;
    return points > 0 ? { end: i + 1, team, points, blank: false } : { end: i + 1, team: null, points: 0, blank: true };
  });
}

/** A match standing at the problem: its end and score, your hammer, the stones, one stone left. */
export function problemMatch(p) {
  const m = newMatch(p.ends, R);
  m.end = p.end;
  m.totals = p.totals.slice();
  m.endScores = earlierEnds(p.end - 1, p.totals);
  m.sheet = newSheet();
  m.sheet.stones = p.stones.map((s) => ({ ...s, trail: [] }));
  m.stoneInEnd = 15;
  return m;
}
