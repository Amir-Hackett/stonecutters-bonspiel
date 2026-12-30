// The club scoreboard, as curling clubs hang them: a middle row of running points, and each end's
// number card hung above (Red) or below (Gold) the points that side has reached. Beside it the
// end being played, the hammer, and both totals in big painted figures.

import { LAYOUT } from './camera-and-layout.js';
import { TEAM_COLOURS } from './render-sheet-and-stones.js';

function plank(g, x, y, w, h) {
  const grad = g.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#6e4a2c');
  grad.addColorStop(1, '#4b311c');
  g.fillStyle = grad;
  g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.lineWidth = 2;
  g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = '#b8b0a0';
  for (const [bx, by] of [[x + 7, y + 7], [x + w - 7, y + 7], [x + 7, y + h - 7], [x + w - 7, y + h - 7]]) {
    g.beginPath(); g.arc(bx, by, 2.5, 0, Math.PI * 2); g.fill();
  }
}

/** A small hammer drawn in code: handle and head. */
export function drawHammerIcon(g, x, y, size, colour) {
  g.save();
  g.translate(x, y); g.rotate(-0.6);
  g.fillStyle = '#d9c7a0';
  g.fillRect(-size * 0.08, -size * 0.1, size * 0.16, size * 0.9);
  g.fillStyle = colour;
  g.fillRect(-size * 0.4, -size * 0.38, size * 0.8, size * 0.32);
  g.strokeStyle = '#111'; g.lineWidth = 2;
  g.strokeRect(-size * 0.4, -size * 0.38, size * 0.8, size * 0.32);
  g.restore();
}

/**
 * Draw the board. `m` is the match; `names` the two side names.
 */
export function drawClubScoreboard(g, m, names, pending = null) {
  const b = LAYOUT.board;
  plank(g, b.x + 8, b.y + 6, b.w - 16, b.h - 10);
  // Left: the end and the hammer
  g.fillStyle = '#f3e7c8';
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.font = '800 15px system-ui, sans-serif';
  g.fillText(m.over ? 'FINAL' : m.extraEnds && m.end > m.ends ? 'EXTRA END' : 'END', 26, 30);
  g.font = '900 52px system-ui, sans-serif';
  g.fillText(`${Math.min(m.end, m.ends + m.extraEnds)}`, 24, 74);
  g.font = '700 18px system-ui, sans-serif';
  g.fillText(`of ${m.ends}`, 62 + (m.end > 9 ? 26 : 0), 84);
  // Middle: the club board
  const cols = 10;
  const cx = 190;
  const cw = 46;
  const rowY = [16, 46, 76];
  g.fillStyle = '#1a1410';
  g.fillRect(cx - 8, 12, cols * cw + 16 + 66, 92);
  for (let i = 0; i < cols; i++) {
    g.fillStyle = '#efe6cf';
    g.font = '800 20px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(String(i + 1), cx + i * cw + cw / 2, rowY[1] + 13);
  }
  g.fillStyle = '#9a8f78';
  g.font = '700 11px system-ui, sans-serif';
  g.fillText('BLANK', cx + cols * cw + 33, rowY[1] + 13);
  const running = [0, 0];
  const blanks = [];
  for (const e of m.endScores) {
    if (e.blank) { blanks.push(e.end); continue; }
    running[e.team] += e.points;
    const col = Math.min(cols, running[e.team]) - 1;
    const x = cx + col * cw + 4;
    const y = e.team === 0 ? rowY[0] : rowY[2];
    g.fillStyle = TEAM_COLOURS[e.team].main;
    g.fillRect(x, y, cw - 8, 26);
    g.fillStyle = '#111';
    g.font = '900 18px system-ui, sans-serif';
    g.fillText(String(e.end), x + (cw - 8) / 2, y + 14);
  }
  if (pending && !pending.blank) {
    // The end just scored, its card going up: outlined and marked with the points.
    const col = Math.min(cols, running[pending.team] + pending.points) - 1;
    const x = cx + col * cw + 4;
    const y = pending.team === 0 ? rowY[0] : rowY[2];
    g.fillStyle = TEAM_COLOURS[pending.team].light;
    g.fillRect(x - 3, y - 3, cw - 2, 32);
    g.fillStyle = TEAM_COLOURS[pending.team].main;
    g.fillRect(x, y, cw - 8, 26);
    g.fillStyle = '#111';
    g.font = '900 18px system-ui, sans-serif';
    g.fillText(String(m.end), x + (cw - 8) / 2, y + 14);
    g.fillStyle = TEAM_COLOURS[pending.team].light;
    g.font = '900 15px system-ui, sans-serif';
    g.fillText(`+${pending.points}`, x + (cw - 8) / 2, pending.team === 0 ? y + 44 : y - 14);
  }
  blanks.forEach((end, i) => {
    g.fillStyle = '#d9d2c0';
    g.fillRect(cx + cols * cw + 14 + (i % 2) * 20, rowY[0] + 2 + Math.floor(i / 2) * 58, 18, 24);
    g.fillStyle = '#111'; g.font = '800 13px system-ui, sans-serif';
    g.fillText(String(end), cx + cols * cw + 23 + (i % 2) * 20, rowY[0] + 15 + Math.floor(i / 2) * 58);
  });
  // Right: the totals, hammer marked
  const tx = 790;
  for (const team of [0, 1]) {
    const y = team === 0 ? 36 : 82;
    const col = TEAM_COLOURS[team];
    g.fillStyle = col.main;
    g.beginPath(); g.arc(tx + 14, y, 12, 0, Math.PI * 2); g.fill();
    g.textAlign = 'left';
    g.fillStyle = '#f3e7c8';
    g.font = '800 22px system-ui, sans-serif';
    g.fillText(names[team], tx + 34, y);
    g.textAlign = 'right';
    g.font = '900 40px system-ui, sans-serif';
    g.fillStyle = col.light;
    g.fillText(String(m.totals[team]), 1180, y + 2);
    if (m.hammer === team && !m.over) {
      drawHammerIcon(g, 1218, y + 2, 30, col.main);
      g.fillStyle = '#f3e7c8';
      g.font = '800 11px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('HAMMER', 1236, y + 19);
    }
  }
}
