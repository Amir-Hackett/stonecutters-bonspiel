// The start menu, drawn inside the ice view: the game's name and idea, the three rival skips as a
// ladder (newcomer, club, hard), the match length, the last-stone problems and how to start.
// Every text is measured and shrunk to fit its card.

import { MENU } from './camera-and-layout.js';
import { drawSkipFace } from './render-skip-slate.js';
import { RIVAL_SKIPS } from './opponent-plans-its-end.js';

const INK = '#efe6cf';
const GOLD = '#ffd25a';
const DIM = '#b9b0a0';

/** Text at the largest size up to `size` that fits `maxW`; returns the size used. */
export function fitText(ctx, text, x, y, maxW, size, colour, weight = 800, align = 'center', serif = false) {
  let s = size;
  const face = serif ? "Georgia, 'Times New Roman', serif" : 'system-ui, sans-serif';
  for (;;) {
    ctx.font = `${weight} ${s}px ${face}`;
    if (ctx.measureText(text).width <= maxW || s <= 9) break;
    s--;
  }
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
  return s;
}

function card(ctx, r, picked) {
  ctx.fillStyle = picked ? 'rgba(255,210,90,0.10)' : 'rgba(255,255,255,0.04)';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = picked ? GOLD : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = picked ? 3 : 2;
  ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
}

/** The menu over the ice. `opts` = { rival, ends }, `problemCount` = how many problems there are. */
export function drawStartMenu(ctx, opts, problemCount) {
  const p = MENU.panel;
  const mid = p.x + p.w / 2;
  ctx.fillStyle = 'rgba(14,11,9,0.88)';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  fitText(ctx, "STONECUTTERS' BONSPIEL", mid, p.y + 60, p.w - 60, 44, GOLD, 900, 'center', true);
  fitText(ctx, 'The sun sets behind the quarry: its shadow creeps across the ice, and stones curl more in the shade.', mid, p.y + 96, p.w - 60, 16, INK, 700);
  const picked = opts.rival ?? 0;
  RIVAL_SKIPS.forEach((s, i) => {
    const r = MENU.rivals[i];
    const cx = r.x + r.w / 2;
    card(ctx, r, i === picked);
    fitText(ctx, `${i + 1} · ${s.level.toUpperCase()}`, cx, r.y + 28, r.w - 24, 15, i === picked ? GOLD : DIM, 900);
    drawSkipFace(ctx, cx, r.y + 72, 28, 1, i === picked ? 0.8 : 0.1, s.style !== 'Finesse');
    fitText(ctx, s.name, cx, r.y + 132, r.w - 24, 20, INK, 800);
    fitText(ctx, s.style, cx, r.y + 156, r.w - 24, 15, GOLD, 700);
    fitText(ctx, s.motto, cx, r.y + 180, r.w - 24, 15, INK, 600);
  });
  const e = MENU.ends;
  card(ctx, e, false);
  fitText(ctx, `4 · MATCH: ${opts.ends} ENDS`, e.x + e.w / 2, e.y + 42, e.w - 28, 22, INK, 900);
  fitText(ctx, 'Press 4 or click to change: 2 · 4 · 6 · 8 ends', e.x + e.w / 2, e.y + 74, e.w - 28, 15, DIM, 700);
  if (problemCount) {
    const q = MENU.problems;
    card(ctx, q, false);
    fitText(ctx, '5 · LAST-STONE PROBLEMS', q.x + q.w / 2, q.y + 42, q.w - 28, 22, INK, 900);
    fitText(ctx, `${problemCount} positions, your hammer, one stone: score two, blank it…`, q.x + q.w / 2, q.y + 74, q.w - 28, 15, DIM, 700);
  }
  const st = MENU.start;
  fitText(ctx, 'Press Enter or click the ice to start the match', mid, st.y + 40, st.w - 20, 24, GOLD, 900);
  fitText(ctx, 'You throw Red. The rival has the hammer in the first end.', mid, st.y + 74, st.w - 20, 16, INK, 700);
}
