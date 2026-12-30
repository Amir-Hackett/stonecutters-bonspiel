// The skip's choice drawn on the ice: two real shots, each as its full path and a ghost stone where
// it would rest, labelled with what it leaves in the house (A in cyan, B in orange, never on a stone).

import { toScreen, LAYOUT } from './camera-and-layout.js';
import { STONE_RADIUS } from './sheet-geometry.js';
import { freeLabelSpot, drawTag } from './render-proof-overlays.js';

const OPTION_COLOURS = ['#2fd0ff', '#ff8a3a'];

/** What a shot leaves, in a few words: "Red sits 2", "Gold sits 1", "blank". */
export function leaves(count) {
  if (count.blank || !count.points) return 'house empty';
  return `${count.team === 0 ? 'Red' : 'Gold'} sits ${count.points}`;
}

export function drawSkipChoice(g, cam, options, stones) {
  const placed = [{ x: LAYOUT.view.x, y: LAYOUT.view.y, w: 1000, h: LAYOUT.ledge + 84 }];
  const labels = [];
  options.forEach((o, i) => {
    const col = OPTION_COLOURS[i];
    // The path, bold, with a dark casing so it reads on sun and on shade
    const thick = LAYOUT.houseCam ? 1.8 : 1;
    for (const [w, c] of [[8 * thick, 'rgba(10,20,40,0.55)'], [4.5 * thick, col]]) {
      g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath();
      o.path.forEach((p, k) => { const [x, y] = toScreen(cam, p.x, p.y); if (k) g.lineTo(x, y); else g.moveTo(x, y); });
      g.stroke();
    }
    // Ghost stone where it would rest (if it stays in play)
    if (o.rest.inPlay) {
      const [x, y] = toScreen(cam, o.rest.x, o.rest.y);
      const r = STONE_RADIUS * cam.scale;
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = col; g.lineWidth = 4; g.setLineDash([6, 4]);
      g.beginPath(); g.arc(x, y, r + 2, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
    }
    labels.push(o);
  });
  // Labels after the paths so no path crosses a label
  labels.forEach((o, i) => {
    // Big and short: the shot and what it leaves (the full call name is in the game's side column)
    const size = LAYOUT.houseCam ? 40 : 22;
    // A payoff on the board ("B HIT: RED 2 · WINS 4–3"), when the scene has worked one out
    const text = o.payoff || (LAYOUT.houseCam ? `${'AB'[i]} ${i ? 'HIT' : 'DRAW'}: ${leaves(o.count)}` : `${'AB'[i]} · ${o.label}: ${leaves(o.count)}`);
    g.font = `900 ${size}px system-ui, sans-serif`;
    const w = g.measureText(text).width + 14;
    const anchor = o.rest.inPlay ? o.rest : o.path[Math.max(0, o.path.length - 12)];
    const [ax, ay] = toScreen(cam, anchor.x, anchor.y);
    // A scene may set where the labels stand (screen x, y), clear of both paths
    const [lx, ly] = o.labelAt || freeLabelSpot(g, cam, stones.concat(o.rest.inPlay ? [o.rest] : []), ax - w - 2.2 * cam.scale, ay + (i ? size + 30 : -size - 10), w, size, false, placed);
    drawTag(g, lx, ly, text, OPTION_COLOURS[i], '#0b1420', size);
  });
}
