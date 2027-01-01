// Paint on steel. Clean it is whole and even. Wear rubs it thin and chips it, and where that lays the real metal of
// metal.js bare, rust gets in.
// What a file like this consists of: metal.js
import { DIRT } from '../effects/dirt.js'
import { RUST } from '../effects/rust.js'
import { METAL } from './metal.js'

const PRIMER = 'vec3f(.35, .345, .33)' // pale grey. Brown would be taken for rust

// Rubbed thin by hands and feet, and scratched. Where it is worn through, the paint breaks off at the edge: a crisp,
// chipped line with a little primer along it, and single chips just outside. The steel inside has lain open for years:
// dull, stained and grimy. hold: not used, this is paint's own
const WEAR = {
  name: 'wear',
  words: 'Worn',
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let map = (place.wide.x - .5) * .7 + (place.broad.y - .5) * .5 + (place.small.z - .5) * .3 + place.touched * .6 -
      .88 + amount * 1.1;
    let level = map + (place.grit.x - .5) * .14 + (place.fine.w - .5) * .06;
    // noise folded in the middle has creases, and so the edge gets corners, as of something that broke
    let folded = .05 - abs(place.grit.y - .5) * .2 - abs(place.small.x - .5) * .2;
    let chips = smoothstep(.68, .76, place.grit.z + (place.fine.x - .5) * .25) * smoothstep(-.22, -.04, map) * .16;
    // well inside nothing hangs on any more
    let cleared = smoothstep(.0, .1, map);
    let broken = map + folded + (place.fine.w - .5) * .05 + chips - .03 + cleared * .14;
    // how many metres from the edge of the paint, more than 0 where it has gone
    let climb = rise(dpdx(broken), dpdy(broken), place);
    let steep = max(length(climb), 1.);
    let inside = broken / steep;
    let gone = clamp(.5 + inside / max(place.reach, .0002), 0., 1.);
    let smoothed = smoothstep(-.7, 0., level);
    let marks = scratches(place, amount);

    var now = was;
    // thin paint is smooth, and along the edge it has lifted a little
    let lip = exp(-abs(inside) / .0012);
    now.dull = mix(was.dull, max(was.dull * .7, .14), smoothed);
    now.slope = was.slope * (1. - smoothed * .7) + marks.xy - climb / steep * lip * .3;
    now.lost = was.lost * (1. - smoothed * .7) + marks.z * .003;
    now.colour = mix(was.colour * (1. + lip * .12), ${PRIMER}, marks.z * .8);
    now.bare = marks.z * .5;
    now.catches = max(marks.z * .7, smoothstep(-.4, -.02, level));
    if (gone > 0.) {
      let metal = beneath(place);
      let left = smoothstep(.0015, 0., inside - .0008 - max(place.fine.y - .4, 0.) * .014) * (1. - cleared);
      // stains of old damp and hands, and only the scratches still shine
      let stain = clamp(.5 + (place.small.w - .5) * 1.3 + (place.grit.w - .5) * .9 + (place.broad.w - .5) * .8, 0., 1.);
      let steel = metal.colour * mix(vec3f(.8, .78, .75), vec3f(.42, .37, .31), stain) * (1. + marks.z * .8);
      let shadow = 1. - .5 * exp(-max(inside, 0.) / .0012);
      now.colour = mix(now.colour, mix(steel, ${PRIMER} * .85, left) * shadow, gone);
      now.dull = mix(now.dull, mix(mix(.56, .74, stain) - marks.z * .2, .8, left), gone);
      now.metal = mix(was.metal, 1. - left, gone);
      now.height = mix(was.height, metal.height * .4, gone);
      now.slope = mix(now.slope, metal.slope * (1. - left) + marks.xy, gone);
      now.lost = mix(now.lost, metal.lost + .004, gone);
      now.bare = mix(now.bare, 1. - left * .5, gone);
      now.catches = mix(now.catches, .15 + .35 * stain, gone);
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
  own: [WEAR],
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
