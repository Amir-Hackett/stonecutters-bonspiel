// The quarry's edge above the sheet: stepped blocks of cut granite with drill marks, snow on the
// ledges and ice in the cracks, the quarry crews watching in coats and hats, two fire barrels
// throwing sparks, a curling stone half cut from its block, and the foot of the old derrick.
// The crowd's long blue shadows fall across the ice.

import { LAYOUT, toScreen } from './camera-and-layout.js';
import { SHEET } from './sheet-geometry.js';
import { seededRandom } from './seeded-random.js';

const COATS = ['#7d3b2c', '#34506a', '#6b6a3a', '#5a3d5c', '#8a6a2a', '#2f4a3a', '#704030', '#43474f'];
const HATS = [
  { kind: 'hard', colour: '#e8b830' }, { kind: 'knit', colour: '#c8402a' }, { kind: 'knit', colour: '#2e5c8a' },
  { kind: 'hard', colour: '#e8e2d0' }, { kind: 'knit', colour: '#e0c040' }, { kind: 'flat', colour: '#4a3a2a' },
];
const FIRES = [232, 652];
const CARVED_STONE_X = 448;
const DERRICK_X = 905;

let crowd = null;
function makeCrowd() {
  const r = seededRandom(77);
  // Fewer, larger people: a back row up on the high blocks and a front row on the ledge, overlapping,
  // each with a pose of their own
  const spots = [
    [70, 0, 'lantern'], [168, 0, 'pockets'], [330, 0, 'point'], [560, 0, 'lantern'], [760, 0, 'pockets'], [990, 0, 'point'],
    [30, 1, 'lean'], [112, 1, 'arms'], [300, 1, 'lean'], [372, 1, 'pockets'], [520, 1, 'arms'], [608, 1, 'lean'],
    [720, 1, 'lantern'], [806, 1, 'arms'], [960, 1, 'lean'],
  ];
  return spots.map(([x, row, pose]) => ({
    x: x + (r() - 0.5) * 10, row, pose, scale: row ? 1.25 + r() * 0.15 : 0.95 + r() * 0.1,
    lift: r() * 6, coat: r.pick(COATS), hat: r.pick(HATS),
    scarf: r() < 0.5 ? '#c8402a' : '#e0c040', skin: r.pick(['#e8c4a0', '#c99a78', '#8a5c3e', '#f0d0b0']),
    phase: r() * 6.28, cheer: 0, standing: true,
  }));
}

/** Make the crowd react: +1 cheers (arms up), -1 groans. */
export function crowdReact(amount) {
  if (!crowd) crowd = makeCrowd();
  for (const p of crowd) p.cheer = amount * (0.7 + 0.3 * Math.sin(p.phase * 7));
}

/** The screen y of the sheet's top boards: the ledge fills the view above it. */
function ledgeBottom(cam) {
  if (LAYOUT.ledge > 0) return LAYOUT.view.y + LAYOUT.ledge - 6;
  return toScreen(cam, 0, -SHEET.halfWidth)[1] - 8;
}

function granite(g, x, y, w, h, shade, r) {
  g.fillStyle = `rgba(${96 + shade},${84 + shade},${80 + shade},0.92)`;
  g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,240,225,0.08)';
  g.fillRect(x, y, w, 5);
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.fillRect(x, y + h - 5, w, 5);
  g.fillRect(x + w - 3, y, 3, h);
  // Drill marks: half-round grooves where the block was split off
  g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let d = x + 10; d < x + w - 6; d += 13) g.fillRect(d, y + 8, 3, Math.min(h - 14, 14 + ((d * 7) % 11)));
  for (let i = 0; i < w * h / 40; i++) {
    const t = r();
    g.fillStyle = t < 0.4 ? 'rgba(190,130,120,0.4)' : t < 0.8 ? 'rgba(30,26,26,0.45)' : 'rgba(255,250,240,0.5)';
    g.fillRect(x + r() * w, y + r() * h, 2, 2);
  }
}

