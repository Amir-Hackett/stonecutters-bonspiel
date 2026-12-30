// One frame of the game: the quarry, the sheet and the rim's shadow on it, the paths, the stones and the people
// on the ice, the proof overlays, the scoreboard, the slates, the whole-sheet strip and the hint.

import { W, H, LAYOUT, easeCamera, toScreen, setHouseCam } from './camera-and-layout.js';
import { drawQuarry, drawDuskLight } from './render-quarry-rink.js';
import { drawQuarryLedge, drawLedgeShadowsOnIce } from './render-quarry-ledge-and-crowd.js';
import { drawQuarryShadow, drawStoneSunlight, drawStoneGlints, duskOf, drawLedgeLight } from './render-quarry-shadow.js';
import { STONE_RADIUS } from './sheet-geometry.js';
import { drawSheet, drawPaths, drawStone, clipToView, TEAM_COLOURS } from './render-sheet-and-stones.js';
import { drawSweepers, drawSkip, sweeperSpots, drawCelebration } from './render-sweepers.js';
import { drawClubScoreboard } from './render-club-scoreboard.js';
import { drawShotSlate, drawHouseSlate, drawControlHint, drawSkipFace } from './render-skip-slate.js';
import { drawCalledLine, drawSuggestedLine, drawSunAgainstShade, drawSweptAgainstUnswept, drawContactFlash, drawHouseMeasure, drawBanner, drawTag } from './render-proof-overlays.js';
import { drawWholeSheetStrip } from './render-whole-sheet-strip.js';
import { drawSideColumn } from './render-side-column.js';
import { drawSkipChoice } from './render-skip-choice.js';
import { TEAM_NAMES, teamToThrow } from './hammer-and-last-stone.js';
import { readout, slideSpeed, PLAYER, SLIDE_SECONDS } from './play-the-end.js';
import { weightName } from './shot-calls-and-weights.js';
import { drawStartMenu } from './render-start-menu.js';
import { LAST_STONE_PROBLEMS, targetText } from './last-stone-problems.js';
import { isMuted } from './sound-effects.js';

export const IDEA_LINE = 'The sun sets behind the quarry: its shadow creeps across the ice, and stones curl more in the shade.';

function hintFor(g) {
  const mute = isMuted() ? 'M: sound on' : 'M: mute';
  if (g.problem && (g.phase === 'aim' || g.phase === 'endScore')) {
    const p = LAST_STONE_PROBLEMS[g.problem.index];
    if (g.phase === 'endScore') return [g.problem.solved ? 'Enter: the next problem' : 'Enter: try again', `N: next problem · Esc: menu · ${mute}`, g.problem.solved ? '#9be28a' : '#ff8a70'];
    return [`Problem ${g.problem.index + 1}: ${targetText(p)}`, `Mouse: broom · W/S: weight · Q/E: turn · hold the left button to slide · V: two shots · N: next · Esc: menu`, '#ffd25a'];
  }
  switch (g.phase) {
    case 'menu': return ['Press 1, 2 or 3 to pick your rival · 4: the ends · 5: last-stone problems · Enter or click to start', mute];
    case 'aim':
      // Once the player moves the broom, the first line says how to get the skip's call back.
      if (g.userChanged && g.suggestion) return [`C: back to the skip's call, ${g.suggestion.call.label}`, `Mouse: broom · W/S: weight · Q/E: turn · hold the left button to slide · V: two best shots · ${mute}`, '#ffd25a'];
      return ["Hold the left button to slide on the skip's call", `Mouse: move the broom (the call stays faint) · W/S: weight · Q/E: turn · V: two best shots · ${mute}`];
    case 'slide': return ['Let go of the button as the marker crosses the white called-weight line', 'Early is light, late is heavy'];
    case 'running': return g.thrown && g.thrown.team === PLAYER ? ['Hold Space to sweep: the stone runs farther and straighter', `F: fast-forward · ${mute}`] : [`${g.rival.name}'s sweepers have the stone · hold F to fast-forward`, mute];
    case 'rivalAim': return [`${g.rival.name} is calling the shot…`, mute];
    case 'settled': return [g.ruleNote || 'Stones at rest', mute];
    case 'endScore': return ['Press Enter or click: the end goes on the board, the hammer passes', mute];
    case 'matchOver': return ['Press Enter for a new match', mute];
    default: return ['', ''];
  }
}

