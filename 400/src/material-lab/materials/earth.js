// Earth, in beds and planters and where plants have brought it along: fine crumbs, here and there a stone. Trodden on it
// gets packed, pale and smooth, and where it is dry it cracks. Moss feels at home on it.
// What a file like this consists of: metal.js
import { CRACKS } from '../effects/cracks.js'
import { MOSS } from '../effects/moss.js'
import { fromHeights } from '../noise.js'

const SIZE = .5

const WEAR = {
  name: 'wear',
  words: 'Trodden',
  ...CRACKS,
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, amount: f32) -> Surface {
    // feet go where it is lowest, and not along the edges as hands do
    let wet = max(dial.look.wet, dial.damp);
    let map = amount * 1.5 - .75 + (place.wide.x - .5) * .9 + (place.broad.y - .5) * .5 + (place.small.z - .5) * .2;
    let packed = smoothstep(-.25, .2, map + (was.height - .5) * -.25);
    let dry = packed * (1. - wet);
    let net = crackAt(place, .55);
    let near = smoothstep(.05, .5, map + (place.broad.w - .5) * .6) * smoothstep(.45, .2, wet);
    let off = net.off + (place.fine.y - .5) * .0012;
    let crack = lineOf(off, near * .0022, place);
    var now = was;
    let dust = was.colour * (1.15 + .5 * place.small.x) + vec3f(.016, .013, .009);
    now.colour = mix(was.colour, mix(dust, was.colour * .8, wet) * (.85 + .3 * place.grit.y), packed * .8) * (1. - crack * .8);
    now.slope = was.slope * (1. - packed * .72) + net.way * exp(-max(off, 0.) / .004) * near * .7;
    now.height = mix(was.height, .5, packed * .7);
    now.dull = mix(was.dull, .93, dry);
    now.catches = mix(was.catches, .35, packed);
    return now;
  }
`
}

export const EARTH = {
  key: 'earth',
  name: 'Earth',
  size: SIZE,
  settings: {
    colour: { words: 'Colour',
      colours: { soil: [.083, .052, .032], black: [.042, .03, .021], sand: [.36, .265, .16], clay: [.22, .1, .052],
        grey: [.17, .155, .13] } },
    wet: { words: 'Wet', from: 0, to: 1, value: .25 },
    stones: { words: 'Stones', from: 0, to: 1, value: .25 }
  },
  own: [WEAR],
  damp: 'wet',
  effects: [{ effect: MOSS, hold: 1.32 }],
  pattern: /* wgsl */ `
  // crumbs, each a little lump, pushed out of their rows by the noise
  fn crumbs(uv: vec2f, many: f32) -> f32 {
    let p = uv * many;
    let cell = floor(p);
    var high = 0.;
    for (var i = 0; i < 9; i++) {
      let other = cell + vec2f(f32(i % 3), f32(i / 3)) - 1.;
      let round = (other % many + many) % many;
      let away = other + .1 + .8 * vec2f(chance(round + 5.1), chance(round + 37.9)) - p;
      let size = .25 + .6 * chance(round + 71.3);
      high = max(high, sqrt(max(1. - dot(away, away) / (size * size), 0.)) * size);
    }
    return high;
  }
  fn earthHigh(uv: vec2f, wide: vec2f) -> f32 {
    let bent = uv + vec2f(grain(uv, vec2f(50.), wide).height, grain(uv + .3, vec2f(50.), wide).height) * .016 +
      vec2f(grain(uv, vec2f(170.), wide).height, grain(uv + .3, vec2f(170.), wide).height) * .006;
    return clamp(.1 + grain(uv + .9, vec2f(9.), wide).height * .1 + crumbs(bent, 30.) * .55 + crumbs(bent + .4, 83.) * .38 +
      grain(uv + .6, vec2f(330.), wide).height * .25 + grain(uv + .2, vec2f(140.), wide).height * .2, 0., 1.);
  }
  ${fromHeights({ key: 'earth', size: SIZE, deep: .013, steepest: .47, lost: .03 })}
`,
  surface: /* wgsl */ `
  // at most one stone in every 6 cm. How it slopes, how much of this dot it is, and a number for it
  fn stoneAt(at: vec2f, many: f32, ragged: f32, place: Place) -> vec4f {
    let p = at / .06;
    let cell = floor(p);
    let dice = chances(cell + 3.3);
    if (dice.x > many * .6) { return vec4f(0.); }
    let more = chances(cell + 31.1);
    let size = .003 + .016 * dice.y * dice.z * dice.w;
    let away = (p - cell - .5 - (more.xy - .5) * .4) * .06;
    if (dot(away, away) > size * size * 5.) { return vec4f(0.); }
    let turn = more.z * 3.1416;
    let along = vec2f(cos(turn), sin(turn));
    let q = vec2f(dot(away, along) * .75, dot(away, vec2f(-along.y, along.x)) * 1.15);
    // a little square, as broken stones are
    let far = pow(pow(abs(q.x), 2.6) + pow(abs(q.y), 2.6), 1. / 2.6) + (ragged - .4) * size * 1.1;
    return vec4f(-away / max(length(away), 1e-5) * smoothstep(.35, 1., far / size) * .5, covered(size - far, place), more.w);
  }
  fn earthSurface(relief: Pattern, look: EarthLook, place: Place) -> Surface {
    let at = place.uv * ${SIZE};
    let clouds = patches(at * 2.9 + 7.) * .6 + patches(at * 11. + 31.) * .4;
    let wet = clamp(max(look.wet, dial.damp) * (.55 + .9 * clouds), 0., 1.);
    let stone = stoneAt(at, look.stones, relief.height, place);
    var made: Surface;
    made.colour = look.colour.rgb * (.15 + 1.6 * relief.height) * (.75 + .5 * clouds);
    made.colour = mix(made.colour, mix(vec3f(.11, .1, .09), vec3f(.24, .205, .16), stone.w) * (.35 + 1.1 * relief.height), stone.z);
    // water fills the gaps between the grains: darker, and it starts to shine
    made.colour *= 1. - .55 * wet;
    made.dull = mix(.97, mix(.5, .32, stone.z), wet * wet);
    made.height = mix(relief.height, .9, stone.z);
    made.slope = mix(relief.slope * (1. - wet * .25), stone.xy * .8 + relief.slope * .5, stone.z);
    made.lost = relief.lost * (1. - .7 * wet);
    made.catches = .75 * (1. - stone.z);
    return made;
  }
`
}
