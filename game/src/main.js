// Golden Hour Strikers — game state, the main loop and the match rules.
//
// A 2:00 match, 5v5, Crimson (the player) against Navy (the AI). The loop
// runs at the display's refresh rate: it moves the controlled player,
// steps the AI, rolls the ball, watches for goals, tracks live stats and
// the Momentum system, and hands every frame to the renderer.

import { makeRoster, spawnPlayer, mulberry32, PITCH, GOAL_HALF } from './teams.js';
import { makeBall, stepBall, kickBall, pickupBall, dribbleBall, tryTackle, dist, shotAngle } from './physics.js';
import { stepOutfield, pickPassTarget, DIFFICULTY } from './ai.js';
import { makeInput } from './input.js';
import { makeSoundBank } from './audio.js';
import { drawGame } from './render.js';
import { shotFromUrl, applyShotPreset } from './shots.js';

const MATCH_SECONDS = 120;
const PASS_SPEED = 430;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const sounds = makeSoundBank();

function crowdDots() {
  const rng = mulberry32(7);
  const colors = ['#ff6b6b', '#ffd166', '#7ee787', '#7fd1ff', '#f4f1e6', '#ff9f5a', '#c084fc'];
  const dots = [];
  for (let x = 6; x < 1280; x += 9) {
    dots.push({ x: x + rng() * 5, y: 85 + rng() * 9, band: 'top', phase: rng() * 6, color: colors[Math.floor(rng() * colors.length)] });
  }
  for (let y = 104; y < 628; y += 9) {
    dots.push({ x: 8 + rng() * 26, y, band: 'side', phase: rng() * 6, color: colors[Math.floor(rng() * colors.length)] });
    dots.push({ x: 1246 + rng() * 26, y, band: 'side', phase: rng() * 6, color: colors[Math.floor(rng() * colors.length)] });
  }
  return dots;
}

function freshStats() {
  const zero = () => ({ crimson: 0, navy: 0 });
  return { shots: zero(), passesAtt: zero(), passesOk: zero(), tackles: zero(), saves: zero(), poss: { crimson: 50, navy: 50 } };
}

export function newGame() {
  const players = [
    ...makeRoster('crimson').map((r) => spawnPlayer(r, 'crimson')),
    ...makeRoster('navy').map((r) => spawnPlayer(r, 'navy')),
  ];
  const g = {
    players,
    ball: makeBall(),
    carrier: null,
    controlled: players.find((p) => p.id === 'C7'),
    score: { crimson: 0, navy: 0 },
    clock: MATCH_SECONDS,
    elapsed: 0,
    time: 0,
    stats: freshStats(),
    momentum: { crimson: 0, navy: 0 },
    onFire: { crimson: 0, navy: 0 },
    commentary: [],
    crowd: crowdDots(),
    crowdExcite: 0,
    confetti: [],
    banner: null,
    state: 'play',
    goalTimer: 0,
    paused: false,
    difficulty: DIFFICULTY.PRO,
    muted: false,
    charge: 0,
    possTime: { crimson: 30, navy: 30 }, // even start; possession drifts from play, not from zero
    pendingPass: null,
    tackleCooldown: 0,
    lastShooter: null,
    savesPending: null,
  };
  g.clockText = '2:00';
  // The AI calls these through the game object (see ai.js).
  g.tryShoot = (player, power01) => tryShoot(g, player, power01);
  g.tryPass = (player) => tryPass(g, player);
  const ember = players.find((p) => p.id === 'C7');
  ember.hasBall = true;
  g.carrier = ember;
  g.ball.free = false;
  dribbleBall(g.ball, ember);
  g.commentary.push({ min: 1, text: 'Welcome to the Golden Hour Cup quarter-final!' });
  return g;
}

const game = newGame();
window.__game = game; // for play-testing from the console
const shotName = shotFromUrl();
if (shotName) applyShotPreset(game, shotName);

function minuteOf(g) {
  return Math.min(90, Math.floor((g.elapsed / MATCH_SECONDS) * 90) + 1);
}

