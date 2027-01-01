// Glazed tiles on a wall, in joints of mortar. Where they lie is worked out for every dot: so each has a number of its own
// (tile.id), by which it is a little lighter, more crooked, cracked or gone, and nothing of that ever repeats.
// Wear begins in the glaze, with hair cracks and chipped edges. Then tiles crack through, lose a corner, and fall off.
// What a file like this consists of: metal.js
import { CRACKS } from '../effects/cracks.js'
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { WORN_MAP } from '../effects/worn.js'
import { MORTAR } from './mortar.js'

const SIZE = .5
const JOINT = .0035 // how wide the joints are, in metres

// Hands and knocks. hold: not used, this is the tiles' own
const WEAR = {
  name: 'wear',
  words: 'Worn',
  ...CRACKS,
  code: /* wgsl */ `
  ${WORN_MAP}
  // tiles come off in groups, where the wall behind them is bad. 0 to 1, slow over four tiles
  fn badWall(id: vec2f) -> f32 {
    let p = id / 4.;
    let cell = floor(p);
    let soft = smoothstep(vec2f(0.), vec2f(1.), p - cell);
    return mix(mix(chance(cell + 9.1), chance(cell + vec2f(10.1, 9.1)), soft.x),
      mix(chance(cell + vec2f(9.1, 10.1)), chance(cell + 10.1), soft.x), soft.y);
  }
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let width = dial.look.width;
    let tile = tileAt(place, width);
    let map = wornMap(place, amount);
    let bad = badWall(tile.id);
    let blur = max(place.reach, .0002);
    // no break is straight
    let bent = (place.small.x - .5) * .022 + (place.grit.y - .5) * .008 + (place.fine.z - .5) * .0025;

    // a crack right through, and often a second one that starts from it
    let cracked = smoothstep(0., .05, chance(tile.id + 7.7) * .7 + bad * .45 + amount * .9 - 1.25);
    let turn = chance(tile.id + 31.3) * 6.283;
    let across = vec2f(cos(turn), sin(turn));
    let first = dot(tile.off, across) + (chance(tile.id + 43.9) - .5) * width * .5 + bent;
    let second = dot(tile.off, vec2f(-across.y, across.x)) + across.x * first * .5 + bent;
    let branch = chance(tile.id + 53.7) > .45 && first > 0.;
    let split = select(abs(first), min(abs(first), abs(second)), branch);

    // what has gone: the whole tile, a piece between cracks, or a corner. Over 0 inside the hole, in metres
    let loose = chance(tile.id + 19.7) * .5 + bad * .6 + amount * .9 - 1.5;
    let corner = dot(tile.off * sign(vec2f(chance(tile.id + 61.1), chance(tile.id + 67.3)) - .5), vec2f(.707)) + bent -
      width * mix(.66, .42, chance(tile.id + 71.9));
    var hole = select(-1., corner, chance(tile.id + 83.1) * .6 + bad * .4 + amount * .7 > 1.08);
    if (loose > -.16 && cracked > .5) { hole = max(hole, select(first, min(first, second), branch)); }
    if (loose > 0.) { hole = 1.; }
    let gone = clamp(hole / blur + .5, 0., 1.) * (1. - tile.joint);

    // the glaze: dull where it is rubbed, and then full of hair cracks that dirt gets into
    let dulled = smoothstep(-.5, .25, map + (place.grit.x - .5) * .2);
    var close = place;
    close.uv *= 7.;
    close.dx *= 7.;
    close.dy *= 7.;
    let net = crackRelief(close);
    let hair = smoothstep(.5, .9, net.height) * smoothstep(-.3, .25, map + (chance(tile.id + 91.7) - .6) * 1.1 + (place.small.w - .5) * .5) *
      smoothstep(.003, .0008, place.reach);
    let open = .0003 + .0005 * smoothstep(.2, 1., amount);
    let crack = clamp((open - split) / blur + .5, 0., 1.) * min(open * 2. / blur, 1.) * cracked;

    // glaze springs off along every edge, and the clay shows
    let edge = min(tile.edge, min(select(1., split * 2.2, cracked > .5), max(-hole, 0.) * 1.5));
    let bite = (place.grit.z - .6) * .02 + (place.small.w - .5) * .012 + (place.fine.x - .5) * .006 + clamp(map + .35, 0., .8) * .006 - .0015;
    let chipped = clamp((bite - edge) / blur + .5, 0., 1.) * smoothstep(.1, .35, amount) * (1. - tile.joint);

    var now = was;
    let glaze = 1. - tile.joint;
    now.colour = was.colour * (1. - hair * .36 * glaze) * (1. - .12 * dulled * glaze);
    now.dull = mix(was.dull, max(was.dull, .46), dulled * glaze);
    now.catches = max(was.catches, glaze * max(hair * .3, dulled * .25));
    let clay = vec3f(.36, .3, .235) * (.7 + .6 * place.fine.y);
    now.colour = mix(now.colour, clay, chipped);
    now.dull = mix(now.dull, .9, chipped);
    now.slope = mix(now.slope, (place.fine.xy - .5) * .5, chipped);
    now.catches = mix(now.catches, .6, chipped);
    now.colour *= 1. - crack * .85;
    now.catches = max(now.catches, crack);
    if (gone > 0.) {
      let bed = beneath(place);
      // it was spread with a comb, and some of it came off with the tile
      let combed = chance(tile.id + 3.3) * 6.283;
      let way = vec2f(cos(combed), sin(combed));
      let ridge = dot(tile.off, way) * 700. + (place.small.y - .5) * 6.;
      let left = smoothstep(.35, .6, place.small.z + (place.grit.w - .5) * .4) * smoothstep(.006, .002, place.reach);
      // as deep as a tile is thick: dark along its edges
      let rim = min(tile.edge, select(1., hole, loose <= 0.));
      let shade = 1. - .7 * exp(-max(rim, 0.) / .005);
      now.colour = mix(now.colour, bed.colour * (.8 + .2 * sin(ridge) * left) * shade, gone);
      now.dull = mix(now.dull, bed.dull, gone);
      now.height = mix(now.height, bed.height * .3, gone);
      now.slope = mix(now.slope, bed.slope + way * cos(ridge) * .35 * left, gone);
      now.lost = mix(now.lost, bed.lost, gone);
      now.catches = mix(now.catches, bed.catches, gone);
    }
    return now;
  }
`
}

