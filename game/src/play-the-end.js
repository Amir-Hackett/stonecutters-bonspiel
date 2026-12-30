// The flow of play, stone by stone: your turn to call and throw, the rival skip's turn, the
// stone running (with brooms), the rules applied when it rests, the end scored, the hammer passed,
// the match closed. No drawing here: draw-frame.js shows what this holds.

import { SHEET, STONES_PER_END } from './sheet-geometry.js';
import { stoneSpeed, stoneRpm } from './stone-slide-and-curl.js';
import { STEP, deliverStone, stepSheet, restingPointAlone, restingPointFrom } from './simulate-shot.js';
import { SWEEP, copyPolishMap } from './sweeping-bends-the-line.js';
import { shadowDepth, shadeAt } from './quarry-shadow-on-the-ice.js';
import { bestDrawAndHit } from './skip-weighs-two-shots.js';
import { snapshotStones, applyDeliveryRules } from './rules-hog-backline-free-guard-zone.js';
import { scoreTheEnd, shotStone } from './score-the-end.js';
import { newMatch, teamToThrow, stoneNumberFor, stonesLeft, closeEnd, endIsComplete, isLastStone } from './hammer-and-last-stone.js';
import { planNextShot, throwWithError, RIVAL_SKIPS, planForTheEnd, shortPlan, describeCall } from './opponent-plans-its-end.js';
import { weightName, WEIGHT_MIN, WEIGHT_MAX } from './shot-calls-and-weights.js';
import { makeCamera, menuCardAt } from './camera-and-layout.js';
import { LAST_STONE_PROBLEMS, problemMatch, problemSolved, targetText } from './last-stone-problems.js';
import { seededRandom } from './seeded-random.js';

export const PLAYER = 0;
export const RIVAL = 1;
export const PLAYER_SKIP = { name: 'Your skip', style: 'Balanced', hitBonus: 0, guardBonus: 0.05, drawBonus: 0.04, speedSigma: 0.03, lineSigma: 0.0016 };
export const SLIDE_SECONDS = 1.6; // the delivery marker crosses the whole bar in this time
const SLIDE_SPAN = 0.5;      // the bar spans the called weight ± 0.25 m/s
const TIME_SCALE = 2.2;      // the stone runs 2.2x real time near the house; F runs it faster
const RUN_UP_SCALE = 3.4;    // your stone on its way down the sheet, before the far hog line
const RIVAL_RUN_UP_SCALE = 5; // the rival's stone on its way down: nothing for you to do yet
const RIVAL_CALL_SECONDS = 0.8; // the rival skip's pause to call the shot
const SETTLE_SECONDS = 0.6;     // the pause on stones at rest before the next one

/** How fast the stone runs now: quick down the sheet, real enough to watch near the house. */
function runScale(g) {
  if (g.fast) return 6;
  const st = g.thrown;
  const runUp = st && st.x < SHEET.farHogX - 1 && !g.hitsThisShot.length;
  if (!runUp) return TIME_SCALE;
  return st.team === PLAYER ? RUN_UP_SCALE : RIVAL_RUN_UP_SCALE;
}
export const VIEW_SCALE = 106; // px per metre while aiming and running
export const VIEW_CX = 34.2;   // the camera's rest point: far hog line to back line in view
export const HOUSE_SCALE = 128; // px per metre when the camera settles on the house

/** A new game. opts = { ends, rival (0..2), seed, playerHammer }. */
export function createGame(opts) {
  const rand = seededRandom(opts.seed ?? 1);
  const g = {
    opts, rand, seed: opts.seed ?? 1,
    rival: RIVAL_SKIPS[opts.rival ?? 0],
    match: newMatch(opts.ends ?? 6, opts.playerHammer ? PLAYER : RIVAL),
    phase: 'menu', timer: 0, clock: 0,
    cam: makeCamera(VIEW_CX, VIEW_SCALE), camTarget: { cx: VIEW_CX, scale: VIEW_SCALE },
    aim: { x: SHEET.teeX, y: 0 }, calledSpeed: 2.16, spin: 1,
    suggestion: null, callLabel: 'Button draw', userChanged: false,
    predicted: null, slide: 0, sliding: false,
    thrown: null, thrownShot: null, calledShot: null, call: null,
    unswept: null, nowLine: null, sweepDelta: null, sweepOn: false, stamina: 1, fast: false,
    hitFlash: [], banner: null, events: [], ruleNote: null, endResult: null,
    rivalMood: 0, stepCarry: 0, firstInput: false, sweptStones: 0, hitsThisShot: [],
    houseBefore: null,
  };
  return g;
}

