// The people on the ice, seen from above: two sweepers walking beside the running stone with their
// brooms scrubbing in front of it, and the skip standing in the house holding the broom as the target.

import { toScreen } from './camera-and-layout.js';
import { TEAM_COLOURS } from './render-sheet-and-stones.js';

function figure(g, x, y, facing, scale, coat, hat, armsTo) {
  const u = scale / 52;
  g.save();
  g.translate(x, y);
  g.fillStyle = 'rgba(10,20,30,0.3)';
  g.beginPath(); g.ellipse(4 * u, 5 * u, 17 * u, 12 * u, facing, 0, Math.PI * 2); g.fill();
  if (armsTo) {
    // Broom handle from the hands to the head, arms reaching along it
    const bx = armsTo[0] - x; const by = armsTo[1] - y;
    g.strokeStyle = '#3a2a1c'; g.lineCap = 'round'; g.lineWidth = 2.5 * u;
    g.beginPath(); g.moveTo(bx * 0.25, by * 0.25); g.lineTo(bx, by); g.stroke();
    g.strokeStyle = coat; g.lineWidth = 4 * u;
    g.beginPath();
    g.moveTo(Math.cos(facing + 1.4) * 8 * u, Math.sin(facing + 1.4) * 8 * u); g.lineTo(bx * 0.45, by * 0.45);
    g.moveTo(Math.cos(facing - 1.4) * 8 * u, Math.sin(facing - 1.4) * 8 * u); g.lineTo(bx * 0.3, by * 0.3);
    g.stroke();
  }
  g.rotate(facing);
  g.fillStyle = coat;
  g.beginPath(); g.ellipse(0, 0, 10 * u, 16 * u, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.15)';
  g.beginPath(); g.ellipse(-2 * u, -4 * u, 5 * u, 9 * u, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = hat;
  g.beginPath(); g.arc(2 * u, 0, 7.5 * u, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2efe6';
  g.beginPath(); g.arc(2 * u, 0, 2.6 * u, 0, Math.PI * 2); g.fill(); // pom-pom
  g.restore();
}

function broomHead(g, x, y, angle, scale) {
  const u = scale / 60;
  g.save();
  g.translate(x, y); g.rotate(angle);
  g.fillStyle = '#2a2a2a';
  g.fillRect(-4 * u, -14 * u, 8 * u, 28 * u);
  g.fillStyle = '#d9d2c0';
  g.fillRect(-2.5 * u, -12 * u, 5 * u, 24 * u);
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
  const dir = Math.atan2(uy, ux);
  const stroke = sweeping ? Math.sin(t * 22) : 0;
  for (const side of [-1, 1]) {
    const phase = side > 0 ? stroke : -stroke;
    // Each sweeper works one half of the path in front of the stone; idle brooms are held up.
    const ahead = sweeping ? 0.38 + side * 0.12 : 0.55;
    const across = sweeping ? phase * 0.13 + side * 0.04 : side * 0.3;
    const bx = stone.x + ux * ahead - uy * across;
    const by = stone.y + uy * ahead + ux * across;
    const [hx, hy] = toScreen(cam, bx, by);
    const walk = Math.sin(t * 6 + side) * 0.04;
    const [px, py] = toScreen(cam, stone.x + ux * (0.3 + walk) - uy * side * 0.78, stone.y + uy * (0.3 + walk) + ux * side * 0.78);
    broomHead(g, hx, hy, dir, cam.scale);
    figure(g, px, py, dir - side * 0.9, cam.scale, col.main, col.dark, [hx, hy]);
  }
}

/** The skip in the house, broom held out on the ice where the thrower should aim. */
export function drawSkip(g, cam, team, aim, t) {
  const col = TEAM_COLOURS[team];
  const [bx, by] = toScreen(cam, aim.x, aim.y);
  const [px, py] = toScreen(cam, aim.x + 0.55, aim.y + 0.25);
  broomHead(g, bx, by, Math.PI / 2 + Math.sin(t * 2) * 0.05, cam.scale);
  figure(g, px, py, Math.PI, cam.scale, col.main, '#f2efe6', [bx, by]);
}
