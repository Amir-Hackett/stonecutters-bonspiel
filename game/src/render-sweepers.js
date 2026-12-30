// The people on the ice, seen from above: two sweepers walking beside the running stone with their
// brooms scrubbing in front of it, and the skip standing in the house holding the broom as the target.

import { toScreen } from './camera-and-layout.js';
import { TEAM_COLOURS } from './render-sheet-and-stones.js';
import { SHEET } from './sheet-geometry.js';

/**
 * A person seen from above, in sheet metres: braced legs, shoulders turned to the broom, both hands
 * on the handle, head in a knit hat; the broom head scrubbing at (bx, by). `lean` (0..1) is effort.
 */
function drawPerson(g, cam, body, broom, travel, col, lean, stride) {
  const P = (x, y) => toScreen(cam, x, y);
  const s = cam.scale;
  const fx = broom.x - body.x; const fy = broom.y - body.y;
  const fl = Math.hypot(fx, fy) || 1;
  const face = Math.atan2(fy, fx);
  const ax = -fy / fl; const ay = fx / fl; // across the shoulders
  // Long dusk shadow, cast toward the bottom of the screen
  const [sx, sy] = P(body.x + 0.15, body.y + 0.35);
  g.fillStyle = 'rgba(25,40,90,0.24)';
  g.beginPath(); g.ellipse(sx, sy, 0.3 * s, 0.6 * s, 0.35, 0, Math.PI * 2); g.fill();
  const dir = Math.atan2(travel.y, travel.x);
  // Legs: bent, braced apart along the line of travel, dark trousers, shoes planted on the ice
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const k of [-1, 1]) {
    // Feet planted behind the body (away from the broom), spread along the line of travel
    const bx0 = -fx / fl; const by0 = -fy / fl;
    // A short stride under the body: one foot leads, one trails, knees bent forward over the toes
    const reach = 0.17 * k + stride * 0.09;
    const hip = { x: body.x + travel.x * 0.07 * k + bx0 * 0.1, y: body.y + travel.y * 0.07 * k + by0 * 0.1 };
    const foot = { x: body.x + travel.x * reach + bx0 * 0.3, y: body.y + travel.y * reach + by0 * 0.3 };
    const knee = { x: (hip.x + foot.x) / 2 - bx0 * 0.09, y: (hip.y + foot.y) / 2 - by0 * 0.09 };
    const [h1, h2] = P(hip.x, hip.y); const [k1, k2] = P(knee.x, knee.y); const [f1, f2] = P(foot.x, foot.y);
    g.strokeStyle = '#1c1f2a'; g.lineWidth = 0.17 * s;
    g.beginPath(); g.moveTo(h1, h2); g.lineTo(k1, k2); g.lineTo(f1, f2); g.stroke();
    g.strokeStyle = '#30364a'; g.lineWidth = 0.11 * s;
    g.beginPath(); g.moveTo(h1, h2); g.lineTo(k1, k2); g.lineTo(f1, f2); g.stroke();
    g.fillStyle = '#0d0d0d';
    g.beginPath(); g.ellipse(f1, f2, 0.13 * s, 0.075 * s, dir, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath(); g.ellipse(f1 + Math.cos(dir) * 0.05 * s, f2 + Math.sin(dir) * 0.05 * s, 0.04 * s, 0.025 * s, dir, 0, Math.PI * 2); g.fill();
  }
  // Broom: a stout handle from the hands to a head as wide as the stone, across its path
  // Weight over the broom: the shoulders lean toward it; both hands on the one shaft
  const lean2 = 0.1 + 0.08 * lean;
  const hand1 = { x: body.x + fx * 0.32, y: body.y + fy * 0.32 };
  const hand2 = { x: body.x + fx * 0.56, y: body.y + fy * 0.56 };
  const [h1x, h1y] = P(body.x + fx * 0.22, body.y + fy * 0.22);
  const [bx, by] = P(broom.x, broom.y);
  g.strokeStyle = '#3a2614'; g.lineWidth = 0.042 * s;
  g.beginPath(); g.moveTo(h1x, h1y); g.lineTo(bx, by); g.stroke();
  g.strokeStyle = '#d2a066'; g.lineWidth = 0.022 * s;
  g.beginPath(); g.moveTo(h1x, h1y); g.lineTo(bx, by); g.stroke();
  g.save();
  g.translate(bx, by); g.rotate(dir);
  // The head: a dark pad across the path with a thin team-colour band, not a post
  g.fillStyle = '#1a1a1a';
  g.beginPath(); g.roundRect(-0.07 * s, -0.16 * s, 0.14 * s, 0.32 * s, 0.05 * s); g.fill();
  g.fillStyle = col.main;
  g.beginPath(); g.roundRect(-0.02 * s, -0.13 * s, 0.04 * s, 0.26 * s, 0.02 * s); g.fill();
  g.restore();
  // Shoulders from above: broad across, shallow front to back, hunched toward the broom
  const [cx, cy] = P(body.x + fx * lean2, body.y + fy * lean2);
  g.save(); g.translate(cx, cy); g.rotate(face);
  g.fillStyle = col.dark;
  g.beginPath(); g.ellipse(-0.02 * s, 0, 0.22 * s, 0.37 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = col.main;
  g.beginPath(); g.ellipse(-0.03 * s, 0, 0.19 * s, 0.34 * s, 0, 0, Math.PI * 2); g.fill();
  // The team's white yoke across the back of the shoulders
  g.strokeStyle = '#f6f1e4'; g.lineWidth = 0.05 * s;
  g.beginPath(); g.ellipse(-0.03 * s, 0, 0.13 * s, 0.3 * s, 0, Math.PI * 0.62, Math.PI * 1.38); g.stroke();
  g.restore();
  // Arms over the shoulders: sleeves reaching forward to both gloves on the one shaft
  const shoulders = [-1, 1].map((k) => ({ x: body.x + ax * 0.27 * k + fx * lean2, y: body.y + ay * 0.27 * k + fy * lean2 }));
  for (const [w, c] of [[0.15, col.dark], [0.105, col.main]]) {
    g.strokeStyle = c; g.lineWidth = w * s; g.lineCap = 'round';
    for (const [sh, hand] of [[shoulders[0], hand1], [shoulders[1], hand2]]) {
      const [a1, a2] = P(sh.x, sh.y); const [b1, b2] = P(hand.x, hand.y);
      g.beginPath(); g.moveTo(a1, a2); g.lineTo(b1, b2); g.stroke();
    }
  }
  for (const hand of [hand1, hand2]) {
    const [hx, hy] = P(hand.x, hand.y);
    g.fillStyle = '#f6f1e4'; g.beginPath(); g.arc(hx, hy, 0.085 * s, 0, Math.PI * 2); g.fill(); // cuff
    g.fillStyle = '#111'; g.beginPath(); g.arc(hx, hy, 0.065 * s, 0, Math.PI * 2); g.fill();
  }
  // Head bent over the broom: a dark knit hat with a white pompom, the face's edge showing in front
  g.save(); g.translate(cx, cy); g.rotate(face);
  const hx = 0.13 * s + lean * 0.05 * s;
  g.fillStyle = '#e2b892';
  g.beginPath(); g.arc(hx + 0.05 * s, 0, 0.12 * s, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1d2433';
  g.beginPath(); g.arc(hx, 0, 0.13 * s, 0, Math.PI * 2); g.fill();
  g.strokeStyle = col.main; g.lineWidth = 0.035 * s; // a team-colour band round the hat
  g.beginPath(); g.arc(hx, 0, 0.11 * s, Math.PI * 0.6, Math.PI * 1.4); g.stroke();
  g.fillStyle = '#f6f1e4';
  g.beginPath(); g.arc(hx - 0.01 * s, 0, 0.055 * s, 0, Math.PI * 2); g.fill();
  g.restore();
}

/**
 * Two sweepers in front of a running stone; `sweeping` makes them scrub, `t` drives the stroke.
 */
/** The winning crew on the ice round the house, jumping, brooms held high (from above: the brooms
 *  and the people are lifted off their shadows). */
export function drawCelebration(g, cam, team, t) {
  const col = TEAM_COLOURS[team];
  const s = cam.scale * 0.78;
  const crew = [
    // Below the house, clear of the measure labels that stand beside it
    { x: SHEET.teeX - 3.2, y: 1.55, a: 0.45, lift: 0.3 },
    { x: SHEET.teeX - 1.55, y: 2.0, a: 1.2, lift: 0.22 },
    { x: SHEET.teeX + 1.05, y: 2.0, a: 1.9, lift: 0.26 },
  ];
  for (const p of crew) {
    const [x, y] = toScreen(cam, p.x, p.y);
    const lift = p.lift * s;
    // Shadow on the ice, left behind by the jump
    g.fillStyle = 'rgba(10,15,40,0.35)';
    g.beginPath(); g.ellipse(x + lift * 0.6, y + lift, 0.3 * s, 0.24 * s, p.a, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(x, y); g.rotate(p.a);
    // Both arms up and out, the broom shaken over the head
    g.strokeStyle = col.dark; g.lineCap = 'round'; g.lineWidth = 0.13 * s;
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, k * 0.2 * s); g.lineTo(0.38 * s, k * 0.42 * s); g.stroke(); }
    g.strokeStyle = col.main; g.lineWidth = 0.09 * s;
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, k * 0.2 * s); g.lineTo(0.36 * s, k * 0.4 * s); g.stroke(); }
    g.fillStyle = '#111';
    for (const k of [-1, 1]) { g.beginPath(); g.arc(0.4 * s, k * 0.43 * s, 0.06 * s, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#3a2a1c'; g.lineWidth = 0.06 * s;
    g.beginPath(); g.moveTo(0.4 * s, -0.75 * s); g.lineTo(0.4 * s, 0.75 * s); g.stroke();
    g.fillStyle = col.dark; g.fillRect(0.3 * s, 0.72 * s, 0.2 * s, 0.34 * s);
    g.fillStyle = col.main; g.fillRect(0.33 * s, 0.75 * s, 0.14 * s, 0.28 * s);
    // Shoulders, yoke and hat
    g.fillStyle = col.dark; g.beginPath(); g.ellipse(-0.02 * s, 0, 0.2 * s, 0.33 * s, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = col.main; g.beginPath(); g.ellipse(-0.03 * s, 0, 0.17 * s, 0.3 * s, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e2b892'; g.beginPath(); g.arc(0.08 * s, 0, 0.12 * s, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1d2433'; g.beginPath(); g.arc(0.02 * s, 0, 0.12 * s, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f6f1e4'; g.beginPath(); g.arc(0.01 * s, 0, 0.05 * s, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}

export function drawSweepers(g, cam, stone, sweeping, t) {
  const col = TEAM_COLOURS[stone.team];
  const v = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / v;
  const uy = stone.vy / v;
  const stroke = sweeping ? Math.sin(t * 22) : 0;
  for (const side of [-1, 1]) {
    const phase = side > 0 ? stroke : -stroke;
    // Each sweeper scrubs across the path just in front of the stone; idle brooms ride ahead.
    const ahead = sweeping ? 0.3 + (side > 0 ? 0.12 : 0) : 0.36;
    const across = sweeping ? phase * 0.1 + side * 0.04 : side * 0.26;
    const broom = { x: stone.x + ux * ahead - uy * across, y: stone.y + uy * ahead + ux * across };
    const walk = Math.sin(t * 6 + side * 1.7);
    drawPerson(g, cam, sweeperBody(stone, side), broom, { x: ux, y: uy }, col, sweeping ? 1 : 0.2, walk);
  }
}

/** Where a sweeper walks: ahead of the stone and to one side, clear of its line. */
function sweeperBody(stone, side) {
  const v = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / v; const uy = stone.vy / v;
  // Level with the stone, just ahead of it, beside the path (not out on the line it is running to)
  const along = 0.12 + (side > 0 ? 0.14 : 0);
  return { x: stone.x + ux * along - uy * side * 0.78, y: stone.y + uy * along + ux * side * 0.78 };
}

/** Where the two sweepers stand beside a running stone, as circles labels must keep clear of. */
export function sweeperSpots(stone) {
  return [-1, 1].map((side) => ({ ...sweeperBody(stone, side), rad: 0.62, inPlay: true }));
}

/** The skip in the house, broom held out on the ice where the thrower should aim. */
export function drawSkip(g, cam, team, aim, t, stones = []) {
  const col = TEAM_COLOURS[team];
  const body = { x: aim.x + 0.75, y: aim.y + 0.12 + Math.sin(t * 2) * 0.01 };
  // Standing over stones, the skip fades to a ghost so every stone shows; the broom head at the
  // aim is drawn solid on top either way.
  const over = skipOverStones(aim, stones);
  g.save();
  if (over) g.globalAlpha = 0.28;
  drawPerson(g, cam, body, aim, { x: 0, y: 1 }, col, 0.1, 0);
  g.restore();
  const [ax, ay] = toScreen(cam, aim.x, aim.y);
  const s = cam.scale / 106;
  g.fillStyle = '#1b1512'; g.strokeStyle = col.main; g.lineWidth = 2.5;
  g.beginPath(); g.roundRect(ax - 6 * s, ay - 15 * s, 12 * s, 30 * s, 3 * s); g.fill(); g.stroke();
}

/** Does the skip's figure (from the broom head back to the body) stand over a stone in play? */
export function skipOverStones(aim, stones) {
  return stones.some((st) => st.inPlay && st.x > aim.x - 0.35 && st.x < aim.x + 1.25 && Math.abs(st.y - aim.y) < 0.75);
}
