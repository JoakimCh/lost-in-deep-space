// Boards of wood, under varnish. Every board is a piece of a tree of its own: where its year rings run is worked out for
// every dot, from how it was sawn out of the trunk, so no two are alike. Only its fibres are a baked relief, and every
// board reads another part of that. Wear goes along the grain: varnish comes off in streaks, the wood below turns grey and
// rough, it splits, and splinters come off the edges. Damp makes it rot (../effects/rot.js).
// What a file like this consists of: metal.js
import { DENTS } from '../effects/dents.js'
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { ROT } from '../effects/rot.js'

const SIZE = .5
const LENGTH = 1.7 // of a board, in metres
const GAP = .0016 // between two boards

const WEAR = {
  name: 'wear',
  words: 'Worn',
  code: /* wgsl */ `
  // Slow noise drawn out along the grain, 0 to 1, and in every board its own: damp and wear both go with the fibres
  var<private> streak: vec4f; // found by the wear, which comes first, and used again by rot
  fn alongGrain() -> vec4f { return slowNoise(vec3f(board.along * .11, board.off.y * 1.1 + board.dice.x, board.dice.y)); }
  // A split along the grain, at most one in every 70 cm of a board. How much of this dot it is, and how near it is, 0 to 1
  fn splitWood(place: Place, amount: f32) -> vec2f {
    let far = board.along / .7;
    let cell = vec2f(floor(far), board.id.y);
    let dice = chances(cell + 41.3);
    // too thin to be seen from far off
    let grown = (amount * 1.1 - dice.x) * smoothstep(.008, .004, place.reach);
    if (grown <= 0.) { return vec2f(0.); }
    let half = .08 + .25 * dice.y;
    let inside = (far - cell.x - .5) * .7 / half;
    if (abs(inside) >= 1.) { return vec2f(0.); }
    let beside = abs(board.off.y - (dice.z - .5) * board.size.y * .8 + sin(board.along * 9. + cell.y) * .003 +
      (place.small.y - .5) * .008 + (place.grit.y - .5) * .0025);
    let open = .0016 * (1. - inside * inside) * min(grown * 3., 1.) * (.4 + dice.w);
    return vec2f(lineOf(beside, open, place), exp(-beside / .004) * min(open * 900., 1.));
  }
  fn wear(was: Surface, place: Place, amount: f32) -> Surface {
    let map = wornMap(place, amount) + (board.more.z - .5) * .3;
    // varnish goes first from the fibres that stand up, and so in streaks
    streak = alongGrain();
    let level = map + (streak.x - .5) * .7 + (board.fibre.height - .5) * .45 + (place.grit.x - .5) * .12 + (place.fine.x - .5) * .08;
    let thin = smoothstep(-.7, -.05, level);
    let through = smoothstep(-.06, .05, level);
    let old = smoothstep(-.1, .7, map + (streak.y - .5) * .8) * through;
    let split = splitWood(place, amount);
    let marks = scratches(place, amount);

    // a splinter is long: along the grain its edge hardly changes
    let bite = (board.fibre.height - .5) * .008 + (place.small.w - .5) * .014 + (place.grit.z - .5) * .005 + min(map, .5) * .008 - .002;
    let splintered = covered(bite - board.edge, place) * smoothstep(.1, .4, amount) * (1. - board.gap);

    // without varnish it is paler, and the years turn it grey
    let light = lightOf(was.colour);
    let pale = mix(was.colour, vec3f(light) * vec3f(1.15, .97, .72), .45) * 1.2 + .01;
    let grey = light * vec3f(1.1, .97, .8) * (.6 + .7 * board.fibre.height) + .008;
    let wood = mix(pale, grey, old * .85);
    var now = was;
    now.colour = mix(was.colour * (1. - .12 * thin), wood, through);
    now.colour = mix(now.colour, pale * (.7 + .4 * board.fibre.height), max(splintered, marks.z * .8));
    now.colour *= (1. - split.x * .9) * (1. - split.y * .25);
    now.dull = mix(mix(was.dull, max(was.dull, .5), thin), .88, max(max(through, splintered), marks.z));
    now.slope = was.slope + fromBoard(board.fibre.slope) * (through * .35 + old * .8 + splintered * .6) + marks.xy +
      fromBoard(board.outward) * -.5 * splintered;
    now.lost = was.lost + board.fibre.lost * old + .01 * through;
    now.height = mix(was.height, board.fibre.height * .6, splintered);
    now.catches = max(max(thin * .25, through * (.3 + .6 * (1. - board.fibre.height))), max(split.x, split.y * .7));
    now.catches = mix(max(now.catches, board.gap), .5, splintered);
    return now;
  }
`
}

