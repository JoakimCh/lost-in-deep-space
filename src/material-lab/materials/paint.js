// Paint on steel. Clean it is whole and even. Hands rub it thin, age makes it flake: two things, and where
// either lays the real metal of metal.js bare, rust gets in.
// What a file like this consists of: metal.js
import { DIRT } from '../effects/dirt.js'
import { RUST } from '../effects/rust.js'
import { METAL } from './metal.js'

const PRIMER = 'vec3f(.35, .345, .33)' // pale grey. Brown would be taken for rust

// Rubbed thin by hands and feet, and scratched. It goes smoothly, and first where hands come: shiny paint, then a little
// primer, then metal. hold: not used, this is paint's own
const WEAR = {
  name: 'wear',
  words: 'Worn',
  code: /* wgsl */ `
  // where it goes first. Flakes go by the same map, without the finest lumps: those would cover the holes in specks
  fn rubbed(place: Place) -> f32 {
    return (place.wide.x - .5) * .7 + (place.broad.y - .5) * .5 + (place.small.z - .5) * .22 +
      place.touched * .6 - .88;
  }
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let level = rubbed(place) + (place.grit.x - .5) * .14 + (place.fine.w - .5) * .06 + amount * 1.1;
    let smoothed = smoothstep(-.7, 0., level);
    let thin = smoothstep(0., .06, level);
    let through = smoothstep(.07, .16, level);
    let marks = scratches(place, amount);
    var now = was;
    now.dull = mix(was.dull, max(was.dull * .7, .14), smoothed);
    now.slope = was.slope * (1. - smoothed * .7) + marks.xy;
    now.lost = was.lost * (1. - smoothed * .7) + marks.z * .003;
    now.colour = mix(was.colour, ${PRIMER}, max(thin, marks.z * .8));
    if (through > 0.) {
      let metal = beneath(place);
      now.colour = mix(now.colour, metal.colour, through);
      now.dull = mix(now.dull, metal.dull * .8, through);
      now.metal = mix(was.metal, 1., through);
      now.slope = mix(now.slope, metal.slope, through);
      now.lost = mix(now.lost, metal.lost, through);
    }
    now.bare = max(through, marks.z * .4);
    now.catches = max(marks.z * .7, smoothstep(-.4, -.02, level) * (1. - through * .7));
    return now;
  }
`
}

