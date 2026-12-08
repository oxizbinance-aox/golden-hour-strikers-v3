// Golden Hour Strikers — everything the eye sees.
//
// One canvas, one fixed 1280x720 stage: a golden-hour pitch with mowing
// stripes and chalk lines, two goals with net mesh, a bouncing crowd,
// humanoid players with names and stamina, a broadcast HUD (scoreboard,
// live stats, Momentum meters, XI panels, live commentary), goal banners
// and the full-time screen. Nothing here loads a file; it is all drawn.

import { PITCH, GOAL_HALF } from './teams.js';

const W = 1280;
const H = 720;
const CY = PITCH.y + PITCH.h / 2;
const BOARDS = ['CHECK FIRST', 'GOLDEN HOUR FC', 'PLAY THE MOMENT', 'STRIKERS CUP'];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawGame(ctx, g) {
  drawBackdrop(ctx, g);
  drawPitch(ctx, g);
  drawCrowd(ctx, g);
  drawBoards(ctx);
  drawBall(ctx, g);
  for (const p of g.players) drawPlayer(ctx, p, g);
  drawConfetti(ctx, g);
  drawTopBar(ctx, g);
  drawStatsStrip(ctx, g);
  drawLineups(ctx, g);
  drawCommentary(ctx, g);
  drawFooter(ctx, g);
  if (g.banner) drawBanner(ctx, g);
  if (g.state === 'fulltime') drawFullTime(ctx, g);
  if (g.paused) drawPaused(ctx);
}

function drawBackdrop(ctx, g) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2b1d0e');
  grad.addColorStop(0.5, '#1c150c');
  grad.addColorStop(1, '#120d07');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Golden-hour wash: warm light falling from the top right.
  const warm = ctx.createRadialGradient(1080, 60, 40, 1080, 60, 900);
  warm.addColorStop(0, 'rgba(255, 190, 90, 0.20)');
  warm.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, W, H);
}

