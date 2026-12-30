// The whole sheet at a glance, hack to boards: every path of the end, polished lanes, the stones
// where they lie, and the window the camera is showing.

import { LAYOUT, W } from './camera-and-layout.js';
import { SHEET, HOUSE, STONE_RADIUS } from './sheet-geometry.js';
import { TEAM_COLOURS, RING } from './render-sheet-and-stones.js';

export function drawWholeSheetStrip(g, sheet, cam) {
  const r = LAYOUT.strip;
  const s = r.w / SHEET.boardsX;
  const cy = r.y + r.h / 2;
  const X = (x) => r.x + x * s;
  const k = r.h / (SHEET.halfWidth * 2 * s); // fit the sheet's width to the strip's height
  const Y = (y) => cy + y * s * k;
  g.fillStyle = '#5a3a22';
  g.fillRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8);
  g.fillStyle = '#e6eef2';
  g.fillRect(r.x, r.y, r.w, r.h);
  for (const [rad, col] of [[HOUSE.r12, RING.r12], [HOUSE.r8, RING.r8], [HOUSE.r4, RING.r4]]) {
    for (const tx of [SHEET.nearTeeX, SHEET.teeX]) {
      g.fillStyle = col;
      g.beginPath(); g.ellipse(X(tx), cy, rad * s, rad * s * k, 0, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = '#2b3a64';
  g.fillRect(X(SHEET.nearHogX) - 1, r.y, 3, r.h);
  g.fillRect(X(SHEET.farHogX) - 1, r.y, 3, r.h);
  const map = sheet.polish;
  for (let row = 0; row < map.rows; row++) {
    for (let c = 0; c < map.cols; c++) {
      const p = map.polish[row * map.cols + c];
      if (p < 0.1) continue;
      g.fillStyle = `rgba(80,190,255,${0.25 + p * 0.4})`;
      g.fillRect(X(map.x0 + c * map.cell), Y(-SHEET.halfWidth + row * map.cell), map.cell * s + 1, map.cell * s * k + 1);
    }
  }
  for (const st of sheet.stones) {
    if (st.trail.length > 1) {
      g.strokeStyle = TEAM_COLOURS[st.team].dark;
      g.globalAlpha = st.thrown ? 1 : 0.5;
      g.lineWidth = st.thrown ? 2 : 1;
      g.beginPath();
      st.trail.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))));
      g.stroke();
      g.globalAlpha = 1;
    }
    if (!st.inPlay) continue;
    g.fillStyle = TEAM_COLOURS[st.team].main;
    g.beginPath(); g.arc(X(st.x), Y(st.y), Math.max(3, STONE_RADIUS * s * 1.6), 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 1; g.stroke();
  }
  // Camera window
  const half = LAYOUT.view.w / 2 / cam.scale;
  g.strokeStyle = 'rgba(255,200,80,0.9)'; g.lineWidth = 2;
  g.strokeRect(X(Math.max(0, cam.cx - half)), r.y - 2, (Math.min(SHEET.boardsX, cam.cx + half) - Math.max(0, cam.cx - half)) * s, r.h + 4);
  g.fillStyle = '#c9c0aa'; g.font = '700 12px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText('hack', r.x + 2, r.y - 8);
  g.textAlign = 'right';
  g.fillText('the whole sheet, 40 m', Math.min(W, r.x + r.w), r.y - 8);
}