// Paint is a thin skin, and breaks like one: around what is worn through, pieces of some 2 cm come off, and further out
// single chips of 7 mm. It lies on top of the wear and leaves that as it is. How far it has come is the same map as for
// wear, and every piece is a little ahead of it or behind: so the edge follows the cracks, and there is no second pattern
// across the first
const FLAKES = {
  name: 'flakes',
  words: 'Flaking',
  code: /* wgsl */ `
  // gone: has the paint come off here. rim: how many metres to the edge of the paint, and toRim the way there.
  // loose: how near this piece is to coming off, 0 when it does. crack, out: how much of a crack is here, and across it
  struct Broken { gone: f32, rim: f32, toRim: vec2f, loose: f32, crack: f32, out: vec2f }

  fn middleOf(piece: vec2f) -> vec2f {
    return piece + .5 + (vec2f(chance(piece + 7.3), chance(piece + 51.7)) - .5) * .9;
  }
  fn pieceNear(cell: vec2f, i: i32) -> vec2f { return cell + vec2f(f32(i % 3), f32(i / 3)) - 1.; }
  // pieces: how many in a picture, each way. spread: how much they differ. kept: the share of them that holds on longer
  // than the map says
  fn breakUp(place: Place, level: f32, climb: vec2f, pieces: f32, spread: f32, kept: f32) -> Broken {
    // the cracks are crooked
    let p = place.uv * pieces + (place.small.xy - .5) * .9 + (place.grit.xy - .5) * .3;
    let cell = floor(p);
    var mine = 4;
    var nearest = 9.;
    var middles: array<vec2f, 9>;
    for (var i = 0; i < 9; i++) {
      middles[i] = middleOf(pieceNear(cell, i));
      let away = middles[i] - p;
      if (dot(away, away) < nearest) {
        nearest = dot(away, away);
        mine = i;
      }
    }
    // the piece across the nearest crack, and how far off that crack is
    var next = mine;
    var edge = 9.;
    var out = vec2f(0.);
    for (var i = 0; i < 9; i++) {
      if (i == mine) { continue; }
      let toward = normalize(middles[i] - middles[mine]);
      let far = dot((middles[mine] + middles[i]) * .5 - p, toward);
      if (far < edge) {
        edge = far;
        next = i;
        out = toward;
      }
    }
    edge *= .5 / pieces; // in metres
    let one = pieceNear(cell, mine);
    let other = pieceNear(cell, next);
    let here = level + (chance(one + 23.1) - kept) * spread;
    let there = level + (chance(other + 23.1) - kept) * spread;
    // over 0 it has come off. Where it ends inside a piece it follows the map, which rises by about 3 in a metre. Measured
    // from dot to dot that trembles, and leaves specks
    let steep = 3.;
    let inside = smoothstep(-.5, .5, here / steep / place.reach);
    let beyond = smoothstep(-.5, .5, there / steep / place.reach);
    // the edge of the paint lies along a crack or along the map
    let along = abs(here) / steep;
    let byCrack = abs(inside - beyond) > .5 && edge < along;
    // only some of the cracks are there, and only near what has come off
    let wide = max(.0003, place.reach);
    let crack = smoothstep(-.2, -.02, max(here, there)) * select(0., 1., chance(one + other + 5.) > .3) *
      max(1. - edge / wide, 0.) * .0003 / wide;
    return Broken(mix(beyond, inside, clamp(.5 + edge / place.reach, 0., 1.)), select(along, edge, byCrack),
      select(-climb / max(length(climb), steep) * sign(here), out, byCrack), here, crack, out);
  }
  fn flakes(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let level = rubbed(place) + dial.wear * 1.1 + amount * .1;
    let climb = rise(dpdx(level), dpdy(level), place);
    if (level < -.35) { return was; }
    var at = breakUp(place, level, climb, 22., .24, .75);
    let chip = breakUp(place, level, climb, 70., 1.1, 1. - amount * .2);
    if (chip.gone > at.gone || (at.gone <= 0. && chip.rim < at.rim)) {
      let crack = at;
      at = chip;
      at.crack = crack.crack;
      at.out = crack.out;
    }
    // crumbs of paint that still hang on, most of them near the edge
    let crumb = smoothstep(0., .05, (place.grit.y - .5) * .9 + (place.fine.z - .5) * .9 - .13 - at.rim * 14.);
    let gone = at.gone * (1. - crumb);

    var now = was;
    if (gone < 1.) {
      let curl = smoothstep(-.2, 0., at.loose) * smoothstep(.006, 0., at.rim) * (1. - at.gone);
      now.colour = was.colour * (1. - at.crack * .7);
      now.slope = was.slope + at.toRim * curl * .28 - at.out * at.crack * .4;
      now.lost = was.lost + at.crack * .02;
      now.bare = max(was.bare, max(at.crack * .5, .85 * exp(-at.rim / .003)));
      now.catches = max(was.catches, max(at.crack, curl * .6));
    }
    if (gone > 0.) {
      let metal = beneath(place);
      // primer first, and steel where it has been rubbed further: a ragged rim, narrower where there is more wear.
      // What wear has laid bare stays bare
      let left = smoothstep(0., .0008, clamp(.007 - level * .02, .0015, .01) - at.rim + (place.grit.z - .5) * .009 +
        (place.fine.y - .5) * .004) * (1. - was.metal);
      // the paint around it stands up and throws a shadow
      let shadow = .55 * exp(-at.rim / .0016) * (1. - was.metal);
      now.colour = mix(now.colour, mix(metal.colour, ${PRIMER}, left) * (1. - shadow), gone);
      now.dull = mix(now.dull, mix(metal.dull, .75, left), gone);
      now.metal = mix(now.metal, 1. - left, gone);
      now.height = mix(now.height, metal.height * .4, gone);
      now.slope = mix(now.slope, metal.slope * (1. - left), gone);
      now.lost = mix(now.lost, metal.lost * (1. - left) + .002, gone);
      now.bare = mix(now.bare, 1. - left * .5, gone);
      now.catches = mix(now.catches, exp(-at.rim / .004), gone);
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
  under: { material: METAL, look: { colour: [.44, .43, .42], dull: .46, brushed: .35 } },
  own: [WEAR, FLAKES],
  effects: [{ effect: RUST, hold: 1.5 }, { effect: DIRT, hold: .8, by: 'wear' }],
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
