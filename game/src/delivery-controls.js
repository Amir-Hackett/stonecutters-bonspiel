// Keyboard and mouse for a delivery.
//   Mouse over the ice ...... place the skip's broom: the line you throw at
//   Wheel or W / S .......... the weight you call (release speed)
//   Q / E or right click .... the turn: counter-clockwise / clockwise
//   C ....................... take the skip's call again
//   Hold left button ........ slide out of the hack; let go when the marker crosses the called weight
//   Hold Space .............. sweep your stone (the broom reserve runs down)
//   Hold F .................. fast-forward the stone   ·   M mute   ·   H house cam (full-frame replay view)
//   1-5 on the menu ......... rival, match length, last-stone problems   ·   N next problem   ·   Esc menu
// Every press is passed to the game as a small action, so a play-through can be driven by real events.

import { toSheet, LAYOUT } from './camera-and-layout.js';

export function attachDeliveryControls(canvas, game) {
  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    return [((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height];
  };
  canvas.addEventListener('mousemove', (e) => {
    const [px, py] = toCanvas(e);
    const v = LAYOUT.view;
    if (py < v.y || py > v.y + v.h) return;
    const [x, y] = toSheet(game.cam, px, py);
    game.action({ type: 'aim', x, y });
  });
  canvas.addEventListener('mousedown', (e) => {
    game.action({ type: 'firstInput' });
    if (e.button === 2) { game.action({ type: 'toggleTurn' }); return; }
    if (e.button === 0) { const [px, py] = toCanvas(e); game.action({ type: 'slideStart', px, py }); }
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) game.action({ type: 'release' }); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    game.action({ type: 'weight', delta: e.deltaY < 0 ? 0.01 : -0.01 });
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    game.action({ type: 'firstInput' });
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); game.action({ type: 'sweep', on: true }); }
    else if (k === 'w' || k === 'arrowup') game.action({ type: 'weight', delta: e.shiftKey ? 0.05 : 0.01 });
    else if (k === 's' || k === 'arrowdown') game.action({ type: 'weight', delta: e.shiftKey ? -0.05 : -0.01 });
    else if (k === 'q') game.action({ type: 'turn', spin: -1 });
    else if (k === 'e') game.action({ type: 'turn', spin: 1 });
    else if (k === 'c') game.action({ type: 'skipCall' });
    else if (k === 'f') game.action({ type: 'fast', on: true });
    else if (k === 'm') game.action({ type: 'mute' });
    else if (k === 'h') game.action({ type: 'houseCam' });
    else if (k === 'tab') { e.preventDefault(); game.action({ type: 'details' }); }
    else if (k === 'v') game.action({ type: 'compare' });
    else if (k === 'enter') game.action({ type: 'continue' });
    else if (k >= '1' && k <= '5') game.action({ type: 'menuPick', value: Number(k) });
    else if (k === 'n') game.action({ type: 'nextProblem' });
    else if (k === 'escape') game.action({ type: 'menu' });
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ') game.action({ type: 'sweep', on: false });
    if (k === 'f') game.action({ type: 'fast', on: false });
  });
}
