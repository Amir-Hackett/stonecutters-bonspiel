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
  hint: { x: SIDE_X + 6, y: 548, w: W - SIDE_X - 12, h: 166 },     // what to press now
  houseCam: false,
};

/** House cam (H, and the replays): the whole frame under the scoreboard is the ice. */
const HOUSE_CAM_LAYOUT = { ...PLAY_LAYOUT, view: { x: 0, y: 80, w: W, h: H - 80 }, houseCam: true };

export const LAYOUT = { ...PLAY_LAYOUT };

/** Switch between the play view and the full-frame house cam. */
export function setHouseCam(on) {
  Object.assign(LAYOUT, on ? HOUSE_CAM_LAYOUT : PLAY_LAYOUT);
}

/** A camera looking at sheet point (cx, 0) with `scale` px per metre, centred in the view. */
export function makeCamera(cx, scale) {
  return { cx, cy: 0, scale };
}

export function toScreen(cam, x, y) {
  const v = LAYOUT.view;
  return [v.x + v.w / 2 + (x - cam.cx) * cam.scale, v.y + v.h / 2 + (y - cam.cy) * cam.scale];
}

export function toSheet(cam, px, py) {
  const v = LAYOUT.view;
  return [cam.cx + (px - v.x - v.w / 2) / cam.scale, cam.cy + (py - v.y - v.h / 2) / cam.scale];
}

/** Ease the camera toward a target (cx, scale). */
export function easeCamera(cam, target, k) {
  cam.cx += (target.cx - cam.cx) * k;
  cam.cy += ((target.cy ?? 0) - cam.cy) * k;
  cam.scale += (target.scale - cam.scale) * k;
}