/** Begin the match from the menu. */
export function beginMatch(g) {
  g.phase = 'between';
  startTurn(g);
}

function aimAngle(aim) {
  return Math.atan2(aim.y, aim.x - SHEET.releaseX);
}

function broomFor(shot) {
  const x = SHEET.teeX;
  return { x, y: Math.tan(shot.angle) * (x - SHEET.releaseX) };
}

export function planContext(g, team, skip) {
  const m = g.match;
  const left = stonesLeft(m);
  return {
    team, number: stoneNumberFor(m.stoneInEnd), hasHammer: m.hammer === team,
    stonesLeftMine: left[team], stonesLeftTheirs: left[1 - team], thrownBefore: m.stoneInEnd, skip, rand: g.rand,
  };
}

/** Whose stone it is, and set up the call for it. */
export function startTurn(g) {
  const m = g.match;
  const team = teamToThrow(m);
  g.thrown = null; g.sweepDelta = null; g.unswept = null; g.nowLine = null; g.ruleNote = null;
  g.hitsThisShot = [];
  g.stamina = Math.min(1, g.stamina + SWEEP.recoverPerStone);
  g.camTarget = { cx: VIEW_CX, scale: VIEW_SCALE };
  g.houseBefore = shotStone(m.sheet.stones);
  // The sun is lower for every stone: the quarry's shadow reaches farther across the sheet
  m.sheet.polish.shade = shadowDepth(m.end - 1, m.stoneInEnd, m.ends);
  g.banner = isLastStone(m) ? { text: 'LAST STONE', colour: '#ffd25a', sub: `${team === PLAYER ? 'You have' : `${g.rival.name} has`} the hammer`, t: 0 } : null;
  if (team === PLAYER) {
    takePlan(g, planNextShot(m.sheet, planContext(g, team, PLAYER_SKIP)));
  } else {
    // The rival plans a frame later, so "calling the shot" is on screen while it thinks
    g.phase = 'rivalAim';
    g.timer = 0;
    g.calledShot = null;
    g.callLabel = `${g.rival.name} is calling…`;
  }
}

/**
 * A last-stone problem: the position on the ice, your hammer and one stone, the target on the
 * banner. No skip's call here: the shot is yours to find.
 */
export function startProblem(g, i) {
  const n = LAST_STONE_PROBLEMS.length;
  const index = ((i % n) + n) % n;
  const p = LAST_STONE_PROBLEMS[index];
  Object.assign(g, { problem: { index, solved: null }, match: problemMatch(p), stamina: 1, endResult: null, choice: null, celebrate: null, showMeasure: false });
  startTurn(g);
  g.suggestion = null; g.suggestionLine = null;
  // The broom starts on the centre line at draw weight, not on the planner's answer
  g.aim = { x: SHEET.teeX, y: 0 }; g.calledSpeed = 2.16; g.spin = 1;
  updatePrediction(g);
  g.callLabel = targetText(p, true); // the shot panel's big line: the short form
  g.banner = { text: `PROBLEM ${index + 1} OF ${n}: ${p.title.toUpperCase()}`, colour: '#ffd25a', sub: `${targetText(p)}. ${p.story}`, t: 0 };
}

/** The rival skip calls its shot (once the "calling" frame is on screen). */
export function planRivalCall(g) {
  if (g.phase === 'rivalAim' && !g.calledShot) takePlan(g, planNextShot(g.match.sheet, planContext(g, RIVAL, g.rival)));
}