export const WOOD = {
  key: 'wood',
  name: 'Wood',
  size: SIZE,
  settings: {
    upright: { words: 'Boards run', choices: ['Level', 'Upright'], value: 0 },
    colour: { words: 'Colour',
      colours: { oak: [.29, .175, .088], pine: [.5, .32, .15], teak: [.25, .115, .05], walnut: [.12, .065, .035] } },
    dull: { words: 'Dull', from: .12, to: .95, value: .36 },
    grained: { words: 'Grain', from: 0, to: 1, value: .3 },
    uneven: { words: 'Uneven', from: 0, to: 1, value: .5 },
    width: { words: 'Width of a board, in metres', from: .05, to: .4, value: .16 }
  },
  own: [WEAR],
  damp: 'rot',
  along: { wear: { damp: .9, moss: .7 } },
  effects: [{ effect: ROT, hold: 1 }, { effect: DIRT, hold: .8 }, { effect: DENTS, hold: 1 }, {
    effect: MOSS,
    hold: 1.33
  }],
  pattern: /* wgsl */ `
  // fibres, long along u, and the pores between them: short dark dashes
  fn woodPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let bent = uv + vec2f(0., grain(uv, vec2f(3., 9.), wide).height * .02);
    let broad = grain(bent, vec2f(2., 46.), wide);
    let strand = grain(bent + .37, vec2f(5., 150.), wide);
    let fibre = grain(bent + .71, vec2f(14., 420.), wide);
    let pore = smoothstep(.16, .34, grain(bent + .19, vec2f(26., 330.), wide).height);
    return Pattern(clamp(.55 + broad.height * .3 + strand.height * .45 + fibre.height * .35 - pore * .35, 0., 1.),
      vec2f(0., broad.slope.y * .05 + strand.slope.y * .1 + fibre.slope.y * .12),
      broad.lost * .0025 + strand.lost * .01 + fibre.lost * .0144);
  }
`,
  surface: /* wgsl */ `
  // The board this dot is in, with the fibres running along x. id: which one. off: how far from its middle. along: how far
  // along its row. edge: how far to its nearest edge, all in metres. outward: which way that is. gap: how much of this dot
  // lies between two. dice, more: numbers of its own. fibres: this place as its fibres lie, and fibre: their relief there
  struct Board { id: vec2f, off: vec2f, along: f32, size: vec2f, edge: f32, end: f32, outward: vec2f, gap: f32, dice: vec4f, more: vec4f, fibres: Place,
    fibre: Pattern }
  var<private> board: Board; // found by the clean wood, and used again by all that happens to it
  fn toBoard(way: vec2f) -> vec2f { return select(way, vec2f(way.y, -way.x), dial.look.upright > .5); }
  fn fromBoard(way: vec2f) -> vec2f { return select(way, vec2f(-way.y, way.x), dial.look.upright > .5); }
  fn findBoard(place: Place, width: f32) {
    let at = toBoard(place.uv * ${SIZE});
    let row = floor(at.y / width);
    board.along = at.x + chance(vec2f(row, 3.3)) * ${LENGTH};
    board.id = vec2f(floor(board.along / ${LENGTH}), row);
    board.dice = chances(board.id + 1.7);
    board.more = chances(board.id + 47.3);
    board.size = vec2f(${LENGTH}, width);
    board.off = vec2f(board.along, at.y) - (board.id + .5) * board.size;
    let away = board.size * .5 - abs(board.off);
    board.end = away.x;
    board.edge = min(away.x, away.y) - ${GAP / 2};
    board.outward = select(vec2f(0., sign(board.off.y)), vec2f(sign(board.off.x), 0.), away.x < away.y);
    board.gap = covered(-board.edge, place) * min(${GAP} / place.blur, 1.);
    board.fibres = place;
    board.fibres.uv = at / ${SIZE} + board.dice.xy;
    board.fibres.dx = toBoard(place.dx);
    board.fibres.dy = toBoard(place.dy);
    board.fibre = woodRelief(board.fibres);
  }
  // How dark the year rings make it, 0 to 1, and how much of it is a knot. The saw went through the trunk so far beside its
  // heart, which wanders along the board: that makes the long arches
  fn rings(reach: f32) -> vec2f {
    let own = board.dice.z;
    let other = board.dice.w;
    let beside = board.off.y + (own - .5) * 1.1 * board.size.y;
    let deep = .012 + .05 * other + .018 * sin(board.along * 2.3 + own * 40.) + .007 * sin(board.along * 6.1 + other * 40.) +
      board.off.x * (own - .5) * .06;
    var far = length(vec2f(beside, deep)) + (board.fibre.height - .5) * .0016;
    // at most one knot in every 80 cm, and the rings run round it
    let cell = vec2f(floor(board.along / .8), board.id.y);
    var knot = 0.;
    var rim = 0.;
    let dice = chances(cell + 31.7);
    let round = .004 + .008 * dice.y;
    // none of it is felt further off than this
    if (dice.x < .4 && abs(board.along - cell.x * .8 - .2 - .4 * dice.z) < round * 11.) {
      let middle = vec2f(.2 + .4 * dice.z, (dice.w - .5) * board.size.y * .7);
      let away = length((vec2f(board.along - cell.x * .8, board.off.y) - middle) * vec2f(.55, 1.));
      far += exp(-away * away / (round * round * 7.)) * round * 2.5;
      knot = smoothstep(round * 1.15, round * .8, away);
      rim = .5 + .5 * smoothstep(round * .55, round * .95, away) + .3 * smoothstep(round * .25, 0., away);
      far = mix(far, away * .6, knot);
    }
    let apart = .0045 + .005 * other;
    let ring = fract(far / apart);
    let dark = smoothstep(.1, .85, ring) * smoothstep(1., .92, ring);
    // darkest at its rim, where the bark grew in
    return vec2f(mix(dark, .42, smoothstep(.2, .6, reach / apart)), knot * rim);
  }
  fn woodSurface(relief: Pattern, look: WoodLook, place: Place) -> Surface {
    findBoard(place, look.width);
    let ring = rings(place.reach);
    let own = board.more.xy - .5;
    let bare = look.colour.rgb * (1. + own.x * look.uneven * .7) * (1. + vec3f(.12, 0., -.16) * own.y * look.uneven * 2.);
    var made: Surface;
    made.colour = bare * mix(vec3f(1.12), vec3f(.62, .5, .4), ring.x * look.grained) *
      (1. + (board.fibre.height - .55) * look.grained * .6) * mix(vec3f(1.), vec3f(.42, .32, .26), ring.y);
    made.colour *= 1. - board.gap * .93;
    made.dull = mix(look.dull, .95, board.gap);
    made.height = mix(.5 + board.fibre.height * .3, 0., board.gap);
    // under varnish the fibres can hardly be felt. Every board lies a little crooked, and its edges are rounded
    made.slope = fromBoard(board.fibre.slope * .18 * look.grained + own.yx * look.uneven * .02 -
      board.outward * exp(-max(board.edge, 0.) / .0016) * .6 * smoothstep(.002, .0006, place.reach));
    made.lost = board.fibre.lost * .04;
    made.catches = .5 * exp(-max(board.edge, 0.) / .004);
    return made;
  }
`
}
