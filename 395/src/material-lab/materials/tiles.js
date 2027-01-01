// Glazed tiles on a wall, in joints of mortar. Where they lie is worked out for every dot: so each has a number of its own
// (tile.id), by which it is a little lighter, more crooked, cracked or gone, and nothing of that ever repeats.
// Wear begins in the glaze, with hair cracks and chipped edges. Then tiles crack through, lose a corner, and fall off.
// What a file like this consists of: metal.js
import { CRACKS } from '../effects/cracks.js'
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { WORN_MAP } from '../effects/worn.js'
import { MORTAR } from './mortar.js'
import { choicesOf, LAID, MIXED, PATTERNS } from './tile-patterns.js'

const SIZE = .5
const JOINT = .0035 // how wide the joints are, in metres

// Hands and knocks. hold: not used, this is the tiles' own
const WHITE = [.66, .66, .62]
const CREAM = [.55, .49, .36]
const GREEN = [.1, .24, .17]
const BLUE = [.1, .19, .29]
const BLACK = [.03, .032, .035]

const WEAR = {
  name: 'wear',
  words: 'Worn',
  ...CRACKS,
  code: /* wgsl */ `
  ${WORN_MAP}
  // tiles come off in groups, where the wall behind them is bad. 0 to 1, slow over four tiles. middle: in widths of a tile
  fn badWall(middle: vec2f) -> f32 {
    let p = middle / 4.;
    let cell = floor(p);
    let soft = smoothstep(vec2f(0.), vec2f(1.), p - cell);
    return mix(mix(chance(cell + 9.1), chance(cell + vec2f(10.1, 9.1)), soft.x),
      mix(chance(cell + vec2f(9.1, 10.1)), chance(cell + 10.1), soft.x), soft.y);
  }
  // over 0 it has fallen off
  fn looseness(id: vec2f, bad: f32, amount: f32) -> f32 { return chance(id + 19.7) * .5 + bad * .6 + amount * .9 - 1.5; }
  // The wall has settled, and one crack runs steeply through several tiles. At most one in a stretch of 1.3 by 1.7 m.
  // How far it is, in metres, and how open, 0 to 1
  fn longCrack(place: Place, tile: Tile, bent: f32, amount: f32) -> vec2f {
    let stretch = vec2f(1.3, 1.7);
    let at = place.uv * ${SIZE} / stretch;
    let cell = floor(at);
    if (chance(cell + 5.3) * .7 + amount * .8 < .72) { return vec2f(1., 0.); }
    let inside = (at - cell - .5) * stretch;
    let lean = (chance(cell + 15.1) - .5) * .9;
    // every tile breaks a little beside where the last one did
    let beside = inside.x - (chance(cell + 25.7) - .5) * .3 - lean * inside.y - (place.broad.z - .5) * .1 - bent +
      (chance(tile.id + 97.3) - .5) * .01;
    return vec2f(abs(beside) / sqrt(1. + lean * lean),
      smoothstep(1., .6, abs(inside.y) / (.45 + .35 * chance(cell + 35.9))));
  }
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let width = dial.look.width;
    let tile = tileHere;
    let map = wornMap(place, amount);
    let bad = badWall(tile.middle);
    // only what knocks it breaks a tile. Moss and damp come no further than the glaze
    let knocks = dial.wear;
    let blur = max(place.reach, .0002);
    // no break is straight
    let bent = (place.small.x - .5) * .022 + (place.grit.y - .5) * .008 + (place.fine.z - .5) * .0025;

    // a crack right through, and often a second one that starts from it
    let cracked = smoothstep(0., .05, chance(tile.id + 7.7) * .7 + bad * .45 + knocks * .9 - 1.25);
    let turn = chance(tile.id + 31.3) * 6.283;
    let across = vec2f(cos(turn), sin(turn));
    let first = dot(tile.off, across) + (chance(tile.id + 43.9) - .5) * min(tile.size.x, tile.size.y) * .5 + bent;
    let second = dot(tile.off, vec2f(-across.y, across.x)) + across.x * first * .5 + bent;
    let branch = chance(tile.id + 53.7) > .45 && first > 0.;
    let split = select(abs(first), min(abs(first), abs(second)), branch);

    // what has gone: the whole tile, a piece between cracks, or a corner. Over 0 inside the hole, in metres
    let loose = looseness(tile.id, bad, knocks);
    let toCorner = sign(vec2f(chance(tile.id + 61.1), chance(tile.id + 67.3)) - .5) * .707;
    let corner = dot(tile.off, toCorner) + bent - dot(tile.size, vec2f(.3535)) * mix(.93, .6, chance(tile.id + 71.9));
    var hole = select(-1., corner, chance(tile.id + 83.1) * .6 + bad * .4 + knocks * .7 > 1.08);
    var into = toCorner; // which way the hole lies from its edge, as the tile lies
    if (loose > -.16 && cracked > .5) {
      let other = branch && second < first;
      let piece = select(first, second, other);
      if (piece > hole) {
        hole = piece;
        into = select(across, vec2f(-across.y, across.x), other);
      }
    }
    into = turnTiles(into, dial.look.turned, -1.);
    // Between two that fell the joint has nothing left to hold it: it broke off too, but for a few stumps
    var joint = tile.joint;
    var rim = hole;
    if (loose > 0.) {
      hole = 1.;
      rim = tile.edge;
      into = -tile.outward;
      if (tile.edge < .025) {
        let beyond = tileBeyond(place, tile, dial.look);
        if (looseness(beyond.id, badWall(beyond.middle), knocks) > 0.) {
          let stump = smoothstep(.6, .68, place.small.y + (place.grit.x - .5) * .35);
          joint *= stump;
          rim = mix(1., rim, stump);
        }
      }
    }
    let gone = clamp(hole / blur + .5, 0., 1.) * (1. - joint);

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
    let settled = longCrack(place, tile, bent, knocks);
    let gap = open * 3. * settled.y;
    let crack = max(clamp((open - split) / blur + .5, 0., 1.) * min(open * 2. / blur, 1.) * cracked,
      clamp((gap - settled.x) / blur + .5, 0., 1.) * min(gap * 2. / blur, 1.));

    // glaze springs off along every edge, and the clay shows
    let edge = min(tile.edge, min(min(select(1., split * 2.2, cracked > .5), select(1., settled.x * 2.2, settled.y > .3)), max(-hole, 0.) * 1.5));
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
      // it was spread with a comb, in long level strokes that run on behind the tiles and waver a little with the hand.
      // Some of it came off with the tile
      let way = normalize(vec2f(.09, 1.));
      let ridge = dot(place.uv * ${SIZE}, way) * 700. + (place.broad.y - .5) * 22. + (place.small.y - .5) * 3.;
      let left = smoothstep(.35, .6, place.small.z + (place.grit.w - .5) * .4) * smoothstep(.006, .002, place.reach);
      // As deep as a tile is thick. Its edge is cut a little slanting, so that it catches the light on one side and not on
      // the other, and in the corner below it is dark
      let thick = .0022 * (.6 + .8 * place.grit.y);
      let side = clamp((thick - rim) / blur + .5, 0., 1.) * min(thick / blur, 1.);
      let shade = 1. - .65 * exp(-max(rim - thick, 0.) / .004) * (1. - side);
      now.colour = mix(now.colour, bed.colour * (.8 + .2 * sin(ridge) * left) * shade, gone);
      now.dull = mix(now.dull, bed.dull, gone);
      now.height = mix(now.height, bed.height * .3, gone);
      now.slope = mix(now.slope, bed.slope + way * cos(ridge) * .35 * left, gone);
      now.lost = mix(now.lost, bed.lost, gone);
      now.catches = mix(now.catches, bed.catches, gone);
      let cut = side * gone;
      now.colour = mix(now.colour, select(clay, bed.colour, loose > 0.) * 1.15, cut);
      now.slope = mix(now.slope, -into * 1.3 + (place.fine.xy - .5) * .5, cut);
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
    laid: { words: 'Laid in', choices: choicesOf(LAID), value: 0 },
    turned: { words: 'Turned', choices: ['Level', 'Diagonal'], value: 0 },
    mixed: { words: 'Two colours', choices: choicesOf(MIXED), value: 0 },
    colour: { words: 'Colour', colours: { white: WHITE, cream: CREAM, green: GREEN, blue: BLUE, black: BLACK } },
    second: { words: 'The other colour',
      colours: { green: GREEN, blue: BLUE, black: BLACK, cream: CREAM, white: WHITE } },
    dull: { words: 'Dull', from: .08, to: .9, value: .2 },
    uneven: { words: 'Uneven', from: 0, to: 1, value: .4 },
    width: { words: 'Width of a tile, in metres', from: .05, to: .4, value: .2 }
  },
  under: { material: MORTAR, look: { colour: MORTAR.settings.colour.colours.grey, dull: MORTAR.settings.dull.value } },
  own: [WEAR],
  ages: { moss: .9 },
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
  ${PATTERNS}
  // from the wall to how the tiles lie, or back with by = -1
  fn turnTiles(way: vec2f, turned: f32, by: f32) -> vec2f {
    return select(way, vec2f(way.x - way.y * by, way.y + way.x * by) * .7071, turned > .5);
  }
  // id: which one. other: 1 for every second, or the other kind. middle: where it is, in widths of a tile. off: how far from its middle. size: its width and height. edge:
  // how far to its nearest edge, all in metres. outward: which way that is. joint: how much of this dot is mortar, 0 to 1
  struct Tile { id: vec2f, other: f32, middle: vec2f, off: vec2f, size: vec2f, edge: f32, outward: vec2f, joint: f32 }
  var<private> tileHere: Tile; // found by the clean tile, and used again by its wear
  fn tileAt(place: Place, look: TilesLook) -> Tile {
    let at = turnTiles(place.uv * ${SIZE} / look.width, look.turned, 1.);
    let laid = layTile(at, look.laid);
    var tile: Tile;
    tile.id = laid.id;
    tile.other = laid.other;
    tile.middle = at - laid.off;
    tile.off = laid.off * look.width;
    tile.size = laid.size * look.width;
    // its corners are a little round
    let past = abs(tile.off) - (tile.size - ${JOINT}) * .5 + .002;
    let round = max(past, vec2f(0.));
    tile.edge = .002 - length(round) - min(max(past.x, past.y), 0.);
    tile.outward = sign(tile.off) * select(select(vec2f(0., 1.), vec2f(1., 0.), past.x > past.y),
      round / max(length(round), 1e-6), min(past.x, past.y) > 0.);
    tile.outward = turnTiles(tile.outward, look.turned, -1.);
    // from afar a dot is wider than the joint: then it gets its share of it
    let away = tile.size * .5 - abs(tile.off);
    let blur = max(place.reach, .0002);
    let share = clamp((min(away + blur * .5, vec2f(${JOINT / 2})) - max(away - blur * .5, vec2f(-${JOINT / 2}))) / blur,
      vec2f(0.), vec2f(1.));
    tile.joint = max(max(share.x, share.y), clamp(.5 - tile.edge / blur, 0., 1.) * step(blur, ${JOINT}));
    return tile;
  }
  // the one on the other side of its nearest edge
  struct Beyond { id: vec2f, middle: vec2f }
  fn tileBeyond(place: Place, tile: Tile, look: TilesLook) -> Beyond {
    let at = turnTiles((place.uv * ${SIZE} + tile.outward * (tile.edge + ${JOINT})) / look.width, look.turned, 1.);
    let laid = layTile(at, look.laid);
    return Beyond(laid.id, at - laid.off);
  }
  fn tilesSurface(relief: Pattern, look: TilesLook, place: Place) -> Surface {
    let tile = tileAt(place, look);
    tileHere = tile;
    let glaze = mix(look.colour.rgb, look.second.rgb, secondColour(tile.id, tile.middle, tile.other, look.mixed));
    let joint = beneath(place);
    let own = vec3f(chance(tile.id + 3.1), chance(tile.id + 11.3), chance(tile.id + 23.9)) - .5;
    let glazed = 1. - tile.joint;
    var made: Surface;
    made.colour = mix(glaze * (1. + own.x * look.uneven * .3 + (relief.height - .5) * look.uneven * .08),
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
