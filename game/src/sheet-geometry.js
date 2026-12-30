// The sheet in metres, laid along x from the delivering hack (x = 0) to the far boards.
// y is across the sheet: 0 on the centre line, positive toward the bottom of the screen.

export const SHEET = {
  halfWidth: 2.375,        // 4.75 m wide
  nearTeeX: 1.83,
  nearHogX: 8.23,
  releaseX: 7.6,           // where the thrower lets go, just short of the near hog line
  farHogX: 30.18,
  teeX: 36.58,             // the far tee: centre of the house we play into
  backX: 38.41,
  boardsX: 40.25,
};

export const HOUSE = {
  r12: 1.829,              // twelve-foot ring
  r8: 1.219,
  r4: 0.610,
  button: 0.152,
};

export const STONE_RADIUS = 0.16; // a touch over the real 0.145 m, so stones read from above
export const STONES_PER_TEAM = 8;
export const STONES_PER_END = 16;

/** Distance from a stone's centre to the button (the tee). */
export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y);
}

/** A stone is in the house when any part of it touches the twelve-foot ring. */
export function isInHouse(stone) {
  return distanceToButton(stone) - STONE_RADIUS < HOUSE.r12;
}

/** The free guard zone: past the far hog line, short of the tee line, and not in the house. */
export function isInFreeGuardZone(stone) {
  return stone.x - STONE_RADIUS > SHEET.farHogX && stone.x < SHEET.teeX && !isInHouse(stone);
}
