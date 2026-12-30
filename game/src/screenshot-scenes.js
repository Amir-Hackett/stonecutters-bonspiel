// URL switches that play a seeded match to a chosen moment, for screenshots that can be remade
// exactly: ?shot=cover | takeout | end  (&seed=N). Both sides are played by the planner; the
// brooms follow their policy, so every number on screen is the game's own.

import { SHEET } from './sheet-geometry.js';
import { stoneSpeed } from './stone-slide-and-curl.js';
import { teamToThrow } from './hammer-and-last-stone.js';
import { createGame, beginMatch, throwStone, runSteps, nextStone, finishEnd, PLAYER, PLAYER_SKIP } from './play-the-end.js';
import { throwWithError } from './opponent-plans-its-end.js';
import { copySheet, runUntilRest, deliverStone, restingPointAlone } from './simulate-shot.js';
import { copyPolishMap } from './sweeping-bends-the-line.js';
import { shadowDepth } from './quarry-shadow-on-the-ice.js';
import { shotStone } from './score-the-end.js';
import { bestDrawAndHit } from './skip-weighs-two-shots.js';
import { leaves } from './render-skip-choice.js';
import { crowdReact } from './render-quarry-ledge-and-crowd.js';
import { planContext, planRivalCall } from './play-the-end.js';
import { solveHit, solveDraw } from './shot-calls-and-weights.js';
import { scoreTheEnd } from './score-the-end.js';

