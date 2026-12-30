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