/** Put a planned call on the ice: the broom, the weight, the turn and the called line. */
function takePlan(g, plan) {
  const m = g.match;
  const team = teamToThrow(m);
  g.call = plan.call;
  g.calledShot = plan.shot;
  g.callLabel = describeCall(plan.call);
  g.aim = broomFor(plan.shot);
  g.calledSpeed = plan.shot.speed;
  g.spin = plan.shot.spin;
  g.userChanged = false;
  if (team === PLAYER) {
    g.phase = 'aim';
    g.suggestion = plan;
    // The skip's line stays on the ice, faint, while the player aims elsewhere
    g.suggestionLine = restingPointAlone(m.sheet.polish, plan.shot);
  }
  updatePrediction(g);
}

/** The called line on this ice for the current aim, weight and turn. */
export function updatePrediction(g) {
  const shot = { speed: g.calledSpeed, angle: aimAngle(g.aim), spin: g.spin };
  g.predicted = restingPointAlone(g.match.sheet.polish, shot);
  if (g.userChanged) g.callLabel = `Your call: ${weightName(g.calledSpeed)}`;
}

/** Throw a stone for `team` with `shot`, the call being `called`. */
export function throwStone(g, team, shot) {
  const m = g.match;
  g.before = snapshotStones(m.sheet.stones);
  g.thrownBefore = m.stoneInEnd;
  g.thrownShot = shot;
  g.choice = null;
  g.thrown = deliverStone(m.sheet, team, stoneNumberFor(m.stoneInEnd), shot);
  g.unswept = restingPointAlone(copyPolishMap(m.sheet.polish), shot);
  g.nowLine = g.unswept;
  g.sweepDelta = null;
  g.sweepOn = false;
  g.sweepPolicyNext = 0;
  g.hitFlash = [];
  g.phase = 'running';
  g.events.push({ type: 'release' });
}

/** Offset of a point from the straight line the stone was thrown along (its curl). */
function curlOffset(shot, p) {
  return -(p.x - SHEET.releaseX) * Math.sin(shot.angle) + p.y * Math.cos(shot.angle);
}

/** The point where a path first reaches x, interpolated; null if it never does. */
export function pointAtX(path, x) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]; const b = path[i];
    if (a.x <= x && b.x >= x && b.x > a.x) {
      const t = (x - a.x) / (b.x - a.x);
      return { x, y: a.y + (b.y - a.y) * t };
    }
  }
  return null;
}

function refreshSweepDelta(g) {
  if (!g.thrown || g.hitsThisShot.length) return;
  g.nowLine = restingPointFrom(g.match.sheet.polish, g.thrown);
  const farther = g.nowLine.x - g.unswept.x;
  // Less curl, measured at the same spot on the ice: where the unswept stone would have stopped,
  // how much nearer the line of the throw the swept stone runs.
  const sweptPath = g.thrown.trail.concat(g.nowLine.path);
  const there = pointAtX(sweptPath, g.unswept.x) || g.nowLine;
  const straighter = Math.abs(curlOffset(g.thrownShot, g.unswept)) - Math.abs(curlOffset(g.thrownShot, there));
  if (g.sweptStones > 0 || farther > 0.05) g.sweepDelta = { farther: Math.max(0, farther), straighter: Math.max(0, straighter) };
}

/** The brooms' policy when nobody is holding Space: sweep while the stone would come up short. */
export function autoSweep(g) {
  const call = g.call;
  if (!call || call.hit || !g.thrown) return false;
  if (g.thrown.x > SHEET.teeX) return false;
  if (g.match.sheet.steps >= g.sweepPolicyNext) {
    g.sweepPolicyNext = g.match.sheet.steps + 48;
    const p = restingPointFrom(g.match.sheet.polish, g.thrown);
    g.autoSweepOn = p.x < call.target.x - 0.08;
  }
  return g.autoSweepOn;
}