/** The delivery bar: large, low on the ice where the stone comes from, clear of the house. */
export function slideMeterRect() {
  const v = LAYOUT.view;
  return { x: v.x + 90, y: v.y + v.h - 62, w: 520, h: 36 };
}

function drawSlideMeter(g, ctx) {
  const { x, y, w, h } = slideMeterRect();
  ctx.fillStyle = 'rgba(15,12,10,0.85)';
  ctx.fillRect(x - 12, y - 32, w + 24, h + 44);
  ctx.fillStyle = '#efe6cf'; ctx.font = '800 18px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('DELIVERY: let go on the white line', x, y - 10);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5fa8c8'); grad.addColorStop(0.5, '#9be28a'); grad.addColorStop(1, '#e8743c');
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#fff'; ctx.fillRect(x + w / 2 - 2, y - 4, 4, h + 8);
  const p = Math.min(1, g.slide / SLIDE_SECONDS);
  ctx.fillStyle = '#111'; ctx.fillRect(x + p * w - 4, y - 7, 8, h + 14);
  ctx.textAlign = 'right'; ctx.fillStyle = '#efe6cf';
  ctx.fillText(`${slideSpeed(g).toFixed(2)} m/s`, x + w, y - 9);
}

/** Draw the whole frame. `dt` eases the camera. */
export function drawFrame(ctx, g, dt) {
  setHouseCam(!!g.houseCam);
  easeCamera(g.cam, g.camTarget, Math.min(1, dt * 2.5));
  const cam = g.cam;
  const rd = readout(g);
  const t = g.clock;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawQuarry(ctx, cam, t);
  ctx.save();
  clipToView(ctx);
  drawSheet(ctx, cam);
  const shade = g.match.sheet.polish.shade;
  drawQuarryShadow(ctx, cam, shade, t);
  drawLedgeShadowsOnIce(ctx, cam);
  drawDuskLight(ctx, cam, duskOf(shade));
  drawStoneSunlight(ctx, cam, g.match.sheet.stones, shade, STONE_RADIUS);
  const stones = g.match.sheet.stones;
  drawPaths(ctx, cam, stones, g.thrown && g.thrown.id, g.hitsThisShot.map((h) => h.b).concat(g.hitsThisShot.map((h) => h.a)));
  if (g.phase === 'aim' || g.phase === 'slide' || g.phase === 'rivalAim') {
    const team = teamToThrow(g.match);
    if (g.phase === 'aim' && g.userChanged && g.suggestionLine && !g.choice) drawSuggestedLine(ctx, cam, g.suggestionLine, g.suggestion.call.label);
    if (g.predicted && !g.choice) drawCalledLine(ctx, cam, g.predicted, team);
    if (!g.choice) drawSkip(ctx, cam, team, g.aim, t, g.match.sheet.stones);
  }
  const brooms = g.thrown && g.thrown.inPlay && g.phase === 'running' && !g.hitsThisShot.length && Math.hypot(g.thrown.vx, g.thrown.vy) > 0.5;
  if (g.phase === 'running' && g.unswept && g.nowLine && g.sweepDelta) drawSweptAgainstUnswept(ctx, cam, g.unswept, g.nowLine, g.sweepDelta, brooms ? stones.concat(sweeperSpots(g.thrown)) : stones);
  const showMeasure = g.phase === 'endScore' || g.showMeasure;
  for (const st of stones) {
    if (!st.inPlay && !(st.out && Math.hypot(st.vx, st.vy) > 0)) continue;
    // A stone flying from a hit leaves speed streaks behind it
    const v = Math.hypot(st.vx, st.vy);
    if (v > 0.6 && g.hitsThisShot.length) {
      const [sx, sy] = toScreen(cam, st.x, st.y);
      const ux = -st.vx / v; const uy = -st.vy / v; const r = STONE_RADIUS * cam.scale;
      ctx.save(); ctx.strokeStyle = 'rgba(25,20,40,0.6)'; ctx.lineCap = 'round';
      for (const k of [-0.7, 0, 0.7]) {
        ctx.lineWidth = k ? 4 : 6;
        const ox = -uy * r * k; const oy = ux * r * k; const len = r * (2 + v * 1.6) * (k ? 0.7 : 1);
        ctx.beginPath(); ctx.moveTo(sx + ux * r * 1.15 + ox, sy + uy * r * 1.15 + oy); ctx.lineTo(sx + ux * (r * 1.15 + len) + ox, sy + uy * (r * 1.15 + len) + oy); ctx.stroke();
      }
      ctx.restore();
    }
    drawStone(ctx, cam, st, { number: true });
  }
  drawStoneGlints(ctx, cam, stones, shade, STONE_RADIUS);
  if (showMeasure) drawHouseMeasure(ctx, cam, rd.result.measured, rd.result.counting, true, stones);
  if (g.choice && (g.phase === 'aim' || g.frozen)) drawSkipChoice(ctx, cam, g.choice, stones);
  if (g.sunShade) drawSunAgainstShade(ctx, cam, g.sunShade.sun, g.sunShade.shade, g.sunShade.gap);
  if (brooms) drawSweepers(ctx, cam, g.thrown, g.sweepOn, t);
  if (g.celebrate) drawCelebration(ctx, cam, g.celebrate.team, t);
  for (const h of g.hitFlash) drawContactFlash(ctx, cam, h, h.age);
  if (g.overlayTags) for (const tg of g.overlayTags) { const [x, y] = toScreen(cam, tg.x, tg.y); drawTag(ctx, x + (tg.dx || 0), y + (tg.dy || 0), tg.text, tg.bg, tg.fg || '#111', tg.size || 15); }
  drawQuarryLedge(ctx, cam, t);
  drawLedgeLight(ctx, duskOf(shade));
  ctx.restore();
  if (g.phase === 'slide') drawSlideMeter(g, ctx);
  if (g.banner) drawBanner(ctx, g.banner.text, g.banner.colour, g.banner.sub, g.banner.caption);
  drawClubScoreboard(ctx, g.match, [TEAM_NAMES[0], `${g.rival.name}'s Gold`], g.phase === 'endScore' ? g.endResult : null);
  if (!LAYOUT.houseCam && !g.showDetails) {
    const [h1, h2, hc] = hintFor(g);
    drawSideColumn(ctx, rd, h1, `${h2} · H: house cam · Tab: details`, hc);
  } else if (!LAYOUT.houseCam) {
    const s = LAYOUT.side;
    ctx.fillStyle = '#231d1a';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(s.x, s.y, 4, s.h);
    drawShotSlate(ctx, rd);
    drawHouseSlate(ctx, rd);
    drawWholeSheetStrip(ctx, g.match.sheet, cam);
    const [h1, h2] = hintFor(g);
    drawControlHint(ctx, h1, `${h2} · H: house cam`);
  } else {
    ctx.fillStyle = 'rgba(14,11,9,0.8)';
    ctx.fillRect(W - 250, H - 34, 244, 28);
    ctx.fillStyle = '#ffd25a'; ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('HOUSE CAM · H for the full view', W - 14, H - 15);
  }
  if (g.phase === 'menu') drawStartMenu(ctx, g.opts, LAST_STONE_PROBLEMS.length);
  // The idea, at the foot of the side column, clear of the crowd and the ice
  if (!LAYOUT.houseCam) {
    const r = LAYOUT.idea;
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#ffd25a'; ctx.font = '900 12px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText("STONECUTTERS' BONSPIEL", r.x + 10, r.y + 17);
    ctx.fillStyle = '#efe6cf'; ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('The quarry\'s shadow creeps across', r.x + 10, r.y + 35);
    ctx.fillText('the ice: stones curl more in the shade.', r.x + 10, r.y + 51);
  }
}

export { TEAM_COLOURS, weightName };
