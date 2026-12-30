// The two chalk slates under the sheet. Left: the shot being played: the call, the weight called
// against the weight thrown, the turn, the stone's live speed and rotation, and what the sweeping
// has done to it in metres. Right: the rival skip's face, style and plan, and the house count:
// every stone in the house with its distance from the button, the counting stones marked.

import { LAYOUT } from './camera-and-layout.js';
import { TEAM_COLOURS } from './render-sheet-and-stones.js';

function slate(g, r) {
  g.fillStyle = '#5a3a22';
  g.fillRect(r.x - 5, r.y - 5, r.w + 10, r.h + 10);
  const grad = g.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  grad.addColorStop(0, '#2b3533');
  grad.addColorStop(1, '#1f2826');
  g.fillStyle = grad;
  g.fillRect(r.x, r.y, r.w, r.h);
  g.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 6; i++) g.fillRect(r.x + 10 + i * 40, r.y + 8 + (i % 3) * 30, 60, 3);
}

function chalk(g, text, x, y, size, colour = '#eef0e6', weight = 700, align = 'left') {
  g.font = `${weight} ${size}px system-ui, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillStyle = colour;
  g.fillText(text, x, y);
}

/** A face drawn in chalk and colour: the mouth and brows follow `mood` from -1 (glum) to 1 (delighted). */
export function drawSkipFace(g, x, y, r, team, mood, beard) {
  const col = TEAM_COLOURS[team];
  g.fillStyle = '#e8c4a0';
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = col.main; // knit cap
  g.beginPath(); g.arc(x, y - r * 0.15, r * 1.02, Math.PI, 0); g.fill();
  g.fillRect(x - r * 1.05, y - r * 0.25, r * 2.1, r * 0.3);
  g.fillStyle = '#f2efe6';
  g.beginPath(); g.arc(x, y - r * 1.15, r * 0.25, 0, Math.PI * 2); g.fill();
  if (beard) {
    g.fillStyle = '#8a5a3a';
    g.beginPath(); g.arc(x, y + r * 0.35, r * 0.72, 0, Math.PI); g.fill();
  }
  g.fillStyle = '#222';
  g.beginPath(); g.arc(x - r * 0.35, y + r * 0.2, r * 0.11, 0, Math.PI * 2); g.arc(x + r * 0.35, y + r * 0.2, r * 0.11, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#222'; g.lineWidth = Math.max(1.5, r * 0.08); g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - r * 0.5, y - r * 0.02 + mood * r * 0.08); g.lineTo(x - r * 0.18, y - r * 0.08 - mood * r * 0.04);
  g.moveTo(x + r * 0.5, y - r * 0.02 + mood * r * 0.08); g.lineTo(x + r * 0.18, y - r * 0.08 - mood * r * 0.04);
  g.stroke();
  g.beginPath();
  g.moveTo(x - r * 0.32, y + r * 0.55);
  g.quadraticCurveTo(x, y + r * (0.55 + mood * 0.35), x + r * 0.32, y + r * 0.55);
  g.stroke();
}

/** The left slate: this shot. */
export function drawShotSlate(g, rd) {
  const r = LAYOUT.slateL;
  slate(g, r);
  const x = r.x + 10;
  chalk(g, rd.thrower, x, r.y + 18, 12, '#b9c4bd', 700);
  chalk(g, rd.callLabel, x, r.y + 41, 19, '#fff6d8', 900);
  chalk(g, `Called ${rd.calledSpeed.toFixed(2)} m/s · ${rd.calledName}`, x, r.y + 61, 13, '#eef0e6', 700);
  if (rd.thrownSpeed) {
    const d = rd.thrownSpeed - rd.calledSpeed;
    chalk(g, `Thrown ${rd.thrownSpeed.toFixed(2)} m/s (${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(2)})`, x, r.y + 79, 13, Math.abs(d) < 0.03 ? '#9be28a' : '#ffcf7a', 800);
  } else {
    chalk(g, `Turn ${rd.spin > 0 ? 'clockwise ↻' : 'counter-clockwise ↺'}`, x, r.y + 79, 13, '#eef0e6', 700);
  }
  chalk(g, `Stone ${rd.liveSpeed.toFixed(2)} m/s · ${rd.liveRpm.toFixed(1)} rpm ${rd.spin > 0 ? '↻' : '↺'}`, x, r.y + 97, 13, '#cfe6f0', 700);
  if (rd.sweepDelta) {
    chalk(g, `Sweep: +${rd.sweepDelta.farther.toFixed(1)} m farther`, x, r.y + 121, 17, '#8fe0ff', 900);
    chalk(g, `${rd.sweepDelta.straighter.toFixed(2)} m less curl`, x, r.y + 141, 15, '#8fe0ff', 900);
  } else {
    chalk(g, 'Brooms ready', x, r.y + 121, 16, '#8fe0ff', 800);
    chalk(g, 'hold Space to sweep', x, r.y + 141, 13, '#8fe0ff', 700);
  }
  // Broom reserve bar
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.fillRect(x, r.y + 149, r.w - 20, 6);
  g.fillStyle = rd.sweeping ? '#8fe0ff' : '#5fa8c8';
  g.fillRect(x, r.y + 149, (r.w - 20) * Math.max(0, rd.stamina), 6);
}

/** The right slate: the rival skip and the house count. */
export function drawHouseSlate(g, rd) {
  const r = LAYOUT.slateR;
  slate(g, r);
  drawSkipFace(g, r.x + 34, r.y + 36, 22, 1, rd.rivalMood, rd.rivalBeard);
  chalk(g, rd.rivalName, r.x + 66, r.y + 26, 16, '#fff6d8', 900);
  chalk(g, `Rival skip · ${rd.rivalStyle}`, r.x + 66, r.y + 44, 12, '#b9c4bd', 700);
  // The plan, wrapped onto a second line rather than run off the slate
  g.font = '700 11px system-ui, sans-serif';
  const words = rd.rivalPlan.split(' ');
  let first = '';
  while (words.length && g.measureText(`${first} ${words[0]}`).width < r.w - 20) first = `${first} ${words.shift()}`.trim();
  chalk(g, first, r.x + 10, r.y + 66, 11, '#ffd25a', 700);
  if (words.length) chalk(g, words.join(' '), r.x + 10, r.y + 80, 11, '#ffd25a', 700);
  chalk(g, 'HOUSE COUNT', r.x + 10, r.y + 92, 12, '#b9c4bd', 800);
  const list = rd.house.slice(0, 4);
  if (list.length === 0) chalk(g, 'Empty house: a blank end', r.x + 12, r.y + 114, 15, '#eef0e6', 800);
  list.forEach((h, i) => {
    const y = r.y + 114 + i * 22;
    const col = TEAM_COLOURS[h.team];
    g.fillStyle = col.main;
    g.beginPath(); g.arc(r.x + 20, y - 5, 7, 0, Math.PI * 2); g.fill();
    chalk(g, `${col.name} ${h.number}  ${h.distance.toFixed(2)} m`, r.x + 34, y, 15, '#eef0e6', 800);
    if (h.counting) chalk(g, `counts ${i + 1}`, r.x + r.w - 12, y, 14, col.light, 900, 'right');
  });
}

/** One line under the strip: what to press now. */
export function drawControlHint(g, text, sub) {
  const r = LAYOUT.hint;
  g.fillStyle = 'rgba(12,10,9,0.8)';
  g.fillRect(r.x, r.y, r.w, r.h);
  let y = r.y + 20;
  const wrap = (t, size, colour, weight) => {
    g.font = `${weight} ${size}px system-ui, sans-serif`;
    let line = '';
    for (const word of t.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width > r.w - 20 && line) { chalk(g, line, r.x + 10, y, size, colour, weight); y += size + 5; line = word; }
      else line = next;
    }
    if (line) { chalk(g, line, r.x + 10, y, size, colour, weight); y += size + 9; }
  };
  wrap(text, 15, '#fff6d8', 800);
  if (sub) wrap(sub, 12, '#c9c0aa', 600);
}
