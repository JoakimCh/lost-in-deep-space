// Concrete, smooth or with the marks of what it was cast in: large panels, or boards. Most of it stays whole. Where it is
// worst, large pieces have broken off: behind them lies rough cement with stones in it, and deep in, the rusty bars.
// What a file like this consists of: metal.js
import { CRACKS } from '../effects/cracks.js'
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { WORN_MAP } from '../effects/worn.js'

const SIZE = .5

// where a piece broke off. Stones broke through with it and lie level in the cement: round bumps looked like bubbles
const BROKEN = {
  key: 'broken',
  size: SIZE,
  settings: { colour: { words: 'Colour', colours: { grey: [.215, .205, .185] } } },
  pattern: /* wgsl */ `
  // one broken face beside the other, each tilted its own way. Gives its height, and a number for it
  fn faces(uv: vec2f, many: f32) -> vec2f {
    let p = uv * many;
    let cell = floor(p);
    var nearest = 99.;
    var high = 0.;
    var number = 0.;
    for (var i = 0; i < 9; i++) {
      let other = cell + vec2f(f32(i % 3), f32(i / 3)) - 1.;
      let round = (other % many + many) % many;
      let away = p - other - .15 - .7 * vec2f(chance(round + 5.1), chance(round + 37.9));
      if (dot(away, away) < nearest) {
        nearest = dot(away, away);
        number = chance(round + 71.3);
        high = number * .5 + dot(away, vec2f(chance(round + 11.7), chance(round + 23.9)) - .5);
      }
    }
    return vec2f(high, number);
  }
  fn brokenHigh(uv: vec2f, wide: vec2f) -> vec2f {
    let bent = uv + vec2f(grain(uv, vec2f(40.), wide).height, grain(uv + .3, vec2f(40.), wide).height) * .012 +
      vec2f(grain(uv, vec2f(160.), wide).height, grain(uv + .3, vec2f(160.), wide).height) * .003;
    let large = faces(bent, 9.);
    let small = faces(bent + .37, 31.);
    let stone = step(.74, small.y);
    let rough = grain(uv + .2, vec2f(90.), wide).height * .16 + grain(uv + .8, vec2f(240.), wide).height * .1;
    return vec2f(.3 + large.x * .32 + small.x * .13 + rough * (1. - stone * .8), stone);
  }
  fn brokenPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let here = brokenHigh(uv, wide);
    let steep = vec2f(brokenHigh(uv + vec2f(wide.x, 0.), wide).x - here.x, brokenHigh(uv + vec2f(0., wide.y), wide).x - here.x) *
      .016 / (wide * .5);
    // the upper half of the heights is for stones
    return Pattern(clamp(here.x, 0., 1.) * .48 + here.y * .52, steep / max(1., length(steep) / .45), .02);
  }
`,
  surface: /* wgsl */ `
  fn brokenSurface(relief: Pattern, look: BrokenLook, place: Place) -> Surface {
    let stone = smoothstep(.49, .51, relief.height);
    let high = (relief.height - stone * .52) / .48;
    var made: Surface;
    made.colour = look.colour.rgb * mix(.6 + .75 * high, .45 + 1.1 * place.small.w, stone * .75);
    made.dull = mix(.95, .75, stone);
    made.height = high;
    made.slope = relief.slope;
    made.lost = relief.lost;
    made.catches = .7 - .6 * high;
    return made;
  }
`
}

