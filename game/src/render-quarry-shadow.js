// The rim's shadow lying across the ice: deep cold blue under the jagged edge of the cut blocks,
// the last low sun warm on the ice beyond it. Drawn from the same edge the physics uses.

import { LAYOUT, toScreen, toSheet } from './camera-and-layout.js';
import { SHEET } from './sheet-geometry.js';
import { drawMarkings } from './render-sheet-and-stones.js';
import { shadowEdgeY, shadeAt, derrickShadow, SHADE, SUN } from './quarry-shadow-on-the-ice.js';

/** The shadow's edge across the view, in screen points, every 10 cm of sheet. */
function edgePath(g, cam, depth) {
  const v = LAYOUT.view;
  const [x0] = toSheet(cam, v.x - 10, 0);
  const [x1] = toSheet(cam, v.x + v.w + 10, 0);
  const pts = [];
  for (let x = x0; x <= x1 + 0.1; x += 0.1) pts.push(toScreen(cam, x, Math.min(SHEET.halfWidth + 0.5, shadowEdgeY(depth, x))));
  return pts;
}

const hash = (k) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** How far into the dusk the match is: 0 at the first stone, 1 at the last. */
export function duskOf(depth) {
  return depth == null ? 0 : Math.max(0, Math.min(1, (depth - SHADE.startDepth) / (SHADE.fullDepth - SHADE.startDepth)));
}

function shadePath(g, cam, pts, topY, depth, withDerrick) {
  g.moveTo(pts[0][0], topY);
  for (const [x, y] of pts) g.lineTo(x, y);
  g.lineTo(pts[pts.length - 1][0], topY);
  g.closePath();
  if (withDerrick) for (const poly of derrickShadow(depth)) {
    poly.forEach(([x, y], i) => { const [sx, sy] = toScreen(cam, x, y); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); });
    g.closePath();
  }
}

/** The last sun, gold and rose on the open ice, and the rim's shadow, deep cold blue, on the rest. */
export function drawQuarryShadow(g, cam, depth, t = 0) {
  if (depth == null) return;
  const v = LAYOUT.view;
  const pts = edgePath(g, cam, depth);
  const topY = toScreen(cam, 0, -SHEET.halfWidth - 1)[1];
  const dusk = duskOf(depth);
  g.save();
  // Sun: gold on all the ice the rim does not cover (the derrick's thin shadow falls on the gold)
  g.beginPath(); g.rect(v.x, v.y, v.w, v.h);
  shadePath(g, cam, pts, topY, depth, false);
  g.clip('evenodd');
  g.globalCompositeOperation = 'multiply';
  const warm = g.createLinearGradient(v.x, v.y + v.h, v.x + v.w, v.y);
  warm.addColorStop(0, '#ff9f8c');   // rose where the sun is lowest
  warm.addColorStop(0.55, '#ffc070'); // gold
  warm.addColorStop(1, '#ffd890');
  g.fillStyle = warm;
  g.fillRect(v.x, v.y, v.w, v.h);
  g.globalCompositeOperation = 'screen';
  const fire = g.createLinearGradient(v.x, v.y + v.h, v.x + v.w * 0.7, v.y);
  fire.addColorStop(0, 'rgba(255,150,120,0.7)');
  fire.addColorStop(1, 'rgba(255,215,120,0.7)');
  g.fillStyle = fire;
  g.fillRect(v.x, v.y, v.w, v.h);
  // The rings and lines keep their own colours in the sun, just warmed
  g.globalCompositeOperation = 'source-over';
  drawMarkings(g, cam);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#ffe8cc';
  g.fillRect(v.x, v.y, v.w, v.h);
  // Long low glints on the sunlit pebble, laid along the light
  g.strokeStyle = 'rgba(255,245,215,0.55)'; g.lineCap = 'round';
  const [sx0] = toSheet(cam, v.x, 0); const [sx1] = toSheet(cam, v.x + v.w, 0);
  for (let k = Math.floor(sx0 * 4); k < sx1 * 4; k++) {
    const x = k / 4 + hash(k) * 0.25; const y = -SHEET.halfWidth + hash(k + 7) * SHEET.halfWidth * 2;
    if (hash(k + 3) < 0.5) continue;
    const [a, b] = toScreen(cam, x, y); const len = (0.25 + hash(k + 11) * 0.5) * cam.scale;
    g.lineWidth = 1 + hash(k + 5) * 1.6;
    g.beginPath(); g.moveTo(a, b); g.lineTo(a + len * 0.92, b - len * 0.4); g.stroke();
  }
  g.restore();
  // Shade: one deep cold blue, cut sharp to the outline of the rim, the crowd and the derrick
  g.save();
  g.beginPath();
  shadePath(g, cam, pts, topY, depth, true);
  g.clip('nonzero');
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = `rgb(${Math.round(70 - 20 * dusk)},${Math.round(96 - 22 * dusk)},${Math.round(178 - 20 * dusk)})`;
  g.fillRect(v.x, v.y, v.w, v.h);
  g.globalCompositeOperation = 'screen';
  g.fillStyle = 'rgba(40,70,150,0.35)';
  g.fillRect(v.x, v.y, v.w, v.h);
  // Frost sparkling on the hard pebble in the shade
  for (let k = Math.floor(sx0 * 9); k < sx1 * 9; k++) {
    const x = k / 9 + hash(k + 21) * 0.11; const y = -SHEET.halfWidth + hash(k + 29) * SHEET.halfWidth * 2;
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + k);
    if (hash(k + 33) < 0.45) continue;
    const [a, b] = toScreen(cam, x, y); const r = (1 + hash(k + 41) * 2.2) * (0.6 + 0.4 * tw);
    g.fillStyle = `rgba(215,235,255,${0.35 + 0.45 * tw})`;
    g.fillRect(a - r, b - 0.6, r * 2, 1.2); g.fillRect(a - 0.6, b - r, 1.2, r * 2);
  }
  g.restore();
  // The fires and lanterns on the ledge throw warm pools on the shaded ice, stronger as dusk falls
  g.save();
  g.globalCompositeOperation = 'screen';
  const ledgeY = v.y + LAYOUT.ledge;
  for (const [fx, strength] of [[232, 1], [652, 1], [748, 0.55], [430, 0.4]]) {
    const r = (140 + 90 * dusk) * strength;
    const glow = g.createRadialGradient(fx, ledgeY + 10, 4, fx, ledgeY + 10, r);
    glow.addColorStop(0, `rgba(255,150,60,${(0.22 + 0.4 * dusk) * strength})`);
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = glow;
    g.fillRect(fx - r, ledgeY - 10, r * 2, r + 20);
  }
  g.restore();
}

