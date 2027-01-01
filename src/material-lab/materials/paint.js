// Paint on steel. Clean it is whole and even. Wear rubs it thin and chips it, and where that lays the real metal of
// metal.js bare, rust gets in.
// What a file like this consists of: metal.js
import { DENTS } from '../effects/dents.js'
import { DIRT } from '../effects/dirt.js'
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
    // a crack lies where the noise goes through its middle. The paint along it has come off too, less and less further out,
    // and then there is only a hair of it
    let near = smoothstep(-.34, -.05, map);
    let one = abs(place.small.x - .5 + (place.grit.x - .5) * .3 + (place.fine.y - .5) * .05);
    let other = abs(place.small.w - .5 + (place.grit.z - .5) * .3 + (place.fine.z - .5) * .05);
    let crooked = min(one, other);
    let broken = map + folded + (place.fine.w - .5) * .025 + chips - .03 + cleared * .26 +
      max(1. - crooked / .05, 0.) * near * .24;
    let hair = max(.0003, place.reach);
    let crack = max(1. - crooked / (hair * 30.), 0.) * min(near * near * 1.5, 1.) * .0008 / hair;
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

    var now = was;
    // thin paint is smooth, and along the edge it has lifted a little
    let lip = exp(-abs(broken) / .02) * near;
    now.dull = mix(was.dull, max(was.dull * .7, .14), smoothed);
    now.slope = was.slope * (1. - smoothed * .7) + onPaint.xy - climb / steep * lip * .3;
    now.lost = was.lost * (1. - smoothed * .7) + onPaint.z * .003;
    now.colour = mix(was.colour * (1. + lip * .4), ${PRIMER}, onPaint.z * .6) * (1. - min(crack, 1.) * .85);
    now.bare = max(onPaint.z, crack) * .5;
    // dirt gathers first where the paint will come off next, in the very shape of it
    now.catches = max(crack, smoothstep(-.62, -.1, map + folded * .6) * (1. - lip * .6));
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
  effects: [{ effect: RUST, hold: 1.5 }, { effect: DIRT, hold: .8, by: 'wear' }, { effect: DENTS, hold: 1,
    by: 'wear' }],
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
