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

function rectHitsCircle(rx, ry, rw, rh, cx, cy, r) {
  const nx = Math.max(rx, Math.min(cx, rx + rw));
  const ny = Math.max(ry, Math.min(cy, ry + rh));
  return Math.hypot(nx - cx, ny - cy) < r;
}

/**
 * A place for a label of w x h px near (x, y) that covers no stone (and, if asked, not the house).
 * Returns the label's left and baseline.
 */
export function freeLabelSpot(g, cam, stones, x, y, w, h, avoidHouse, placed = []) {
  const r = STONE_RADIUS * cam.scale + 6;
  const [hx, hy] = toScreen(cam, SHEET.teeX, 0);
  const hr = 1.829 * cam.scale + 4;
  const v = LAYOUT.view;
  const tries = [[16, 34], [16, -18], [-w - 16, 34], [-w - 16, -18], [-w / 2, 56], [-w / 2, -40], [24, 80], [-w - 24, 80], [24, -64], [-w - 24, -64],
    [-w - 60, 70], [-w - 60, -50], [-w / 2, 130], [-w - 110, 110], [60, 120], [-w / 2, -110]];
  for (const [dx, dy] of tries) {
    const lx = x + dx; const ly = y + dy;
    const top = ly - h + 2;
    if (lx < v.x + 8 || lx + w > v.x + v.w - 8 || top < v.y + LAYOUT.ledge + 8 || ly + 24 > v.y + v.h) continue;
    if (stones.some((s) => { const [sx, sy] = toScreen(cam, s.x, s.y); return s.inPlay && rectHitsCircle(lx, top, w, h + 8, sx, sy, s.rad ? s.rad * cam.scale : r); })) continue;
    if (avoidHouse && rectHitsCircle(lx, top, w, h + 8, hx, hy, hr)) continue;
    if (placed.some((p) => lx < p.x + p.w + 4 && lx + w + 4 > p.x && top < p.y + p.h + 4 && top + h + 12 > p.y)) continue;
    placed.push({ x: lx, y: top, w, h: h + 8 });
    return [lx, ly];
  }
  // Nothing near fitted: search the whole view for the nearest spot that covers no stone, no
  // other label and stays a clear margin inside the frame.
  let best = null;
  for (let ly = v.y + LAYOUT.ledge + h + 10; ly + 24 <= v.y + v.h; ly += 10) {
    for (let lx = v.x + 10; lx + w + 10 <= v.x + v.w; lx += 14) {
      const top = ly - h + 2;
      if (stones.some((s) => { const [sx, sy] = toScreen(cam, s.x, s.y); return s.inPlay && rectHitsCircle(lx, top, w, h + 8, sx, sy, r); })) continue;
      if (placed.some((p) => lx < p.x + p.w + 4 && lx + w + 4 > p.x && top < p.y + p.h + 4 && top + h + 12 > p.y)) continue;
      const d = Math.hypot(lx - x, ly - y);
      if (!best || d < best.d) best = { lx, ly, d };
    }
  }
  const fx = best ? best.lx : Math.max(v.x + 8, Math.min(v.x + v.w - w - 8, x + tries[0][0]));
  const fy = best ? best.ly : Math.max(v.y + LAYOUT.ledge + h + 8, Math.min(v.y + v.h - 24, y + tries[0][1]));
  placed.push({ x: fx, y: fy - h + 2, w, h: h + 8 });
  return [fx, fy];
}

/** Before release: the called line from the hack to where the stone should stop. */
export function drawCalledLine(g, cam, predicted, team) {
  polyline(g, cam, predicted.path, 'rgba(255,255,255,0.85)', 2.5, [10, 7]);
  const [x, y] = toScreen(cam, predicted.x, predicted.y);
  g.strokeStyle = TEAM_COLOURS[team].main; g.lineWidth = 3;
  g.beginPath(); g.arc(x, y, STONE_RADIUS * cam.scale + 5, 0, Math.PI * 2); g.stroke();
}

/**
 * The game's idea, shown once: the same throw on the ice of end 1 (in sun) and of now (in the
 * quarry's shadow), both played by the physics, each ending in a ghost stone, the gap taped.
 */