/** Throw the stone that is up, as its skip called it, with the thrower's seeded miss. */
function throwCalled(g) {
  const team = teamToThrow(g.match);
  const skip = team === PLAYER ? PLAYER_SKIP : g.rival;
  planRivalCall(g);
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
    g.camTarget = { cx: Number(params.get('cx') || 34.6), scale: Number(params.get('scale') || 118), cy: Number(params.get('cy') || 0) };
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
  } else if (shot === 'double') {
    // The big moment: early in the match, in the sun, a Red stone that takes two Gold stones out at
    // once. Every hit is searched on a copy of the sheet; the one that clears most is thrown for real.
    playToEnd(g, Number(params.get('end') || 1));
    let best = null;
    for (let tries = 0; tries < 120 && !best && !g.match.over; tries++) {
      const m = g.match;
      const golds = m.sheet.stones.filter((s) => s.inPlay && s.team !== PLAYER && s.x > SHEET.teeX - 3.2);
      if (teamToThrow(m) === PLAYER && golds.length >= 2) {
        for (const target of golds) for (const speed of [3.0, 3.4, 3.8]) for (const spin of [1, -1]) for (const contact of [-0.2, -0.1, 0, 0.1, 0.2]) {
          const s = solveHit(m.sheet.polish, target, speed, spin, contact);
          const test = copySheet(m.sheet);
          const st = deliverStone(test, PLAYER, 9, s);
          runUntilRest(test, st);
          const gone = golds.filter((gs) => !test.stones.find((t) => t.id === gs.id).inPlay).length;
          const stays = st.inPlay ? 1 : 0;
          const score = gone * 10 + stays + (shotStone(test.stones)?.team === PLAYER ? 2 : 0);
          if (gone >= Number(params.get('gone') || 2) && (!best || score > best.score)) best = { shot: s, score, gone };
        }
      }
      if (best) break;
      playOneStone(g);
      if (g.phase === 'endScore') finishEnd(g);
    }
    const before = g.match.sheet.stones.filter((s) => s.inPlay).map((s) => s.id);
    throwStone(g, PLAYER, best ? best.shot : g.calledShot);
    // Run to the instant just after the last contact: the stones are flying apart
    let lastHits = 0; let since = 0;
    while (g.phase === 'running' && since < Number(params.get('after') || 0.16)) {
      runSteps(g, 1, false);
      if (g.hitsThisShot.length !== lastHits) { lastHits = g.hitsThisShot.length; since = 0; } else if (lastHits >= 2) since += 1 / 240;
    }
    const rest = copySheet(g.match.sheet); rest.moving = true; runUntilRest(rest, null);
    const outIds = before.filter((id) => !rest.stones.find((s) => s.id === id).inPlay);
    const name = (s) => `${s.team === PLAYER ? 'RED' : 'GOLD'} ${s.number}`;
    const outs = g.match.sheet.stones.filter((s) => outIds.includes(s.id) && s.team !== PLAYER);
    const after = shotStone(rest.stones);
    const count = rest.stones.filter((s) => s.inPlay && after && s.team === after.team && Math.hypot(s.x - SHEET.teeX, s.y) < Math.min(...rest.stones.filter((o) => o.inPlay && o.team !== after.team).map((o) => Math.hypot(o.x - SHEET.teeX, o.y)).concat([1.99]))).length;
    const word = outs.length >= 3 ? 'TRIPLE' : 'DOUBLE';
    crowdReact(1);
    g.houseCam = true;
    const hx = g.hitsThisShot.reduce((a, h) => a + h.x, 0) / Math.max(1, g.hitsThisShot.length);
    const hy = g.hitsThisShot.reduce((a, h) => a + h.y, 0) / Math.max(1, g.hitsThisShot.length);
    // The whole house, large, with the hit in it
    g.camTarget = { cx: Math.max(SHEET.teeX - 1.4, Math.min(SHEET.teeX, hx - 0.3)), scale: Number(params.get('scale') || 150), cy: 0.12 };
    g.hitFlash = g.hitFlash.map((f, i) => ({ ...f, age: 0.12 + 0.05 * (g.hitFlash.length - 1 - i) }));
    g.banner = {
      text: `${word} TAKE-OUT`, colour: '#ffd25a',
      caption: `${word}! ${outs.map(name).join(' AND ')} GONE · ${after ? `${after.team === PLAYER ? 'RED' : 'GOLD'} SITS ${count}` : 'HOUSE EMPTY'}`,
      t: 0,
    };
  } else if (shot === 'final') {
    // The ending: the last stone of the last end, in full dusk. The side with the hammer looks for
    // a draw that wins the match; the one that lies closest to the button is thrown for real.
    playToEnd(g, g.match.ends);
    while (g.match.stoneInEnd < 15 && g.phase !== 'endScore') playOneStone(g);
    const m = g.match; const team = teamToThrow(m);
    let best = null;
    const tries = [];
    for (const dx of [-0.3, -0.15, 0, 0.15, 0.3]) for (const dy of [-0.3, -0.15, 0, 0.15, 0.3]) for (const spin of [1, -1]) tries.push(solveDraw(m.sheet.polish, { x: SHEET.teeX + dx, y: dy }, spin));
    for (const o of m.sheet.stones.filter((s) => s.inPlay && s.team !== team && Math.hypot(s.x - SHEET.teeX, s.y) < 2.2)) {
      for (const speed of [2.4, 2.7, 3.1]) for (const spin of [1, -1]) for (const contact of [-0.15, -0.07, 0, 0.07, 0.15]) tries.push(solveHit(m.sheet.polish, o, speed, spin, contact));
    }
    for (const s of tries) {
      const test = copySheet(m.sheet);
      const st = deliverStone(test, team, 8, s);
      runUntilRest(test, st);
      const r = scoreTheEnd(test.stones);
      const mine = m.totals[team] + (r.team === team ? r.points : 0); const theirs = m.totals[1 - team] + (r.team === 1 - team ? r.points : 0);
      const d = Math.hypot(st.x - SHEET.teeX, st.y);
      // Of the throws that win, the one nearest a real 10 cm off the button (not a solver's exact zero)
      if (st.inPlay && mine > theirs && (!best || Math.abs(d - 0.1) < Math.abs(best.d - 0.1))) best = { shot: s, d };
    }
    g.autoplay = false; // the stone runs exactly as tried: no brooms on the copy, none here
    planRivalCall(g);
    throwStone(g, team, best ? best.shot : g.calledShot);
    while (g.phase === 'running') runSteps(g, 2400, false);
    g.match.sheet.moving = false;
    nextStone(g); // the end is scored here
    const last = g.thrown; const r = g.endResult;
    finishEnd(g);
    g.endResult = r; g.showMeasure = true;
    const w = m.winner; const who = w === PLAYER ? 'RED' : 'GOLD';
    g.celebrate = { team: w };
    crowdReact(1);
    g.hitFlash = [];
    g.houseCam = true;
    g.camTarget = { cx: SHEET.teeX - 0.35, scale: Number(params.get('scale') || 150), cy: 0.18 };
    const won = last && last.team === w && r.team === w;
    // The board keeps the hammer with the side that threw the last stone; the caption gives the
    // score before that stone and after it.
    m.hammer = last ? last.team : m.hammer;
    const before = m.totals.map((t, i) => (i === r.team && !r.blank ? t - r.points : t));
    g.banner = { text: `${who} WINS`, colour: w === PLAYER ? '#ff8a70' : '#ffd25a',
      caption: won ? `HAMMER, LAST STONE: ${before[0]}–${before[1]} → ${m.totals[0]}–${m.totals[1]} ${who} WINS` : `${who} WINS THE BONSPIEL ${m.totals[w]}–${m.totals[1 - w]}`, t: 0 };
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
    const m = g.match;
    const lastEnd = m.end >= m.ends + m.extraEnds;
    // What each shot is worth on the board, from the count it leaves
    const after = (count) => m.totals.map((t, i) => (!count.blank && count.team === i ? t + count.points : t));
    const payoff = (o, i) => {
      const [r, gd] = after(o.count);
      const what = o.count.blank ? 'BLANK' : `${o.count.team === PLAYER ? 'RED' : 'GOLD'} ${o.count.points}`;
      const verdict = !lastEnd ? `${r}–${gd}` : r > gd ? `WINS ${r}–${gd}` : r === gd ? `${r}–${gd}, EXTRA END` : `LOSES ${r}–${gd}`;
      return `${'AB'[i]} ${o.call.hit ? 'HIT' : 'DRAW'}: ${what} · ${verdict}`;
    };
    if (g.choice) g.choice.forEach((o, i) => { o.payoff = payoff(o, i); if (params.get('ly')) o.labelAt = [24, Number(params.get('ly')) + i * 66]; });
    g.camTarget = { cx: Number(params.get('cx') || SHEET.teeX - 0.8), scale: Number(params.get('scale') || 150), cy: Number(params.get('cy') || 0) };
    const score = `${m.totals[0]}–${m.totals[1]}`;
    if (g.choice) g.banner = { text: 'THE CALL', colour: '#fff6d8', caption: `LAST STONE, ${score}: A DRAW OR B HIT?`, t: 0 };
    const hit = g.choice && g.choice.find((o) => o.call.hit);
    if (params.get('play') === 'hit' && hit) {
      // Picture 3: the hit from the call, thrown as the skip played it out, run to rest and scored
      const goldsIn = m.sheet.stones.filter((s) => s.inPlay && s.team !== PLAYER).map((s) => s.id);
      g.choice = null; g.autoplay = false;
      throwStone(g, PLAYER, hit.shot);
      while (g.phase === 'running') runSteps(g, 2400, false);
      m.sheet.moving = false;
      const struck = g.hitsThisShot.slice();
      const out = m.sheet.stones.filter((s) => goldsIn.includes(s.id) && !s.inPlay);
      nextStone(g);
      const r = g.endResult;
      const before = m.totals.slice();
      finishEnd(g);
      g.hitsThisShot = struck;
      g.hitFlash = [];
      g.endResult = r; g.showMeasure = params.get('measure') === '1';
      g.camTarget = { cx: Number(params.get('hcx') || SHEET.teeX - 0.9), scale: Number(params.get('hscale') || 140), cy: Number(params.get('hcy') || 0.1) };
      m.hammer = PLAYER;
      const w = m.over ? m.winner : null;
      if (w != null) { g.celebrate = { team: w }; crowdReact(1); }
      const word = out.length >= 2 ? 'DOUBLE' : 'TAKE-OUT';
      const now = `${m.totals[0]}–${m.totals[1]}`;
      g.banner = { text: word, colour: '#ff8a70', caption: `B HIT, ${word}: ${before[0]}–${before[1]} → ${now}${w === PLAYER ? ' RED WINS' : ''}`, t: 0 };
    }
  } else if (shot === 'shade') {
    // The idea, once: at the start of a late end the quarry's shadow lies over the house. The same
    // button draw that stops on the button on end 1's sunlit ice, thrown on this ice, curls on.
    playToEnd(g, Number(params.get('end') || 5));
    const m = g.match;
    m.sheet.polish.shade = shadowDepth(m.end - 1, 0, m.ends);
    const sunIce = copyPolishMap(m.sheet.polish); sunIce.shade = shadowDepth(0, 0, m.ends);
    const spin = Number(params.get('spin') || 1);
    const throwIt = solveDraw(sunIce, { x: SHEET.teeX + Number(params.get('dx') || 0), y: Number(params.get('dy') || 0) }, spin);
    const sun = restingPointAlone(sunIce, throwIt);
    const shade = restingPointAlone(m.sheet.polish, throwIt);
    const gap = Math.hypot(shade.x - sun.x, shade.y - sun.y);
    g.sunShade = { sun, shade, gap };
    g.phase = 'between'; g.thrown = null; g.hitFlash = [];
    g.houseCam = true;
    // Close on the two resting points, so the gap reads in a small picture
    g.camTarget = { cx: Number(params.get('cx') || (sun.x + shade.x) / 2 - 1.1), scale: Number(params.get('scale') || 230), cy: Number(params.get('cy') || (sun.y + shade.y) / 2 + 0.35) };
    g.banner = { text: 'THE SHADOW', colour: '#9cc4ff', caption: `SAME THROW: IN SHADE IT CURLS ${gap.toFixed(1)} M ON`, t: 0 };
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
