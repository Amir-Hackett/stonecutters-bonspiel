// The column beside the sheet, cut to three things in large type: the shot called with its weight
// on one gauge (called against thrown), the count in the house, and the rival's plan in a few
// words. Under them, what to press now. Tab shows the full slates instead.

import { LAYOUT } from './camera-and-layout.js';
import { TEAM_COLOURS } from './render-sheet-and-stones.js';
import { drawSkipFace } from './render-skip-slate.js';
import { WEIGHT_MIN, WEIGHT_MAX } from './shot-calls-and-weights.js';

const INK = '#fff6d8';
const DIM = '#b9b0a0';

function panel(g, x, y, w, h) {
  g.fillStyle = '#2b3a36';
  g.fillRect(x, y, w, h);
  g.strokeStyle = '#6b4a2a'; g.lineWidth = 4;
  g.strokeRect(x + 2, y + 2, w - 4, h - 4);
}

/** Text at the largest size up to `size` that fits `w`. */
function fit(g, text, x, y, w, size, colour, weight = 900) {
  let s = size;
  do { g.font = `${weight} ${s}px system-ui, sans-serif`; s--; } while (g.measureText(text).width > w && s > 10);
  g.fillStyle = colour; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(text, x, y);
}

/** One gauge from guard weight to peel: the called weight a white notch, the thrown one in the team colour. */
function weightGauge(g, x, y, w, called, thrown, colour) {
  const at = (v) => x + ((Math.max(WEIGHT_MIN, Math.min(WEIGHT_MAX, v)) - WEIGHT_MIN) / (WEIGHT_MAX - WEIGHT_MIN)) * w;
  const zones = [[WEIGHT_MIN, 2.04, '#4f7f9a', 'GUARD'], [2.04, 2.45, '#6aa36a', 'DRAW'], [2.45, WEIGHT_MAX, '#b8643c', 'HIT']];
  for (const [a, b, c, name] of zones) {
    g.fillStyle = c; g.fillRect(at(a), y, at(b) - at(a), 14);
    g.fillStyle = DIM; g.font = '800 11px system-ui, sans-serif';
    // The narrow guard zone is labelled at the gauge's left end, the others at their middles
    g.textAlign = name === 'GUARD' ? 'left' : 'center';
    g.fillText(name === 'GUARD' ? 'G' : name, name === 'GUARD' ? at(a) : (at(a) + at(b)) / 2, y + 28);
  }
  g.fillStyle = '#fff';
  const cx = at(called);
  g.beginPath(); g.moveTo(cx - 7, y - 9); g.lineTo(cx + 7, y - 9); g.lineTo(cx, y + 2); g.fill();
  g.fillRect(cx - 1.5, y, 3, 14);
  if (thrown != null) {
    const tx = at(thrown);
    g.fillStyle = colour; g.strokeStyle = '#111'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx - 7, y + 23); g.lineTo(tx + 7, y + 23); g.lineTo(tx, y + 12); g.closePath(); g.fill(); g.stroke();
  }
}