/** The ledge and its crowd in the same light as the ice: warm low sun early, cold blue late, with
 *  the fire barrels and the lantern lighting the people around them as the dusk comes down. */
export function drawLedgeLight(g, dusk) {
  const v = LAYOUT.view; const h = LAYOUT.ledge;
  if (h <= 0) return;
  g.save();
  g.globalCompositeOperation = 'multiply';
  const mix = (a, b) => a.map((c, i) => Math.round(c + (b[i] - c) * dusk));
  const [r1, g1, b1] = mix([255, 214, 170], [112, 124, 186]);
  const [r2, g2, b2] = mix([255, 196, 160], [92, 104, 170]);
  const lg = g.createLinearGradient(0, v.y, 0, v.y + h);
  lg.addColorStop(0, `rgb(${r1},${g1},${b1})`); lg.addColorStop(1, `rgb(${r2},${g2},${b2})`);
  g.fillStyle = lg;
  g.fillRect(v.x, v.y, v.w, h);
  g.globalCompositeOperation = 'screen';
  for (const [fx, k] of [[232, 1], [652, 1], [748, 0.6]]) {
    const r = 70 + 80 * dusk;
    const glow = g.createRadialGradient(fx, v.y + h * 0.65, 4, fx, v.y + h * 0.65, r);
    glow.addColorStop(0, `rgba(255,150,60,${(0.25 + 0.45 * dusk) * k})`);
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = glow;
    g.fillRect(fx - r, v.y, r * 2, h);
  }
  g.restore();
}

/** Stones in the sun shine and throw long shadows away from it; stones in the shade do neither. */
export function drawStoneSunlight(g, cam, stones, depth, R) {
  if (depth == null) return;
  for (const s of stones) {
    if (!s.inPlay || shadeAt(depth, s.x, s.y) > 0.5) continue;
    const [x, y] = toScreen(cam, s.x, s.y);
    const r = R * cam.scale;
    g.save();
    g.translate(x, y); g.rotate(Math.atan2(SUN.dirY, SUN.dirX));
    const sh = g.createLinearGradient(0, 0, r * 4, 0);
    sh.addColorStop(0, 'rgba(60,30,40,0.45)'); sh.addColorStop(1, 'rgba(60,30,40,0)');
    g.fillStyle = sh;
    g.beginPath(); g.ellipse(r * 1.8, 0, r * 2.4, r * 0.92, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}

/** The low sun's glint on each sunlit stone, drawn over the stone. */
export function drawStoneGlints(g, cam, stones, depth, R) {
  if (depth == null) return;
  for (const s of stones) {
    if (!s.inPlay || shadeAt(depth, s.x, s.y) > 0.5) continue;
    const [x, y] = toScreen(cam, s.x, s.y);
    const r = R * cam.scale;
    g.save();
    g.globalCompositeOperation = 'screen';
    const gl = g.createRadialGradient(x - r * 0.45, y - r * 0.45, 0, x - r * 0.45, y - r * 0.45, r * 0.9);
    gl.addColorStop(0, 'rgba(255,235,190,0.9)'); gl.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gl;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}