function snowCap(g, x, y, w, r) {
  g.fillStyle = '#f4f7fa';
  g.beginPath();
  g.moveTo(x, y + 3);
  for (let k = 0; k <= 8; k++) g.lineTo(x + (w * k) / 8, y - 2 - r() * 5);
  g.lineTo(x + w, y + 4);
  for (let k = 8; k >= 0; k--) g.lineTo(x + (w * k) / 8, y + 3 + r() * 4);
  g.closePath(); g.fill();
}

function drawPerson(g, p, x, feet, t) {
  const cheer = p.cheer > 0.25;
  const groan = p.cheer < -0.25;
  const bob = cheer ? -Math.abs(Math.sin(t * 8 + p.phase)) * 5 : Math.sin(t * 1.2 + p.phase) * 0.8;
  const h = p.standing ? 50 : 40;
  const top = feet - h + bob;
  // Legs and boots
  g.fillStyle = '#2b2b33';
  g.fillRect(x - 9, feet - 14 + bob, 7, 14 - bob); g.fillRect(x + 2, feet - 14 + bob, 7, 14 - bob);
  g.fillStyle = '#151515';
  g.fillRect(x - 11, feet - 4, 10, 5); g.fillRect(x + 1, feet - 4, 10, 5);
  // Padded coat
  g.fillStyle = p.coat;
  g.beginPath(); g.roundRect(x - 15, top + 18, 30, h - 30, 8); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.fillRect(x - 12, top + 22, 6, h - 38);
  // Arms: up and waving when the crowd cheers, hands to the head when it groans
  g.strokeStyle = p.coat; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath();
  const pose = cheer && p.pose !== 'lantern' ? 'arms' : groan ? 'groan' : p.pose;
  const hands = [];
  if (pose === 'arms') {
    const wave = Math.sin(t * 10 + p.phase) * 4;
    g.moveTo(x - 12, top + 24); g.lineTo(x - 20 + wave, top + 2); hands.push([x - 20 + wave, top + 1]);
    g.moveTo(x + 12, top + 24); g.lineTo(x + 20 - wave, top + 2); hands.push([x + 20 - wave, top + 1]);
  } else if (pose === 'groan') {
    g.moveTo(x - 12, top + 24); g.lineTo(x - 9, top + 8);
    g.moveTo(x + 12, top + 24); g.lineTo(x + 9, top + 8);
  } else if (pose === 'lantern') {
    // One arm holds a lantern out over the edge; lifted high when the crowd cheers
    const ly = cheer ? top + 4 : top + 30;
    g.moveTo(x - 13, top + 24); g.lineTo(x - 8, top + h - 16);
    g.moveTo(x + 12, top + 24); g.lineTo(x + 24, ly);
    hands.push([x + 24, ly]);
  } else if (pose === 'point') {
    g.moveTo(x - 13, top + 24); g.lineTo(x - 8, top + h - 16);
    g.moveTo(x + 12, top + 24); g.lineTo(x + 30, top + 34); hands.push([x + 31, top + 35]);
  } else if (pose === 'lean') {
    // Leaning over the rock edge, hands on the block in front
    g.moveTo(x - 12, top + 26); g.lineTo(x - 14, top + h - 8);
    g.moveTo(x + 12, top + 26); g.lineTo(x + 14, top + h - 8);
  } else {
    g.moveTo(x - 13, top + 24); g.lineTo(x - 8, top + h - 16);
    g.moveTo(x + 13, top + 24); g.lineTo(x + 8, top + h - 16);
  }
  g.stroke();
  g.fillStyle = '#2a1d14'; // mittens
  for (const [hx, hy] of hands) { g.beginPath(); g.arc(hx, hy, 4, 0, 7); g.fill(); }
  if (pose === 'lantern') {
    const [lx, ly] = hands[0];
    const glow = g.createRadialGradient(lx, ly + 10, 1, lx, ly + 10, 26);
    glow.addColorStop(0, 'rgba(255,210,120,0.8)'); glow.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = glow; g.fillRect(lx - 26, ly - 16, 52, 52);
    g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx, ly + 4); g.stroke();
    g.fillStyle = '#3a2a18'; g.fillRect(lx - 5, ly + 4, 10, 3); g.fillRect(lx - 5, ly + 16, 10, 3);
    g.fillStyle = '#ffd77a'; g.fillRect(lx - 4, ly + 7, 8, 9);
  }
  // Scarf
  g.fillStyle = p.scarf;
  g.fillRect(x - 11, top + 16, 22, 6);
  // Head and face
  g.fillStyle = p.skin;
  g.beginPath(); g.arc(x, top + 8, 10, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1a1a1a';
  g.beginPath(); g.arc(x - 3.5, top + 8, 1.4, 0, 7); g.arc(x + 3.5, top + 8, 1.4, 0, 7); g.fill();
  g.strokeStyle = '#1a1a1a'; g.lineWidth = 1.5;
  g.beginPath();
  if (cheer) { g.arc(x, top + 11, 3.5, 0, Math.PI); g.fill(); }
  else if (groan) { g.arc(x, top + 15, 3, Math.PI, 0); }
  else { g.moveTo(x - 3, top + 13); g.lineTo(x + 3, top + 13); }
  g.stroke();
  // Hat
  g.fillStyle = p.hat.colour;
  if (p.hat.kind === 'hard') {
    g.beginPath(); g.arc(x, top + 4, 11, Math.PI, 0); g.fill();
    g.fillRect(x - 14, top + 3, 28, 3);
  } else if (p.hat.kind === 'knit') {
    g.beginPath(); g.arc(x, top + 5, 10.5, Math.PI, 0); g.fill();
    g.fillRect(x - 10.5, top + 3, 21, 4);
    g.fillStyle = '#f2efe6';
    g.beginPath(); g.arc(x, top - 7, 4, 0, 7); g.fill();
  } else {
    g.fillRect(x - 11, top - 2, 22, 6);
    g.fillRect(x - 3, top + 2, 15, 3);
  }
}