// hold: not used, this is concrete's own
const WEAR = {
  name: 'wear',
  words: 'Worn',
  ...CRACKS,
  code: /* wgsl */ `
  ${WORN_MAP}
  // the bars inside, 12 mm thick and a hand apart. Gives how they slope (x, y), and how much of one is here
  fn bars(at: vec2f, blur: f32) -> vec3f {
    // none lies quite straight
    let p = (at + vec2f(sin(at.y * 2.3), sin(at.x * 1.9)) * .011) / vec2f(.19, .23) + .31;
    let off = (fract(p) - .5 + (vec2f(chance(vec2f(floor(p.x), 3.)), chance(vec2f(floor(p.y), 8.))) - .5) * .3) * vec2f(.19, .23);
    let upright = abs(off.x) < abs(off.y);
    let far = select(off.y, off.x, upright) / .006;
    let round = far / sqrt(max(1. - far * far, .15)) * .45;
    return vec3f(select(vec2f(0., -round), vec2f(-round, 0.), upright), clamp((1. - abs(far)) * .006 / blur + .5, 0., 1.));
  }
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let map = wornMap(place, amount);
    let blur = max(place.reach, .0002);
    var far = place;
    far.uv *= .31;
    far.dx *= .31;
    far.dy *= .31;
    let net = crackRelief(far);
    let piece = (net.lost + dot(net.slope, net.slope) - .1225) / .12;
    let off = (1. - net.height) * .032 + (place.grit.y - .5) * .0016;
    // few places give way, but those do so thoroughly. It comes after the stains
    let bad = min(map, .15) * .42 - .3 * (1. - smoothstep(.05, .5, amount)) + (place.wide.w - .5) * 1.1 + (place.broad.x - .5) * .5;
    let near = smoothstep(-.2, .25, bad + (place.small.y - .5) * .2);
    let open = near * near * .0016;
    let crack = clamp((open - off) / blur + .5, 0., 1.) * min(open * 2. / blur, 1.);

    // where a piece has gone, and how many metres this dot is inside that
    let broken = bad - .17 + (piece - .5) * .3 + (place.small.x - .5) * .16 + (place.grit.x - .5) * .09 + (place.fine.y - .5) * .03;
    let climb = rise(dpdx(broken), dpdy(broken), place);
    let steep = max(length(climb), 1.5);
    let inside = broken / steep;
    let gone = clamp(.5 + inside / blur, 0., 1.);
    // the skin that is left has washed out: sand shows, and water left its streaks
    let washed = smoothstep(-.8, .1, map + (place.broad.w - .5) * .6);
    let streak = smoothstep(.5, .78, place.runs.y + (place.small.z - .5) * .12) * smoothstep(.25, .6, place.wide.x);
    let sand = (place.fine.z - .5) * .5 + (place.grit.w - .5) * .35;
    // rust that runs down out of what is broken
    let weeps = smoothstep(.55, .8, place.runs.z + (place.small.w - .5) * .2) * smoothstep(-.1, .12, bad) * smoothstep(.3, .6, amount);

    var now = was;
    now.colour = was.colour * (1. - washed * (.14 + .3 * streak * amount - sand * .6)) * (1. - crack * .85);
    now.colour = mix(now.colour, was.colour * vec3f(.62, .4, .24) * (.8 + .4 * place.grit.z), weeps * .7);
    now.slope = was.slope * (1. + washed * .8) - climb / steep * exp(min(inside, 0.) / .002) * .3 * near;
    now.lost = was.lost + washed * .012;
    now.catches = max(max(was.catches, washed * .3), max(crack, exp(-max(off, 0.) / .005) * near * .5));
    if (gone > 0.) {
      let rough = beneath(place);
      let side = exp(-max(inside, 0.) / .005);
      let shade = 1. - .5 * exp(-max(inside - .004, 0.) / .012);
      var deep = rough;
      deep.colour *= shade;
      deep.slope = rough.slope - climb / steep * side * .45;
      // only the deepest laid them bare, and here and there cement still sits on them
      let bar = bars(place.uv * ${SIZE}, blur);
      let bared = smoothstep(.16, .24, broken + (rough.height - .5) * .12 + (place.small.w - .5) * .2);
      let beside = exp(-max(1. - bar.z, 0.) * 3.);
      let rusty = mix(vec3f(.04, .021, .014), vec3f(.13, .056, .024), smoothstep(.3, .75, place.grit.z)) * (.6 + .8 * place.fine.x);
      deep.colour = mix(deep.colour * mix(vec3f(1.), vec3f(.95, .72, .5), bared * beside), rusty, bar.z * bared);
      deep.slope = mix(deep.slope, bar.xy + rough.slope * .3, bar.z * bared);
      deep.catches *= 1. - bar.z * bared;
      now.colour = mix(now.colour, deep.colour, gone);
      now.dull = mix(now.dull, deep.dull, gone);
      now.height = mix(now.height, deep.height * .5, gone);
      now.slope = mix(now.slope, deep.slope, gone);
      now.lost = mix(now.lost, deep.lost, gone);
      now.catches = mix(now.catches, deep.catches, gone);
    }
    return now;
  }
`
}

