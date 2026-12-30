// The rim's shadow lying across the ice: deep cold blue under the jagged edge of the cut blocks,
// the last low sun warm on the ice beyond it. Drawn from the same edge the physics uses.

import { LAYOUT, toScreen, toSheet } from './camera-and-layout.js';
import { SHEET } from './sheet-geometry.js';
import { shadowEdgeY } from './quarry-shadow-on-the-ice.js';

/** The shadow's edge across the view, in screen points, every 10 cm of sheet. */
function edgePath(g, cam, depth) {
  const v = LAYOUT.view;
  const [x0] = toSheet(cam, v.x - 10, 0);
  const [x1] = toSheet(cam, v.x + v.w + 10, 0);
  const pts = [];
  for (let x = x0; x <= x1 + 0.1; x += 0.1) pts.push(toScreen(cam, x, Math.min(SHEET.halfWidth + 0.5, shadowEdgeY(depth, x))));
  return pts;
}

/** The last sun, warm on the open ice, and the shadow of the rim on the rest. */
export function drawQuarryShadow(g, cam, depth) {
  if (!depth) return;
  const v = LAYOUT.view;
  const pts = edgePath(g, cam, depth);
  const topY = toScreen(cam, 0, -SHEET.halfWidth - 1)[1];
  const botY = v.y + v.h + 10;
  g.save();
  // Low sun on the open ice
  g.globalCompositeOperation = 'screen';
  g.fillStyle = 'rgba(255,170,100,0.38)'; // low sun: the open ice glows warm

  g.beginPath();
  g.moveTo(pts[0][0], botY);
  for (const [x, y] of pts) g.lineTo(x, y);
  g.lineTo(pts[pts.length - 1][0], botY);
  g.closePath(); g.fill();
  // The shadow: cold, deep blue, sharp-edged like the blocks that cast it
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = 'rgba(80,110,200,0.5)';
  g.beginPath();
  g.moveTo(pts[0][0], topY);
  for (const [x, y] of pts) g.lineTo(x, y);
  g.lineTo(pts[pts.length - 1][0], topY);
  g.closePath(); g.fill();
  g.restore();
  // A bright rim of sun along the edge
  g.strokeStyle = 'rgba(255,214,150,0.85)';
  g.lineWidth = 2.5;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y + 1.5) : g.moveTo(x, y + 1.5)));
  g.stroke();
}