function drawFireBarrel(g, x, feet, t) {
  const glow = g.createRadialGradient(x, feet - 40, 4, x, feet - 40, 90);
  glow.addColorStop(0, 'rgba(255,170,70,0.55)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = glow;
  g.fillRect(x - 90, feet - 130, 180, 180);
  // Barrel
  g.fillStyle = '#2c2420';
  g.fillRect(x - 16, feet - 34, 32, 34);
  g.fillStyle = '#4a3a30';
  g.fillRect(x - 17, feet - 36, 34, 5); g.fillRect(x - 17, feet - 20, 34, 3); g.fillRect(x - 17, feet - 6, 34, 3);
  // Flames
  for (let k = 0; k < 5; k++) {
    const fx = x - 10 + k * 5;
    const fh = 20 + 12 * Math.abs(Math.sin(t * (7 + k) + k * 1.7));
    g.fillStyle = k % 2 ? '#ffb030' : '#ff6a20';
    g.beginPath(); g.moveTo(fx - 6, feet - 35); g.quadraticCurveTo(fx, feet - 35 - fh * 1.2, fx + 6, feet - 35); g.fill();
  }
  g.fillStyle = '#fff2a0';
  g.beginPath(); g.moveTo(x - 6, feet - 35); g.quadraticCurveTo(x, feet - 55 - Math.sin(t * 9) * 5, x + 6, feet - 35); g.fill();
  // Sparks rising
  for (let k = 0; k < 9; k++) {
    const life = (t * 0.6 + k / 9) % 1;
    g.fillStyle = `rgba(255,${200 - life * 120},80,${1 - life})`;
    g.fillRect(x + Math.sin(k * 3.1 + t * 2) * (8 + life * 18), feet - 50 - life * 70, 2.5, 2.5);
  }
}

function drawCarvedStone(g, x, feet) {
  // A rough block with a curling stone half cut out of it, chisel and mallet beside
  g.fillStyle = '#7a6f69';
  g.fillRect(x - 34, feet - 34, 68, 34);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x - 34, feet - 6, 68, 6);
  g.fillStyle = '#8f8781';
  g.beginPath(); g.ellipse(x, feet - 34, 26, 11, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#a49c96';
  g.beginPath(); g.ellipse(x, feet - 38, 24, 9, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#5a524d'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(x, feet - 38, 15, 5, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x + k * 8, feet - 30); g.lineTo(x + k * 8 + 3, feet - 22); g.stroke(); }
  g.fillStyle = '#6b4a2a'; g.fillRect(x + 36, feet - 9, 22, 5); // mallet handle
  g.fillStyle = '#3a3a3a'; g.fillRect(x + 54, feet - 14, 10, 14);
  g.fillStyle = '#9a9a9a'; g.fillRect(x - 60, feet - 5, 22, 3); // chisel
}

function drawDerrickFoot(g, x, feet, topY) {
  g.strokeStyle = '#4a3420'; g.lineWidth = 10; g.lineCap = 'butt';
  g.beginPath(); g.moveTo(x, feet); g.lineTo(x, topY); g.stroke();
  g.lineWidth = 7;
  g.beginPath(); g.moveTo(x, feet - 20); g.lineTo(x + 95, topY + 4); g.stroke(); // the boom, swung back over the rock
  g.strokeStyle = 'rgba(30,25,20,0.8)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x, topY); g.lineTo(x - 60, feet); g.moveTo(x, topY); g.lineTo(x + 50, feet); g.moveTo(x + 95, topY + 4); g.lineTo(x + 95, feet - 24); g.stroke();
  g.fillStyle = '#2a2a2a';
  g.beginPath(); g.arc(x, feet - 26, 9, 0, 7); g.fill();
  g.fillStyle = '#8a8a8a';
  g.beginPath(); g.arc(x, feet - 26, 4, 0, 7); g.fill();
  g.fillStyle = '#3a3a3a'; g.fillRect(x + 90, feet - 30, 10, 8); // the hook block
}

/** The whole ledge above the sheet, drawn over the rock backdrop. */
export function drawQuarryLedge(g, cam, t) {
  if (!crowd) crowd = makeCrowd();
  const v = LAYOUT.view;
  const bottom = ledgeBottom(cam);
  if (bottom - v.y < 40) return;
  const r = seededRandom(31);
  const backH = Math.min(46, (bottom - v.y) * 0.4);
  const frontTop = v.y + backH;
  // The rim of the pit against the dusk sky, the far wall stepping down from it
  const sky = g.createLinearGradient(0, v.y, 0, v.y + 22);
  sky.addColorStop(0, '#2a2350');
  sky.addColorStop(1, '#a8506a');
  g.fillStyle = sky;
  g.fillRect(v.x, v.y, v.w, 24);
  g.fillStyle = 'rgba(255,240,200,0.8)';
  for (let k = 0; k < 14; k++) g.fillRect((k * 173 + 41) % v.w, v.y + 2 + (k * 7) % 9, 1.5, 1.5);
  // Back tier: tall cut blocks stepping up and down, an uneven skyline
  for (let x = -10; x < v.x + v.w; ) {
    const w = 50 + r() * 90;
    const dip = 10 + r() * 22;
    granite(g, x, v.y + dip, w - 2, backH - dip + 6, Math.floor(r() * 20) - 22, r);
    snowCap(g, x, v.y + dip, w - 2, r);
    x += w;
  }
  // Front tier: the seat of the crowd, its lip uneven over the sheet's boards
  for (let x = -20; x < v.x + v.w; ) {
    const w = 60 + r() * 90;
    const lip = bottom - 2 + r() * 10;
    granite(g, x, frontTop, w - 2, lip - frontTop, Math.floor(r() * 24) - 6, r);
    snowCap(g, x, frontTop + 2, w - 2, r);
    // Ice in the crack between blocks
    g.strokeStyle = 'rgba(190,230,250,0.85)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x + w - 2, frontTop + 6); g.lineTo(x + w - 4, lip - 4); g.stroke();
    x += w;
  }
  const feet = frontTop + Math.min(58, bottom - frontTop - 18);
  // The cut face dropping from the crowd's ledge to the ice: drill-split, warm at the lip,
  // in cold shadow where it meets the ice, with icicles hanging from the ledge
  const faceTop = feet + 2;
  const face = g.createLinearGradient(0, faceTop, 0, bottom + 8);
  face.addColorStop(0, '#8a7a70');
  face.addColorStop(0.35, '#5c524e');
  face.addColorStop(1, '#262833');
  g.fillStyle = face;
  g.beginPath();
  g.moveTo(v.x, faceTop);
  g.lineTo(v.x + v.w, faceTop);
  for (let x = v.x + v.w; x >= v.x - 12; x -= 12) g.lineTo(x, bottom + 2 + ((x * 37) % 13) * 0.6);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.3)';
  for (let x = v.x + 6; x < v.x + v.w; x += 11) g.fillRect(x, faceTop + 4, 2, bottom - faceTop - 2 - ((x * 13) % 7));
  g.fillStyle = '#f4f7fa';
  g.fillRect(v.x, faceTop - 2, v.w, 3);
  g.fillStyle = 'rgba(215,240,255,0.9)';
  for (let x = v.x + 9; x < v.x + v.w; x += 23 + ((x * 7) % 17)) {
    const len = 5 + ((x * 31) % 11);
    g.beginPath(); g.moveTo(x - 2.5, faceTop + 1); g.lineTo(x + 2.5, faceTop + 1); g.lineTo(x, faceTop + 1 + len); g.fill();
  }
  drawDerrickFoot(g, DERRICK_X, feet, v.y + 4);
  drawCarvedStone(g, CARVED_STONE_X, feet);
  // Back row up on the high blocks first, then the front row larger and overlapping them;
  // the leaners tip forward over the edge
  for (const row of [0, 1]) {
    for (const p of crowd) {
      if (p.row !== row || p.x > v.x + v.w - 10) continue;
      p.cheer *= 0.994;
      const base = row ? feet + 6 : frontTop + 8;
      g.save();
      g.translate(p.x, base - p.lift);
      if (p.pose === 'lean' && !(p.cheer > 0.25)) g.rotate(0.22);
      g.scale(p.scale, p.scale);
      drawPerson(g, p, 0, 0, t);
      g.restore();
    }
  }
  for (const x of FIRES) drawFireBarrel(g, x, feet, t);
}

/** Long blue shadows of the crowd and the blocks, and the fires' pools, cast onto the ice. */
export function drawLedgeShadowsOnIce(g, cam) {
  if (!crowd) crowd = makeCrowd();
  const v = LAYOUT.view;
  const bottom = ledgeBottom(cam) + 8;
  if (bottom < v.y + 20) return;
  g.save();
  const edge = g.createLinearGradient(0, bottom, 0, bottom + 0.7 * cam.scale);
  edge.addColorStop(0, 'rgba(25,45,100,0.35)');
  edge.addColorStop(1, 'rgba(25,45,100,0)');
  g.fillStyle = edge;
  g.fillRect(v.x, bottom, v.w, 0.7 * cam.scale);
  g.fillStyle = 'rgba(30,55,120,0.12)';
  for (const p of crowd) {
    if (p.x > v.x + v.w) continue;
    g.beginPath(); g.ellipse(p.x + 30, bottom + 54, 13, 60, -0.5, 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = 'lighter';
  for (const x of FIRES) {
    const pool = g.createRadialGradient(x, bottom, 4, x, bottom, 1.5 * cam.scale);
    pool.addColorStop(0, 'rgba(255,140,50,0.35)');
    pool.addColorStop(1, 'rgba(255,110,40,0)');
    g.fillStyle = pool;
    g.fillRect(x - 1.5 * cam.scale, bottom, 3 * cam.scale, 1.5 * cam.scale);
  }
  g.restore();
}
