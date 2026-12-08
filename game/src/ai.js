// Golden Hour Strikers — team AI.
//
// Teammates hold a formation that slides toward the ball, drift into
// supporting spots, and pass when pressed. Opponents press the carrier,
// mark the nearest threat, and shoot when they are close enough. The
// goalkeeper patrols the goal line and dives at the ball's line when a
// shot is coming. Difficulty scales the AI's top speed and shooting range.

import { PITCH, GOAL_HALF } from './teams.js';
import { dist, angleTo, PLAYER_R } from './physics.js';

export const DIFFICULTY = {
  AMATEUR: { label: 'AMATEUR', aiSpeed: 132, shootRange: 210, pressCount: 1 },
  PRO: { label: 'PRO', aiSpeed: 158, shootRange: 265, pressCount: 2 },
  LEGEND: { label: 'LEGEND', aiSpeed: 182, shootRange: 320, pressCount: 2 },
};

// Where a player wants to stand when their team does not have the ball:
// their home spot, pulled part-way toward the ball.
function supportSpot(player, ball, pull) {
  const tx = player.home[0] + (ball.x - player.home[0]) * pull;
  const ty = player.home[1] + (ball.y - player.home[1]) * pull;
  return { x: tx, y: ty };
}

function walkToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  const step = Math.min(d, speed * dt);
  player.x += (dx / d) * step;
  player.y += (dy / d) * step;
  player.face = Math.atan2(dy, dx);
  player.run += dt * 11;
}

// One AI-controlled outfield player for a single frame.
export function stepOutfield(player, game, dt) {
  const { ball, carrier, difficulty } = game;
  const myGoalX = player.side === 'crimson' ? PITCH.x : PITCH.x + PITCH.w;
  const theirGoalX = player.side === 'crimson' ? PITCH.x + PITCH.w : PITCH.x;
  const speed = difficulty.aiSpeed;

  if (player.pos === 'GK') {
    stepKeeper(player, game, dt);
    return;
  }

  // I have the ball: dribble at their goal, shoot inside range.
  if (carrier === player) {
    const goalDist = Math.abs(theirGoalX - player.x);
    const cy = PITCH.y + PITCH.h / 2;
    if (goalDist < difficulty.shootRange && Math.abs(player.y - cy) < 190) {
      game.tryShoot(player, 0.75 + Math.random() * 0.25);
      return;
    }
    // Pressed hard? Lay it off to the most open teammate.
    const pressers = game.players.filter(
      (p) => p.side !== player.side && p.pos !== 'GK' && dist(p, player) < 70,
    );
    if (pressers.length >= 2 && Math.random() < dt * 2.2) {
      game.tryPass(player);
      return;
    }
    const targetY = PITCH.y + PITCH.h / 2 + (player.y < PITCH.y + PITCH.h / 2 ? 40 : -40);
    walkToward(player, theirGoalX, targetY, speed, dt);
    return;
  }

  // My team has the ball: push up into a supporting spot.
  if (carrier && carrier.side === player.side) {
    const spot = supportSpot(player, ball, 0.55);
    // Forwards stay high, midfielders hover between ball and goal.
    if (player.pos === 'FW') spot.x += player.side === 'crimson' ? 60 : -60;
    walkToward(player, spot.x, spot.y, speed * 0.85, dt);
    return;
  }

  // The other team has it, or the ball is loose: the nearest one or two
  // press, the rest hold a goal-side shape.
  const mates = game.players.filter((p) => p.side === player.side && p.pos !== 'GK');
  const ranked = [...mates].sort((a, b) => dist(a, ball) - dist(b, ball));
  const pressing = ranked.slice(0, difficulty.pressCount).includes(player);
  if (pressing) {
    walkToward(player, ball.x, ball.y, speed, dt);
  } else {
    const spot = supportSpot(player, ball, 0.3);
    const guardX = myGoalX + (player.side === 'crimson' ? 120 : -120);
    walkToward(player, (spot.x + guardX) / 2, spot.y, speed * 0.8, dt);
  }
}

// The keeper shuffles along the goal line tracking the ball, and dives
// when a fast ball is heading for the mouth.
export function stepKeeper(player, game, dt) {
  const { ball } = game;
  const gx = player.side === 'crimson' ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
  const cy = PITCH.y + PITCH.h / 2;
  const trackY = cy + (ball.y - cy) * 0.42;
  const clampedY = Math.max(cy - GOAL_HALF + 8, Math.min(cy + GOAL_HALF - 8, trackY));

  if (player.dive > 0) {
    player.dive -= dt;
    player.y += Math.sign(ball.y - player.y) * 260 * dt;
    player.x = gx + (player.side === 'crimson' ? -8 : 8);
    return;
  }

  const incoming =
    ball.free && Math.hypot(ball.vx, ball.vy) > 240 && Math.abs(ball.x - gx) < 300;
  const headingHere =
    (player.side === 'crimson' && ball.vx < -80) ||
    (player.side === 'navy' && ball.vx > 80);
  if (incoming && headingHere && Math.abs(ball.y - cy) < GOAL_HALF + 30) {
    player.dive = 0.45;
    game.savesPending = player.side;
    return;
  }

  const dy = clampedY - player.y;
  player.y += Math.max(-150 * dt, Math.min(150 * dt, dy));
  player.x = gx;
  player.face = player.side === 'crimson' ? 0 : Math.PI;
  player.run += dt * 4;
}

// Pick the teammate best placed to receive a pass from the passer: the
// most open one ahead of the ball, weighted toward the attacking goal.
export function pickPassTarget(passer, teammates, ball) {
  const forward = passer.side === 'crimson' ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer || mate.pos === 'GK') continue;
    const ahead = (mate.x - passer.x) * forward;
    const open = Math.min(
      ...teammates
        .filter((p) => p.side !== passer.side)
        .map((p) => dist(p, mate)),
    );
    const score = ahead * 0.9 + open * 1.4 + (mate.pos === 'FW' ? 40 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}
