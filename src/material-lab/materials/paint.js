// Paint on steel. Clean it is whole and even. Where it comes off, primer shows and then the real metal of metal.js, and
// there rust gets in.
// What a file like this consists of: metal.js
import { DIRT } from '../effects/dirt.js'
import { RUST } from '../effects/rust.js'
import { METAL } from './metal.js'

// Paint that has come off. hold: not used, this is paint's own
const WEAR = {
  name: 'wear',
  words: 'Chipped',
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    // over 0 the paint is off
    let flake = place.weak + amount * 1.1 - .9;
    let climb = rise(dpdx(flake), dpdy(flake), place);
    let steep = max(length(climb), .5);
    let gap = flake / steep; // how far inside the bare spot, in metres
    let off = smoothstep(-.5, .5, gap / place.reach);
    // the edge of the paint: a millimetre wide, or one dot where that is more, and then weaker
    let edge = max(.0012, place.reach);
    let rim = max(1. - abs(gap) / edge, 0.) * .0012 / edge;
    let steel = smoothstep(.02, .10, flake + (place.grit.y - .5) * .1); // primer first, then steel
    var now = was;
    if (off > 0.) { // only here is the metal looked at
      let metal = beneath(place);
      now.colour = mix(was.colour, mix(vec3f(.17, .075, .045), metal.colour, steel), off);
      now.dull = mix(was.dull, mix(.8, metal.dull, steel), off);
      now.metal = mix(was.metal, metal.metal * steel, off);
      now.height = mix(was.height, metal.height * .4, off);
      now.slope = mix(was.slope, metal.slope * steel, off);
      now.lost = mix(was.lost, metal.lost * steel + .002, off);
      now.rubbed = off * .5;
    }
    now.slope -= climb / steep * rim * 1.2;
    now.bare = smoothstep(-.28, 0., flake); // the damp gets a little way in under the paint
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
