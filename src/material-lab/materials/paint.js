// Paint on steel. Clean it is whole and even. Where it comes off, primer shows and then bare steel, and there rust gets in.
// What a file like this consists of: metal.js
import { DIRT } from '../effects/dirt.js'
import { RUST } from '../effects/rust.js'

// Paint that has come off. hold: not used, this is paint's own
const CHIPS = {
  name: 'chips',
  words: 'Chipped',
  code: /* wgsl */ `
  fn chips(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    // over 0 the paint is off
    let flake = (place.broad.y - .5) * .9 + (place.small.z - .5) * .8 + (place.grit.x - .5) * .4 +
      (place.fine.w - .5) * .16 + amount * 1.1 - .9;
    let climb = rise(dpdx(flake), dpdy(flake), place);
    let steep = max(length(climb), .5);
    let gap = flake / steep; // how far inside the bare spot, in metres
    let off = smoothstep(-.5, .5, gap / place.reach);
    // the edge of the paint: a millimetre wide, or one dot where that is more, and then weaker
    let edge = max(.0012, place.reach);
    let rim = max(1. - abs(gap) / edge, 0.) * .0012 / edge;
    let steel = smoothstep(.02, .10, flake + (place.grit.y - .5) * .1); // primer first, then steel
    var now = was;
    now.colour = mix(was.colour, mix(vec3f(.17, .075, .045), vec3f(.36, .35, .34) * (.8 + .4 * place.small.w), steel),
      off);
    now.dull = mix(was.dull, mix(.8, .5, steel), off);
    now.metal = mix(was.metal, steel, off);
    now.height = mix(was.height, .2, off);
    now.slope = was.slope * (1. - off) - climb / steep * rim * 1.2;
    now.lost = mix(was.lost, .004, off);
    now.bare = clamp(1. + gap / .012, 0., 1.); // the damp gets a centimetre in under the paint
    return now;
  }
`
}

export const PAINT = {
  name: 'Painted metal',
  size: .5,
  settings: {
    colour: { words: 'Colour',
      colours: { cream: [.42, .4, .32], white: [.6, .6, .57], green: [.13, .25, .21], mustard: [.42, .28, .07],
        slate: [.13, .16, .2], red: [.36, .045, .03] } },
    dull: { words: 'Dull', from: .1, to: .9, value: .38 },
    uneven: { words: 'Uneven', from: 0, to: 1, value: .4 }
  },
  own: [CHIPS],
  effects: [{ effect: RUST, hold: 1.5 }, { effect: DIRT, hold: .8 }],
  pattern: /* wgsl */ `
  // as a roller leaves it: soft lumps of 3 mm on broader ones, and a fine grain
  fn pattern(uv: vec2f, wide: vec2f) -> Pattern {
    let broad = grain(uv, vec2f(34.), wide);
    let lumps = grain(uv + .37, vec2f(150.), wide);
    let fine = grain(uv + .71, vec2f(460.), wide);
    return Pattern(.5 + broad.height * .4 + lumps.height * .45 + fine.height * .15,
      broad.slope * .02 + lumps.slope * .06 + fine.slope * .03,
      broad.lost * .0008 + lumps.lost * .0072 + fine.lost * .0018);
  }
`,
  surface: /* wgsl */ `
  fn surface(relief: Pattern) -> Surface {
    var made: Surface;
    made.colour = dial.colour.rgb * (1. + (relief.height - .5) * dial.uneven * .12);
    made.dull = dial.dull;
    made.metal = 0.;
    made.height = relief.height;
    made.slope = relief.slope * dial.uneven;
    made.lost = relief.lost * dial.uneven * dial.uneven;
    made.bare = 0.;
    return made;
  }
`
}
