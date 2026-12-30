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
import { drawCalledLine, drawSweptAgainstUnswept, drawContactFlash, drawHouseMeasure, drawBanner, drawTag } from './render-proof-overlays.js';
import { drawWholeSheetStrip } from './render-whole-sheet-strip.js';
import { drawSideColumn } from './render-side-column.js';
import { drawSkipChoice } from './render-skip-choice.js';
import { TEAM_NAMES, teamToThrow } from './hammer-and-last-stone.js';
import { readout, slideSpeed, PLAYER } from './play-the-end.js';
import { weightName } from './shot-calls-and-weights.js';
import { RIVAL_SKIPS } from './opponent-plans-its-end.js';
import { isMuted } from './sound-effects.js';

export const IDEA_LINE = 'The sun sets behind the quarry: its shadow creeps across the ice, and stones curl more in the shade.';

function hintFor(g) {
  const mute = isMuted() ? 'M: sound on' : 'M: mute';
  switch (g.phase) {
    case 'menu': return ['Press 1, 2 or 3 to pick your rival · 4 to change the ends · Enter or click to start', mute];
    case 'aim': return ['Mouse: place the broom · Wheel or W/S: weight · Q/E: turn · Hold the left button to slide', `V: the skip's two best shots · C: take the call · ${mute}`];
    case 'slide': return ['Let go of the button as the marker crosses the white called-weight line', 'Early is light, late is heavy'];
    case 'running': return g.thrown && g.thrown.team === PLAYER ? ['Hold Space to sweep: the stone runs farther and straighter', `F: fast-forward · ${mute}`] : [`${g.rival.name}'s sweepers have the stone · hold F to fast-forward`, mute];
    case 'rivalAim': return [`${g.rival.name} is calling the shot…`, mute];
    case 'settled': return [g.ruleNote || 'Stones at rest', mute];
    case 'endScore': return ['Press Enter or click: the end goes on the board, the hammer passes', mute];
    case 'matchOver': return ['Press Enter for a new match', mute];
    default: return ['', ''];
  }
}

function drawSlideMeter(g, ctx) {
  const v = LAYOUT.view;
  const x = v.x + 40; const y = v.y + v.h - 46; const w = 420; const h = 24;
  ctx.fillStyle = 'rgba(15,12,10,0.85)';
  ctx.fillRect(x - 10, y - 26, w + 20, h + 40);
  ctx.fillStyle = '#efe6cf'; ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('DELIVERY: let go on the line', x, y - 9);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5fa8c8'); grad.addColorStop(0.5, '#9be28a'); grad.addColorStop(1, '#e8743c');
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#fff'; ctx.fillRect(x + w / 2 - 2, y - 4, 4, h + 8);
  const p = Math.min(1, g.slide / 1.1);
  ctx.fillStyle = '#111'; ctx.fillRect(x + p * w - 3, y - 6, 6, h + 12);
  ctx.textAlign = 'right'; ctx.fillStyle = '#efe6cf';
  ctx.fillText(`${slideSpeed(g).toFixed(2)} m/s`, x + w, y - 9);
}

function drawMenu(g, ctx) {
  const v = LAYOUT.view;
  ctx.fillStyle = 'rgba(14,11,9,0.84)';
  ctx.fillRect(v.x + 250, v.y + 30, 780, 360);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd25a';
  ctx.font = "900 44px Georgia, 'Times New Roman', serif";
  ctx.fillText("STONECUTTERS' BONSPIEL", W / 2, v.y + 90);
  ctx.fillStyle = '#efe6cf'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(IDEA_LINE, W / 2, v.y + 124);
  RIVAL_SKIPS.forEach((s, i) => {
    const x = v.x + 380 + i * 260; const y = v.y + 200;
    ctx.strokeStyle = i === (g.opts.rival ?? 0) ? '#ffd25a' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 3; ctx.strokeRect(x - 115, y - 50, 230, 150);
    drawSkipFace(ctx, x, y - 5, 28, 1, i === (g.opts.rival ?? 0) ? 0.8 : 0.1, s.style !== 'Finesse');
    ctx.fillStyle = '#efe6cf'; ctx.textAlign = 'center';
    ctx.font = '800 17px system-ui, sans-serif'; ctx.fillText(`${i + 1}  ${s.name}`, x, y + 50);
    ctx.font = '600 14px system-ui, sans-serif'; ctx.fillText(`${s.style}: ${s.motto}`, x, y + 74);
  });
  ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#ffd25a';
  ctx.fillText(`${g.opts.ends} ends · you throw Red · press Enter or click to start`, W / 2, v.y + 360);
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
    if (g.predicted && !g.choice) drawCalledLine(ctx, cam, g.predicted, team);
    if (!g.choice) drawSkip(ctx, cam, team, g.aim, t);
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
    const [h1, h2] = hintFor(g);
    drawSideColumn(ctx, rd, h1, `${h2} · H: house cam · Tab: details`);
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
  if (g.phase === 'menu') drawMenu(g, ctx);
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
