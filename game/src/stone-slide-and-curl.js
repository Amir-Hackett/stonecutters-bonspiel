// How a single stone slides and curls on pebbled ice, one fixed time step at a time.
//
// The stone slows by a near-constant friction (about 0.08 m/s²), so it travels v²/2a.
// Its rotation pushes it sideways toward the side its leading edge turns to: clockwise on screen
// curls toward +y. The sideways push grows as the stone slows (it is divided by the speed), so a
// stone runs nearly straight while it is fast and "falls" in its last metres, as real stones do.
// The push only turns the velocity; it never adds speed.

export const ICE = {
  decel: 0.0805,       // m/s² on fresh pebble
  curlK: 0.0105,       // strength of the sideways push
  curlV0: 0.32,        // m/s: keeps the push finite as the stone stops
  stopSpeed: 0.008,    // m/s: below this the stone is at rest
  spinPerMetre: 0.22,  // rad of rotation per metre slid (about 3 turns on a draw)
};

/** The speed of a stone in m/s. */
export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

/** Rotation in turns per minute, from the spin direction and the current speed. */
export function stoneRpm(stone) {
  const v = stoneSpeed(stone);
  return (Math.abs(stone.spin) * ICE.spinPerMetre * v * 60) / (2 * Math.PI);
}

/**
 * Sideways acceleration of a sliding stone (m/s²), signed toward +y for a clockwise stone moving +x.
 * `curlFactor` is less than 1 where the ice is swept or polished.
 */
export function curlAcceleration(speed, spin, curlFactor) {
  return (spin * ICE.curlK * curlFactor) / (speed + ICE.curlV0);
}

/**
 * Advance one sliding stone by dt seconds. `ice` gives {friction, curl} factors for the ice under it
 * (1 and 1 on fresh pebble). Returns true while the stone still moves.
 */
export function slideAndCurl(stone, dt, ice) {
  const v = stoneSpeed(stone);
  if (v < ICE.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    return false;
  }
  const ux = stone.vx / v;
  const uy = stone.vy / v;
  const newSpeed = v - ICE.decel * ice.friction * dt;
  if (newSpeed <= ICE.stopSpeed) {
    stone.x += ux * v * dt * 0.5;
    stone.y += uy * v * dt * 0.5;
    stone.vx = 0;
    stone.vy = 0;
    return false;
  }
  // Turn the direction of travel by the curl; the speed only ever drops.
  const turn = (curlAcceleration(v, stone.spin, ice.curl) * dt) / v;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const dx = ux * c - uy * s;
  const dy = ux * s + uy * c;
  stone.vx = dx * newSpeed;
  stone.vy = dy * newSpeed;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * ICE.spinPerMetre * newSpeed * dt;
  return true;
}
