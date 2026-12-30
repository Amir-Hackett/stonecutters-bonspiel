// URL switches that play a seeded match to a chosen moment, for screenshots that can be remade
// exactly: ?shot=cover | takeout | end  (&seed=N). Both sides are played by the planner; the
// brooms follow their policy, so every number on screen is the game's own.

import { SHEET } from './sheet-geometry.js';
import { stoneSpeed } from './stone-slide-and-curl.js';
import { teamToThrow } from './hammer-and-last-stone.js';
import { createGame, beginMatch, throwStone, runSteps, nextStone, finishEnd, PLAYER, PLAYER_SKIP } from './play-the-end.js';
import { throwWithError } from './opponent-plans-its-end.js';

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
    playToEnd(g, 3);
    // Play on to a Red stone late in the end with stones of both colours in the house.
    while (!(teamToThrow(g.match) === PLAYER && g.match.stoneInEnd >= 9 && !g.call.hit)) {
      playOneStone(g);
      if (g.phase === 'endScore') finishEnd(g);
    }
    throwCalled(g);
    // The brooms go on early so the whole run shows what sweeping does.
    g.call = { ...g.call, target: { x: SHEET.backX + 2, y: 0 } };
    while (g.phase === 'running' && g.thrown.x < 29.4) runSteps(g, 1, false);
    g.camTarget = { cx: 31.7, scale: 88 };
  } else if (shot === 'takeout') {
    playToEnd(g, 2);
    for (let tries = 0; tries < 40; tries++) {
      if (teamToThrow(g.match) === PLAYER && g.call.hit && g.call.hit.team !== PLAYER) break;
      playOneStone(g);
      if (g.phase === 'endScore') finishEnd(g);
    }
    throwCalled(g);
    while (g.phase === 'running' && g.hitsThisShot.length === 0) runSteps(g, 1, false);
    const t0 = g.match.sheet.time;
    while (g.phase === 'running' && g.match.sheet.time - t0 < 0.45) runSteps(g, 1, false);
    const h = g.hitsThisShot[0] || { x: SHEET.teeX, y: 0 };
    g.camTarget = { cx: Math.min(SHEET.teeX + 0.6, h.x + 0.4), scale: 96, cy: 0 };
    g.hitFlash = g.hitFlash.map((f) => ({ ...f, age: 0.15 }));
  } else if (shot === 'end') {
    playToEnd(g, 3);
    while (g.phase !== 'endScore') playOneStone(g);
  }
  Object.assign(g.cam, { cx: g.camTarget.cx, cy: g.camTarget.cy || 0, scale: g.camTarget.scale });
  g.frozen = true;
  return g;
}

export { stoneSpeed };