function drawPitch(ctx, g) {
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2a8a44' : '#237a3a';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  // Warm evening tint over the grass.
  const tint = ctx.createLinearGradient(PITCH.x, PITCH.y, PITCH.x + PITCH.w, PITCH.y + PITCH.h);
  tint.addColorStop(0, 'rgba(255, 205, 110, 0.10)');
  tint.addColorStop(1, 'rgba(255, 150, 60, 0.05)');
  ctx.fillStyle = tint;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Chalk lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, CY, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, CY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes.
  for (const left of [true, false]) {
    const x0 = left ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(x0, CY - 130, 150, 260);
    const x1 = left ? PITCH.x : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(x1, CY - 72, 62, 144);
    const sx = left ? PITCH.x + 108 : PITCH.x + PITCH.w - 108;
    ctx.beginPath();
    ctx.arc(sx, CY, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
  // Corner flags.
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  for (const [cx, cy] of [
    [PITCH.x, PITCH.y],
    [PITCH.x + PITCH.w, PITCH.y],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h],
    [PITCH.x, PITCH.y + PITCH.h],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy + (cy < CY ? -16 : 16));
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(cx, cy + (cy < CY ? -16 : 16));
    ctx.lineTo(cx + 9, cy + (cy < CY ? -12 : 12));
    ctx.lineTo(cx, cy + (cy < CY ? -8 : 8));
    ctx.closePath();
    ctx.fill();
  }
  drawGoal(ctx, true, g);
  drawGoal(ctx, false, g);
}

function drawGoal(ctx, left, g) {
  const gx = left ? PITCH.x : PITCH.x + PITCH.w;
  const depth = 26;
  const x0 = left ? gx - depth : gx;
  // Net: pale mesh inside a shallow box behind the line.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x0, CY - GOAL_HALF, depth, GOAL_HALF * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x0 + (depth / 5) * i, CY - GOAL_HALF);
    ctx.lineTo(x0 + (depth / 5) * i, CY + GOAL_HALF);
    ctx.stroke();
  }
  for (let i = 1; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(x0, CY - GOAL_HALF + (GOAL_HALF * 2 / 9) * i);
    ctx.lineTo(x0 + depth, CY - GOAL_HALF + (GOAL_HALF * 2 / 9) * i);
    ctx.stroke();
  }
  // Posts.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(gx - 3, CY - GOAL_HALF - 3, 6, 8);
  ctx.fillRect(gx - 3, CY + GOAL_HALF - 5, 6, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(gx - 2, CY - GOAL_HALF, 4, GOAL_HALF * 2);
}

function drawCrowd(ctx, g) {
  const bounce = g.crowdExcite * 7;
  for (const d of g.crowd) {
    const bob = d.band === 'top' ? Math.sin(g.time * 6 + d.phase) * bounce : 0;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y - Math.abs(bob), 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoards(ctx) {
  const bw = 190;
  const gap = 26;
  const total = BOARDS.length * bw + (BOARDS.length - 1) * gap;
  let x = (W - total) / 2;
  for (let i = 0; i < BOARDS.length; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f4f1e6' : '#ffd166';
    rr(ctx, x, 633, bw, 14, 3);
    ctx.fill();
    text(ctx, BOARDS[i], x + bw / 2, 640.5, 'bold 8.5px "Segoe UI", sans-serif', '#222', 'center');
    x += bw + gap;
  }
}

function drawBall(ctx, g) {
  const b = g.ball;
  // Motion trail: fading ghosts of the last positions.
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    const a = (i / b.trail.length) * 0.28;
    ctx.fillStyle = b.fire > 0 ? `rgba(255, ${140 + i * 4}, 40, ${a})` : `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Soft shadow, offset like a low sun.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(b.x + 5, b.y + 7, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // A Momentum fireball glows orange before the white is drawn.
  if (b.fire > 0) {
    const glow = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 22);
    glow.addColorStop(0, 'rgba(255, 150, 40, 0.85)');
    glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(b.x - 2, b.y - 1, 2.2, 0, Math.PI * 2);
  ctx.arc(b.x + 3, b.y + 2, 1.8, 0, Math.PI * 2);
  ctx.arc(b.x + 1, b.y - 3.5, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPlayer(ctx, p, g) {
  const onFire = g.onFire[p.side] > 0;
  const controlled = g.controlled === p;
  const swing = Math.sin(p.run) * 4.5;
  const px = Math.cos(p.face);
  const py = Math.sin(p.face);
  const ox = -py; // sideways axis, for the feet
  const oy = px;

  // Long soft shadow, low sun from the right.
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(p.x + 6, p.y + 10, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (onFire) {
    ctx.strokeStyle = 'rgba(255, 140, 30, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19 + Math.sin(g.time * 9) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Feet: two dark boots swinging with the run.
  ctx.fillStyle = '#1a1a1a';
  for (const s of [-1, 1]) {
    const fx = p.x + ox * 6 * s + px * swing * s;
    const fy = p.y + oy * 6 * s + py * swing * s + 6;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 3.4, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shorts.
  ctx.fillStyle = '#22242a';
  rr(ctx, p.x - 8, p.y + 1, 16, 8, 3);
  ctx.fill();
  // Torso: the kit, with a trim ring.
  ctx.fillStyle = p.kit;
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 2, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Shirt number.
  text(ctx, String(p.num), p.x, p.y - 1.5, 'bold 10px "Segoe UI", sans-serif', '#fff', 'center');
  // Head, set slightly toward the facing direction.
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(p.x + px * 3, p.y - 13 + py * 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1c10';
  ctx.beginPath();
  ctx.arc(p.x + px * 3, p.y - 15 + py * 2, 6, Math.PI, Math.PI * 2);
  ctx.fill();
  // Facing tick.
  ctx.fillStyle = p.trim;
  ctx.beginPath();
  ctx.moveTo(p.x + px * 15, p.y + py * 15);
  ctx.lineTo(p.x + px * 9 - py * 4, p.y + py * 9 + px * 4);
  ctx.lineTo(p.x + px * 9 + py * 4, p.y + py * 9 - px * 4);
  ctx.closePath();
  ctx.fill();

  // Name label above the player, always readable.
  outlineText(ctx, `${p.name} ${p.num}`, p.x, p.y - 26, 'bold 10px "Segoe UI", sans-serif', '#fff');

  // Stamina bar under the controlled player, and under anyone sprinting.
  if (controlled || p.sprinting) {
    const w = 30;
    const x = p.x - w / 2;
    const y = p.y + 16;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    rr(ctx, x - 1, y - 1, w + 2, 6, 3);
    ctx.fill();
    ctx.fillStyle = p.stamina > 40 ? '#7ee787' : p.stamina > 20 ? '#ffd166' : '#ff6b6b';
    rr(ctx, x, y, Math.max(0, (w * p.stamina) / 100), 4, 2);
    ctx.fill();
  }
  // Controlled-player ring.
  if (controlled) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 17, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Charge meter while winding up a shot.
  if (controlled && g.charge > 0.02) {
    const w = 44;
    const x = p.x - w / 2;
    const y = p.y - 40;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    rr(ctx, x - 1, y - 1, w + 2, 8, 4);
    ctx.fill();
    ctx.fillStyle = g.charge > 0.75 ? '#ff5d5d' : '#ffd166';
    rr(ctx, x, y, w * g.charge, 6, 3);
    ctx.fill();
  }
}

function drawConfetti(ctx, g) {
  for (const c of g.confetti) {
    ctx.fillStyle = c.color;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillRect(-3, -2, 6, 4);
    ctx.restore();
  }
}

function drawTopBar(ctx, g) {
  ctx.fillStyle = 'rgba(12, 14, 18, 0.92)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 56, W, 2);
  // Wordmark + competition context.
  text(ctx, 'GOLDEN HOUR STRIKERS', 18, 20, 'bold 17px "Segoe UI", sans-serif', '#ffd166');
  text(ctx, 'GOLDEN HOUR CUP · Quarter-final', 18, 40, '11px "Segoe UI", sans-serif', '#cfc8b8');
  // Scoreboard, dead centre.
  const cx = W / 2;
  rr(ctx, cx - 190, 8, 380, 40, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.fillStyle = '#e63946';
  rr(ctx, cx - 178, 16, 34, 24, 4);
  ctx.fill();
  text(ctx, 'CRI', cx - 161, 28.5, 'bold 12px "Segoe UI", sans-serif', '#fff', 'center');
  ctx.fillStyle = '#1d3557';
  rr(ctx, cx + 144, 16, 34, 24, 4);
  ctx.fill();
  text(ctx, 'NAV', cx + 161, 28.5, 'bold 12px "Segoe UI", sans-serif', '#fff', 'center');
  text(ctx, `${g.score.crimson} — ${g.score.navy}`, cx, 23, 'bold 20px "Segoe UI", monospace', '#fff', 'center');
  // Clock sits under the score inside the same chip.
  text(ctx, g.clockText, cx, 41, 'bold 11px "Segoe UI", monospace', '#ffd166', 'center');
  // Momentum meters, right of the scoreboard.
  drawMomentum(ctx, cx + 210, 14, 'crimson', g);
  drawMomentum(ctx, cx + 210, 34, 'navy', g);
  // Mute button, top right.
  rr(ctx, W - 52, 10, 36, 36, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, g.muted ? 'MUTE' : 'SOUND', W - 34, 29, 'bold 9px "Segoe UI", sans-serif', '#fff', 'center');
}

function drawMomentum(ctx, x, y, side, g) {
  const label = side === 'crimson' ? 'CRI' : 'NAV';
  const color = side === 'crimson' ? '#e63946' : '#4a90e2';
  const hot = g.onFire[side] > 0;
  text(ctx, 'MOMENTUM', x, y + 1, 'bold 8px "Segoe UI", sans-serif', '#9a938a');
  text(ctx, label, x + 62, y + 1, 'bold 8px "Segoe UI", sans-serif', color);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x + 82, y - 4, 110, 9, 4);
  ctx.fill();
  const w = (110 * g.momentum[side]) / 100;
  ctx.fillStyle = hot ? '#ff8c1e' : color;
  if (w > 1) {
    rr(ctx, x + 82, y - 4, w, 9, 4);
    ctx.fill();
  }
  text(ctx, hot ? 'ON FIRE!' : `${Math.round(g.momentum[side])}`, x + 200, y + 1, 'bold 9px "Segoe UI", sans-serif', hot ? '#ff8c1e' : '#fff');
}

function drawStatsStrip(ctx, g) {
  ctx.fillStyle = 'rgba(20, 22, 18, 0.95)';
  ctx.fillRect(0, 58, W, 24);
  const s = g.stats;
  const cells = [
    `SHOTS  ${s.shots.crimson}–${s.shots.navy}`,
    `PASSES  ${s.passesOk.crimson}–${s.passesOk.navy}`,
    `TACKLES  ${s.tackles.crimson}–${s.tackles.navy}`,
    `SAVES  ${s.saves.crimson}–${s.saves.navy}`,
    `POSSESSION  ${s.poss.crimson}%–${s.poss.navy}%`,
  ];
  let x = 22;
  for (const c of cells) {
    text(ctx, c, x, 70, 'bold 11px "Segoe UI", sans-serif', '#e8e2d4');
    x += ctx.measureText(c).width + 34;
  }
  const right = `DIFFICULTY: ${g.difficulty.label}   ·   M mute   ·   P pause`;
  text(ctx, right, W - 22, 70, '11px "Segoe UI", sans-serif', '#9a938a', 'right');
}

function drawLineups(ctx, g) {
  drawLineup(ctx, 10, 'crimson', 'CRIMSON XI', g);
  drawLineup(ctx, W - 152, 'navy', 'NAVY XI', g);
}

function drawLineup(ctx, x, side, title, g) {
  const color = side === 'crimson' ? '#e63946' : '#4a90e2';
  ctx.fillStyle = 'rgba(8, 12, 10, 0.78)';
  rr(ctx, x, 108, 142, 148, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(x + 10, 120, 4, 16);
  text(ctx, title, x + 20, 128, 'bold 12px "Segoe UI", sans-serif', '#fff');
  const rows = g.players.filter((p) => p.side === side);
  let y = 152;
  for (const p of rows) {
    const active = g.controlled === p;
    if (active) {
      ctx.fillStyle = 'rgba(255, 209, 102, 0.18)';
      rr(ctx, x + 6, y - 9, 130, 18, 4);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + 18, y, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(p.num), x + 18, y + 0.5, 'bold 9px "Segoe UI", sans-serif', '#fff', 'center');
    text(ctx, p.name, x + 32, y, 'bold 11px "Segoe UI", sans-serif', active ? '#ffd166' : '#f0ead9');
    text(ctx, p.pos, x + 132, y, '10px "Segoe UI", sans-serif', '#9a938a', 'right');
    y += 20;
  }
}

function drawCommentary(ctx, g) {
  ctx.fillStyle = 'rgba(8, 12, 10, 0.82)';
  rr(ctx, 10, 652, 760, 58, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, '● LIVE COMMENTARY', 22, 665, 'bold 10px "Segoe UI", sans-serif', '#ffd166');
  const lines = g.commentary.slice(-2);
  let y = 682;
  for (const line of lines) {
    text(ctx, `${line.min}' — ${line.text}`, 22, y, '12px "Segoe UI", sans-serif', '#f0ead9');
    y += 17;
  }
}

function drawFooter(ctx, g) {
  const c = g.controlled;
  const right = 1270;
  text(ctx, `CONTROLLED: ${c ? `${c.name} #${c.num} · ${c.pos}` : '—'}`, right, 664, 'bold 11px "Segoe UI", sans-serif', '#fff', 'right');
  text(ctx, `STAMINA ${c ? Math.round(c.stamina) : 0}%  ·  SPRINT: SHIFT  ·  SHOOT: hold SPACE  ·  PASS / SWITCH: X`, right, 682, '11px "Segoe UI", sans-serif', '#cfc8b8', 'right');
  const diffs = ['AMATEUR', 'PRO', 'LEGEND'];
  let x = 806;
  for (const d of diffs) {
    const active = g.difficulty.label === d;
    ctx.fillStyle = active ? '#ffd166' : 'rgba(255,255,255,0.10)';
    rr(ctx, x, 696, 74, 16, 4);
    ctx.fill();
    text(ctx, d, x + 37, 704.5, 'bold 9px "Segoe UI", sans-serif', active ? '#222' : '#ddd', 'center');
    x += 80;
  }
}

function drawBanner(ctx, g) {
  const b = g.banner;
  const cx = W / 2;
  const alpha = Math.min(1, b.timer * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (b.kind === 'goal') {
    ctx.fillStyle = 'rgba(10, 10, 10, 0.55)';
    ctx.fillRect(0, 250, W, 150);
    text(ctx, 'GOAL!', cx, 300, 'bold 64px "Segoe UI", sans-serif', '#ffd166', 'center');
    text(ctx, b.text, cx, 348, 'bold 20px "Segoe UI", sans-serif', '#fff', 'center');
    ctx.fillStyle = '#e63946';
    rr(ctx, cx - 52, 366, 104, 22, 5);
    ctx.fill();
    text(ctx, '◉ REPLAY', cx, 377.5, 'bold 12px "Segoe UI", sans-serif', '#fff', 'center');
  } else {
    // A thin toast high on the pitch, clear of the ball and the players.
    ctx.fillStyle = 'rgba(10, 10, 10, 0.5)';
    rr(ctx, cx - 190, 130, 380, 52, 10);
    ctx.fill();
    text(ctx, b.text, cx, 157, 'bold 22px "Segoe UI", sans-serif', '#ffd166', 'center');
  }
  ctx.restore();
}

function drawFullTime(ctx, g) {
  ctx.fillStyle = 'rgba(8, 8, 10, 0.72)';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  ctx.fillStyle = 'rgba(16, 18, 22, 0.97)';
  rr(ctx, cx - 300, 130, 600, 430, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'FULL TIME', cx, 168, 'bold 34px "Segoe UI", sans-serif', '#ffd166', 'center');
  const win = g.score.crimson > g.score.navy;
  const draw = g.score.crimson === g.score.navy;
  text(ctx, draw ? 'A hard-fought draw under the lights.' : win ? 'Crimson take the quarter-final!' : 'Navy steal it at the death.', cx, 200, '15px "Segoe UI", sans-serif', '#e8e2d4', 'center');
  text(ctx, `CRIMSON  ${g.score.crimson} — ${g.score.navy}  NAVY`, cx, 248, 'bold 30px "Segoe UI", monospace', '#fff', 'center');
  const s = g.stats;
  const rows = [
    ['Shots', s.shots.crimson, s.shots.navy],
    ['Passes completed', s.passesOk.crimson, s.passesOk.navy],
    ['Tackles', s.tackles.crimson, s.tackles.navy],
    ['Saves', s.saves.crimson, s.saves.navy],
    ['Possession %', `${s.poss.crimson}%`, `${s.poss.navy}%`],
    ['Momentum (final)', Math.round(g.momentum.crimson), Math.round(g.momentum.navy)],
  ];
  let y = 300;
  for (const [label, a, b] of rows) {
    text(ctx, label, cx - 210, y, '13px "Segoe UI", sans-serif', '#cfc8b8');
    text(ctx, String(a), cx - 10, y, 'bold 14px "Segoe UI", sans-serif', '#e63946', 'right');
    text(ctx, String(b), cx + 10, y, 'bold 14px "Segoe UI", sans-serif', '#4a90e2');
    y += 26;
  }
  ctx.fillStyle = '#ffd166';
  rr(ctx, cx - 110, 496, 220, 42, 8);
  ctx.fill();
  text(ctx, 'PLAY AGAIN  (R)', cx, 517.5, 'bold 15px "Segoe UI", sans-serif', '#222', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED — press P to resume', W / 2, H / 2, 'bold 26px "Segoe UI", sans-serif', '#fff', 'center');
}
