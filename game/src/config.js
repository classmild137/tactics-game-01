// Ashen Banner — static design data: unit classes, terrain, and the three campaign maps.
// Everything the rules need to know about "what exists" lives here; world.js owns "what happens".

export const COLS = 12;
export const ROWS = 9;

// Terrain: move cost to enter, defense bonus, evasion bonus (hit-chance points), display names.
// Water is impassable to everyone; bridges and forts are the chokepoints the maps are built around.
export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, avoid: 0 },
  'f': { name: 'Pinewood', cost: 2, def: 2, avoid: 15 },
  'h': { name: 'High ground', cost: 2, def: 1, avoid: 5 },
  'w': { name: 'River', cost: 99, def: 0, avoid: 0 },
  'b': { name: 'Stone bridge', cost: 1, def: 0, avoid: 0 },
  'F': { name: 'Old fort', cost: 1, def: 3, avoid: 10, heals: 4 },
  'r': { name: 'Ash road', cost: 1, def: 0, avoid: 0 },
  's': { name: 'Shallows', cost: 2, def: -1, avoid: -10 },
};

// Unit classes. range is [min, max] in Manhattan tiles; healers mend instead of harming.
// Each class has a silhouette the renderer draws differently (see unit-art.js) and a job:
// knights hold ground, cavalry charges, archers and mages strike over the line, clerics sustain.
export const CLASSES = {
  knight:  { label: 'Knight',  hp: 32, atk: 12, def: 6, move: 4, range: [1, 1], hit: 90, crit: 5,
             blurb: 'Armoured anchor. Holds forts and bridges.' },
  spearman:{ label: 'Spearman',hp: 26, atk: 10, def: 4, move: 5, range: [1, 1], hit: 92, crit: 8,
             blurb: 'Brace: +4 damage when countering cavalry.' },
  cavalry: { label: 'Cavalry', hp: 27, atk: 12, def: 4, move: 7, range: [1, 1], hit: 88, crit: 10,
             blurb: 'Charge: +1 damage per 2 tiles ridden.' },
  archer:  { label: 'Archer',  hp: 22, atk: 12, def: 2, move: 5, range: [2, 3], hit: 90, crit: 12,
             blurb: 'Longbow. +1 range standing on high ground.' },
  mage:    { label: 'Mage',    hp: 22, atk: 14, def: 1, move: 4, range: [1, 2], hit: 86, crit: 10,
             blurb: 'Ember magic ignores half of armour.' },
  cleric:  { label: 'Cleric',  hp: 22, atk: 6,  def: 3, move: 5, range: [1, 2], hit: 95, crit: 0,
             heal: 12, blurb: 'Mends an ally for 12 HP at range 1-2.' },
  brute:   { label: 'Brute',   hp: 36, atk: 13, def: 3, move: 4, range: [1, 1], hit: 82, crit: 6,
             blurb: 'Huge and slow. Do not trade blows.' },
  warlord: { label: 'Warlord', hp: 38, atk: 14, def: 5, move: 5, range: [1, 2], hit: 88, crit: 12,
             blurb: 'The Ashen Warlord. Fell him to end it.' },
};

// The campaign: three maps, each a different tactical problem. `player` and `enemy` are
// [class, name, x, y] rosters; terrain rows are strings of TERRAIN keys, one per tile.
export const MAPS = [
  {
    name: 'I. Vale Crossing',
    objective: 'Rout the raiders holding the bridge',
    intro: 'Raiders hold the far bank. Take the bridge, or ford the shallows and flank them.',
    terrain: [
      '..f...ww..f.',
      '.f....ww.h..',
      '...h..ww..f.',
      '..f...bb....',
      '....f.bb.f..',
      '.h....ww...h',
      '...f..ww.f..',
      '..ss..ww....',
      '.f....ww..f.',
    ],
    player: [
      ['knight', 'Ser Branna', 1, 4], ['spearman', 'Tomas', 1, 3], ['cavalry', 'Wren', 0, 6],
      ['archer', 'Isolde', 0, 2], ['mage', 'Caspian', 1, 6], ['cleric', 'Mother Yara', 0, 4],
    ],
    enemy: [
      ['spearman', 'Raider', 8, 3], ['knight', 'Raider', 8, 4], ['archer', 'Raider', 9, 2],
      ['brute', 'Odo the Ox', 10, 5], ['cavalry', 'Raider', 10, 3], ['mage', 'Hexer', 11, 4],
      ['spearman', 'Raider', 11, 6],
    ],
  },
  {
    name: 'II. The Sunken Ford',
    objective: 'Break the ambush in the pinewood',
    intro: 'Pinewood swallows sightlines. Archers on the hills, knights in the trees, watch the ford.',
    terrain: [
      'ff...h..ff..',
      'f.f....f..f.',
      '..f.ww...h..',
      '.h..ww.ff...',
      '....ss....F.',
      '..f.ww..f...',
      '.f..ww.h.f..',
      '...fww...f..',
      'ff...h..ff..',
    ],
    player: [
      ['knight', 'Ser Branna', 0, 4], ['spearman', 'Tomas', 1, 5], ['cavalry', 'Wren', 0, 7],
      ['archer', 'Isolde', 1, 2], ['mage', 'Caspian', 0, 3], ['cleric', 'Mother Yara', 1, 4],
    ],
    enemy: [
      ['archer', 'Ambusher', 9, 1], ['spearman', 'Ambusher', 8, 7], ['spearman', 'Ambusher', 7, 4],
      ['knight', 'Ambusher', 8, 3], ['cavalry', 'Ambusher', 10, 6], ['mage', 'Hexer', 10, 2],
      ['cleric', 'Cultist', 11, 4],
    ],
  },
  {
    name: 'III. The Ashen Keep',
    objective: 'Fell the Ashen Warlord on his fort',
    intro: 'The Warlord waits on the old fort, healing each turn. Crack his guard, then strike together.',
    terrain: [
      '..f......f..',
      '.h..ff.....h',
      '....f..h....',
      '..r......r..',
      '..rrrrFFrr..',
      '..r......r..',
      '....h..f....',
      '.h.....ff.h.',
      '..f......f..',
    ],
    player: [
      ['knight', 'Ser Branna', 1, 4], ['spearman', 'Tomas', 1, 3], ['cavalry', 'Wren', 0, 6],
      ['archer', 'Isolde', 0, 2], ['mage', 'Caspian', 1, 6], ['cleric', 'Mother Yara', 0, 4],
    ],
    enemy: [
      ['knight', 'Keep Guard', 9, 3], ['spearman', 'Keep Guard', 8, 4],
      ['archer', 'Keep Guard', 10, 2], ['mage', 'Hexer', 10, 6],
      ['spearman', 'Keep Guard', 10, 5], ['warlord', 'Ashen Warlord', 9, 4],
    ],
  },
];

export const HOW_TO = [
  'Click a blue unit: blue tiles are where it can move, red foes are in weapon range.',
  'Hover a foe for the combat forecast — damage, hit chance, and the counterattack.',
  'Forest and forts blunt blows; hills extend an archer. Cavalry hits harder the farther it rides.',
  'Act with every unit, then End Turn (E). Tab cycles units, Esc undoes a move, arrows + Enter play by keyboard.',
];