function updateClockText(g) {
  const s = Math.max(0, Math.ceil(g.clock));
  g.clockText = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function say(g, text) {
  g.commentary.push({ min: minuteOf(g), text });
  if (g.commentary.length > 6) g.commentary.shift();
}

function addMomentum(g, side, amount) {
  if (g.onFire[side] > 0) return;
  g.momentum[side] = Math.min(100, g.momentum[side] + amount);
  if (g.momentum[side] >= 100) {
    g.onFire[side] = 12;
    say(g, side === 'crimson' ? 'Crimson are ON FIRE — every shot carries extra heat!' : 'Navy are ON FIRE — Crimson must weather the storm!');
  }
}

function resetKickoff(g, kickingSide) {
  for (const p of g.players) {
    p.x = p.home[0];
    p.y = p.home[1];
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.dive = 0;
    p.face = p.side === 'crimson' ? 0 : Math.PI;
  }
  g.ball = makeBall();
  const kicker = g.players.find((p) => p.id === (kickingSide === 'crimson' ? 'C7' : 'N8'));
  kicker.hasBall = true;
  g.carrier = kicker;
  g.ball.free = false;
  dribbleBall(g.ball, kicker);
  g.pendingPass = null;
  g.state = 'play';
  g.banner = { kind: 'toast', text: 'KICK OFF', timer: 2 };
}

function onGoal(g, scoringSide) {
  const scorer = g.lastShooter;
  g.score[scoringSide] += 1;
  g.lastScorerSide = scoringSide;
  g.state = 'goal';
  g.goalTimer = 3;
  g.crowdExcite = 1;
  addMomentum(g, scoringSide, 20);
  sounds.cheer(true);
  sounds.whistle(1);
  const name = scorer ? `${scorer.name} ${scorer.full.split(' ')[1] || ''}`.trim() : 'a Crimson striker';
  say(g, `GOAL! ${name} scores for ${scoringSide === 'crimson' ? 'Crimson' : 'Navy'}!`);
  g.banner = {
    kind: 'goal',
    text: `${scorer ? scorer.name : ''}  ·  ${minuteOf(g)}’  ·  CRIMSON ${g.score.crimson}–${g.score.navy} NAVY`,
    timer: 3,
  };
  const colors = ['#ffd166', '#e63946', '#7ee787', '#7fd1ff', '#ff8c1e'];
  for (let i = 0; i < 130; i++) {
    g.confetti.push({
      x: 380 + Math.random() * 520,
      y: 150 + Math.random() * 140,
      vx: (Math.random() - 0.5) * 140,
      vy: 30 + Math.random() * 110,
      rot: Math.random() * 6,
      color: colors[i % colors.length],
      life: 3,
    });
  }
}

function tryShoot(g, player, power01) {
  if (g.carrier !== player || g.state !== 'play') return;
  const hot = g.onFire[player.side] > 0;
  const speed = (380 + 430 * power01) * (hot ? 1.35 : 1);
  const angle = shotAngle(player, player.side);
  player.hasBall = false;
  g.carrier = null;
  g.lastShooter = player;
  g.stats.shots[player.side] += 1;
  kickBall(g.ball, player.x, player.y, angle, speed, player.side, hot);
  sounds.kick(0.4 + 0.6 * power01);
}

function tryPass(g, player) {
  if (g.carrier !== player || g.state !== 'play') return;
  const mates = g.players.filter((p) => p.side === player.side);
  const target = pickPassTarget(player, mates, g.ball);
  if (!target) return;
  const angle = Math.atan2(target.y - player.y, target.x - player.x);
  const distTo = dist(player, target);
  player.hasBall = false;
  g.carrier = null;
  g.stats.passesAtt[player.side] += 1;
  g.pendingPass = { target, side: player.side, timer: 0 };
  kickBall(g.ball, player.x, player.y, angle, Math.min(560, 300 + distTo), player.side, false);
  sounds.kick(0.35);
}

function switchControl(g) {
  const mates = g.players
    .filter((p) => p.side === 'crimson' && p.pos !== 'GK')
    .sort((a, b) => dist(a, g.ball) - dist(b, g.ball));
  if (mates.length > 0) g.controlled = mates[0];
}

function stepControlled(g, dt) {
  const p = g.controlled;
  if (!p || g.state !== 'play') return;
  const axis = input.axis();
  const wantSprint = input.sprint && p.stamina > 1 && (axis.x !== 0 || axis.y !== 0);
  let speed = 165;
  if (p.stamina < 20) speed = 125;
  else if (wantSprint) speed = 235;
  p.sprinting = wantSprint;
  if (wantSprint) p.stamina = Math.max(0, p.stamina - 30 * dt);
  else p.stamina = Math.min(100, p.stamina + 11 * dt);
  p.x += axis.x * speed * dt;
  p.y += axis.y * speed * dt;
  if (axis.x !== 0 || axis.y !== 0) {
    p.face = Math.atan2(axis.y, axis.x);
    p.run += dt * 11;
  }
  const m = 13;
  p.x = Math.max(PITCH.x + m, Math.min(PITCH.x + PITCH.w - m, p.x));
  p.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.h - m, p.y));

  // Hold Space to charge a shot; release fires it.
  if (input.charging && g.carrier === p) {
    g.charge = Math.min(1, g.charge + dt / 0.8);
  } else if (g.charge > 0.05 && !input.charging) {
    tryShoot(g, p, g.charge);
    g.charge = 0;
  } else {
    g.charge = 0;
  }
}