/** The three panels and the controls line. */
export function drawSideColumn(g, rd, hint, sub, hintColour = INK) {
  const s = LAYOUT.side;
  const x = s.x + 8; const w = s.w - 16;
  const col = TEAM_COLOURS[rd.team];
  g.fillStyle = '#231d1a';
  g.fillRect(s.x, s.y, s.w, s.h);
  // 1. The call and its weight
  panel(g, x, 88, w, 172);
  fit(g, rd.thrower, x + 12, 110, w - 24, 13, col.light, 800);
  fit(g, rd.callLabel, x + 12, 140, w - 24, 24, INK);
  weightGauge(g, x + 16, 162, w - 32, rd.calledSpeed, rd.thrownSpeed, col.main);
  fit(g, rd.thrownSpeed != null ? `called ${rd.calledSpeed.toFixed(2)} · thrown ${rd.thrownSpeed.toFixed(2)} m/s` : `called ${rd.calledSpeed.toFixed(2)} m/s · ${rd.calledName}`, x + 12, 222, w - 24, 15, INK, 800);
  fit(g, rd.calledInShade ? 'Stops in the shade: more curl' : 'Stops in the sun: less curl', x + 12, 246, w - 24, 15, rd.calledInShade ? '#9cc4ff' : '#ffc27a', 800);
  // 2. The count in the house
  panel(g, x, 268, w, 104);
  const cnt = rd.result;
  g.fillStyle = DIM; g.font = '800 12px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText('IN THE HOUSE NOW', x + 12, 288);
  if (cnt.blank || !cnt.points) {
    fit(g, 'EMPTY: A BLANK', x + 12, 326, w - 24, 28, INK);
  } else {
    const c = TEAM_COLOURS[cnt.team];
    fit(g, `${cnt.team === 0 ? 'RED' : 'GOLD'} SITS ${cnt.points}`, x + 12, 328, w - 24, 34, c.main);
    for (let i = 0; i < cnt.points; i++) {
      g.fillStyle = c.main; g.strokeStyle = '#111'; g.lineWidth = 2;
      g.beginPath(); g.arc(x + 22 + i * 26, 352, 9, 0, Math.PI * 2); g.fill(); g.stroke();
    }
  }
  // 3. The rival and the plan
  panel(g, x, 380, w, 96);
  drawSkipFace(g, x + 34, 422, 22, 1, rd.rivalMood, rd.rivalBeard);
  fit(g, rd.rivalName, x + 66, 410, w - 78, 18, INK);
  fit(g, rd.rivalShortPlan, x + 66, 436, w - 78, 17, '#ffd25a', 800);
  fit(g, rd.rivalStyle, x + 66, 458, w - 78, 13, DIM, 700);
  // What to press now
  drawPressNow(g, { x, y: HINT_BOX.y, w, h: HINT_BOX.h }, hint, sub, hintColour);
}

/** Where "what to press now" sits: under the rival's panel, above the idea box, with room inside. */
export const HINT_BOX = { y: 486, h: 164, pad: 14 };

/** Break `text` into lines no wider than `w` at the current font. */
function wrapLines(g, text, w) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > w && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * What to press now, wrapped inside the box with a margin all round: the main line large, the
 * rest smaller, both shrunk together until every line fits the width and the height.
 */
export function drawPressNow(g, r, hint, sub, hintColour = INK) {
  g.fillStyle = 'rgba(12,10,9,0.85)';
  g.fillRect(r.x, r.y, r.w, r.h);
  const inner = r.w - HINT_BOX.pad * 2;
  for (let big = 17; big >= 10; big--) {
    const small = Math.max(10, big - 4);
    const parts = [[hint, big, hintColour, 800], [sub, small, DIM, 700]].map(([text, size, colour, weight]) => {
      g.font = `${weight} ${size}px system-ui, sans-serif`;
      return { lines: wrapLines(g, text, inner), size, colour, weight };
    });
    const height = parts.reduce((h, p) => h + p.lines.length * (p.size + 5), 0) + 8;
    const fits = parts.every((p) => { g.font = `${p.weight} ${p.size}px system-ui, sans-serif`; return p.lines.every((l) => g.measureText(l).width <= inner); });
    if ((height <= r.h - HINT_BOX.pad * 2 && fits) || big === 10) {
      let y = r.y + HINT_BOX.pad;
      g.textAlign = 'left'; g.textBaseline = 'top';
      parts.forEach((p, i) => {
        g.font = `${p.weight} ${p.size}px system-ui, sans-serif`; g.fillStyle = p.colour;
        for (const l of p.lines) { g.fillText(l, r.x + HINT_BOX.pad, y); y += p.size + 5; }
        if (i === 0) y += 8;
      });
      g.textBaseline = 'alphabetic';
      return;
    }
  }
}
