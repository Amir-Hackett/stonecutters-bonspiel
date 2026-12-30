// Where everything sits on the 1280 x 720 canvas, and the camera that maps sheet metres to pixels.

export const W = 1280;
export const H = 720;

export const LAYOUT = {
  board: { x: 0, y: 0, w: W, h: 112 },          // the club scoreboard bolted to the rock
  view: { x: 0, y: 112, w: W, h: 448 },         // the live sheet, camera-driven
  strip: { x: 304, y: 584, w: 672, h: 44 },     // the whole sheet, hack to boards, with every path
  slateL: { x: 10, y: 566, w: 284, h: 148 },    // the skip's slate: the call, the weight, the sweep
  slateR: { x: 986, y: 566, w: 284, h: 148 },   // the rival and the house count
  hint: { x: 304, y: 636, w: 672, h: 66 },      // what to press now
};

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
