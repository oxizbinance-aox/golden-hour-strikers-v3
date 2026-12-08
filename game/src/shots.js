// Golden Hour Strikers — screenshot presets.
//
// The four dossier screenshots are real renders of the game code. A query
// string picks a frozen moment so headless Chrome can capture it:
//   ?shot=kickoff   live kickoff, full broadcast HUD, ball on the spot
//   ?shot=momentum  Crimson ON FIRE, Blaze dribbling with a fire trail
//   ?shot=goal      the ball in the net, GOAL! banner, REPLAY tag, confetti
//   ?shot=fulltime  the full-time screen with final stats
// With no query the game simply starts at kickoff and plays.

import { PITCH } from './teams.js';

export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  return q.get('shot') || '';
}

function seedStats(g, shots, passes, tackles, saves, possC) {
  g.stats.shots.crimson = shots[0];
  g.stats.shots.navy = shots[1];
  g.stats.passesOk.crimson = passes[0];
  g.stats.passesOk.navy = passes[1];
  g.stats.passesAtt.crimson = passes[0] + 2;
  g.stats.passesAtt.navy = passes[1] + 2;
  g.stats.tackles.crimson = tackles[0];
  g.stats.tackles.navy = tackles[1];
  g.stats.saves.crimson = saves[0];
  g.stats.saves.navy = saves[1];
  g.stats.poss.crimson = possC;
  g.stats.poss.navy = 100 - possC;
  // Possession percentages are recomputed from time every frame, so the
  // time shares must match the seeded split or the strip snaps to 100–0.
  g.possTime.crimson = possC;
  g.possTime.navy = 100 - possC;
}

function say(g, min, text) {
  g.commentary.push({ min, text });
}

export function applyShotPreset(g, name) {
  const cy = PITCH.y + PITCH.h / 2;
  if (name === 'kickoff') {
    g.clock = 117;
    g.elapsed = 3;
    g.momentum.crimson = 22;
    g.momentum.navy = 14;
    seedStats(g, [1, 0], [5, 4], [1, 1], [0, 0], 54);
    say(g, 1, 'Welcome to the Golden Hour Cup quarter-final!');
    say(g, 2, 'Ember Quinn takes the kick-off for Crimson.');
    g.banner = { kind: 'toast', text: 'KICK OFF — GOLDEN HOUR CUP', timer: 8 };
    g.paused = false;
    return;
  }
  if (name === 'momentum') {
    g.clock = 47;
    g.elapsed = 73;
    g.momentum.crimson = 100;
    g.momentum.navy = 41;
    g.onFire.crimson = 12;
    seedStats(g, [6, 3], [24, 19], [7, 5], [2, 3], 57);
    const blaze = g.players.find((p) => p.id === 'C9');
    const ember = g.players.find((p) => p.id === 'C7');
    const storm = g.players.find((p) => p.id === 'N8');
    const dusk = g.players.find((p) => p.id === 'N3');
    blaze.x = 830;
    blaze.y = cy - 30;
    blaze.face = 0;
    blaze.run = 2;
    blaze.hasBall = true;
    g.carrier = blaze;
    g.controlled = blaze;
    g.ball.free = false;
    g.ball.x = blaze.x + 18;
    g.ball.y = blaze.y;
    g.ball.fire = 1.1;
    for (let i = 0; i < 12; i++) {
      g.ball.trail.push({ x: blaze.x - i * 14, y: blaze.y + Math.sin(i) * 3 });
    }
    ember.x = 700;
    ember.y = cy + 90;
    storm.x = 930;
    storm.y = cy - 95;
    dusk.x = 990;
    dusk.y = cy + 30;
    say(g, 56, 'Crimson have strung ten passes together — the crowd is roaring.');
    say(g, 58, "Momentum is FULL — Blaze Okafor is ON FIRE down the right!");
    g.banner = null;
    return;
  }
  if (name === 'goal') {
    g.clock = 61;
    g.elapsed = 59;
    g.score.crimson = 1;
    g.score.navy = 0;
    g.momentum.crimson = 68;
    g.momentum.navy = 33;
    seedStats(g, [5, 2], [18, 15], [6, 4], [1, 2], 55);
    g.ball.x = PITCH.x + PITCH.w - 12;
    g.ball.y = cy + 8;
    g.ball.vx = 0;
    g.ball.vy = 0;
    g.ball.free = true;
    g.ball.trail.length = 0;
    const blaze = g.players.find((p) => p.id === 'C9');
    blaze.x = PITCH.x + PITCH.w - 150;
    blaze.y = cy - 40;
    blaze.face = 0;
    blaze.run = 4;
    // Spread the Navy shape so no two name labels collide in the frame.
    const storm = g.players.find((p) => p.id === 'N8');
    storm.x = 800;
    storm.y = cy - 130;
    const noctis = g.players.find((p) => p.id === 'N10');
    noctis.x = 700;
    noctis.y = cy + 110;
    g.carrier = null;
    g.crowdExcite = 1;
    const colors = ['#ffd166', '#e63946', '#7ee787', '#7fd1ff', '#ff8c1e'];
    for (let i = 0; i < 130; i++) {
      g.confetti.push({
        x: 420 + Math.random() * 440,
        y: 180 + Math.random() * 120,
        vx: (Math.random() - 0.5) * 120,
        vy: 40 + Math.random() * 90,
        rot: Math.random() * 6,
        color: colors[i % colors.length],
        life: 5,
      });
    }
    say(g, 32, 'Ember Quinn slides it through to Blaze Okafor...');
    say(g, 34, 'GOAL! Blaze Okafor curls it into the far corner!');
    g.banner = { kind: 'goal', text: 'BLAZE OKAFOR  ·  34’  ·  CRIMSON 1–0 NAVY', timer: 30 };
    g.state = 'goal';
    g.goalTimer = 30;
    // Freeze the moment for the screenshot: no kickoff reset, no fade.
    g.frozen = true;
    return;
  }
  if (name === 'fulltime') {
    g.clock = 0;
    g.elapsed = 120;
    g.score.crimson = 2;
    g.score.navy = 1;
    g.momentum.crimson = 74;
    g.momentum.navy = 58;
    seedStats(g, [9, 6], [41, 35], [11, 9], [3, 4], 54);
    say(g, 78, 'GOAL! Ember Quinn heads home at the far post — 2–1!');
    say(g, 90, 'Full time! Crimson are through to the semi-final.');
    g.banner = null;
    g.state = 'fulltime';
    return;
  }
}
