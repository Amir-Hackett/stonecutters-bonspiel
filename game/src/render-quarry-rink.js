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

const CROWD = [];
function makeCrowd() {
  const r = seededRandom(42);
  const coats = ['#7d3b2c', '#3d5a6e', '#6b6a3a', '#5a3d5c', '#8a6a2a', '#2f4a3a', '#704030'];
  const hats = ['#e8b830', '#e8b830', '#d9d4c8', '#c8502a', '#e8b830'];
  for (const ledge of [0, 1]) {
    for (let i = 0; i < 46; i++) {
      CROWD.push({
        ledge, x: 30 + i * 27 + r() * 10, dy: r() * 8,
        coat: r.pick(coats), hat: r.pick(hats), scarf: r() < 0.5 ? '#c8402a' : '#e0c040',
        phase: r() * 6.28, cheer: 0,
      });
    }
  }
}

/** Make the crowd react: +1 cheers (arms up), -1 groans. */
export function crowdReact(amount) {
  for (const p of CROWD) p.cheer = amount * (0.6 + 0.4 * Math.sin(p.phase * 7));
}

function drawSpectator(g, p, x, y, t) {
  const lift = p.cheer > 0.2 ? -3 - Math.sin(t * 9 + p.phase) * 2 : Math.sin(t * 1.3 + p.phase) * 0.6;
  // Shoulders from above
  g.fillStyle = p.coat;
  g.beginPath(); g.ellipse(x, y + 4 + lift, 11, 7, 0, 0, Math.PI * 2); g.fill();
  if (p.cheer > 0.2) {
    g.strokeStyle = p.coat; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 9, y + 2 + lift); g.lineTo(x - 13, y - 9 + lift); g.moveTo(x + 9, y + 2 + lift); g.lineTo(x + 13, y - 9 + lift); g.stroke();
  }
  g.fillStyle = p.scarf;
  g.fillRect(x - 6, y + 1 + lift, 12, 3);
  // Hard hat or knit cap, seen from above
  g.fillStyle = p.hat;
  g.beginPath(); g.arc(x, y + lift, 6.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath(); g.arc(x - 2, y - 2 + lift, 2.5, 0, Math.PI * 2); g.fill();
}

