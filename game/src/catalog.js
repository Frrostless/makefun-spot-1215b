// Twinlight Atlas catalog: every headline count in the game is data here,
// so the title, the HUD and the tests all read the same numbers.

export const TRICKS = [
  { id: 'vanish',  name: 'Vanish',  hint: 'something is simply gone' },
  { id: 'recolor', name: 'Recolor', hint: 'a familiar shape wears a new color' },
  { id: 'resize',  name: 'Resize',  hint: 'it grew, or it shrank' },
  { id: 'shift',   name: 'Shift',   hint: 'it slid sideways from its spot' },
  { id: 'flip',    name: 'Flip',    hint: 'it faces the other way now' },
  { id: 'pattern', name: 'Pattern', hint: 'stripes, dots or checks changed' },
  { id: 'twin',    name: 'Twin',    hint: 'an extra copy appeared' },
  { id: 'swap',    name: 'Swap',    hint: 'two neighbors traded places' },
];

// 46 prop kinds the painter knows how to draw. Each world borrows a subset.
export const PROP_KINDS = [
  'pine', 'oak', 'palm', 'cactus', 'mushroom', 'flower', 'tulip', 'bush',
  'rock', 'house', 'tower', 'lighthouse', 'windmill', 'tent', 'lamp',
  'bench', 'signpost', 'fence', 'boat', 'anchor', 'fish', 'shell',
  'starfish', 'balloon', 'kite', 'cloud', 'bird', 'owl', 'cat', 'rabbit',
  'frog', 'butterfly', 'bee', 'apple', 'pumpkin', 'snowman', 'igloo',
  'crystal', 'gem', 'key', 'crown', 'book', 'teapot', 'clock', 'umbrella',
  'lantern',
];

// 12 worlds x 20 boards = 240 campaign boards. Each world: a palette, a
// backdrop silhouette family, and the props that live there.
export const WORLDS = [
  { name: 'Meadowgate',  sky: ['#8fd3f4', '#dff6ff'], ground: '#7ec850', hill: '#5da83e', accent: '#ff8a5c', backdrop: 'hills',
    props: ['oak', 'flower', 'tulip', 'bush', 'house', 'bench', 'signpost', 'butterfly', 'bee', 'apple', 'fence', 'cloud', 'bird', 'rabbit'] },
  { name: 'Pinehollow',  sky: ['#a8c8ec', '#e8f2e4'], ground: '#4e7d4a', hill: '#3a6238', accent: '#ffb84d', backdrop: 'pines',
    props: ['pine', 'mushroom', 'tent', 'lamp', 'owl', 'rock', 'bush', 'signpost', 'lantern', 'cat', 'fence', 'cloud'] },
  { name: 'Coral Bay',   sky: ['#7fe0e8', '#e6fbff'], ground: '#f2d492', hill: '#e8bc6e', accent: '#ff6b81', backdrop: 'sea',
    props: ['palm', 'boat', 'anchor', 'fish', 'shell', 'starfish', 'umbrella', 'lighthouse', 'crab', 'cloud', 'bird', 'kite'].filter(k => PROP_KINDS.includes(k)) },
  { name: 'Dune Market', sky: ['#ffd9a0', '#fff3da'], ground: '#eec27a', hill: '#d9a856', accent: '#c94f6d', backdrop: 'dunes',
    props: ['cactus', 'tent', 'teapot', 'lantern', 'key', 'gem', 'umbrella', 'signpost', 'rock', 'balloon', 'book', 'clock'] },
  { name: 'Frostmere',   sky: ['#b8d8f8', '#f4faff'], ground: '#eef6fc', hill: '#cfe4f4', accent: '#5c8aff', backdrop: 'peaks',
    props: ['pine', 'snowman', 'igloo', 'crystal', 'lamp', 'house', 'owl', 'rabbit', 'rock', 'lantern', 'cloud', 'signpost'] },
  { name: 'Ember Falls', sky: ['#ffb08a', '#ffe9d2'], ground: '#8a5a44', hill: '#6e4433', accent: '#ffd23f', backdrop: 'falls',
    props: ['rock', 'crystal', 'lantern', 'mushroom', 'tower', 'gem', 'frog', 'flower', 'signpost', 'tent', 'bird', 'bush'] },
  { name: 'Violet Vale', sky: ['#c9a8f0', '#f6ecff'], ground: '#7a5fa8', hill: '#5f478c', accent: '#ffd6f2', backdrop: 'hills',
    props: ['mushroom', 'crystal', 'butterfly', 'flower', 'tulip', 'lantern', 'owl', 'gem', 'book', 'key', 'bush', 'cloud'] },
  { name: 'Harborlight', sky: ['#90b8e8', '#e2f0ff'], ground: '#5a7d9c', hill: '#456380', accent: '#ffcf5c', backdrop: 'sea',
    props: ['lighthouse', 'boat', 'anchor', 'fish', 'lamp', 'house', 'shell', 'bird', 'signpost', 'bench', 'kite', 'cloud'] },
  { name: 'Orchard Row', sky: ['#aee8b0', '#f2ffe8'], ground: '#6fbf5a', hill: '#54a042', accent: '#ff5c5c', backdrop: 'hills',
    props: ['oak', 'apple', 'pumpkin', 'fence', 'bench', 'bee', 'butterfly', 'house', 'signpost', 'flower', 'rabbit', 'cat'] },
  { name: 'Clockwork City', sky: ['#c8cfe0', '#f0f2f8'], ground: '#7d8698', hill: '#5f687c', accent: '#ffb84d', backdrop: 'city',
    props: ['tower', 'clock', 'lamp', 'house', 'key', 'book', 'teapot', 'bench', 'signpost', 'balloon', 'cat', 'lantern'] },
  { name: 'Sky Gardens', sky: ['#98e0f0', '#ecfcff'], ground: '#86d8a8', hill: '#64b888', accent: '#ff8ac2', backdrop: 'clouds',
    props: ['balloon', 'kite', 'cloud', 'bird', 'flower', 'tulip', 'butterfly', 'umbrella', 'windmill', 'bee', 'house', 'rainbow'].filter(k => PROP_KINDS.includes(k)) },
  { name: 'Starfall Court', sky: ['#2c3468', '#5a5fa8'], ground: '#3d4478', hill: '#2c3260', accent: '#ffe28a', backdrop: 'stars',
    props: ['crown', 'gem', 'crystal', 'tower', 'lantern', 'owl', 'key', 'book', 'clock', 'moon'].filter(k => PROP_KINDS.includes(k)).concat(['starfish', 'mushroom']) },
];

