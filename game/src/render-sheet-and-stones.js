// The ice from above: pebbled sheet, the house in the quarry's own colours (teal, white, plum),
// the hog, tee, centre and back lines, the polished lanes the brooms leave, every stone's path,
// and the stones themselves: grey granite with a coloured cap and handle that turns as they rotate.

import { SHEET, HOUSE, STONE_RADIUS } from './sheet-geometry.js';
import { toScreen, LAYOUT } from './camera-and-layout.js';
import { seededRandom } from './seeded-random.js';

export const TEAM_COLOURS = [
  { main: '#d8342a', dark: '#7a1410', light: '#ff8a70', name: 'Red' },
  { main: '#f4b81c', dark: '#8a5c00', light: '#ffe28a', name: 'Gold' },
];
export const RING = { r12: '#1d6e7a', r8: '#f4f8fa', r4: '#7a2f5e', button: '#f4f8fa' };

const PX = 60; // texture pixels per metre
let iceCanvas = null;

function paintIce() {
  const c = document.createElement('canvas');
  c.width = Math.ceil(SHEET.boardsX * PX);
  c.height = Math.ceil(SHEET.halfWidth * 2 * PX);
  const g = c.getContext('2d');
  const r = seededRandom(5);
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, '#dfe9ef');
  grad.addColorStop(0.5, '#eef4f7');
  grad.addColorStop(1, '#dbe6ec');
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  // Pebble
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(160,185,200,0.22)' : 'rgba(255,255,255,0.6)';
    g.fillRect(r() * c.width, r() * c.height, 1.4, 1.4);
  }
  g.setTransform(PX, 0, 0, PX, 0, SHEET.halfWidth * PX);
  for (const tx of [SHEET.nearTeeX, SHEET.teeX]) {
    const rings = [[HOUSE.r12, RING.r12], [HOUSE.r8, RING.r8], [HOUSE.r4, RING.r4], [HOUSE.button, RING.button]];
    for (const [rad, col] of rings) {
      g.fillStyle = col;
      g.beginPath(); g.arc(tx, 0, rad, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(20,40,60,0.35)'; g.lineWidth = 0.012;
    for (const rad of [HOUSE.r12, HOUSE.r8, HOUSE.r4]) { g.beginPath(); g.arc(tx, 0, rad, 0, Math.PI * 2); g.stroke(); }
  }
  const line = (x, w, col) => { g.fillStyle = col; g.fillRect(x - w / 2, -SHEET.halfWidth, w, SHEET.halfWidth * 2); };
  line(SHEET.nearHogX, 0.10, '#2b3a64');
  line(SHEET.farHogX, 0.10, '#2b3a64');
  line(SHEET.teeX, 0.015, '#20304a');
  line(SHEET.nearTeeX, 0.015, '#20304a');
  line(SHEET.backX, 0.02, '#20304a');
  g.fillStyle = '#20304a';
  g.fillRect(SHEET.nearTeeX, -0.008, SHEET.teeX - SHEET.nearTeeX + 1.83, 0.016);
  // Hacks
  g.fillStyle = '#222';
  g.fillRect(-0.05, -0.2, 0.2, 0.12); g.fillRect(-0.05, 0.08, 0.2, 0.12);
  return c;
}

/** The sheet itself with its boards. */
export function drawSheet(g, cam) {
  if (!iceCanvas) iceCanvas = paintIce();
  const [x0, y0] = toScreen(cam, 0, -SHEET.halfWidth);
  const s = cam.scale;
  // Wooden boards: dark timber with bolt heads
  g.fillStyle = '#5a3a22';
  g.fillRect(x0 - 8, y0 - 8, SHEET.boardsX * s + 16, SHEET.halfWidth * 2 * s + 16);
  g.fillStyle = '#7a5232';
  g.fillRect(x0 - 8, y0 - 8, SHEET.boardsX * s + 16, 4);
  g.fillRect(x0 - 8, y0 + SHEET.halfWidth * 2 * s + 4, SHEET.boardsX * s + 16, 4);
  g.drawImage(iceCanvas, x0, y0, SHEET.boardsX * s, SHEET.halfWidth * 2 * s);
}

/** The lanes the brooms have polished this end: a glossy sheen that later stones run faster on. */
export function drawPolish(g, cam, map) {
  const s = cam.scale;
  g.save();
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const p = map.polish[r * map.cols + c];
      if (p < 0.04) continue;
      const [sx, sy] = toScreen(cam, map.x0 + (c + 0.5) * map.cell, -SHEET.halfWidth + (r + 0.5) * map.cell);
      g.fillStyle = `rgba(70,175,240,${0.10 + p * 0.30})`;
      g.beginPath(); g.ellipse(sx, sy, map.cell * s * 0.95, map.cell * s * 0.8, 0, 0, Math.PI * 2); g.fill();
      // Gloss: a bright streak along the polished lane, where the lamps catch it
      if (p > 0.6 && (c + r) % 3 === 0) {
        g.fillStyle = `rgba(255,255,255,${0.15 + p * 0.3})`;
        g.fillRect(sx - map.cell * s * 0.7, sy - map.cell * s * 0.08, map.cell * s * 1.4, map.cell * s * 0.16);
      }
    }
  }
  g.restore();
}

