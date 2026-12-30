// URL switches that play a seeded match to a chosen moment, for screenshots that can be remade
// exactly: ?shot=cover | takeout | end  (&seed=N). Both sides are played by the planner; the
// brooms follow their policy, so every number on screen is the game's own.

import { SHEET } from './sheet-geometry.js';
import { stoneSpeed } from './stone-slide-and-curl.js';
import { teamToThrow } from './hammer-and-last-stone.js';
import { createGame, beginMatch, throwStone, runSteps, nextStone, finishEnd, PLAYER, PLAYER_SKIP } from './play-the-end.js';
import { throwWithError } from './opponent-plans-its-end.js';
import { copySheet, runUntilRest, deliverStone } from './simulate-shot.js';
import { shotStone } from './score-the-end.js';
import { bestDrawAndHit } from './skip-weighs-two-shots.js';
import { leaves } from './render-skip-choice.js';
import { crowdReact } from './render-quarry-ledge-and-crowd.js';
import { planContext } from './play-the-end.js';

/** Throw the stone that is up, as its skip called it, with the thrower's seeded miss. */
function throwCalled(g) {
  const team = teamToThrow(g.match);
  const skip = team === PLAYER ? PLAYER_SKIP : g.rival;
  throwStone(g, team, throwWithError(g.calledShot, skip, g.rand));
}

/** Play the stone that is up to rest, then move on. */
function playOneStone(g) {
  throwCalled(g);
  while (g.phase === 'running') runSteps(g, 2400, false);
  g.match.sheet.moving = false;
  nextStone(g);
}

function playToEnd(g, end) {
  while (g.match.end < end && !g.match.over) {
    while (g.phase !== 'endScore') playOneStone(g);
    finishEnd(g);
  }
}

