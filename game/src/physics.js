// Golden Hour Strikers — ball and player physics.
//
// The ball rolls with friction, bounces off the touchlines, and only the
// goal mouths let it through. Players run, dribble, tackle, pass and shoot;
// a charged shot flies faster and carries a trail. All speeds are tuned
// for a 60 Hz update step.

import { PITCH, GOAL_HALF } from './teams.js';

export const BALL_R = 7;
export const PLAYER_R = 13;
export const BASE_SPEED = 165; // pixels per second, a fit player jogging
export const SPRINT_SPEED = 235;
export const TIRED_SPEED = 125; // below 20 stamina the legs go heavy

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    trail: [], // recent positions, for the motion trail
    fire: 0, // >0 while the ball carries a Momentum fire trail
    lastTouch: 'crimson',
    free: true, // not glued to a dribbler
  };
}

export function clampToPitch(p, margin) {
  const m = margin ?? PLAYER_R;
  p.x = Math.max(PITCH.x + m, Math.min(PITCH.x + PITCH.w - m, p.x));
  p.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.h - m, p.y));
}

function inMouth(y) {
  const cy = PITCH.y + PITCH.h / 2;
  return Math.abs(y - cy) <= GOAL_HALF;
}

// Move the ball one step. Returns 'crimson' when Crimson score, 'navy'
// when Navy score, or null when play goes on.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(0.4, dt); // rolling friction
  ball.vy *= Math.pow(0.4, dt);
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
  if (ball.fire > 0) ball.fire -= dt;

  const cy = PITCH.y + PITCH.h / 2;
  // Goal mouths: the ball may cross the line inside the mouth.
  if (ball.x - BALL_R <= PITCH.x && inMouth(ball.y)) return 'navy';
  if (ball.x + BALL_R >= PITCH.x + PITCH.w && inMouth(ball.y)) return 'crimson';
  // Walls everywhere else: bounce, with a little energy lost.
  if (ball.x - BALL_R < PITCH.x) {
    ball.x = PITCH.x + BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.72;
  }
  if (ball.x + BALL_R > PITCH.x + PITCH.w) {
    ball.x = PITCH.x + PITCH.w - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.72;
  }
  if (ball.y - BALL_R < PITCH.y) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.72;
  }
  if (ball.y + BALL_R > PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.72;
  }
  return null;
}

// Kick the ball from (x, y) toward an angle with a given speed.
export function kickBall(ball, x, y, angle, speed, side, onFire) {
  ball.x = x + Math.cos(angle) * (PLAYER_R + BALL_R + 2);
  ball.y = y + Math.sin(angle) * (PLAYER_R + BALL_R + 2);
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.free = true;
  ball.lastTouch = side;
  ball.trail.length = 0;
  if (onFire) ball.fire = 1.1;
}

// A loose ball is picked up by the first player close enough to it.
export function pickupBall(ball, players) {
  if (!ball.free) return null;
  for (const p of players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < PLAYER_R + BALL_R + 3) {
      ball.free = false;
      ball.vx = 0;
      ball.vy = 0;
      ball.lastTouch = p.side;
      p.hasBall = true;
      return p;
    }
  }
  return null;
}

// The carrier dribbles: the ball sits a step ahead in the facing direction.
// The trail only records real movement, so a standing dribbler does not
// collapse a seeded trail into a single dot.
export function dribbleBall(ball, carrier) {
  ball.x = carrier.x + Math.cos(carrier.face) * (PLAYER_R + 4);
  ball.y = carrier.y + Math.sin(carrier.face) * (PLAYER_R + 4);
  const last = ball.trail[ball.trail.length - 1];
  if (!last || Math.hypot(ball.x - last.x, ball.y - last.y) > 3) {
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 14) ball.trail.shift();
  }
}

// A defender close to the carrier can win the ball with a tackle.
export function tryTackle(carrier, defenders) {
  for (const d of defenders) {
    if (d.pos === 'GK') continue;
    const dist = Math.hypot(d.x - carrier.x, d.y - carrier.y);
    if (dist < PLAYER_R + 12) {
      carrier.hasBall = false;
      d.hasBall = true;
      return d;
    }
  }
  return null;
}

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function angleTo(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

// Aim a shot from a player at the goal they attack, with a little spread
// toward the far post so shots do not all fly at the keeper's chest.
export function shotAngle(player, side) {
  const cy = PITCH.y + PITCH.h / 2;
  const gx = side === 'crimson' ? PITCH.x + PITCH.w : PITCH.x;
  const spread = (player.y - cy) / PITCH.h; // -0.5..0.5 across the pitch
  const targetY = cy + (spread >= 0 ? 1 : -1) * GOAL_HALF * 0.55;
  return Math.atan2(targetY - player.y, gx - player.x);
}
