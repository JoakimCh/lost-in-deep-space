// The ship's own white plastic: smooth, moulded, with a fine grain. It neither rusts nor rots. It turns yellow with the
// years, in large soft patches, gets scuffed and scratched, and where it is worst it cracks.
// What a file like this consists of: metal.js
import { CRACKS } from '../effects/cracks.js'
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { WORN_MAP } from '../effects/worn.js'

// hold: not used, this is plastic's own
const WEAR = {
  name: 'wear',
  words: 'Worn',
  ...CRACKS,
  code: /* wgsl */ `
  ${WORN_MAP}
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let map = wornMap(place, amount);
    let blur = max(place.reach, .0002);
    let yellow = smoothstep(.1, 1.1, amount * 1.1 + (place.wide.y - .5) * 1.1 + (place.broad.z - .5) * .3);
    let rubbed = smoothstep(-.7, .05, map + (place.grit.x - .5) * .3);
    // hairs all over, a few deep ones, and black streaks from the soles and wheels that scraped along
    let marks = scratches(place, amount);
    let hairs = scratch(place, 9.7, amount * .8 * rubbed);
    let soles = scratch(place, 1.3, amount * .5).z * smoothstep(.35, .6, place.grit.w) * smoothstep(.0006, .0016, blur + .001);

    // It cracks late, in a few long lines, and whitens along them. A whole net of them looked like dried mud
    var far = place;
    far.uv *= .23;
    far.dx *= .23;
    far.dy *= .23;
    let near = smoothstep(.12, .4, map) * smoothstep(.5, .66, place.broad.x * .6 + place.wide.z * .4 + (place.small.y - .5) * .12);
    let off = (1. - crackRelief(far).height) * .043 + (place.grit.y - .5) * .0008;
    let open = near * .0011;
    let crack = clamp((open - off) / blur + .5, 0., 1.) * min(open * 2. / blur, 1.);
    let strained = exp(-max(off, 0.) / .003) * near;

    var now = was;
    now.colour = was.colour * mix(vec3f(1.), vec3f(.93, .78, .5), yellow * .8);
    now.colour = mix(now.colour, now.colour * .8 + .09, max(strained * .5, max(marks.z, hairs.z * .5) * .6));
    now.colour *= (1. - crack * .85) * (1. - soles * .75);
    now.dull = mix(was.dull, max(was.dull, .56), rubbed);
    now.dull = mix(now.dull, .7, max(marks.z, strained));
    now.slope = was.slope * (1. - rubbed * .6) + marks.xy + hairs.xy * .4;
    now.lost = was.lost + rubbed * .002;
    now.catches = max(max(rubbed * .3, marks.z * .7), max(crack, strained * .5));
    return now;
  }
`
}

export const PLASTIC = {
  key: 'plastic',
  name: 'Plastic',
  size: .5,
  settings: {
    colour: { words: 'Colour',
      colours: { white: [.72, .71, .67], cream: [.6, .54, .42], green: [.24, .4, .31], grey: [.26, .27, .28],
        black: [.022, .023, .025] } },
    dull: { words: 'Dull', from: .1, to: .9, value: .34 },
    grained: { words: 'Grain', from: 0, to: 1, value: .4 }
  },
  own: [WEAR],
  ages: { moss: .7 },
  effects: [{ effect: DIRT, hold: .8, by: 'wear' }, { effect: MOSS, hold: 1 }],
  pattern: /* wgsl */ `
  // as the mould left it: flat bumps of 2 mm, side by side, on a surface that is not quite even
  fn plasticPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let broad = grain(uv, vec2f(11.), wide);
    let bumps = grain(uv + .37, vec2f(210.), wide);
    let fine = grain(uv + .71, vec2f(420.), wide);
    return Pattern(.5 + bumps.height * .6 + fine.height * .3, broad.slope * .008 + bumps.slope * .05 + fine.slope * .04,
      broad.lost * .00006 + bumps.lost * .0025 + fine.lost * .0016);
  }
`,
  surface: /* wgsl */ `
  fn plasticSurface(relief: Pattern, look: PlasticLook, place: Place) -> Surface {
    var made: Surface;
    made.colour = look.colour.rgb * (1. + (relief.height - .5) * look.grained * .06);
    made.dull = look.dull;
    made.height = relief.height;
    made.slope = relief.slope * look.grained;
    made.lost = relief.lost * look.grained * look.grained;
    return made;
  }
`
}
