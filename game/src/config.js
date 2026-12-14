// EMBERFALL — board layout, terrain rules and the unit roster.
export const COLS = 11;
export const ROWS = 8;
export const TILE = 64;
export const BOARD_X = 24;
export const BOARD_Y = 112;

// . meadow   r cover rock (blocks)   h high ground   w tide pool (cost 2)
// ^ ember vent (burns)   ~ ash channel (blocks)   b lantern bridge
export const MAP_ROWS = [
  '.....r..h..',
  '.w....^^...',
  '..r......r.',
  '~~~~bb~~~~~',
  '.h...^^..w.',
  '...r....r..',
  '..w....h...',
  '....r......',
];

export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, hit: 0 },
  r: { name: 'Cover rock', cost: 99, def: 0, hit: 0, blocks: true },
  h: { name: 'High ground', cost: 1, def: 1, hit: 10, atk: 2 },
  w: { name: 'Tide pool', cost: 2, def: 2, hit: -5 },
  '^': { name: 'Ember vent', cost: 1, def: 0, hit: 0, burn: 3 },
  '~': { name: 'Ash channel', cost: 99, def: 0, hit: 0, blocks: true },
  b: { name: 'Lantern bridge', cost: 1, def: 1, hit: 5 },
};

export const CLASSES = {
  warden: {
    title: 'Warden', name: 'Bram', hp: 34, atk: 11, def: 5, mov: 4, rng: 1, spd: 5,
    color: '#f2b04e', dark: '#8a5518', ability: 'Shield Wall',
    abilityText: 'Gain 8 shield; adjacent allies gain 4.',
    blurb: 'Melee tank. Holds the bridge.',
  },
  archer: {
    title: 'Ember Archer', name: 'Sera', hp: 22, atk: 10, def: 2, mov: 4, rng: 3, spd: 8,
    color: '#ff7a59', dark: '#93331d', ability: 'Ember Volley',
    abilityText: 'Hit a foe at range 4 for 6 and set it burning.',
    blurb: 'Ranged. Loves high ground.',
  },
  tidecaller: {
    title: 'Tidecaller', name: 'Nami', hp: 24, atk: 7, def: 3, mov: 4, rng: 2, spd: 6,
    color: '#4fd8c8', dark: '#17665e', ability: 'Lantern Mend',
    abilityText: 'Heal an ally in range 3 for 11 HP.',
    blurb: 'Healer. Keeps lanterns lit.',
  },
  runner: {
    title: 'Spark Runner', name: 'Pip', hp: 24, atk: 9, def: 3, mov: 6, rng: 1, spd: 11,
    color: '#ffe066', dark: '#96700f', ability: 'Spark Dash',
    abilityText: 'Dash up to 4 extra tiles, then still attack.',
    blurb: 'Fast flanker. Strikes first.',
  },
  husk: {
    title: 'Ash Husk', name: 'Husk', hp: 20, atk: 8, def: 2, mov: 4, rng: 1, spd: 6,
    color: '#b8a6d9', dark: '#4c3a6e', ability: '—', abilityText: '', blurb: 'Wraith infantry.',
  },
  brute: {
    title: 'Cinder Brute', name: 'Brute', hp: 38, atk: 12, def: 4, mov: 3, rng: 1, spd: 3,
    color: '#e05252', dark: '#6e1f1f', ability: '—', abilityText: '', blurb: 'Slow. Hits like a falling bell.',
  },
  spitter: {
    title: 'Ash Spitter', name: 'Spitter', hp: 18, atk: 9, def: 1, mov: 4, rng: 3, spd: 7,
    color: '#9be15d', dark: '#3f641f', ability: '—', abilityText: '', blurb: 'Ranged wraith.',
  },
  shade: {
    title: 'Gloam Shade', name: 'Shade', hp: 18, atk: 10, def: 2, mov: 6, rng: 1, spd: 10,
    color: '#7aa2ff', dark: '#2c3f7a', ability: '—', abilityText: '', blurb: 'Fast. Hunts the back line.',
  },
  hexer: {
    title: 'Hex Lantern', name: 'Hexer', hp: 20, atk: 8, def: 2, mov: 4, rng: 2, spd: 5,
    color: '#ff6ec7', dark: '#7a2458', ability: '—', abilityText: '', blurb: 'Burns what it touches.',
  },
};

// [classKey, team, x, y]
export const DEPLOYMENT = [
  ['runner', 'hero', 6, 6],
  ['archer', 'hero', 2, 6],
  ['tidecaller', 'hero', 3, 7],
  ['warden', 'hero', 4, 5],
  ['shade', 'foe', 8, 1],
  ['spitter', 'foe', 2, 1],
  ['husk', 'foe', 6, 2],
  ['hexer', 'foe', 9, 2],
  ['husk', 'foe', 3, 0],
  ['brute', 'foe', 5, 1],
];
