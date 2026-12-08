# Golden Hour Strikers

[![make.fun](https://make.fun/badge.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![bounty](https://make.fun/bounty/best-soccer-game-20261207-1600/badge.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![entry](https://make.fun/entry/badge.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**The Golden Hour Cup quarter-final, under a low orange sun.** A top-down
2D arcade soccer match — 5v5, two minutes on the clock, Crimson against
Navy — played like a live TV broadcast: named players, a full XI on each
side, live stats, a commentary box that narrates every minute, and a
Momentum system that can set a team on fire.

Bounty: [Make the best soccer game — best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600)

## The match

Crimson attack the right-hand goal, Navy the left. Two minutes, then full
time. Goals flash a GOAL! banner with the scorer and the minute, a REPLAY
tag, confetti and a roaring crowd. The team that concedes kicks off again.

### The squads

| Crimson (sunset red) | | Navy (deep sea blue) | |
|---|---|---|---|
| 1 SOL Ashford | GK | 1 TIDE Halvorsen | GK |
| 2 FLINT Marlowe | DF | 2 REEF Calder | DF |
| 3 AMBER Vale | DF | 3 DUSK Moreau | DF |
| 7 EMBER Quinn | MF | 8 STORM Iversen | MF |
| 9 BLAZE Okafor | FW | 10 NOCTIS Ferreira | FW |

Every player has a name, a number and a position, shown above them on the
pitch and in the XI panels at the sides. Players are drawn as small
humanoid figures — head, kit torso, shorts, running boots, a facing
direction and a run bob — with a stamina bar underneath when they sprint.

## The Momentum system

String passes together and Momentum builds: +7 per completed pass, +5 per
tackle, +20 per goal. The meter for each team sits in the top bar. Fill it
to 100 and the team is **ON FIRE** for twelve seconds: shots fly 35%
faster, the ball leaves a trail of flame, and the players glow. Momentum
cools slowly when the move breaks down, so it rewards shaping a move
rather than chasing the ball.

## Controls

| Key | Action |
|---|---|
| WASD / arrow keys | Move the controlled player (gold ring) |
| Hold Space | Charge a shot — release to strike (longer hold, harder shot) |
| X | Pass to the most open teammate — or switch control when defending |
| Shift | Sprint (drains stamina; under 20% the legs go heavy) |
| M | Mute / unmute |
| P | Pause |
| R | Play again after full time |

Mouse: click the mute button, the AMATEUR / PRO / LEGEND difficulty
buttons, or PLAY AGAIN on the full-time screen. Everything also works
from the keyboard alone.

## What the AI does

Teammates hold a formation that slides toward the ball, push into
supporting spots when their side has it, and lay the ball off when
pressed. Opponents press the carrier in ones or twos, mark the nearest
threat, and shoot when they are in range. Goalkeepers patrol the goal
line, track the ball, and dive at shots heading for the mouth. Difficulty
changes the AI's speed, how many press, and how far out they shoot.

## Sound

All sound is synthesized live with WebAudio — no audio files. A whistle
for kick-off and full time, a thump for every kick, a crowd cheer for
goals and saves, and a soft crowd murmur underneath it all. M mutes
everything.

## Live stats

The strip under the scoreboard is alive: shots, completed passes,
tackles, saves and possession update as the match is played, and the
full-time screen repeats them with the final Momentum of both teams.
Shots count every strike; saves count only when a keeper holds a real
shot.

## Tech

Static HTML + JavaScript on one canvas, no libraries, no network
requests, no build step. Open `game/index.html` in desktop Chrome, or
serve it locally:

```
node serve.ts
# open http://localhost:8080
```

Hand the entry in with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Screenshots

All four are real renders of the game's own code (headless Chrome,
1280×720):

1. `1-kickoff.jpg` — live kickoff, full broadcast HUD, both XIs.
2. `2-momentum.jpg` — Crimson ON FIRE, Blaze dribbling with a flame trail.
3. `3-goal.jpg` — the ball in the net, GOAL! banner, REPLAY tag, confetti.
4. `4-fulltime.jpg` — full-time screen with final stats and restart.

## License

MIT — see LICENSE.
