// Stone-on-stone contact: the take-out, the raise, the roll.
//
// Two granite stones of equal mass meet along the line between their centres. The impulse along
// that line keeps momentum exactly and loses a little energy (restitution 0.92); a small
// glancing friction passes some sideways motion across. The struck stone picks up a little spin
// the opposite way. Overlap is pushed apart evenly so no stone ever passes through another.

import { STONE_RADIUS } from './sheet-geometry.js';

export const CONTACT = {
  restitution: 0.92,
  glance: 0.06,
};

/**
 * Resolve contact between stones a and b if they touch and close on each other.
 * Returns the closing speed (m/s) of the hit, or 0 when nothing happened.
 */
export function resolveTakeoutContact(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = STONE_RADIUS * 2;
  if (dist >= minDist || dist === 0) return 0;
  const nx = dx / dist;
  const ny = dy / dist;
  // Push apart evenly.
  const push = (minDist - dist) / 2;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return 0;
  const j = ((1 + CONTACT.restitution) / 2) * closing;
  a.vx -= j * nx; a.vy -= j * ny;
  b.vx += j * nx; b.vy += j * ny;
  // Glancing friction along the tangent, equal and opposite.
  const tx = -ny;
  const ty = nx;
  const slip = (a.vx - b.vx) * tx + (a.vy - b.vy) * ty;
  const k = Math.max(-CONTACT.glance * j, Math.min(CONTACT.glance * j, slip / 2));
  a.vx -= k * tx; a.vy -= k * ty;
  b.vx += k * tx; b.vy += k * ty;
  // The struck stone turns against the striker's tangent slip; a moving stone keeps its spin.
  if (Math.hypot(b.vx, b.vy) > 0.05) b.spin = slip > 0 ? -0.5 : 0.5;
  if (Math.hypot(a.vx, a.vy) > 0.05) a.spin *= 0.7;
  a.touched = true;
  b.touched = true;
  return closing;
}