/**
 * One piece of the brush trail behind the brooms: a bright scrubbed track 0.5 m wide, scuffed frost
 * thrown out at its edges, and the brooms' stroke marks across it.
 */
function drawBrushTrailSegment(g, cam, a, b, i) {
  const s = cam.scale;
  const [ax, ay] = toScreen(cam, a.x, a.y);
  const [bx, by] = toScreen(cam, b.x, b.y);
  const dx = bx - ax; const dy = by - ay; const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len; const ny = dx / len;
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(190,235,255,0.55)';
  g.lineWidth = 0.62 * s;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.97)';
  g.lineWidth = 0.42 * s;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  // Scuffed frost at both edges: short flicks of snow kicked out by the brooms
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = Math.max(1.5, 0.025 * s);
  for (let k = 0; k < 6; k++) {
    const t = ((i * 7 + k * 13) % 17) / 17;
    const side = k % 2 ? 1 : -1;
    const px = ax + dx * t + nx * side * 0.22 * s;
    const py = ay + dy * t + ny * side * 0.22 * s;
    const reach = (0.05 + ((i * 3 + k * 5) % 7) * 0.016) * s;
    g.beginPath(); g.moveTo(px, py); g.lineTo(px + nx * side * reach + dx / len * reach * 0.6, py + ny * side * reach + dy / len * reach * 0.6); g.stroke();
  }
  // Stroke marks across the track
  g.strokeStyle = 'rgba(70,150,210,0.45)';
  g.lineWidth = Math.max(1, 0.012 * s);
  for (let k = 0; k < 3; k++) {
    const t = (k + 0.5) / 3;
    const px = ax + dx * t; const py = ay + dy * t;
    g.beginPath(); g.moveTo(px - nx * 0.18 * s - dx / len * 3, py - ny * 0.18 * s - dy / len * 3); g.lineTo(px + nx * 0.18 * s + dx / len * 3, py + ny * 0.18 * s + dy / len * 3); g.stroke();
  }
  g.restore();
}

