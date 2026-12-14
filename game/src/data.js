// Tideglass Tactics — static data: terrain, unit archetypes and the three battles.
// Terrain codes used in battle maps:
//   . glass sand (plain)   ^ high glass (elevation: +damage, +1 ranged range)
//   # crystal spire (blocks movement)   ~ shallow pool (floods on a tide surge)
//   % reef cover (unit standing here takes 3 less damage)   * tide shrine (heals 4 at turn start)
export const COLS = 10;
export const ROWS = 7;

export const TERRAIN = {
  '.': { name: 'Glass Sand', cost: 1 },
  '^': { name: 'High Glass', cost: 1, high: true },
  '#': { name: 'Crystal Spire', cost: 99, block: true },
  '~': { name: 'Shallow Pool', cost: 2, shallow: true },
  '%': { name: 'Reef Cover', cost: 1, cover: true },
  '*': { name: 'Tide Shrine', cost: 1, shrine: true },
};

// Four tidewardens, each with a job no other unit can do.
export const HEROES = [
  { id: 'warden', name: 'Mara', role: 'Warden', glyph: 'M', hp: 42, move: 4, range: 1, dmg: 10, color: '#ffb454', dark: '#8a4d12',
    skill: 'Bulwark', skillText: 'Adjacent allies take 3 less damage.', blurb: 'Front-line anchor. Holds the reef so others can strike.' },
  { id: 'lancer', name: 'Juno', role: 'Lancer', glyph: 'J', hp: 34, move: 5, range: 2, dmg: 9, color: '#4fe3c1', dark: '#0d6e58',
    skill: 'Skewer', skillText: 'Reach 2: strikes over pools and allies.', blurb: 'Long glass lance. Punishes anything that steps close.' },
  { id: 'caller', name: 'Sable', role: 'Tidecaller', glyph: 'S', hp: 30, move: 4, range: 3, dmg: 8, color: '#b18cff', dark: '#4c2a8f',
    skill: 'Mend Tide', skillText: 'Click a wounded ally in range 3 to heal 9 instead of attacking.', blurb: 'Calls the water itself — bolts for foes, mending for friends.' },
  { id: 'skirm', name: 'Pip', role: 'Skirmisher', glyph: 'P', hp: 32, move: 6, range: 1, dmg: 8, color: '#ff7d9c', dark: '#8f2440',
    skill: 'Riposte Dash', skillText: 'After attacking, may move again up to 3 tiles.', blurb: 'Fastest feet on the reef. Hits, then is simply gone.' },
];

export const FOES = {
  husk:    { name: 'Salt Husk', glyph: 'h', hp: 15, move: 4, range: 1, dmg: 5, color: '#9fb7c9', dark: '#3c5468', blurb: 'Shambling shell of a drowned sailor.' },
  spitter: { name: 'Brine Spitter', glyph: 'b', hp: 13, move: 3, range: 3, dmg: 5, color: '#7ee08a', dark: '#256b31', blurb: 'Lobs corrosive brine from the shallows.' },
  brute:   { name: 'Reef Brute', glyph: 'B', hp: 28, move: 3, range: 1, dmg: 9, color: '#e0655a', dark: '#7c231b', blurb: 'A walking breakwater. Do not trade blows.' },
  wraith:  { name: 'Glass Wraith', glyph: 'w', hp: 16, move: 5, range: 2, dmg: 6, color: '#d8f6ff', dark: '#4a7d99', blurb: 'It moves like light through water — everywhere at once.' },
};

// Each battle: map rows, hero spawns (left), foe spawns, and a one-line objective.
// The tide surges at the end of every 3rd round: shallow pools flood for one round,
// dealing 5 damage to anyone standing in them and costing 3 to cross.
export const BATTLES = [
  {
    title: 'Battle I — The Drowned Steps',
    objective: 'Defeat all 5 foes. Watch the shallows: the tide surges every 3rd round.',
    map: [
      '..^....~..',
      '.%..##....',
      '....~~..%.',
      '..^.*~....',
      '....~~..#.',
      '.%..##....',
      '..^....~..',
    ],
    heroes: [[0, 1], [0, 3], [0, 5], [1, 3]],
    foes: [['husk', 8, 1], ['husk', 9, 3], ['husk', 8, 5], ['spitter', 9, 0], ['husk', 7, 3]],
  },
  {
    title: 'Battle II — Brine and Crystal',
    objective: 'Break the brute pack. High glass grants +2 damage and +1 range.',
    map: [
      '.^..#..~..',
      '....~~..^.',
      '.%..##....',
      '..~.*..%..',
      '....##..~.',
      '.^..~~....',
      '...#...^%.',
    ],
    heroes: [[0, 1], [0, 3], [0, 5], [1, 3]],
    foes: [['brute', 8, 3], ['husk', 7, 1], ['spitter', 9, 0], ['spitter', 9, 6], ['wraith', 8, 2]],
  },
  {
    title: 'Battle III — The Glass Leviathan\'s Court',
    objective: 'Final stand: two brutes, two wraiths, one spitter. Flank for +3 chain damage!',
    map: [
      '~..^..#...',
      '.%...~~.^.',
      '...##.....',
      '.^..*..%..',
      '.....##...',
      '.%..~~..^.',
      '...#..^..~',
    ],
    heroes: [[0, 1], [0, 3], [0, 5], [1, 3]],
    foes: [['brute', 8, 1], ['brute', 8, 5], ['wraith', 7, 3], ['wraith', 9, 3], ['spitter', 9, 3]],
  },
];
