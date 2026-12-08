// Golden Hour Strikers — team rosters and kickoff shapes.
//
// Two five-a-side squads. Every player carries a shirt number, a short
// display name, a position (GK / DF / MF / FW) and a home spot on the pitch.
// Crimson wear sunset red and attack the right-hand goal; Navy wear deep
// sea blue and attack the left-hand goal. Names are original.

export const PITCH = { x: 40, y: 96, w: 1200, h: 536 };
export const GOAL_HALF = 70; // half the height of a goal mouth, in pixels

export function makeRoster(side) {
  if (side === 'crimson') {
    return [
      { id: 'C1', num: 1, name: 'SOL', full: 'Sol Ashford', pos: 'GK', kit: '#e63946', trim: '#ffd166', skin: '#f2c89b', home: [70, 268] },
      { id: 'C2', num: 2, name: 'FLINT', full: 'Flint Marlowe', pos: 'DF', kit: '#e63946', trim: '#ffd166', skin: '#c98d5f', home: [290, 150] },
      { id: 'C3', num: 3, name: 'AMBER', full: 'Amber Vale', pos: 'DF', kit: '#e63946', trim: '#ffd166', skin: '#f2c89b', home: [290, 386] },
      { id: 'C7', num: 7, name: 'EMBER', full: 'Ember Quinn', pos: 'MF', kit: '#e63946', trim: '#ffd166', skin: '#e8b88a', home: [470, 268] },
      { id: 'C9', num: 9, name: 'BLAZE', full: 'Blaze Okafor', pos: 'FW', kit: '#e63946', trim: '#ffd166', skin: '#8a5a3b', home: [520, 268] },
    ];
  }
  return [
    { id: 'N1', num: 1, name: 'TIDE', full: 'Tide Halvorsen', pos: 'GK', kit: '#1d3557', trim: '#7fd1ff', skin: '#f2c89b', home: [1130, 268] },
    { id: 'N2', num: 2, name: 'REEF', full: 'Reef Calder', pos: 'DF', kit: '#1d3557', trim: '#7fd1ff', skin: '#8a5a3b', home: [910, 150] },
    { id: 'N3', num: 3, name: 'DUSK', full: 'Dusk Moreau', pos: 'DF', kit: '#1d3557', trim: '#7fd1ff', skin: '#e8b88a', home: [910, 386] },
    { id: 'N8', num: 8, name: 'STORM', full: 'Storm Iversen', pos: 'MF', kit: '#1d3557', trim: '#7fd1ff', skin: '#c98d5f', home: [730, 268] },
    { id: 'N10', num: 10, name: 'NOCTIS', full: 'Noctis Ferreira', pos: 'FW', kit: '#1d3557', trim: '#7fd1ff', skin: '#f2c89b', home: [680, 268] },
  ];
}

// A deterministic little random source so the crowd and the scatter of
// loose balls look the same on every load with the same seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fresh per-player match state, built from a roster row.
export function spawnPlayer(row, side) {
  return {
    ...row,
    side,
    x: row.home[0],
    y: row.home[1],
    vx: 0,
    vy: 0,
    face: side === 'crimson' ? 0 : Math.PI, // radians; 0 faces right
    run: Math.random() * 6,
    stamina: 100,
    sprinting: false,
    hasBall: false,
    dive: 0, // goalkeeper dive timer, 0 = not diving
  };
}

export function otherSide(side) {
  return side === 'crimson' ? 'navy' : 'crimson';
}