/** Each stone's path this end: bright where it was swept, a thin line where it ran free. */
export function drawPaths(g, cam, stones, focusId, struckIds = []) {
  g.lineCap = 'butt';
  for (const st of stones) {
    if (st.trail.length < 2) continue;
    const col = TEAM_COLOURS[st.team];
    const focus = st.id === focusId;
    if (struckIds.includes(st.id) && !focus) {
      // A stone knocked on this shot: its path from the hit drawn bold in its own colour.
      const pts = st.trail.slice(st.struckAt || 0);
      g.strokeStyle = col.main; g.lineWidth = 4; g.setLineDash([9, 5]);
      g.beginPath();
      pts.forEach((p, i) => { const [x, y] = toScreen(cam, p.x, p.y); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.stroke(); g.setLineDash([]);
    }
    for (let i = 1; i < st.trail.length; i++) {
      const a = st.trail[i - 1];
      const b = st.trail[i];
      const [ax, ay] = toScreen(cam, a.x, a.y);
      const [bx, by] = toScreen(cam, b.x, b.y);
      if (b.swept && focus && Math.hypot(bx - ax, by - ay) > 1) {
        drawBrushTrailSegment(g, cam, a, b, i);
      }
      g.strokeStyle = focus ? col.main : col.dark;
      g.globalAlpha = focus ? 0.95 : 0.2;
      g.lineWidth = focus ? 3 : 1.4;
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      g.globalAlpha = 1;
    }
  }
}

/** One stone: shadow, granite body, running band, coloured cap and the handle at its angle. */
export function drawStone(g, cam, st, opts = {}) {
  const [x, y] = toScreen(cam, st.x, st.y);
  const r = STONE_RADIUS * cam.scale;
  const col = TEAM_COLOURS[st.team];
  // Long dusk shadow, falling away from the lamps on the top ledge
  g.fillStyle = 'rgba(10,20,40,0.32)';
  g.beginPath(); g.ellipse(x + r * 0.25, y + r * 0.75, r * 1.0, r * 1.35, -0.2, 0, Math.PI * 2); g.fill();
  const body = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  body.addColorStop(0, '#c9c3bd');
  body.addColorStop(0.7, '#827b75');
  body.addColorStop(1, '#4a4644');
  g.fillStyle = body;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  // Granite grain: feldspar, quartz and dark mica, fixed to the stone so they turn with it
  if (r > 8) {
    let h = 0;
    for (const ch of String(st.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    for (let k = 0; k < 26; k++) {
      h = (h * 1103515245 + 12345) >>> 0;
      const a = (h % 6283) / 1000 + (st.angle || 0);
      const d = r * (0.68 + ((h >>> 12) % 300) / 1000);
      g.fillStyle = k % 3 === 0 ? 'rgba(30,26,26,0.6)' : k % 3 === 1 ? 'rgba(200,150,140,0.55)' : 'rgba(250,250,245,0.6)';
      g.fillRect(x + Math.cos(a) * d - 1, y + Math.sin(a) * d - 1, Math.max(1.5, r * 0.07), Math.max(1.5, r * 0.07));
    }
  }
  g.strokeStyle = '#2d2a29'; g.lineWidth = Math.max(1, r * 0.08);
  g.stroke();
  // Coloured cap
  g.fillStyle = col.main;
  g.beginPath(); g.arc(x, y, r * 0.64, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.beginPath(); g.arc(x - r * 0.18, y - r * 0.2, r * 0.32, 0, Math.PI * 2); g.fill();
  // Handle
  g.save();
  g.translate(x, y);
  g.rotate(st.angle);
  g.fillStyle = col.dark;
  g.fillRect(-r * 0.16, -r * 0.16, r * 0.32, r * 0.32);
  g.fillStyle = col.light;
  g.beginPath();
  g.roundRect(-r * 0.1, -r * 0.14, r * 0.85, r * 0.28, r * 0.1);
  g.fill();
  g.restore();
  if (opts.number && r > 9) {
    g.fillStyle = '#111';
    g.font = `bold ${Math.round(r * 0.55)}px system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(st.number), x, y + r * 0.02);
  }
  if (opts.ring) {
    g.strokeStyle = opts.ring; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, r + 4, 0, Math.PI * 2); g.stroke();
  }
}

/** Clip drawing to the view rectangle. */
export function clipToView(g) {
  const v = LAYOUT.view;
  g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
}
