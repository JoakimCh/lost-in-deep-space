// The help of the wall lab: how the wear on a surface comes about. Each piece has a title, what there is to know, and
// what to set to see it on the wall
import { COND } from '../ship/plan.js'
import { NEAR } from '../looks/common.js'

const PLAIN = { material: 'PANEL', look: 0, system: 'now', flat: false, flesh: false, wear: .6, moisture: .25, moss: .3,
  wetness: 0, distance: 4, slant: 0, tilt: 0, lamps: 'on', torch: false, sway: false, swing: 0 }

export const HELP = [
  ['Two kinds of pattern',
    'Paint chips, cracks and scratches are baked into a picture that is repeated along the wall. Grime, rust, moss and puddles are worked out for every dot while the wall is drawn, so they do not repeat. The grid shows where the picture starts over.',
    { 'Show the grid': { ...PLAIN, distance: 9, grid: true }, 'Without it': { grid: false } }],
  ['Where: the noise',
    'One block of noise is made at the start and fills the whole ship, like a cloud that never changes. Every dot looks up its own place in it. "Another spot" throws no dice: it moves the wall to another place in the same cloud. The chips stay where they are, the rust and moss move.',
    { 'This spot': { ...PLAIN, spot: 0 }, 'Another': { ...PLAIN, spot: 1 }, 'And another': { ...PLAIN, spot: 2 } }],
  ['How much: the sliders',
    'A slider is like the level of water in a landscape. The noise is the landscape: raise the level and the same islands grow and run together. Low spots, such as joints and chips, are taken first.',
    { 'Little moss': { ...PLAIN, moss: .15 }, 'More': { ...PLAIN, moss: .4 }, 'Much': { ...PLAIN, moss: .8 } }],
  ['What the sliders mean',
    'Wear is how neglected the place is: grime, stains, loose tiles. It also lets the rest in: a place that is kept up holds rust and moss back, whatever their sliders say. Moisture is damp in the material: steel rusts, wood rots. Wetness is water standing on top. Wear is not a share but a scale: 0 is spotless, 1 neglected, 1.7 a foul place, the most there is on board. "Kept clean" is a well-kept room of the ship, which still has a trace of everything.',
    { 'Kept up': { ...PLAIN, moss: .5, moisture: .5, wear: 0 },
      'Neglected': { ...PLAIN, moss: .5, moisture: .5, wear: 1 },
      'Wet': { ...PLAIN, moss: .5, moisture: .5, wear: 1, wetness: .7 } }],
  ['Which way it faces',
    'Moss counts more than twice as much on a floor as high on a wall, and a little more at the foot of a wall. Streaks only run down walls, puddles only form on floors. Laying the wall flat also moves it to another place in the noise, so the pattern changes too.',
    { 'Upright': { ...PLAIN, moss: .3 }, 'Flat': { ...PLAIN, moss: .3, flat: true } }],
  ['Living mat instead of moss',
    'Foul places grow a fleshy mat where others grow moss, never both. It follows exactly the same rules, so it lies in the same spots. Above a wear of 1.1 a dark, greasy film comes on top, but not on the quality for old phones. Hanging strands and other growths are models of their own, and not shown here.',
    { 'Moss': { ...PLAIN, moss: .5, wear: 1 }, 'Living mat': { ...PLAIN, moss: .5, wear: 1, flesh: true },
      'Greasy too': { ...PLAIN, moss: .5, wear: COND.foul.grime, flesh: true } }],
  ['Coming closer',
    `Within ${NEAR.begin} m a second, finer picture with scratches and pores fades in, in full at ${NEAR.full} m. Within ${NEAR.relief} m "Fine and deep" also lets one look into the relief. "Ordinary" has neither.`,
    { 'Ordinary': { ...PLAIN, distance: .8, detail: 0 }, 'Fine': { ...PLAIN, distance: .8, detail: 1 },
      'Fine and deep': { ...PLAIN, distance: .8, detail: 2 } }],
  ['What differs on board',
    'Here one number holds for the whole wall. On board every room has a map of where it is damp, from its leaks, corners and low places, so rust and moss gather there. Seams, doors and furniture break up the repeats.',
    {}]
]