/** Advance the running stone by n fixed steps. */
export function runSteps(g, n, playerSweepHeld) {
  const m = g.match;
  for (let i = 0; i < n && m.sheet.moving; i++) {
    const mine = g.thrown.team === PLAYER;
    let on = mine && !g.autoplay ? playerSweepHeld : autoSweep(g);
    on = on && g.stamina > 0 && g.thrown.inPlay && g.thrown.x < SHEET.backX && stoneSpeed(g.thrown) > 0;
    if (on) { g.stamina -= SWEEP.staminaPerSecond * STEP; g.sweptStones++; }
    g.sweepOn = on;
    const hits = stepSheet(m.sheet, { stoneId: g.thrown.id, on });
    for (const h of hits) {
      g.hitsThisShot.push(h);
      g.hitFlash.push({ ...h, age: 0 });
      g.events.push({ type: 'hit', speed: h.speed });
    }
    if (on && m.sheet.steps % 24 === 0) refreshSweepDelta(g);
  }
  if (!m.sheet.moving) settle(g);
}

/** The stones are at rest: apply the rules and move on. */
function settle(g) {
  const m = g.match;
  refreshSweepDelta(g);
  g.sweepOn = false;
  const rule = applyDeliveryRules(m.sheet.stones, g.thrown, g.before, g.thrownBefore);
  g.ruleNote = rule ? (rule === 'hog line' ? 'Hog line: stone removed' : 'Free guard zone: stones replaced, thrown stone removed') : null;
  const after = shotStone(m.sheet.stones);
  const playerShot = after && after.team === PLAYER;
  const was = g.houseBefore && g.houseBefore.team === PLAYER;
  g.rivalMood = after ? (after.team === RIVAL ? 0.8 : -0.7) : 0;
  if (playerShot !== was || g.hitsThisShot.length) g.events.push({ type: 'crowd', amount: playerShot ? 1 : -0.6 });
  g.phase = 'settled';
  g.timer = 0;
}

/** After the pause on a settled stone: next stone, or score the end. */
export function nextStone(g) {
  const m = g.match;
  m.stoneInEnd++;
  if (endIsComplete(m)) {
    g.endResult = scoreTheEnd(m.sheet.stones);
    g.phase = 'endScore';
    g.timer = 0;
    g.camTarget = { cx: SHEET.teeX + 0.2, scale: HOUSE_SCALE };
    const r = g.endResult;
    g.banner = r.blank
      ? { text: 'BLANK END', colour: '#efe6cf', sub: `No stone in the house: the hammer stays`, t: 0 }
      : { text: `${r.team === PLAYER ? 'RED' : 'GOLD'} SCORES ${r.points}`, colour: r.team === PLAYER ? '#ff8a70' : '#ffe28a', sub: `${r.points} stone${r.points > 1 ? 's' : ''} closer than the other side's best · hammer to ${r.team === PLAYER ? 'Gold' : 'Red'}`, caption: `${r.team === PLAYER ? 'RED' : 'GOLD'} SCORES ${r.points} · HAMMER TO ${r.team === PLAYER ? 'GOLD' : 'RED'}`, t: 0 };
    if (g.problem) {
      const p = LAST_STONE_PROBLEMS[g.problem.index];
      const solved = problemSolved(p, r);
      g.problem.solved = solved;
      const what = r.blank ? 'a blank end' : `${r.team === PLAYER ? 'Red' : 'Gold'} ${r.team === PLAYER ? 'scores' : 'steals'} ${r.points}`;
      g.banner = solved
        ? { text: `SOLVED: ${what.toUpperCase()}`, colour: '#9be28a', sub: `${p.title}: done · Enter for the next problem`, t: 0 }
        : { text: `NOT THIS TIME: ${what.toUpperCase()}`, colour: '#ff8a70', sub: `${targetText(p)} · Enter to try again · N for the next problem`, t: 0 };
    }
    g.events.push({ type: 'endScored', result: r });
  } else {
    startTurn(g);
  }
}