/** The whole backdrop, ledges, crowd, the far wall with crane and fire barrels. */
export function drawQuarry(g, cam, t) {
  if (!rockCanvas) { rockCanvas = paintRock(); makeCrowd(); }
  g.drawImage(rockCanvas, 0, 0);
  const v = LAYOUT.view;
  const [, top] = toScreen(cam, 0, -SHEET.halfWidth);
  const [, bottom] = toScreen(cam, 0, SHEET.halfWidth);
  // Ledges: worn stone steps either side of the sheet
  g.fillStyle = '#4a423d';
  g.fillRect(0, v.y, W, Math.max(0, top - v.y - 6));
  g.fillRect(0, bottom + 6, W, Math.max(0, v.y + v.h - bottom - 6));
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(0, top - 10, W, 4);
  g.fillRect(0, bottom + 6, W, 4);
  // Granite blocks along each ledge's lip
  g.fillStyle = '#5b524b';
  for (let x = -20; x < W; x += 74) {
    if (top - v.y > 20) g.fillRect(x, top - 22, 70, 10);
    if (v.y + v.h - bottom > 20) g.fillRect(x + 30, bottom + 12, 70, 10);
  }
  for (const p of CROWD) {
    p.cheer *= 0.995;
    const y = p.ledge === 0 ? (v.y + top) / 2 - 6 + p.dy * 0.4 : (bottom + v.y + v.h) / 2 + 2 + p.dy * 0.4;
    p.sy = null;
    if (p.ledge === 0 ? y > top - 16 || y < v.y + 4 : y < bottom + 16 || y > v.y + v.h - 4) continue;
    p.sy = y;
    drawSpectator(g, p, p.x, y, t);
  }
  // Fire barrels on the ledges
  for (const b of braziers(cam)) {
    const flick = 0.8 + Math.sin(t * 13 + b.x) * 0.1 + Math.sin(t * 7.3 + b.x * 0.1) * 0.08;
    g.fillStyle = '#2e241e';
    g.beginPath(); g.arc(b.x, b.y, 12, 0, Math.PI * 2); g.fill();
    const fire = g.createRadialGradient(b.x, b.y, 1, b.x, b.y, 11);
    fire.addColorStop(0, '#fff2b0'); fire.addColorStop(0.5, `rgba(255,${130 + flick * 50},40,1)`); fire.addColorStop(1, 'rgba(200,60,20,0.9)');
    g.fillStyle = fire;
    g.beginPath(); g.arc(b.x, b.y, 9 * flick, 0, Math.PI * 2); g.fill();
  }
  // Beyond the far boards: the quarry face, the derrick and two fire barrels
  const [farX] = toScreen(cam, SHEET.boardsX + 0.05, 0);
  if (farX < W) {
    g.fillStyle = '#2a2523';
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
 * The derrick's lattice boom lies across the sheet as a long shadow, its hook hanging a lantern
 * over the house: the quarry's own mark on the ice.
 */
export function drawCraneShadow(g, cam) {
  const v = LAYOUT.view;
  const [hx, hy] = toScreen(cam, SHEET.teeX + 0.2, -SHEET.halfWidth - 1.5);
  const [ax, ay] = toScreen(cam, SHEET.teeX - 11, SHEET.halfWidth + 1.2);
  const nx = -(hy - ay); const ny = hx - ax; const nl = Math.hypot(nx, ny);
  const wpx = 0.55 * cam.scale;
  const ox = (nx / nl) * wpx; const oy = (ny / nl) * wpx;
  g.save();
  g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
  g.strokeStyle = 'rgba(20,30,50,0.16)';
  g.lineWidth = Math.max(2, 0.07 * cam.scale);
  g.beginPath();
  g.moveTo(ax - ox, ay - oy); g.lineTo(hx - ox, hy - oy);
  g.moveTo(ax + ox, ay + oy); g.lineTo(hx + ox, hy + oy);
  const n = 26;
  for (let i = 0; i < n; i++) {
    const t0 = i / n; const t1 = (i + 1) / n;
    const s = i % 2 ? 1 : -1;
    g.moveTo(ax + (hx - ax) * t0 + ox * s, ay + (hy - ay) * t0 + oy * s);
    g.lineTo(ax + (hx - ax) * t1 - ox * s, ay + (hy - ay) * t1 - oy * s);
  }
  g.stroke();
  g.restore();
}

/** Where the fire barrels stand on the two ledges, in screen pixels. */
function braziers(cam) {
  const v = LAYOUT.view;
  const [, top] = toScreen(cam, 0, -SHEET.halfWidth);
  const [, bottom] = toScreen(cam, 0, SHEET.halfWidth);
  const list = [];
  for (let x = 110; x < v.x + v.w; x += 300) {
    if (top - v.y > 26) list.push({ x, y: (v.y + top) / 2 - 4, side: -1, edge: top });
    if (v.y + v.h - bottom > 26) list.push({ x: x + 150, y: (bottom + v.y + v.h) / 2 + 2, side: 1, edge: bottom });
  }
  return list;
}

/**
 * Firelight and long shadows on the ice: each fire barrel throws an orange pool onto the sheet,
 * and the crowd on the top ledge casts long dusk shadows across it.
 */
export function drawLedgeLightAndShadow(g, cam) {
  for (const p of CROWD) {
    if (p.sy == null || p.ledge !== 0) continue;
    const [, top] = toScreen(cam, 0, -SHEET.halfWidth);
    g.fillStyle = 'rgba(20,20,45,0.10)';
    g.beginPath(); g.ellipse(p.x + 10, top + 16, 6, 18, -0.35, 0, Math.PI * 2); g.fill();
  }
  // Dusk over the quarry: warm where the lamps hang, cold toward the far ledge
  const v = LAYOUT.view;
  g.save();
  g.globalCompositeOperation = 'multiply';
  const dusk = g.createLinearGradient(0, v.y, 0, v.y + v.h);
  dusk.addColorStop(0, '#ffd6a8');
  dusk.addColorStop(0.45, '#f2e6dc');
  dusk.addColorStop(1, '#a9b9dc');
  g.fillStyle = dusk;
  g.fillRect(v.x, v.y, v.w, v.h);
  g.restore();
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const b of braziers(cam)) {
    const rad = 2.2 * cam.scale;
    const cy = b.edge - b.side * rad * 0.1;
    const pool = g.createRadialGradient(b.x, cy, 6, b.x, cy, rad);
    pool.addColorStop(0, 'rgba(255,140,50,0.55)');
    pool.addColorStop(0.45, 'rgba(255,120,40,0.22)');
    pool.addColorStop(1, 'rgba(255,100,30,0)');
    g.fillStyle = pool;
    g.fillRect(b.x - rad, cy - rad, rad * 2, rad * 2);
  }
  g.restore();
}

/** Warm lamp pools on the ice, drawn after the sheet: work lamps strung along both ledges. */
export function drawLampLight(g, cam) {
  drawLedgeLightAndShadow(g, cam);
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    for (let x = 12 + (side > 0 ? 3 : 0); x < SHEET.boardsX; x += 6) {
      const [sx, sy] = toScreen(cam, x, side * (SHEET.halfWidth + 0.3));
      const rad = 2.6 * cam.scale;
      const pool = g.createRadialGradient(sx, sy - side * rad * 0.35, 4, sx, sy - side * rad * 0.35, rad);
      pool.addColorStop(0, 'rgba(255,180,90,0.30)');
      pool.addColorStop(0.5, 'rgba(255,160,80,0.10)');
      pool.addColorStop(1, 'rgba(255,150,70,0)');
      g.fillStyle = pool;
      g.fillRect(sx - rad, sy - rad * 1.4, rad * 2, rad * 2.8);
    }
  }
  g.restore();
  // The lamps themselves on their wire
  g.strokeStyle = 'rgba(20,16,14,0.9)';
  g.lineWidth = 1.5;
  const [x0, y0] = toScreen(cam, 0, -SHEET.halfWidth - 0.32);
  const [x1] = toScreen(cam, SHEET.boardsX, 0);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke();
  for (let x = 12; x < SHEET.boardsX; x += 6) {
    const [sx, sy] = toScreen(cam, x, -SHEET.halfWidth - 0.32);
    g.fillStyle = '#ffd890';
    g.beginPath(); g.arc(sx, sy, 5, 0, Math.PI * 2); g.fill();
  }
  // A cold dusk falls off toward the edges of the view
  const v = LAYOUT.view;
  const vig = g.createRadialGradient(v.x + v.w * 0.6, v.y + v.h / 2, v.h * 0.4, v.x + v.w * 0.6, v.y + v.h / 2, v.w * 0.75);
  vig.addColorStop(0, 'rgba(20,30,60,0)');
  vig.addColorStop(1, 'rgba(20,30,60,0.30)');
  g.fillStyle = vig;
  g.fillRect(v.x, v.y, v.w, v.h);
}