export const TILES = {
  key: 'tiles',
  name: 'Tiles',
  size: SIZE,
  settings: {
    colour: { words: 'Colour',
      colours: { white: [.66, .66, .62], cream: [.55, .49, .36], green: [.1, .24, .17], blue: [.1, .19, .29],
        black: [.03, .032, .035] } },
    dull: { words: 'Dull', from: .08, to: .9, value: .2 },
    uneven: { words: 'Uneven', from: 0, to: 1, value: .4 },
    width: { words: 'Width of a tile, in metres', from: .05, to: .4, value: .2 }
  },
  under: { material: MORTAR, look: { colour: MORTAR.settings.colour.colours.grey, dull: MORTAR.settings.dull.value } },
  own: [WEAR],
  effects: [{ effect: DIRT, hold: .8, by: 'wear' }, { effect: MOSS, hold: 1 }],
  pattern: /* wgsl */ `
  // glaze has run a little before it set: soft waves of 1 to 3 cm, and a few pinholes
  fn tilesPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let broad = grain(uv, vec2f(17.), wide);
    let waves = grain(uv + .37, vec2f(46.), wide);
    return Pattern(.5 + broad.height * .5 + waves.height * .4, broad.slope * .012 + waves.slope * .014,
      broad.lost * .00014 + waves.lost * .0002);
  }
`,
  surface: /* wgsl */ `
  // id: which one. off: how far from its middle. edge: how far to its nearest edge, both in metres. outward: which way
  // that is. joint: how much of this dot is mortar, 0 to 1
  struct Tile { id: vec2f, off: vec2f, edge: f32, outward: vec2f, joint: f32 }
  fn tileAt(place: Place, width: f32) -> Tile {
    let at = place.uv * ${SIZE} / width;
    var tile: Tile;
    tile.id = floor(at);
    tile.off = (at - tile.id - .5) * width;
    // its corners are a little round
    let past = abs(tile.off) - (width - ${JOINT}) * .5 + .002;
    let round = max(past, vec2f(0.));
    tile.edge = .002 - length(round) - min(max(past.x, past.y), 0.);
    tile.outward = sign(tile.off) * select(select(vec2f(0., 1.), vec2f(1., 0.), past.x > past.y),
      round / max(length(round), 1e-6), min(past.x, past.y) > 0.);
    // from afar a dot is wider than the joint: then it gets its share of it
    let away = width * .5 - abs(tile.off);
    let blur = max(place.reach, .0002);
    let share = clamp((min(away + blur * .5, vec2f(${JOINT / 2})) - max(away - blur * .5, vec2f(-${JOINT / 2}))) / blur,
      vec2f(0.), vec2f(1.));
    tile.joint = max(max(share.x, share.y), clamp(.5 - tile.edge / blur, 0., 1.) * step(blur, ${JOINT}));
    return tile;
  }
  fn tilesSurface(relief: Pattern, look: TilesLook, place: Place) -> Surface {
    let tile = tileAt(place, look.width);
    let joint = beneath(place);
    let own = vec3f(chance(tile.id + 3.1), chance(tile.id + 11.3), chance(tile.id + 23.9)) - .5;
    let glazed = 1. - tile.joint;
    var made: Surface;
    made.colour = mix(look.colour.rgb * (1. + own.x * look.uneven * .3 + (relief.height - .5) * look.uneven * .08),
      joint.colour, tile.joint);
    made.dull = mix(look.dull, joint.dull, tile.joint);
    made.height = mix(.8, joint.height * .4, tile.joint);
    // laid by hand, so none is quite flat, and its edge is rounded
    let lies = own.yz * look.uneven * .05 + relief.slope * look.uneven * 2.5 -
      tile.outward * exp(-max(tile.edge, 0.) / .0012) * .6 * smoothstep(.002, .0006, place.reach);
    made.slope = lies * glazed + joint.slope * tile.joint;
    made.lost = mix(relief.lost, joint.lost, tile.joint);
    made.catches = mix(.5 * exp(-max(tile.edge, 0.) / .005), joint.catches, tile.joint);
    return made;
  }
`
}
