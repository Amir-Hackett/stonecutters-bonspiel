// Where everything sits on the 1280 x 720 canvas, and the camera that maps sheet metres to pixels.

export const W = 1280;
export const H = 720;

const SIDE_X = 1012;

/** Play view: the sheet and its ledges on the left, a narrow column of slates on the right. */
const PLAY_LAYOUT = {
  board: { x: 0, y: 0, w: W, h: 80 },             // the club scoreboard bolted to the rock
  view: { x: 0, y: 80, w: SIDE_X, h: H - 80 },    // the live sheet, camera-driven
  side: { x: SIDE_X, y: 80, w: W - SIDE_X, h: H - 80 },
  slateL: { x: SIDE_X + 10, y: 92, w: W - SIDE_X - 20, h: 160 },   // this shot: call, weight, sweep
  slateR: { x: SIDE_X + 10, y: 266, w: W - SIDE_X - 20, h: 196 },  // the rival and the house count
  strip: { x: SIDE_X + 10, y: 492, w: W - SIDE_X - 20, h: 40 },    // the whole sheet, hack to boards
  hint: { x: SIDE_X + 6, y: 540, w: W - SIDE_X - 12, h: 112 },     // what to press now
  idea: { x: SIDE_X + 6, y: 656, w: W - SIDE_X - 12, h: 58 },      // the game's one idea
  ledge: 132,       // the quarry ledge and its crowd take the top of the view; the ice fills the rest
  houseCam: false,
};

/**
 * The start menu, inside the ice view (never under the right-hand column): a panel, three rival
 * cards in a row, and the match-length and problems cards under them. Clicks are read from here too.
 */
export const MENU = {
  panel: { x: 28, y: 96, w: SIDE_X - 56, h: 600 },
  rivals: [0, 1, 2].map((i) => ({ x: 46 + i * 312, y: 214, w: 296, h: 196 })),
  ends: { x: 46, y: 424, w: 452, h: 104 },
  problems: { x: 514, y: 424, w: 452, h: 104 },
  start: { x: 46, y: 548, w: SIDE_X - 92, h: 126 },
};

/** Which menu card a canvas point falls in: { rival: i } | { ends } | { problems } | null. */
export function menuCardAt(px, py) {
  const inside = (r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  const i = MENU.rivals.findIndex(inside);
  if (i >= 0) return { rival: i };
  if (inside(MENU.ends)) return { ends: true };
  if (inside(MENU.problems)) return { problems: true };
  return null;
}

/** House cam (H, and the replays): the whole frame under the scoreboard is the ice. */
const HOUSE_CAM_LAYOUT = { ...PLAY_LAYOUT, view: { x: 0, y: 80, w: W, h: H - 80 }, ledge: 118, houseCam: true };

export const LAYOUT = { ...PLAY_LAYOUT };

/** Switch between the play view and the full-frame house cam. */
export function setHouseCam(on) {
  Object.assign(LAYOUT, on ? HOUSE_CAM_LAYOUT : PLAY_LAYOUT);
}

/** A camera looking at sheet point (cx, 0) with `scale` px per metre, centred in the view. */
export function makeCamera(cx, scale) {
  return { cx, cy: 0, scale };
}

/** The screen y the camera centres on: the middle of the ice below the ledge. */
function iceMidY() {
  const v = LAYOUT.view;
  return v.y + LAYOUT.ledge + (v.h - LAYOUT.ledge) / 2;
}

export function toScreen(cam, x, y) {
  const v = LAYOUT.view;
  return [v.x + v.w / 2 + (x - cam.cx) * cam.scale, iceMidY() + (y - cam.cy) * cam.scale];
}

export function toSheet(cam, px, py) {
  const v = LAYOUT.view;
  return [cam.cx + (px - v.x - v.w / 2) / cam.scale, cam.cy + (py - iceMidY()) / cam.scale];
}

/** Ease the camera toward a target (cx, scale). */
export function easeCamera(cam, target, k) {
  cam.cx += (target.cx - cam.cx) * k;
  cam.cy += ((target.cy ?? 0) - cam.cy) * k;
  cam.scale += (target.scale - cam.scale) * k;
}
