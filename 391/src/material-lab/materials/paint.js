// Paint on steel. Clean it is whole and even. Wear rubs it thin and chips it, and where that lays the real metal of
// metal.js bare, rust gets in.
// What a file like this consists of: metal.js
import { DENTS } from '../effects/dents.js'
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { RUST } from '../effects/rust.js'
import { WORN } from '../effects/worn.js'
import { METAL } from './metal.js'

const PRIMER = 'vec3f(.27, .25, .22)' // pale grey. Brown would be taken for rust

// Rubbed thin by hands and feet. Where it is worn through, the paint breaks off at the edge: a crisp, chipped line with a
// little primer along it, cracks that run out from it and stop, and single chips just outside. Further off the paint is
// whole. The steel inside wears on as bare steel does (../effects/worn.js). hold: not used, this is paint's own
const WEAR = {
  name: 'wear',
  words: 'Worn',
  key: 'crack',
  size: .5,
  // Cracks that meet, as dry paint breaks: pieces of some 7 cm, and in them smaller ones. height: how near the nearest
  // crack is, 1 on it and 0 from a centimetre away. slope: which way that crack lies, .35 long. lost: a number for every
  // piece, 0 to .12, and room for the slope: the two together do not jump where the way turns
  pattern: /* wgsl */ `
  // how far the nearest crack is, in metres, a number for this piece, and which way the crack lies. many: pieces across a picture
  fn split(uv: vec2f, many: f32) -> vec4f {
    let p = uv * many;
    let cell = floor(p);
    var mine = vec2f(0.);
    var number = 0.;
    var nearest = 99.;
    for (var i = 0; i < 25; i++) {
      let other = cell + vec2f(f32(i % 5), f32(i / 5)) - 2.;
      let round = (other % many + many) % many;
      let away = other + vec2f(chance(round + 7.3), chance(round + 51.7)) - p;
      if (dot(away, away) < nearest) {
        nearest = dot(away, away);
        mine = away;
        number = chance(round + 23.1);
      }
    }
    var far = 99.;
    var way = vec2f(0.);
    for (var i = 0; i < 25; i++) {
      let other = cell + vec2f(f32(i % 5), f32(i / 5)) - 2.;
      let round = (other % many + many) % many;
      let between = other + vec2f(chance(round + 7.3), chance(round + 51.7)) - p - mine;
      if (dot(between, between) < .0001) { continue; }
      let here = dot(mine + between * .5, normalize(between));
      if (here < far) {
        far = here;
        way = normalize(between);
      }
    }
    return vec4f(far * .5 / many, number, way);
  }
  fn crackPattern(uv: vec2f, wide: vec2f) -> Pattern {
    // they wander, and are ragged
    let bent = vec2f(grain(uv, vec2f(9.), wide).height, grain(uv.yx + .37, vec2f(9.), wide).height) * .03 +
      vec2f(grain(uv + .61, vec2f(40.), wide).height, grain(uv.yx + .83, vec2f(40.), wide).height) * .005 +
      vec2f(grain(uv + .17, vec2f(150.), wide).height, grain(uv.yx + .29, vec2f(150.), wide).height) * .0015;
    let large = split(uv + bent, 7.);
    let small = split(uv + bent.yx + .5, 17.);
    let high = max(1. - large.x / .01, .87 - small.x / .01);
    let way = select(small.zw, large.zw, large.x < small.x + .0013) * .35;
    return Pattern(high, way, (large.y + small.y) * .06);
  }
`,
  code: /* wgsl */ `
  ${WORN}
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let map = wornMap(place, amount);
    let level = map + (place.grit.x - .5) * .14 + (place.fine.w - .5) * .06;
    // noise folded in the middle has creases, and so the edge gets corners, as of something that broke
    let folded = .06 - abs(place.grit.y - .5) * .1 - abs(place.small.x - .5) * .34;
    let chips = smoothstep(.68, .76, place.grit.z + (place.fine.x - .5) * .25) * smoothstep(-.22, -.04, map) * .16;
    // well inside nothing hangs on any more. It comes soon after the first hole: so the paint goes in whole chips with a
    // crisp edge, and not by way of a grey fuzz
    let cleared = smoothstep(-.05, .03, map);
    // cracks run out from there into the paint, some further than others, wide at first and then only a hair
    let net = crackRelief(place);
    let near = smoothstep(-.33, -.02, map + (place.small.y - .5) * .07);
    let piece = (net.lost + dot(net.slope, net.slope) - .1225) / .12;
    let off = (1. - net.height) * .01;
    let open = near * (.0007 + .0009 * near * near);
    let hair = max(place.reach, .0002);
    let crack = clamp((open - off) / hair + .5, 0., 1.) * min(open * 2. / hair, 1.);
    // what comes off ends at a crack where there is one
    let broken = map + folded + (place.fine.w - .5) * .025 + chips - .03 + cleared * .26 +
      max(1. - off / .005, 0.) * near * .12 +
      // and close to where it is bare already, whole pieces have fallen out
      (piece - .5) * .2 + smoothstep(0.62, 0.64, piece) * smoothstep(0.88, 0.92, near + (place.grit.x - .5) * 0.3 + (place.fine.y - .5) * .1) * .22;
    // how many metres from the edge of the paint, more than 0 where it has gone
    let climb = rise(dpdx(broken), dpdy(broken), place);
    let steep = max(length(climb), 1.);
    let inside = broken / steep;
    var gone = clamp(.5 + inside / max(place.reach, .0002), 0., 1.);
    let smoothed = smoothstep(-.7, 0., level);
    let marks = scratches(place, amount);
    let onPaint = marks * near;
    // the deep ones go through to the steel
    let through = smoothstep(.45, .7, onPaint.z);
    gone = max(gone, through);

    // along a crack the paint curls up
    let curl = exp(-off / .0025) * smoothstep(.3, .9, near) * (1. - crack);

    var now = was;
    // thin paint is smooth, and along the edge it has lifted a little
    let lip = exp(-abs(broken) / .02) * near;
    now.dull = mix(was.dull, max(was.dull * .7, .14), smoothed);
    now.slope = was.slope * (1. - smoothed * .7) + onPaint.xy - climb / steep * lip * .3 + net.slope * curl * 1.6;
    now.lost = was.lost * (1. - smoothed * .7) + onPaint.z * .003;
    now.colour = mix(was.colour * (1. + lip * .4 + curl * .25), ${PRIMER}, onPaint.z * .6) * (1. - min(crack, 1.) * .85);
    // damp gets in under the lifted edge
    now.bare = max(max(onPaint.z, crack), lip * .8) * .5;
    // dirt gathers first where the paint will come off next, in the very shape of it
    now.catches = max(max(crack, exp(-off / .005) * near * .9), smoothstep(-.62, -.1, map + folded * .6) * (1. - lip * .6));
    if (gone > 0.) {
      let steel = wornSteel(beneath(place), place, map, marks);
      let left = smoothstep(.05, .02, broken - max(place.fine.y - .4, 0.) * .3) * (1. - cleared) * (1. - through);
      let shadow = 1. - .5 * exp(-max(broken, 0.) / .025) * (1. - cleared);
      now.colour = mix(now.colour, mix(steel.colour, ${PRIMER} * .85, left) * shadow, gone);
      now.dull = mix(now.dull, mix(steel.dull, .8, left), gone);
      now.metal = mix(was.metal, 1. - left, gone);
      now.height = mix(was.height, steel.height, gone);
      now.slope = mix(now.slope, steel.slope * (1. - left), gone);
      now.lost = mix(now.lost, steel.lost, gone);
      now.bare = mix(now.bare, steel.bare * (1. - left * .5), gone);
      now.catches = mix(now.catches, steel.catches, gone);
    }
    return now;
  }
`
}