/** The end has been shown: put it on the board and pass the hammer. */
export function finishEnd(g) {
  if (g.problem) { startProblem(g, g.problem.index + (g.problem.solved ? 1 : 0)); return; }
  const m = g.match;
  closeEnd(m, g.endResult);
  g.stamina = 1;
  g.banner = null;
  if (m.over) {
    g.phase = 'matchOver';
    g.banner = { text: m.winner === PLAYER ? 'YOU WIN THE BONSPIEL' : `${g.rival.name.toUpperCase()} WINS`, colour: '#ffd25a', sub: `Final ${m.totals[0]} – ${m.totals[1]} · press Enter for a new match`, t: 0 };
    g.events.push({ type: 'matchOver', winner: m.winner });
  } else {
    startTurn(g);
  }
}

/** Input actions from delivery-controls.js. */
export function gameAction(g, a) {
  if (a.type === 'firstInput') { if (!g.firstInput) { g.firstInput = true; g.events.push({ type: 'firstInput' }); } return; }
  if (a.type === 'mute') { g.events.push({ type: 'mute' }); return; }
  if (a.type === 'fast') { g.fast = a.on; return; }
  if (a.type === 'sweep') { g.sweepHeld = a.on; return; }
  if (a.type === 'houseCam') { g.houseCam = !g.houseCam; return; }
  if (a.type === 'details') { g.showDetails = !g.showDetails; return; }
  if (a.type === 'menu' && g.phase !== 'menu') { Object.assign(g, createGame(g.opts), { firstInput: true }); return; }
  if (a.type === 'nextProblem' && g.problem && g.phase !== 'running' && g.phase !== 'slide') { startProblem(g, g.problem.index + 1); return; }
  if (a.type === 'compare' && g.phase === 'aim') {
    g.choice = g.choice ? null : bestDrawAndHit(g.match.sheet, planContext(g, PLAYER, PLAYER_SKIP));
    return;
  }
  if (g.phase === 'menu') {
    // A click on a card picks it, as its number key does; a click anywhere else starts.
    const card = a.type === 'slideStart' && a.px != null ? menuCardAt(a.px, a.py) : null;
    const pick = a.type === 'menuPick' ? a.value : card ? (card.rival != null ? card.rival + 1 : card.ends ? 4 : 5) : 0;
    if (pick) {
      if (pick <= 3) g.opts.rival = pick - 1;
      else if (pick === 4) g.opts.ends = g.opts.ends === 8 ? 2 : g.opts.ends + 2;
      Object.assign(g, createGame(g.opts), { firstInput: true });
      g.events.push({ type: 'tick' });
      if (pick === 5) startProblem(g, 0);
      return;
    }
    if (a.type === 'continue' || a.type === 'slideStart') beginMatch(g);
    return;
  }
  if (g.phase === 'endScore' && (a.type === 'continue' || a.type === 'slideStart') && g.timer > 0.8) { finishEnd(g); return; }
  if (g.phase === 'matchOver' && a.type === 'continue') {
    Object.assign(g, createGame({ ...g.opts, seed: g.seed + 1 }), { firstInput: true });
    return;
  }
  if (g.phase !== 'aim') return;
  if (a.type === 'aim') {
    g.aim = { x: Math.max(SHEET.farHogX, Math.min(SHEET.boardsX, a.x)), y: Math.max(-SHEET.halfWidth, Math.min(SHEET.halfWidth, a.y)) };
    g.userChanged = true;
  } else if (a.type === 'weight') {
    g.calledSpeed = Math.max(WEIGHT_MIN, Math.min(WEIGHT_MAX, g.calledSpeed + a.delta));
    g.userChanged = true;
    g.events.push({ type: 'tick' });
  } else if (a.type === 'turn' || a.type === 'toggleTurn') {
    g.spin = a.type === 'turn' ? a.spin : -g.spin;
    g.userChanged = true;
  } else if (a.type === 'skipCall' && g.suggestion) {
    g.aim = broomFor(g.suggestion.shot); g.calledSpeed = g.suggestion.shot.speed; g.spin = g.suggestion.shot.spin;
    g.userChanged = false; g.callLabel = describeCall(g.suggestion.call);
  } else if (a.type === 'slideStart') {
    g.phase = 'slide'; g.slide = 0; return;
  } else return;
  if (g.userChanged) g.call = { kind: 'draw', label: 'Your call', target: null };
  updatePrediction(g);
  if (g.userChanged) g.call.target = { x: g.predicted.x, y: g.predicted.y };
}

