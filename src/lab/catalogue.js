// Every material of the ship and what can be done with it, for the texture lab. An entry:
//   words      what it is, in a few words
//   baked      it has pictures of its own (render/bake.js). The others are drawn by the shader alone
//   looks      its variations: [name, tint, variant]
//   on         what it can be laid on besides the samples. Left out: walls, floor and ceiling
//   picture    each sample shows a whole picture, from edge to edge
import { BLANK } from '../ship/geo.js'
import { PICTURED } from '../ship/posters.js'

const WHITE = [1, 1, 1]
const plain = names => Object.entries(names).map(([name, tint]) => [name, tint, 0])
const numbered = (names, first, tint = WHITE) => names.map((name, i) => [name, tint, first + i])
const LIVE = ['busy text', 'curves', 'falling blocks', 'radar', 'bars', 'star field', 'snake', 'heartbeat']
const COLOURS = ['green', 'amber', 'white', 'coloured']

export const CATALOGUE = {
  PANEL: { words: 'Painted steel plate', baked: 1,
    looks: plain({ 'cream': [.95, .92, .8], 'sea green': [.62, .72, .68], 'mustard': [.8, .72, .5],
      'slate': [.6, .64, .7], 'rust red': [.74, .56, .44], 'pale': [1.15, 1.15, 1.1], 'signal red': [.9, .2, .15],
      'dark': [.35, .36, .38] }) },
  STEEL: { words: 'Bare steel', baked: 1,
    looks: plain({ 'dark': [.6, .6, .6], 'plain': [.8, .8, .8], 'stainless': [1.5, 1.5, 1.5], 'brass': [1.7, 1.25, .65],
      'copper': [1.6, .85, .55] }) },
  RUST: { words: 'Rust, used as a layer on steel', baked: 1, looks: plain({ 'rust': WHITE }) },
  TREAD: { words: 'Tread plate', baked: 1,
    looks: plain({ 'plain': [.85, .85, .85], 'dark': [.5, .5, .5], 'light': [1.3, 1.3, 1.25] }) },
  GRATE: { words: 'Grating', baked: 1, looks: plain({ 'plain': [.85, .85, .85], 'light': [1.4, 1.4, 1.35] }) },
  RUBBER: { words: 'Rubber', baked: 1, looks: plain({ 'black': WHITE, 'grey': [3, 3, 3], 'red': [3.4, .8, .6] }) },
  MOSS: { words: 'Moss, used as a layer on everything', baked: 1,
    looks: plain({ 'moss': WHITE, 'pale': [1.6, 1.5, 1.2] }) },
  FLESH: { words: 'Living mat, in nests', baked: 1, looks: plain({ 'flesh': WHITE, 'pale': [1.6, 1.5, 1.4] }) },
  BARK: { words: 'Bark', baked: 1, looks: plain({ 'plain': WHITE, 'light': [1.6, 1.4, 1.1] }) },
  FABRIC: { words: 'Cloth', baked: 1, looks: [
    ...plain({ 'plain': WHITE, 'white': [1.5, 1.5, 1.5], 'red': [.95, .25, .2], 'blue': [.3, .42, .7],
      'green': [.35, .6, .42] }),
    ['thin, light comes through', [1.5, 1.5, 1.4], 3]
  ] },
  TILE: { words: 'Tiles', baked: 1,
    looks: [['plain', [.95, .97, .95], 0], ['checkers', [.9, .88, .8], 1], ['a dark one here and there', [.9, .88, .8],
      2], ['small crosses', [.86, .8, .66], 3], ['sea green', [.4, .62, .58], 0], ['brick red', [.75, .35, .24], 0], [
      'blue',
      [.45, .55, .7],
      0
    ]] },
  DIRT: { words: 'Earth', baked: 1, looks: plain({ 'earth': WHITE, 'pale': [1.8, 1.7, 1.5] }) },
  TIMBER: { words: 'Wood', baked: 1,
    looks: plain({ 'oak': [1.35, 1.2, 1], 'walnut': [.85, .62, .48], 'pine': [1.7, 1.45, 1.15],
      'cherry': [1.1, .72, .5], 'painted blue': [2, 2.75, 3.4], 'painted green': [2.1, 2.5, 2.3] }) },
  WALLPAPER: { words: 'Wallpaper and plaster', baked: 1,
    looks: [['leaves', [.62, .6, .45], 0], ['stripes', [.7, .62, .44], 1], ['squares', [.8, .55, .24], 2], ['plain', [
      .7,
      .66,
      .56
    ], 3], ['dark leaves', [.62, .36, .24], 4], ['dark stripes', [.44, .5, .58], 5], ['dark squares', [.7, .66, .56],
      6], ['plaster', [.86, .82, .7], 11], ['concrete', [.62, .6, .56], 11]] },
  CARPET: { words: 'Carpet', baked: 1,
    looks: plain({ 'red': [.8, .3, .22], 'green': [.42, .52, .4], 'ochre': [.8, .62, .36], 'blue': [.4, .44, .6],
      'grey': [.5, .5, .5] }) },
  CERAMIC: { words: 'White plastic and enamel',
    looks: [['the ship’s own, ages with the room', [.98, .97, .92], 4], ['small things, stay clean', [.98, .97, .92],
      2], ['porcelain', [.98, .97, .92], 0], ['green', [.5, .8, .6], 4], ['black', [.12, .13, .14], 4], ['mirror',
      WHITE, 6], ['planetarium', WHITE, 7]] },
  LEAF: { words: 'Leaf', on: [], looks: plain({ 'green': [.5, .8, .3], 'dark': [.25, .5, .2], 'dry': [1, .7, .3] }) },
  FUR: { words: 'Fur and skin', on: [],
    looks: [['grey fur', [2, 1.9, 1.8], 0], ['ginger fur', [3.6, 1.9, .9], 0], ['bare skin', [3, 2.3, 2], 2]] },
  EYE: { words: 'Eye, shines back at the flashlight', on: [], looks: plain({ 'eye': WHITE }) },
  LAMP: { words: 'Lamp glass', on: [],
    looks: [['off', [.75, .7, .6], 0], ['on', [.75, .7, .6], 1], ['flickering', [.75, .7, .6], 7], ['flame', [.9, .5,
      .2], 60], ['green', [.2, .7, .3], 1]] },
  GLOW: { words: 'What glows by itself', on: [],
    looks: [['green', [.2, .8, .5], 0], ['blue', [.2, .5, .9], 0], ['amber', [.9, .55, .15], 0], ['coloured glass', [.8,
      .25, .2], 40]] },
  SCREEN: { words: 'Screens', on: [], picture: 1,
    looks: [['off', WHITE, 0], ...numbered(Array.from({ length: 15 }, (_, i) => `still ${i + 1}`), 1),
      ...numbered(LIVE, 16), ...COLOURS.slice(1).map((name, i) => [`${name}, bars`, WHITE, 32 * (i + 1) + 20])] },
  PAPER: { words: 'Papers and prints', on: [], picture: 1,
    looks: [['blank', [1, .95, .85], BLANK],
      ...numbered(['work order', 'letter', 'ration card', 'gauge', 'caution', 'fire', 'Erebos', 'lights'], 0, [1, .97,
        .88]), ...numbered(Array.from({ length: 8 }, (_, i) => `print ${i + 1}`), 8, [1, .97, .88])] },
  SIGN: { words: 'Signs', on: [],
    looks: [['dark plate', [.1, .22, .3], 0], ['light plate', [.9, .85, .7], 1], ['lit from inside', [.05, .3, .15],
      2]] },
  WATER: { words: 'Water', on: ['floor'],
    looks: [['standing water', WHITE, 0], ['pool', WHITE, 2], ['pool, lit', WHITE, 3], ['aquarium', WHITE, 132]] },
  POSTER: { words: 'Posters, the only picture files', on: [],
    looks: Object.values(PICTURED).map(name => [name, WHITE, 0]) }
}