export const PAINT = {
  key: 'paint',
  name: 'Painted metal',
  size: .5,
  settings: {
    colour: { words: 'Colour',
      colours: { cream: [.42, .4, .32], white: [.6, .6, .57], green: [.13, .25, .21], mustard: [.42, .28, .07],
        slate: [.13, .16, .2], red: [.36, .045, .03] } },
    dull: { words: 'Dull', from: .1, to: .9, value: .38 },
    uneven: { words: 'Uneven', from: 0, to: 1, value: .4 }
  },
  under: { material: METAL,
    look: { colour: METAL.settings.colour.colours.steel, dull: METAL.settings.dull.value,
      brushed: METAL.settings.brushed.value } },
  own: [WEAR],
  effects: [{ effect: RUST, hold: 1.5 }, { effect: DIRT, hold: .8, by: 'wear' }, { effect: DENTS, hold: 1, by: 'wear' },
    { effect: MOSS, hold: 1 }],
  pattern: /* wgsl */ `
  // as a roller leaves it: soft lumps of 3 mm on broader ones, and a fine grain
  fn paintPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let broad = grain(uv, vec2f(34.), wide);
    let lumps = grain(uv + .37, vec2f(150.), wide);
    let fine = grain(uv + .71, vec2f(460.), wide);
    return Pattern(.5 + broad.height * .4 + lumps.height * .45 + fine.height * .15,
      broad.slope * .02 + lumps.slope * .06 + fine.slope * .03,
      broad.lost * .0008 + lumps.lost * .0072 + fine.lost * .0018);
  }
`,
  surface: /* wgsl */ `
  fn paintSurface(relief: Pattern, look: PaintLook) -> Surface {
    var made: Surface;
    made.colour = look.colour.rgb * (1. + (relief.height - .5) * look.uneven * .12);
    made.dull = look.dull;
    made.metal = 0.;
    made.height = relief.height;
    made.slope = relief.slope * look.uneven;
    made.lost = relief.lost * look.uneven * look.uneven;
    made.bare = 0.;
    return made;
  }
`
}