function stepBallAndPickups(g, dt) {
  if (g.carrier) {
    dribbleBall(g.ball, g.carrier);
    return;
  }
  const speedBefore = Math.hypot(g.ball.vx, g.ball.vy);
  const goal = stepBall(g.ball, dt);
  if (goal) {
    onGoal(g, goal);
    return;
  }
  const picker = pickupBall(g.ball, g.players);
  if (picker) {
    if (picker.pos === 'GK' && speedBefore > 180) {
      g.stats.saves[picker.side] += 1;
      say(g, `${picker.name} dives and holds it — what a save!`);
      sounds.cheer(false);
    }
    if (g.pendingPass && g.pendingPass.target === picker) {
      g.stats.passesOk[picker.side] += 1;
      addMomentum(g, picker.side, 7);
      g.pendingPass = null;
    } else if (g.pendingPass) {
      g.pendingPass = null;
    }
    g.carrier = picker;
    if (picker.side === 'crimson' && picker.pos !== 'GK') g.controlled = picker;
  }
}

function stepTackles(g, dt) {
  if (!g.carrier) return;
  g.tackleCooldown = Math.max(0, g.tackleCooldown - dt);
  if (g.tackleCooldown > 0) return;
  const carrier = g.carrier;
  const defenders = g.players.filter((p) => p.side !== carrier.side);
  const winner = tryTackle(carrier, defenders);
  if (winner) {
    g.carrier = winner;
    g.stats.tackles[winner.side] += 1;
    addMomentum(g, winner.side, 5);
    g.tackleCooldown = 1;
    say(g, `${winner.name} wins it back with a clean tackle!`);
    sounds.kick(0.3);
    if (winner.side === 'crimson' && winner.pos !== 'GK') g.controlled = winner;
  }
}

function stepConfetti(g, dt) {
  for (const c of g.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 60 * dt;
    c.rot += dt * 3;
    c.life -= dt;
  }
  g.confetti = g.confetti.filter((c) => c.life > 0 && c.y < 720);
}

function handleClicks(g) {
  const click = input.consumeClick();
  if (!click) return;
  sounds.ensure();
  sounds.startBed();
  // Mute button, top right.
  if (click.x >= 1228 && click.x <= 1264 && click.y >= 10 && click.y <= 46) {
    g.muted = sounds.toggleMute();
    return;
  }
  // Difficulty buttons along the footer.
  if (click.y >= 696 && click.y <= 712) {
    const labels = ['AMATEUR', 'PRO', 'LEGEND'];
    for (let i = 0; i < 3; i++) {
      const x0 = 806 + i * 80;
      if (click.x >= x0 && click.x <= x0 + 74) {
        g.difficulty = DIFFICULTY[labels[i]];
        return;
      }
    }
  }
  // Restart after full time.
  if (g.state === 'fulltime' && click.x >= 530 && click.x <= 750 && click.y >= 496 && click.y <= 538) {
    restartMatch();
  }
}