export const BOARDS_PER_WORLD = 20;
export const CAMPAIGN_BOARDS = WORLDS.length * BOARDS_PER_WORLD; // 240

// Difference count climbs across a world: board 1 asks 5, board 20 asks 12.
export function diffCountFor(boardInWorld) {
  return 5 + Math.floor((boardInWorld / (BOARDS_PER_WORLD - 1)) * 7);
}

export const MODES = [
  { id: 'campaign', name: 'Campaign', blurb: '240 boards, 12 worlds, stars and stamps' },
  { id: 'blitz',    name: 'Blitz 90s', blurb: '90 seconds, +4s for every find' },
  { id: 'duel',     name: 'Bot Duel',  blurb: 'race a bot that claims differences on a timer' },
  { id: 'daily',    name: 'Daily',     blurb: 'one date-seeded board for everyone today' },
  { id: 'endless',  name: 'Endless',   blurb: 'board after board, score keeps climbing' },
  { id: 'zen',      name: 'Zen',       blurb: 'no clock, no penalties, just looking' },
];

// 36 stamps: three per world (first clear, halfway, world complete).
export const STAMPS = WORLDS.flatMap((w, wi) => [
  { id: `stamp-${wi}-a`, world: wi, name: `${w.name} First Light`, need: 1 },
  { id: `stamp-${wi}-b`, world: wi, name: `${w.name} Halfway Mark`, need: 10 },
  { id: `stamp-${wi}-c`, world: wi, name: `${w.name} Full Atlas`, need: 20 },
]);

export const ACHIEVEMENTS = [
  'First Find', 'Sharp Eyes (10 finds)', 'Eagle Eye (100 finds)', 'Grand Observer (500 finds)',
  'Combo x5', 'Combo x10', 'Flawless Board', 'Speed Spotter (under 60s)',
  'Blitz Survivor', 'Bot Beater', 'Daily Devotee', 'Endless x5',
  'Zen Master', 'Hint-Free Hero', 'Magnifier Pro', 'Freeze Frame',
  'Quadrant Scanner', 'World Walker', 'Half the Atlas', 'Atlas Complete',
  'Three-Star Streak', 'Comeback (win under 10s)', 'Trick Collector (all 8 tricks)',
  'Night Owl (Starfall clear)',
].map((name, i) => ({ id: `ach-${i}`, name }));

export const HEADLINE = {
  boards: CAMPAIGN_BOARDS,
  worlds: WORLDS.length,
  tricks: TRICKS.length,
  modes: MODES.length,
  stamps: STAMPS.length,
  achievements: ACHIEVEMENTS.length,
  propKinds: PROP_KINDS.length,
};
