// Paint on steel. Clean it is whole and even. Hands rub it thin, age makes it flake: two things, and where
// either lays the real metal of metal.js bare, rust gets in.
// What a file like this consists of: metal.js
import { DIRT } from '../effects/dirt.js'
import { RUST } from '../effects/rust.js'
import { METAL } from './metal.js'

const PRIMER = 'vec3f(.35, .345, .33)' // pale grey. Brown would be taken for rust

// Rubbed thin by hands and feet, and scratched. It goes smoothly and first where hands come: shiny paint, then a little
// primer, then metal. hold: not used, this is paint's own
const WEAR = {
  name: 'wear',
  words: 'Worn',
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let rubbed = (place.wide.x - .5) * .7 + (place.broad.y - .5) * .5 + (place.small.z - .5) * .22 +
      (place.grit.x - .5) * .14 + (place.fine.w - .5) * .06 + place.touched * .6 + amount * 1.1 - .88;
    let smoothed = smoothstep(-.7, 0., rubbed);
    let thin = smoothstep(0., .06, rubbed);
    let through = smoothstep(.07, .16, rubbed);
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
    now.catches = marks.z;
    return now;
  }
`
}

// Paint is a thin skin, and breaks like one. Age and damp crack it into plates of some 4 cm. Each plate is whole, cracked
// round its edge, lifting, or gone, all of it at once: cut off by noise alone it crumbled, as if it had corroded
const FLAKES = {
  name: 'flakes',
  words: 'Flaking',
  code: /* wgsl */ `
  const PLATES = 12.; // in a picture, each way
  fn middleOf(plate: vec2f) -> vec2f {
    return plate + .5 + (vec2f(chance(plate + 7.3), chance(plate + 51.7)) - .5) * .85;
  }
  fn plateNear(cell: vec2f, i: i32) -> vec2f { return cell + vec2f(f32(i % 3), f32(i / 3)) - 1.; }
  // how loose a whole plate is: over 0 it has gone. By the same large areas as place.weak, read in its middle
  fn loose(plate: vec2f, middle: vec2f, amount: f32) -> f32 {
    let at = TURNED * vec3f(middle / PLATES * .5, 0.);
    return (slowNoise(at * .047).x - .5) * 1.5 + (slowNoise(at * .27).y - .5) * .8 + (chance(plate + 23.1) - .5) * .4 +
      amount * 1.35 - .95;
  }
  // small plates of some 8 mm. Those whose middle lies near the edge of the paint are still there, as a whole
  fn primerLeft(p: vec2f, edge: f32, out: vec2f) -> f32 {
    let small = p * 5.;
    let cell = floor(small);
    var nearest = 9.;
    var middle = vec2f(0.);
    var mine = vec2f(0.);
    for (var i = 0; i < 9; i++) {
      let plate = plateNear(cell, i);
      let away = middleOf(plate) - small;
      if (dot(away, away) < nearest) {
        nearest = dot(away, away);
        middle = away;
        mine = plate;
      }
    }
    let fromPaint = edge - dot(middle, out) / 5. * .5 / PLATES;
    return select(0., 1., fromPaint < .009 * chance(mine + 88.3) - .001);
  }
  fn flakes(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    // the cracks are a little crooked
    let p = place.uv * PLATES + (place.small.xy - .5) * .5 + (place.grit.xy - .5) * .1;
    let cell = floor(p);
    var mine = 4;
    var nearest = 9.;
    var middles: array<vec2f, 9>;
    for (var i = 0; i < 9; i++) {
      middles[i] = middleOf(plateNear(cell, i));
      let away = middles[i] - p;
      if (dot(away, away) < nearest) {
        nearest = dot(away, away);
        mine = i;
      }
    }
    // the plate across the nearest crack, and how far off that crack is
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
    edge *= .5 / PLATES; // in metres
    let here = loose(plateNear(cell, mine), middles[mine], amount);
    let there = loose(plateNear(cell, next), middles[next], amount);
    let dot1 = place.reach;
    let step = clamp(.5 + edge / dot1, 0., 1.);
    let gone = select(select(0., 1. - step, there > 0.), select(step, 1., there > 0.), here > 0.);
    let broken = (here > 0.) != (there > 0.); // the crack is the edge of a hole

    var now = was;
    if (gone < 1.) {
      // cracks, a third of a millimetre wide, or one dot and then weaker
      let wide = max(.00035, dot1);
      let crack = smoothstep(-.75, -.3, max(here, there)) * max(1. - edge / wide, 0.) * .00035 / wide;
      // and the rim curls up, most beside a hole
      let lift = smoothstep(-.6, 0., here) * select(.35, 1., broken);
      let curl = lift * smoothstep(.009, 0., edge);
      now.colour = was.colour * (1. - crack * .8);
      now.slope = was.slope + out * (curl * .3 - crack * .5);
      now.lost = was.lost + crack * .02;
      now.bare = max(was.bare, max(crack * .6, select(0., .85 * exp(-edge / .004), broken)));
      now.catches = max(was.catches, max(crack, curl * .5));
    }
    if (gone > 0.) {
      let metal = beneath(place);
      // the primer has gone with it, but for small flakes that still hang on along the paint
      let left = select(0., primerLeft(p, edge, out), broken && edge < .018);
      // the paint around it stands up and throws a shadow
      let shadow = select(0., .6 * exp(-edge / .0022), broken);
      now.colour = mix(now.colour, mix(metal.colour, ${PRIMER}, left) * (1. - shadow), gone);
      now.dull = mix(now.dull, mix(metal.dull, .75, left), gone);
      now.metal = mix(now.metal, 1. - left, gone);
      now.height = mix(now.height, metal.height * .4, gone);
      now.slope = mix(now.slope, metal.slope * (1. - left), gone);
      now.lost = mix(now.lost, metal.lost * (1. - left) + .002, gone);
      now.bare = mix(now.bare, 1. - left * .5, gone);
      now.catches = mix(now.catches, select(0., exp(-edge / .004), broken), gone);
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
  effects: [{ effect: RUST, hold: 1.5 }, { effect: DIRT, hold: .8 }],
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