export function drawSunAgainstShade(g, cam, sun, shade, gap) {
  const r = STONE_RADIUS * cam.scale;
  for (const [line, colour, dash, name] of [[sun, '#e08a1e', [14, 9], 'SUN'], [shade, '#1f5fb8', null, 'SHADE']]) {
    polyline(g, cam, line.path, 'rgba(255,255,255,0.9)', 12, dash);
    polyline(g, cam, line.path, colour, 8, dash);
    const [x, y] = toScreen(cam, line.x, line.y);
    g.fillStyle = colour; g.globalAlpha = 0.35;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1; g.strokeStyle = colour; g.lineWidth = 5;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
    const up = name === 'SUN' ? line.y <= shade.y : line.y < sun.y;
    tag(g, x + r + 12, y + (up ? -r - 8 : r + 34), name, colour, '#fff', 34);
  }
  const [ax, ay] = toScreen(cam, sun.x, sun.y);
  const [bx, by] = toScreen(cam, shade.x, shade.y);
  g.strokeStyle = '#111'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  tag(g, Math.min(ax, bx) - 250, (ay + by) / 2 + 14, `+${gap.toFixed(2)} m`, '#fff6d8', '#111', 40);
}

/** The skip's suggested line, faint, while the player aims somewhere else; C takes it back. */
export function drawSuggestedLine(g, cam, line, label) {
  polyline(g, cam, line.path, 'rgba(176,120,20,0.6)', 3, [4, 7]);
  const [x, y] = toScreen(cam, line.x, line.y);
  g.strokeStyle = 'rgba(176,120,20,0.75)'; g.lineWidth = 2.5; g.setLineDash([4, 4]);
  g.beginPath(); g.arc(x, y, STONE_RADIUS * cam.scale + 5, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  tag(g, x, y - STONE_RADIUS * cam.scale - 24, `C: skip's call · ${label}`, 'rgba(255,214,90,0.85)', '#2a1e08', 14);
}

/**
 * While the stone runs: the unswept line (where it would have gone with no brooms) dashed, the
 * line it is on now solid, and a tag with the sweep's effect in metres.
 */
export function drawSweptAgainstUnswept(g, cam, unswept, nowLine, delta, stones = []) {
  polyline(g, cam, unswept.path, 'rgba(20,30,60,0.85)', 3, [9, 7]);
  polyline(g, cam, nowLine.path, '#0a7fd0', 4);
  const [ux, uy] = toScreen(cam, unswept.x, unswept.y);
  const [nx, ny] = toScreen(cam, nowLine.x, nowLine.y);
  g.fillStyle = 'rgba(20,30,60,0.9)';
  g.beginPath(); g.arc(ux, uy, 7, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#0a7fd0';
  g.beginPath(); g.arc(nx, ny, 7, 0, Math.PI * 2); g.fill();
  if (delta && delta.farther > 0.05) {
    // The ghost: the same stone resting where it would have stopped with no brooms on it
    const r = STONE_RADIUS * cam.scale;
    g.fillStyle = 'rgba(40,50,80,0.28)';
    g.beginPath(); g.arc(ux, uy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(20,30,60,0.9)'; g.lineWidth = 2; g.setLineDash([5, 4]);
    g.beginPath(); g.arc(ux, uy, r, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    // The gap, measured on the ice like a tape between ghost and the line the brooms put it on
    g.strokeStyle = '#fff6d8'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(ux, uy); g.lineTo(nx, ny); g.stroke();
    const tx = -(ny - uy); const ty = nx - ux; const tl = Math.hypot(tx, ty) || 1;
    for (const [px, py] of [[ux, uy], [nx, ny]]) {
      g.beginPath(); g.moveTo(px - (tx / tl) * 9, py - (ty / tl) * 9); g.lineTo(px + (tx / tl) * 9, py + (ty / tl) * 9); g.stroke();
    }
    const gap = Math.hypot(nowLine.x - unswept.x, nowLine.y - unswept.y);
    // One label, under the ghost, on the near side of it (away from the house)
    const text = `brooms +${gap.toFixed(1)} m`;
    g.font = '900 24px system-ui, sans-serif';
    const w = g.measureText(text).width + 14;
    const [lx, ly] = freeLabelSpot(g, cam, stones, ux - w + r, uy + r + 34, w, 24, false);
    tag(g, lx, ly, text, '#fff6d8', '#14202e', 24);
  }
}

/** Where two stones met: a burst of ice chips and frost thrown out across the contact. */
export function drawContactFlash(g, cam, hit, age) {
  const [x, y] = toScreen(cam, hit.x, hit.y);
  const fade = Math.max(0, 1 - age * 1.4);
  if (fade <= 0) return;
  const s = cam.scale;
  const reach = (0.3 + age * 1.6) * s;
  // A frost cloud at the contact
  const puff = g.createRadialGradient(x, y, 1, x, y, reach * 0.9);
  puff.addColorStop(0, `rgba(255,255,255,${0.9 * fade})`);
  puff.addColorStop(0.5, `rgba(220,240,255,${0.45 * fade})`);
  puff.addColorStop(1, 'rgba(220,240,255,0)');
  g.fillStyle = puff;
  g.beginPath(); g.arc(x, y, reach * 0.9, 0, Math.PI * 2); g.fill();
  // Chips flying out, most of them across the line of the hit
  let h = 2166136261;
  for (let i = 0; i < 34; i++) {
    h = (h * 16777619 + i * 977) >>> 0;
    const a = (h % 6283) / 1000;
    const d = reach * (0.35 + ((h >>> 11) % 650) / 1000);
    const len = (0.03 + ((h >>> 5) % 60) / 1000) * s;
    const cx = x + Math.cos(a) * d; const cy = y + Math.sin(a) * d;
    g.strokeStyle = i % 3 ? `rgba(255,255,255,${fade})` : `rgba(150,210,245,${fade})`;
    g.lineWidth = Math.max(2, 0.02 * s);
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - Math.cos(a) * len, cy - Math.sin(a) * len); g.lineTo(cx, cy); g.stroke();
  }
  g.strokeStyle = `rgba(255,255,255,${0.8 * fade})`; g.lineWidth = 3;
  g.beginPath(); g.arc(x, y, reach * 0.55, 0, Math.PI * 2); g.stroke();
}

/** Each stone in the house: a measuring line to the button and its distance; counting stones ringed. */
export function drawHouseMeasure(g, cam, measured, countingIds, labelAll, allStones = []) {
  const [bx, by] = toScreen(cam, SHEET.teeX, 0);
  const v = LAYOUT.view;
  const placed = [{ x: v.x, y: v.y, w: LAYOUT.houseCam ? 900 : 480, h: LAYOUT.ledge + 84 }]; // keep clear of the banner
  // Label at most three stones: the counting ones, then the other side's best that stops the count
  const labelled = new Set();
  measured.forEach((m) => { if (countingIds.includes(m.stone.id) && labelled.size < 3) labelled.add(m.stone.id); });
  const stopper = measured.find((m) => !countingIds.includes(m.stone.id));
  if (labelAll && stopper && labelled.size < 3) labelled.add(stopper.stone.id);
  const size = LAYOUT.houseCam ? 40 : 17; // the replays are seen small: their few labels are big
  measured.forEach((m, i) => {
    const [x, y] = toScreen(cam, m.stone.x, m.stone.y);
    const counts = countingIds.includes(m.stone.id);
    g.strokeStyle = counts ? TEAM_COLOURS[m.team].main : 'rgba(20,30,60,0.55)';
    g.lineWidth = counts ? 3 : 1.5;
    g.setLineDash(counts ? [] : [4, 4]);
    g.beginPath(); g.moveTo(bx, by); g.lineTo(x, y); g.stroke();
    g.setLineDash([]);
    if (counts) {
      g.lineWidth = 4;
      g.beginPath(); g.arc(x, y, STONE_RADIUS * cam.scale + 6, 0, Math.PI * 2); g.stroke();
    }
    if (labelled.has(m.stone.id)) {
      // The label stands outside the twelve-foot on a leader line, clear of every stone.
      let dx = x - bx; let dy = y - by; let len = Math.hypot(dx, dy);
      if (len < 1) { dx = 1; dy = 0; len = 1; }
      const text = LAYOUT.houseCam
        ? `${counts ? `#${i + 1}` : m.team === 0 ? 'RED' : 'GOLD'} ${m.distance.toFixed(2)} m`
        : `${counts ? `COUNTS #${i + 1} · ` : `BEST ${m.team === 0 ? 'RED' : 'GOLD'} · `}${m.distance.toFixed(2)} m`;
      g.font = `800 ${size}px system-ui, sans-serif`;
      const w = g.measureText(text).width + 14;
      let lx; let ly;
      if (LAYOUT.houseCam) {
        // Beside the house, left or right, stacked so no two touch, always inside the frame
        const right = dx >= 0;
        lx = right ? bx + 1.829 * cam.scale + 18 : bx - 1.829 * cam.scale - 18 - w;
        lx = Math.max(v.x + 10, Math.min(v.x + v.w - w - 10, lx));
        const minY = v.y + LAYOUT.ledge + 40;
        ly = Math.max(minY, Math.min(v.y + v.h - 50, y + size / 2));
        for (let k = 0; k < 12 && placed.some((p) => lx < p.x + p.w && lx + w > p.x && ly - size < p.y + p.h + 6 && ly + 12 > p.y); k++) ly += size + 18;
        if (ly > v.y + v.h - 50) ly = minY;
        placed.push({ x: lx, y: ly - size, w, h: size + 12 });
      } else {
        const out = (1.829 + 0.35) * cam.scale;
        const ax = bx + (dx / len) * out; const ay = by + (dy / len) * out;
        [lx, ly] = freeLabelSpot(g, cam, allStones, ax - (dx < 0 ? w : 0), ay + 6, w, size, true, placed);
      }
      g.strokeStyle = counts ? TEAM_COLOURS[m.team].main : 'rgba(20,30,60,0.8)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x + (dx / len) * (STONE_RADIUS * cam.scale + 6), y + (dy / len) * (STONE_RADIUS * cam.scale + 6)); g.lineTo(dx >= 0 ? lx : lx + w, ly - size / 2 + 4); g.stroke();
      tag(g, lx, ly, text, counts ? TEAM_COLOURS[m.team].main : 'rgba(255,255,255,0.95)', '#111', size);
    }
  });
}

/** A banner across the top of the view for the moment: "LAST STONE", "TAKE-OUT", the end's result. */
export function drawBanner(g, text, colour, sub, caption) {
  const v = LAYOUT.view;
  if (LAYOUT.houseCam && caption) {
    // House cam: one caption, as large as fits (up to 66 px), so it reads when shown small
    let size = 66;
    do { g.font = `900 ${size}px system-ui, sans-serif`; size -= 2; } while (g.measureText(caption).width > v.w - 84 && size > 30);
    size += 2;
    const w = g.measureText(caption).width + 48;
    g.fillStyle = 'rgba(15,12,10,0.88)';
    const top = v.y + 12;
    g.beginPath(); g.roundRect(v.x + 18, top, w, size + 26, 10); g.fill();
    g.fillStyle = colour; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(caption, v.x + 42, top + size + 6);
    return;
  }
  g.font = '700 15px system-ui, sans-serif';
  const subW = sub ? g.measureText(sub).width : 0;
  g.font = '900 30px system-ui, sans-serif';
  const w = Math.max(g.measureText(text).width, subW) + 40;
  const x = v.x + 18;
  const y = v.y + LAYOUT.ledge + 8;
  g.fillStyle = 'rgba(15,12,10,0.82)';
  g.beginPath(); g.roundRect(x, y, w, sub ? 66 : 44, 8); g.fill();
  g.fillStyle = colour; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(text, x + 20, y + 33);
  if (sub) { g.font = '700 15px system-ui, sans-serif'; g.fillStyle = '#efe6cf'; g.fillText(sub, x + 20, y + 56); }
}

export { tag as drawTag };
