// The people on the ice, seen from above: two sweepers walking beside the running stone with their
// brooms scrubbing in front of it, and the skip standing in the house holding the broom as the target.

import { toScreen } from './camera-and-layout.js';
import { TEAM_COLOURS } from './render-sheet-and-stones.js';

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
  g.fillStyle = 'rgba(15,20,40,0.2)';
  g.beginPath(); g.ellipse(sx, sy, 0.2 * s, 0.42 * s, 0.25, 0, Math.PI * 2); g.fill();
  // Legs braced apart along the line of travel, feet in grippers
  g.lineCap = 'round';
  for (const k of [-1, 1]) {
    const foot = { x: body.x + travel.x * (0.32 * k + stride * 0.08 * k) - ax * 0.08, y: body.y + travel.y * (0.32 * k + stride * 0.08 * k) - ay * 0.08 };
    const [hx, hy] = P(body.x + travel.x * 0.06 * k, body.y + travel.y * 0.06 * k);
    const [fx2, fy2] = P(foot.x, foot.y);
    g.strokeStyle = '#2b2b33'; g.lineWidth = 0.1 * s;
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(fx2, fy2); g.stroke();
    g.fillStyle = '#111';
    g.beginPath(); g.ellipse(fx2, fy2, 0.07 * s, 0.05 * s, Math.atan2(travel.y, travel.x), 0, Math.PI * 2); g.fill();
  }
  // Broom: handle from the near hand to the head, head across the stone's path
  const lean2 = 0.06 * lean;
  const hand1 = { x: body.x + fx * 0.42 + ax * 0.05, y: body.y + fy * 0.42 + ay * 0.05 };
  const hand2 = { x: body.x + fx * 0.68 - ax * 0.02, y: body.y + fy * 0.68 - ay * 0.02 };
  const [h1x, h1y] = P(hand1.x, hand1.y);
  const [bx, by] = P(broom.x, broom.y);
  g.strokeStyle = '#6b4a2a'; g.lineWidth = 0.035 * s;
  g.beginPath(); g.moveTo(h1x, h1y); g.lineTo(bx, by); g.stroke();
  g.save();
  g.translate(bx, by); g.rotate(Math.atan2(travel.y, travel.x));
  g.fillStyle = '#1e1e1e';
  g.fillRect(-0.06 * s, -0.21 * s, 0.12 * s, 0.42 * s);
  g.fillStyle = col.light;
  g.fillRect(-0.04 * s, -0.19 * s, 0.08 * s, 0.38 * s);
  g.restore();
  // Arms: each shoulder to a hand on the handle
  const shoulders = [-1, 1].map((k) => ({ x: body.x + ax * 0.2 * k + fx * lean2, y: body.y + ay * 0.2 * k + fy * lean2 }));
  g.strokeStyle = col.dark; g.lineWidth = 0.1 * s;
  for (const [sh, hand] of [[shoulders[0], hand1], [shoulders[1], hand2]]) {
    const [a1, a2] = P(sh.x, sh.y); const [b1, b2] = P(hand.x, hand.y);
    g.beginPath(); g.moveTo(a1, a2); g.lineTo(b1, b2); g.stroke();
  }
  g.strokeStyle = col.main; g.lineWidth = 0.075 * s;
  for (const [sh, hand] of [[shoulders[0], hand1], [shoulders[1], hand2]]) {
    const [a1, a2] = P(sh.x, sh.y); const [b1, b2] = P(hand.x, hand.y);
    g.beginPath(); g.moveTo(a1, a2); g.lineTo(b1, b2); g.stroke();
  }
  for (const hand of [hand1, hand2]) {
    const [hx, hy] = P(hand.x, hand.y);
    g.fillStyle = '#2a1d14'; g.beginPath(); g.arc(hx, hy, 0.045 * s, 0, Math.PI * 2); g.fill();
  }
  // Shoulders and back: a jacket in the team's colour, turned to the broom
  const [cx, cy] = P(body.x + fx * lean2, body.y + fy * lean2);
  g.save(); g.translate(cx, cy); g.rotate(face);
  g.fillStyle = col.dark;
  g.beginPath(); g.ellipse(0, 0, 0.16 * s, 0.27 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = col.main;
  g.beginPath(); g.ellipse(-0.01 * s, 0, 0.13 * s, 0.24 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)';
  g.fillRect(-0.12 * s, -0.02 * s, 0.22 * s, 0.04 * s); // reflective stripe across the back
  // Head in a knit hat, pushed forward with the effort
  g.fillStyle = '#e8c4a0';
  g.beginPath(); g.arc(0.1 * s + lean * 0.03 * s, 0, 0.1 * s, 0, Math.PI * 2); g.fill();
  g.fillStyle = col.dark;
  g.beginPath(); g.arc(0.08 * s + lean * 0.03 * s, 0, 0.095 * s, Math.PI * 0.5, Math.PI * 1.5); g.fill();
  g.beginPath(); g.arc(0.06 * s + lean * 0.03 * s, 0, 0.09 * s, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2efe6';
  g.beginPath(); g.arc(0.04 * s + lean * 0.03 * s, 0, 0.035 * s, 0, Math.PI * 2); g.fill();
  g.restore();
}

/**
 * Two sweepers in front of a running stone; `sweeping` makes them scrub, `t` drives the stroke.
 */
export function drawSweepers(g, cam, stone, sweeping, t) {
  const col = TEAM_COLOURS[stone.team];
  const v = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / v;
  const uy = stone.vy / v;
  const stroke = sweeping ? Math.sin(t * 22) : 0;
  for (const side of [-1, 1]) {
    const phase = side > 0 ? stroke : -stroke;
    // Each sweeper scrubs across the path just in front of the stone; idle brooms ride ahead.
    const ahead = sweeping ? 0.34 + (side > 0 ? 0.2 : 0) : 0.7;
    const across = sweeping ? phase * 0.14 + side * 0.03 : side * 0.32;
    const broom = { x: stone.x + ux * ahead - uy * across, y: stone.y + uy * ahead + ux * across };
    const walk = Math.sin(t * 6 + side * 1.7);
    const body = { x: stone.x + ux * (0.55 + (side > 0 ? 0.25 : 0)) - uy * side * 0.82, y: stone.y + uy * (0.55 + (side > 0 ? 0.25 : 0)) + ux * side * 0.82 };
    drawPerson(g, cam, body, broom, { x: ux, y: uy }, col, sweeping ? 1 : 0.2, walk);
  }
}

/** The skip in the house, broom held out on the ice where the thrower should aim. */
export function drawSkip(g, cam, team, aim, t) {
  const col = TEAM_COLOURS[team];
  const body = { x: aim.x + 0.75, y: aim.y + 0.12 + Math.sin(t * 2) * 0.01 };
  drawPerson(g, cam, body, aim, { x: 0, y: 1 }, col, 0.1, 0);
}