function restartMatch() {
  const fresh = newGame();
  Object.keys(game).forEach((k) => delete game[k]);
  Object.assign(game, fresh);
  // Rebind the AI hooks to THIS object: newGame's closures point at the
  // fresh object, which is discarded after the assign above.
  game.tryShoot = (player, power01) => tryShoot(game, player, power01);
  game.tryPass = (player) => tryPass(game, player);
  if (shotName) applyShotPreset(game, shotName);
  sounds.whistle(2);
}

function update(g, dt) {
  g.time += dt;
  handleClicks(g);
  // A screenshot preset freezes its moment: nothing ticks, nothing moves.
  if (g.frozen) return;
  if (input.mutePressed) {
    input.mutePressed = false;
    g.muted = sounds.toggleMute();
  }
  if (input.pausePressed) {
    input.pausePressed = false;
    if (g.state === 'play') g.paused = !g.paused;
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (g.state === 'fulltime') restartMatch();
  }
  if (g.paused) return;
  if (g.banner) {
    g.banner.timer -= dt;
    if (g.banner.timer <= 0) g.banner = null;
  }
  stepConfetti(g, dt);
  g.crowdExcite = Math.max(0, g.crowdExcite - dt * 0.35);

  if (g.state === 'goal') {
    g.goalTimer -= dt;
    // The team that conceded kicks off again.
    if (g.goalTimer <= 0) resetKickoff(g, g.lastScorerSide === 'crimson' ? 'navy' : 'crimson');
    return;
  }
  if (g.state !== 'play') return;

  g.elapsed += dt;
  g.clock -= dt;
  updateClockText(g);
  if (g.clock <= 0) {
    g.clock = 0;
    updateClockText(g);
    g.state = 'fulltime';
    g.banner = null;
    sounds.whistle(3);
    sounds.cheer(true);
    say(g, 'Full time! What a quarter-final under the golden hour lights.');
    return;
  }

  if (input.passPressed) {
    input.passPressed = false;
    if (g.carrier === g.controlled) tryPass(g, g.controlled);
    else switchControl(g);
  }

  stepControlled(g, dt);
  for (const p of g.players) {
    if (p !== g.controlled) stepOutfield(p, g, dt);
    const m = 13;
    p.x = Math.max(PITCH.x + m, Math.min(PITCH.x + PITCH.w - m, p.x));
    p.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.h - m, p.y));
  }
  stepBallAndPickups(g, dt);
  stepTackles(g, dt);

  if (g.pendingPass) {
    g.pendingPass.timer += dt;
    if (g.pendingPass.timer > 3) g.pendingPass = null;
  }
  // Possession follows the last touch.
  g.possTime[g.ball.lastTouch] += dt;
  const total = g.possTime.crimson + g.possTime.navy;
  if (total > 0) {
    g.stats.poss.crimson = Math.round((g.possTime.crimson / total) * 100);
    g.stats.poss.navy = 100 - g.stats.poss.crimson;
  }
  // Momentum cools slowly; ON FIRE burns down.
  for (const side of ['crimson', 'navy']) {
    if (g.onFire[side] > 0) {
      g.onFire[side] -= dt;
      if (g.onFire[side] <= 0) {
        g.onFire[side] = 0;
        g.momentum[side] = 55;
      }
    } else {
      g.momentum[side] = Math.max(0, g.momentum[side] - 0.4 * dt);
    }
  }
}

// Keep players from standing on top of each other.
function separatePlayers(g) {
  for (let i = 0; i < g.players.length; i++) {
    for (let j = i + 1; j < g.players.length; j++) {
      const a = g.players[i];
      const b = g.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 24) {
        const push = (24 - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(game, dt);
  separatePlayers(game);
  drawGame(ctx, game);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', () => {
  sounds.ensure();
  sounds.startBed();
}, { once: true });
window.addEventListener('pointerdown', () => {
  sounds.ensure();
  sounds.startBed();
}, { once: true });

updateClockText(game);
drawGame(ctx, game);
requestAnimationFrame(frame);
