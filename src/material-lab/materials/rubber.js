// Rubber: for floors, mats, seals and wheels. Smooth, with studs, or with ribs. Feet polish the studs and wear them flat.
// With the years it dries out: it goes grey and gets full of fine cracks.
// What a file like this consists of: metal.js
import { CRACKS } from '../effects/cracks.js'
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { WORN_MAP } from '../effects/worn.js'

const SIZE = .5

// hold: not used, this is rubber's own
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
    let dry = smoothstep(-.75, .15, map + (place.small.w - .5) * .5);
    let trodden = smoothstep(-.35, .3, map) * studs.z;
    var close = place;
    close.uv *= 4.;
    close.dx *= 4.;
    close.dy *= 4.;
    let net = crackRelief(close);
    let near = smoothstep(-.35, .3, map + (place.small.y - .5) * .6);
    let off = (1. - net.height) * .0025;
    let open = near * .0005;
    let crack = clamp((open - off) / blur + .5, 0., 1.) * min(open * 2. / blur, 1.) * smoothstep(.004, .001, place.reach);
    let marks = scratches(place, amount);

    var now = was;
    // what dries out looks dusty, and never gets lighter than a dark grey
    let light = dot(was.colour, vec3f(.25, .6, .15));
    now.colour = mix(was.colour, mix(was.colour, vec3f(light), .6) * 1.25 + vec3f(.021, .0195, .017) * (.6 + .8 * place.grit.y), dry * .85);
    now.colour *= (1. - crack * .8) * (1. + marks.z * .6);
    now.dull = mix(mix(was.dull, .88, dry), .42, trodden * .7);
    now.slope = was.slope - studs.xy * trodden * .6 + marks.xy * 1.3;
    now.lost = was.lost + dry * .01 * (1. - trodden);
    now.catches = max(max(dry * .2, crack), max(studs.w * (.35 + .4 * amount), marks.z * .6)) * (1. - trodden * .6);
    return now;
  }
`
}

export const RUBBER = {
  key: 'rubber',
  name: 'Rubber',
  size: SIZE,
  settings: {
    relief: { words: 'Surface', choices: ['Smooth', 'Studs', 'Ribs'], value: 1 },
    colour: { words: 'Colour',
      colours: { black: [.018, .018, .019], grey: [.085, .088, .09], red: [.12, .028, .02], green: [.03, .06, .045] } },
    dull: { words: 'Dull', from: .2, to: .95, value: .58 }
  },
  own: [WEAR],
  ages: { moss: .8 },
  effects: [{ effect: DIRT, hold: .9, by: 'wear' }, { effect: MOSS, hold: 1.1 }],
  pattern: /* wgsl */ `
  // hardly anything: soft lumps and a fine, dull grain
  fn rubberPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let broad = grain(uv, vec2f(19.), wide);
    let fine = grain(uv + .37, vec2f(330.), wide);
    return Pattern(.5 + broad.height * .3 + fine.height * .6, broad.slope * .015 + fine.slope * .07,
      broad.lost * .0002 + fine.lost * .0049);
  }
`,
  surface: /* wgsl */ `
  // how studs or ribs slope here (x, y), how much of a top this dot is, and how much of the foot of one
  var<private> studs: vec4f;
  fn studsAt(at: vec2f, reach: f32, ribs: bool) -> vec4f {
    let apart = select(.032, .012, ribs);
    var away = (fract(at / apart) - .5) * apart;
    if (ribs) { away.x = 0.; }
    let far = length(away);
    let edge = select(.0115, .0032, ribs);
    let steep = smoothstep(edge - .0016, edge, far) * smoothstep(edge + .0016, edge, far);
    // smaller than a dot they are only dullness
    let seen = smoothstep(.0035, .0012, reach);
    return vec4f(-away / max(far, 1e-5) * steep * seen, mix(.4, smoothstep(edge, edge - .001, far), seen),
      smoothstep(edge - .0005, edge + .0008, far) * exp(-max(far - edge, 0.) / .003) * seen);
  }
  fn rubberSurface(relief: Pattern, look: RubberLook, place: Place) -> Surface {
    studs = vec4f(0., 0., 1., 0.);
    if (look.relief > .5) { studs = studsAt(place.uv * ${SIZE}, place.reach, look.relief > 1.5); }
    var made: Surface;
    made.colour = look.colour.rgb * (.85 + .3 * relief.height) * (1. - studs.w * .35);
    made.dull = look.dull;
    made.height = relief.height * .4 + studs.z * .6;
    made.slope = relief.slope + studs.xy * 1.1;
    made.lost = relief.lost;
    made.catches = studs.w * .5;
    return made;
  }
`
}