export const CONCRETE = {
  key: 'concrete',
  name: 'Concrete',
  size: SIZE,
  settings: {
    mould: { words: 'Cast', choices: ['Smooth', 'In panels', 'In boards'], value: 1 },
    colour: { words: 'Colour',
      colours: { grey: [.25, .245, .227], light: [.46, .45, .41], dark: [.14, .14, .135], warm: [.34, .29, .225] } },
    dull: { words: 'Dull', from: .4, to: 1, value: .86 },
    uneven: { words: 'Uneven', from: 0, to: 1, value: .5 }
  },
  under: { material: BROKEN, look: { colour: BROKEN.settings.colour.colours.grey } },
  own: [WEAR],
  ages: { moss: .5 },
  effects: [{ effect: DIRT, hold: .8, by: 'wear' }, { effect: MOSS, hold: 1.1 }],
  pattern: /* wgsl */ `
  // soft waves, a fine sand, and here and there a hole where a bubble of air sat against the mould, 2 to 6 mm
  fn bubble(uv: vec2f, many: f32, rare: f32) -> vec3f {
    let p = uv * many;
    let cell = floor(p);
    if (chance(cell + 7.7) > rare) { return vec3f(0.); }
    let size = .1 + .2 * chance(cell + 19.1);
    let away = (p - cell - .5 - (vec2f(chance(cell + 31.7), chance(cell + 43.3)) - .5) * .4) / size;
    let far = dot(away, away);
    return vec3f(away * smoothstep(1.15, .7, far) * smoothstep(.1, .6, far) * .42, smoothstep(1.1, .6, far));
  }
  fn concretePattern(uv: vec2f, wide: vec2f) -> Pattern {
    let broad = grain(uv, vec2f(7.), wide);
    let waves = grain(uv + .37, vec2f(23.), wide);
    let sand = grain(uv.yx + .71, vec2f(190.), wide);
    let fine = grain(uv + .13, vec2f(440.), wide);
    let holes = bubble(uv, 24., .09) + bubble(uv, 72., .03);
    return Pattern(clamp(.6 + broad.height * .3 + waves.height * .3 + sand.height * .12 + fine.height * .1 - holes.z * .6, 0., 1.),
      broad.slope * .015 + waves.slope * .02 + sand.slope.yx * .04 + fine.slope * .05 + holes.xy,
      broad.lost * .0002 + waves.lost * .0004 + sand.lost * .0016 + fine.lost * .0025);
  }
`,
  surface: /* wgsl */ `
  fn concreteSurface(relief: Pattern, look: ConcreteLook, place: Place) -> Surface {
    let at = place.uv * ${SIZE};
    let clouds = patches(at * 2.3 + patches(at * 3.1) * .9) * .55 + patches(vec2f(at.x + at.y, at.y - at.x) * 6.1 + 40.) * .3 +
      patches(at * 17. + 80.) * .15 - .5;
    var made: Surface;
    made.colour = look.colour.rgb * (1. + clouds * look.uneven * .9) * (.7 + .5 * relief.height);
    made.dull = look.dull;
    made.height = relief.height;
    made.slope = relief.slope * (.4 + 1.2 * look.uneven);
    made.lost = relief.lost;
    // most holes are filled again, others in every square, or one sees that the picture comes back
    let hole = smoothstep(.42, .3, relief.height) * step(.35, chance(floor(place.uv * 24.) + 2.9));
    made.colour = mix(made.colour, look.colour.rgb * (1. + clouds * look.uneven * .9) * .98, hole);
    made.slope *= 1. - hole;
    made.catches = .3 + .7 * smoothstep(.35, .1, relief.height) * (1. - hole);
    if (look.mould > .5 && look.mould < 1.5) {
      // panels of 1.5 by 1 m, a fine ridge where two met, and round holes where the mould was held together
      let panel = vec2f(1.5, 1.);
      let id = floor(at / panel + vec2f(.5, .43));
      let off = (fract(at / panel + vec2f(.5, .43)) - .5) * panel;
      let edge = panel * .5 - abs(off);
      let seam = exp(-min(edge.x, edge.y) / .0016) * smoothstep(.005, .0015, place.reach);
      let way = select(vec2f(0., sign(off.y)), vec2f(sign(off.x), 0.), edge.x < edge.y);
      let tie = abs(off) - vec2f(.45, .28);
      let far = length(tie);
      let wall = smoothstep(.0135, .012, far) * smoothstep(.008, .0105, far);
      let dark = smoothstep(.0135, .0105, far);
      made.colour *= (1. + (chance(id + 3.1) - .5) * .22 * look.uneven) * (1. - seam * .35) * (1. - dark * .55);
      made.slope = made.slope * (1. - dark) + way * seam * .4 + tie * sign(off) / max(far, 1e-5) * wall * .5;
      made.catches = max(made.catches, max(seam * .7, dark * .9));
    }
    if (look.mould > 1.5) {
      // one board beside the other, each a little deeper or shallower, and some of the concrete ran in between
      let board = at / vec2f(1.9, .13);
      let row = floor(board.y);
      let id = vec2f(floor(board.x + chance(vec2f(row, 5.3))), row);
      let off = (board.y - row - .5) * .13;
      let edge = .065 - abs(off);
      let seam = exp(-edge / .0022) * smoothstep(.005, .0015, place.reach);
      made.colour *= 1. + (chance(id + 3.1) - .5) * .35 * look.uneven;
      // the grain of the wood, as it was printed into it
      var long = place;
      long.uv = vec2f(place.uv.x * .09 + chance(id + 9.7), place.uv.y * 1.3 + chance(id + 13.9));
      long.dx = vec2f(place.dx.x * .09, place.dx.y * 1.3);
      long.dy = vec2f(place.dy.x * .09, place.dy.y * 1.3);
      let printed = concreteRelief(long);
      made.slope += vec2f(0., printed.slope.y * 1.6 + sign(off) * seam * .5 + (chance(id + 23.3) - .5) * .04);
      made.colour *= (.88 + .2 * printed.height) * (1. - seam * .25);
      made.catches = max(made.catches, seam * .8);
    }
    return made;
  }
`
}
