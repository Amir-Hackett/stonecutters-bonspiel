// What the physics is doing, drawn on the ice: the called line before release, the swept line
// against the unswept one while the stone runs (with the difference in metres), contact flashes,
// and each house stone's measured distance to the button with the counting stones ringed.

import { toScreen, LAYOUT } from './camera-and-layout.js';
import { SHEET, STONE_RADIUS } from './sheet-geometry.js';
import { TEAM_COLOURS } from './render-sheet-and-stones.js';

function polyline(g, cam, pts, colour, width, dash) {
  if (pts.length < 2) return;
  g.save();
  g.strokeStyle = colour; g.lineWidth = width; g.setLineDash(dash || []);
  g.lineJoin = 'round';
  g.beginPath();
  pts.forEach((p, i) => { const [x, y] = toScreen(cam, p.x, p.y); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
  g.stroke();
  g.restore();
}

function tag(g, x, y, text, bg, fg = '#111', size = 15) {
  g.font = `800 ${size}px system-ui, sans-serif`;
  const w = g.measureText(text).width + 14;
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(x, y - size + 1, w, size + 9, 5); g.fill();
  g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(text, x + 7, y + 3);
  return w;
}

/** Before release: the called line from the hack to where the stone should stop. */
export function drawCalledLine(g, cam, predicted, team) {
  polyline(g, cam, predicted.path, 'rgba(255,255,255,0.85)', 2.5, [10, 7]);
  const [x, y] = toScreen(cam, predicted.x, predicted.y);
  g.strokeStyle = TEAM_COLOURS[team].main; g.lineWidth = 3;
  g.beginPath(); g.arc(x, y, STONE_RADIUS * cam.scale + 5, 0, Math.PI * 2); g.stroke();
}

/**
 * While the stone runs: the unswept line (where it would have gone with no brooms) dashed, the
 * line it is on now solid, and a tag with the sweep's effect in metres.
 */
export function drawSweptAgainstUnswept(g, cam, unswept, nowLine, delta) {
  polyline(g, cam, unswept.path, 'rgba(40,40,60,0.75)', 2.5, [8, 7]);
  polyline(g, cam, nowLine.path, 'rgba(0,150,230,0.95)', 3.5);
  const [ux, uy] = toScreen(cam, unswept.x, unswept.y);
  const [nx, ny] = toScreen(cam, nowLine.x, nowLine.y);
  g.fillStyle = 'rgba(40,40,60,0.85)';
  g.beginPath(); g.arc(ux, uy, 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#0096e6';
  g.beginPath(); g.arc(nx, ny, 7, 0, Math.PI * 2); g.fill();
  if (delta && delta.farther > 0.05) {
    const top = toScreen(cam, 0, -SHEET.halfWidth)[1];
    const text = `SWEPT LINE: +${delta.farther.toFixed(1)} m farther · ${delta.straighter.toFixed(2)} m straighter than unswept`;
    g.font = '800 17px system-ui, sans-serif';
    const w = g.measureText(text).width + 14;
    tag(g, Math.max(10, Math.min(LAYOUT.view.w - w - 10, Math.min(ux, nx) - w * 0.6)), top + 30, text, '#0096e6', '#fff', 17);
    const below = uy >= ny ? 1 : -1;
    tag(g, ux - 150, uy + (below > 0 ? 34 : -22), 'unswept line stops here', 'rgba(40,40,60,0.9)', '#fff', 13);
  }
}

/** A contact flash where two stones met. */
export function drawContactFlash(g, cam, hit, age) {
  const [x, y] = toScreen(cam, hit.x, hit.y);
  const r = (0.2 + age * 1.8) * cam.scale;
  g.strokeStyle = `rgba(255,240,180,${Math.max(0, 1 - age * 1.6)})`;
  g.lineWidth = 4;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke();
  }
}

/** Each stone in the house: a measuring line to the button and its distance; counting stones ringed. */
export function drawHouseMeasure(g, cam, measured, countingIds, labelAll) {
  const [bx, by] = toScreen(cam, SHEET.teeX, 0);
  measured.forEach((m, i) => {
    const [x, y] = toScreen(cam, m.stone.x, m.stone.y);
    const counts = countingIds.includes(m.stone.id);
    g.strokeStyle = counts ? TEAM_COLOURS[m.team].main : 'rgba(30,30,40,0.55)';
    g.lineWidth = counts ? 3 : 1.5;
    g.setLineDash(counts ? [] : [4, 4]);
    g.beginPath(); g.moveTo(bx, by); g.lineTo(x, y); g.stroke();
    g.setLineDash([]);
    if (counts) {
      g.lineWidth = 4;
      g.beginPath(); g.arc(x, y, STONE_RADIUS * cam.scale + 6, 0, Math.PI * 2); g.stroke();
    }
    if (labelAll || counts) {
      const dx = x - bx; const dy = y - by; const len = Math.hypot(dx, dy) || 1;
      const off = STONE_RADIUS * cam.scale + 14;
      const lx = x + (dx / len) * off - (dx < 0 ? 64 : 0);
      const ly = y + (dy / len) * off + 6;
      tag(g, lx, ly, `${counts ? `#${i + 1} ` : ''}${m.distance.toFixed(2)} m`, counts ? TEAM_COLOURS[m.team].main : 'rgba(255,255,255,0.85)', '#111', 14);
    }
  });
}

/** A banner across the top of the view for the moment: "LAST STONE", "TAKE-OUT", the end's result. */
export function drawBanner(g, text, colour, sub) {
  const v = LAYOUT.view;
  g.font = '700 15px system-ui, sans-serif';
  const subW = sub ? g.measureText(sub).width : 0;
  g.font = '900 30px system-ui, sans-serif';
  const w = Math.max(g.measureText(text).width, subW) + 40;
  const x = v.x + 18;
  const y = v.y + 8;
  g.fillStyle = 'rgba(15,12,10,0.82)';
  g.beginPath(); g.roundRect(x, y, w, sub ? 66 : 44, 8); g.fill();
  g.fillStyle = colour; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(text, x + 20, y + 33);
  if (sub) { g.font = '700 15px system-ui, sans-serif'; g.fillStyle = '#efe6cf'; g.fillText(sub, x + 20, y + 56); }
}

export { tag as drawTag };
