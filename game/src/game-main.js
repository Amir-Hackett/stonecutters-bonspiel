// Boot: the canvas, the controls, the frame loop, and sound on game events. A ?shot= switch
// builds a seeded scene instead and draws it once, still.

import { W, H } from './camera-and-layout.js';
import { createGame, gameAction, updateGame } from './play-the-end.js';
import { drawFrame } from './draw-frame.js';
import { attachDeliveryControls } from './delivery-controls.js';
import { sceneFromUrl } from './screenshot-scenes.js';
import { startSound, toggleMute, updateStoneSound, playContactClack, playCrowd, playTick } from './sound-effects.js';
import { crowdReact } from './render-quarry-ledge-and-crowd.js';
import { stoneSpeed } from './stone-slide-and-curl.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

let game = sceneFromUrl(params);
if (game) {
  drawFrame(ctx, game, 0);
  document.body.dataset.ready = '1';
} else {
  game = createGame({ ends: 4, rival: 0, seed: Number(params.get('seed') || Date.now() % 100000), playerHammer: false });
  let releaseNow = false;
  attachDeliveryControls(canvas, {
    get cam() { return game.cam; },
    action(a) {
      if (a.type === 'release') { releaseNow = true; return; }
      gameAction(game, a);
    },
  });
  window.__game = () => game;
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    updateGame(game, dt, releaseNow);
    releaseNow = false;
    for (const e of game.events.splice(0)) {
      if (e.type === 'firstInput') startSound();
      else if (e.type === 'mute') toggleMute();
      else if (e.type === 'hit') playContactClack(e.speed);
      else if (e.type === 'crowd') { playCrowd(e.amount); crowdReact(e.amount); }
      else if (e.type === 'tick') playTick(false);
      else if (e.type === 'endScored') { playCrowd(1); crowdReact(1); }
    }
    const st = game.thrown;
    updateStoneSound(st && game.phase === 'running' ? stoneSpeed(st) : 0, game.sweepOn, game.clock);
    drawFrame(ctx, game, dt);
    document.getElementById('status').textContent = `${game.phase} end ${game.match.end} stone ${game.match.stoneInEnd + 1}`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