/** Build the game at the moment the URL asks for. Returns the game, ready to draw. */
export function sceneFromUrl(params) {
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || 3);
  const g = createGame({ ends: 6, rival: Number(params.get('rival') || 0), seed, playerHammer: false });
  g.autoplay = true;
  beginMatch(g);
  if (shot === 'cover') {
    playToEnd(g, Number(params.get('end') || 4));
    // Play on to a Red stone late in the end with stones of both colours in the house.
    for (let tries = 0; tries < 160 && !g.match.over && !(teamToThrow(g.match) === PLAYER && g.match.stoneInEnd >= Number(params.get('stone') || 9) && (g.call.kind === 'draw' || g.call.kind === 'freeze')); tries++) {
      playOneStone(g);
      if (g.phase === 'endScore') finishEnd(g);
    }
    // The thrower leaves it light; the brooms go on at the far hog line and carry it to the call.
    throwStone(g, PLAYER, { ...g.calledShot, speed: g.calledShot.speed - Number(params.get('light') || 0.1) });
    g.autoplay = false;
    while (g.phase === 'running' && g.thrown.x < Number(params.get('at') || 33.2)) runSteps(g, 1, g.thrown.x > Number(params.get('from') || 26));
    // A third closer than the play view: the stone, its brooms and the house fill the picture
    g.camTarget = { cx: Number(params.get('cx') || 35.0), scale: Number(params.get('scale') || 140), cy: Number(params.get('cy') || 0) };
  } else if (shot === 'takeout') {
    playToEnd(g, 2);
    // Find a Red take-out on the Gold stone that is shot: the hit that changes the count.
    const wanted = () => teamToThrow(g.match) === PLAYER && g.call.kind === 'takeout' && g.call.hit.team !== PLAYER && g.houseBefore && g.houseBefore.id === g.call.hit.id;
    let thrownShot = null;
    for (let tries = 0; tries < 90; tries++) {
      if (wanted()) {
        // Try the throw as it will really go on a copy; keep it if it turns the count to Red.
        const shot = throwWithError(g.calledShot, PLAYER_SKIP, g.rand);
        const test = copySheet(g.match.sheet);
        const s = deliverStone(test, PLAYER, 9, shot);
        runUntilRest(test, s);
        const after = shotStone(test.stones);
        if (after && after.team === PLAYER) { thrownShot = shot; break; }
        throwStone(g, PLAYER, shot);
        while (g.phase === 'running') runSteps(g, 2400, false);
        nextStone(g);
      } else playOneStone(g);
      if (g.phase === 'endScore') finishEnd(g);
    }
    if (thrownShot) throwStone(g, PLAYER, thrownShot); else throwCalled(g);
    while (g.phase === 'running' && g.hitsThisShot.length === 0) runSteps(g, 1, false);
    const t0 = g.match.sheet.time;
    while (g.phase === 'running' && g.match.sheet.time - t0 < 0.45) runSteps(g, 1, false);
    const h = g.hitsThisShot[0] || { x: SHEET.teeX, y: 0 };
    g.houseCam = true;
    g.camTarget = { cx: (h.x + SHEET.teeX) / 2 + 0.2, scale: 168, cy: Math.max(-0.3, Math.min(0.3, h.y * 0.5)) };
    g.hitFlash = g.hitFlash.slice(0, 1).map((f) => ({ ...f, age: 0.2 }));
    // Where the stones will lie: run a copy to rest to name the shot stone after the hit.
    const rest = copySheet(g.match.sheet);
    rest.moving = true;
    runUntilRest(rest, null);
    const after = shotStone(rest.stones);
    const name = (s) => (s ? `${s.team === PLAYER ? 'Red' : 'Gold'} ${s.number}` : 'none');
    const before = g.houseBefore;
    g.banner = {
      text: `${g.callLabel.toUpperCase()}`,
      colour: '#ff8a70',
      sub: `Called ${g.calledShot.speed.toFixed(2)} m/s · thrown ${g.thrownShot.speed.toFixed(2)} · shot stone ${name(before)} → ${name(after)}`,
      caption: `${name(g.thrown).toUpperCase()} HITS ${name(before).toUpperCase()} · ${name(after).toUpperCase()} NOW SHOT`,
      t: 0,
    };
  } else if (shot === 'choice') {
    // A Red stone late in an end, with stones of both colours in the house and the shadow across
    // it: the skip's two best shots, a draw and a hit, played out with what each would leave.
    playToEnd(g, Number(params.get('end') || 4));
    const minStone = Number(params.get('stone') || 9);
    for (let tries = 0; tries < 120; tries++) {
      const m = g.match;
      const inHouse = m.sheet.stones.filter((s) => s.inPlay && Math.hypot(s.x - SHEET.teeX, s.y) < 1.98);
      if (teamToThrow(m) === PLAYER && m.stoneInEnd >= minStone && inHouse.some((s) => s.team === PLAYER) && inHouse.some((s) => s.team !== PLAYER)) {
        const options = bestDrawAndHit(m.sheet, planContext(g, PLAYER, PLAYER_SKIP));
        if (options.length === 2 && leaves(options[0].count) !== leaves(options[1].count)) { g.choice = options; break; }
      }
      playOneStone(g);
      if (g.phase === 'endScore') finishEnd(g);
    }
    g.hitFlash = [];
    g.thrown = null;
    g.houseCam = true;
    g.camTarget = { cx: SHEET.teeX - 1.2, scale: 118, cy: -0.1 };
    if (g.choice) g.banner = { text: 'THE CALL', colour: '#fff6d8', caption: 'YOUR CALL: A DRAW OR B HIT?', t: 0 };
  } else if (shot === 'end') {
    playToEnd(g, Number(params.get('end') || 3));
    while (g.phase !== 'endScore') playOneStone(g);
    crowdReact(1);
    const r = g.endResult;
    const scorer = r.team === PLAYER ? 'RED' : 'GOLD';
    if (!r.blank) g.banner = { ...g.banner, caption: r.team === g.match.hammer ? `LAST STONE: ${scorer} SCORES ${r.points} WITH THE HAMMER` : `LAST STONE: ${scorer} STEALS ${r.points}` };
    g.hitFlash = [];
    g.houseCam = true;
    g.camTarget = { cx: SHEET.teeX - 0.9, scale: 108, cy: -0.4 };
  }
  Object.assign(g.cam, { cx: g.camTarget.cx, cy: g.camTarget.cy || 0, scale: g.camTarget.scale });
  g.frozen = true;
  return g;
}

export { stoneSpeed };