/** Where the slide marker sits now, as a release speed. */
export function slideSpeed(g) {
  return g.calledSpeed - SLIDE_SPAN / 2 + SLIDE_SPAN * Math.min(1, g.slide / SLIDE_SECONDS);
}

/** Per frame: timers, the slide, the stone, the camera. */
export function updateGame(g, dt, releaseNow) {
  g.clock += dt;
  if (g.banner) g.banner.t += dt;
  for (const h of g.hitFlash) h.age += dt;
  g.hitFlash = g.hitFlash.filter((h) => h.age < 0.8);
  if (g.phase === 'slide') {
    g.slide += dt;
    if (releaseNow || g.slide >= SLIDE_SECONDS) {
      const shot = { speed: slideSpeed(g), angle: aimAngle(g.aim), spin: g.spin };
      throwStone(g, PLAYER, shot);
    }
  } else if (g.phase === 'rivalAim') {
    g.timer += dt;
    if (!g.calledShot && g.timer > 0.03) planRivalCall(g);
    else if (g.calledShot && g.timer > RIVAL_CALL_SECONDS) throwStone(g, RIVAL, throwWithError(g.calledShot, g.rival, g.rand));
  } else if (g.phase === 'running') {
    g.stepCarry += dt * 240 * runScale(g);
    const n = Math.floor(g.stepCarry);
    g.stepCarry -= n;
    runSteps(g, n, g.sweepHeld);
    if (g.thrown && g.phase === 'running') {
      const tx = g.thrown.x;
      g.camTarget = { cx: Math.max(10, Math.min(VIEW_CX, tx + 3.6)), scale: VIEW_SCALE };
    }
  } else if (g.phase === 'settled') {
    g.timer += dt;
    if (g.timer > (g.ruleNote ? 1.8 : SETTLE_SECONDS)) nextStone(g);
  } else if (g.phase === 'endScore') {
    g.timer += dt;
  }
}

/** Numbers for the slates, all read from the live game. */
export function readout(g) {
  const m = g.match;
  const team = teamToThrow(m, Math.min(m.stoneInEnd, STONES_PER_END - 1));
  const st = g.thrown;
  const res = scoreTheEnd(m.sheet.stones);
  const left = stonesLeft(m);
  return {
    thrower: `${team === PLAYER ? 'RED · YOUR STONE' : `GOLD · ${g.rival.name.toUpperCase()}`} ${stoneNumberFor(Math.min(m.stoneInEnd, 15))} of 8`,
    callLabel: g.callLabel,
    calledSpeed: g.calledSpeed,
    calledName: weightName(g.calledSpeed),
    thrownSpeed: g.thrownShot && st ? g.thrownShot.speed : null,
    spin: st ? st.spin || g.spin : g.spin,
    liveSpeed: st ? stoneSpeed(st) : 0,
    liveRpm: st ? stoneRpm(st) : 0,
    sweepDelta: g.sweepDelta,
    stamina: g.stamina,
    sweeping: g.sweepOn,
    rivalName: g.rival.name, rivalStyle: g.rival.style, rivalMotto: g.rival.motto,
    rivalMood: g.rivalMood, rivalBeard: g.rival.style !== 'Finesse',
    rivalPlan: planForTheEnd(m.hammer === RIVAL, m.totals[RIVAL] - m.totals[PLAYER], m.ends - m.end + 1),
    rivalShortPlan: shortPlan(m.hammer === RIVAL, m.totals[RIVAL] - m.totals[PLAYER], m.ends - m.end + 1),
    house: res.measured.map((h) => ({ team: h.team, number: h.stone.number, distance: h.distance, counting: res.counting.includes(h.stone.id) })),
    result: res,
    left,
    team,
    shadeDepth: m.sheet.polish.shade || 0,
    // Will the called stone come to rest in the shade (where it curls more)?
    calledInShade: g.predicted ? shadeAt(m.sheet.polish.shade, g.predicted.x, g.predicted.y) > 0.5 : false,
  };
}
