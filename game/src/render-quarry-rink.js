// The rink's setting: a flooded granite quarry frozen at dusk. Cut rock walls with drill scars,
// stepped ledges where the quarry crews sit in hard hats and scarves, a derrick crane and fire
// barrels beyond the far boards, and strings of work lamps that throw warm pools on the ice.

import { W, H, LAYOUT, toScreen } from './camera-and-layout.js';
import { SHEET } from './sheet-geometry.js';
import { seededRandom } from './seeded-random.js';

let rockCanvas = null;

/** Paint the granite backdrop once: blocky cut faces, drill lines and mica glints. */
function paintRock() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = seededRandom(1907);
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#3a3431');
  grad.addColorStop(0.5, '#2b2725');
  grad.addColorStop(1, '#1f1c1b');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // Cut blocks
  for (let row = 0; row < 9; row++) {
    let x = -r() * 80;
    const y = row * 82 - 10;
    while (x < W) {
      const w = 90 + r() * 160;
      const shade = 34 + Math.floor(r() * 18);
      g.fillStyle = `rgb(${shade + 8},${shade + 2},${shade})`;
      g.fillRect(x + 2, y + 2, w - 4, 78);
      g.fillStyle = 'rgba(255,240,220,0.05)';
      g.fillRect(x + 2, y + 2, w - 4, 6);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x + 2, y + 74, w - 4, 6);
      // Drill scars: the half-round grooves left when the block above was split off
      g.strokeStyle = 'rgba(0,0,0,0.22)';
      g.lineWidth = 3;
      for (let d = x + 12; d < x + w - 8; d += 16) {
        g.beginPath(); g.moveTo(d, y + 10); g.lineTo(d + 1, y + 30 + r() * 30); g.stroke();
      }
      x += w;
    }
  }
  // Speckle: feldspar pink, quartz grey and mica glints
  for (let i = 0; i < 9000; i++) {
    const t = r();
    g.fillStyle = t < 0.4 ? 'rgba(170,120,110,0.35)' : t < 0.8 ? 'rgba(20,18,18,0.5)' : 'rgba(255,250,235,0.5)';
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  return c;
}

/** The granite backdrop and the far quarry wall with its two fire barrels. */
export function drawQuarry(g, cam, t) {
  if (!rockCanvas) rockCanvas = paintRock();
  g.drawImage(rockCanvas, 0, 0);
  const v = LAYOUT.view;
  const [, top] = toScreen(cam, 0, -SHEET.halfWidth);
  const [, bottom] = toScreen(cam, 0, SHEET.halfWidth);
  // Beyond the far boards: the quarry face, the derrick and two fire barrels
  const [farX] = toScreen(cam, SHEET.boardsX + 0.05, 0);
  if (farX < W) {
    g.fillStyle = 'rgba(30,24,22,0.25)'; // the cut face shows through, a shade darker
    g.fillRect(farX, v.y, W - farX, v.h);
    for (const [bx, by] of [[farX + 30, top + 40], [farX + 30, bottom - 40]]) {
      const flick = 0.75 + Math.sin(t * 13 + bx) * 0.12 + Math.sin(t * 7.1) * 0.1;
      const glow = g.createRadialGradient(bx, by, 2, bx, by, 70);
      glow.addColorStop(0, `rgba(255,170,60,${0.55 * flick})`);
      glow.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = glow;
      g.fillRect(bx - 70, by - 70, 140, 140);
      g.fillStyle = '#3c2e26';
      g.beginPath(); g.arc(bx, by, 13, 0, Math.PI * 2); g.fill();
      g.fillStyle = `rgba(255,${150 + flick * 60},60,0.95)`;
      g.beginPath(); g.arc(bx, by, 9 * flick, 0, Math.PI * 2); g.fill();
    }
  }
}

/**
 * Dusk on the ice: cold and clear. The warmth stays at the edge by the fires (drawn with the
 * ledge); the open sheet only cools toward the far side and the corners of the view.
 */
export function drawDuskLight(g, cam) {
  const v = LAYOUT.view;
  g.save();
  g.globalCompositeOperation = 'multiply';
  const dusk = g.createLinearGradient(0, v.y, 0, v.y + v.h);
  dusk.addColorStop(0, '#ffffff');
  dusk.addColorStop(0.6, '#f2f5fb');
  dusk.addColorStop(1, '#ccd7ee');
  g.fillStyle = dusk;
  g.fillRect(v.x, v.y, v.w, v.h);
  g.restore();
  const vig = g.createRadialGradient(v.x + v.w * 0.6, v.y + v.h * 0.6, v.h * 0.45, v.x + v.w * 0.6, v.y + v.h * 0.6, v.w * 0.8);
  vig.addColorStop(0, 'rgba(20,35,80,0)');
  vig.addColorStop(1, 'rgba(20,35,80,0.28)');
  g.fillStyle = vig;
  g.fillRect(v.x, v.y, v.w, v.h);
}
