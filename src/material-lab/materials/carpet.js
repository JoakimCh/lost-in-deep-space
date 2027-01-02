// Carpet: loops of thick yarn, each in one colour, so that what is woven into it has steps. Feet press it flat, and at last
// wear it down to the jute it was woven on.
// What a file like this consists of: metal.js
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { STAINS } from '../effects/stains.js'
import { fromHeights } from '../noise.js'
import { CLOTH } from './cloth.js'

const SIZE = .5
const LOOPS = 80 // across half a metre

const WEAR = {
  name: 'wear',
  words: 'Worn',
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, amount: f32) -> Surface {
    let map = wornMap(place, amount);
    let flat1 = smoothstep(-.8, .05, map + (place.broad.x - .5) * .4);
    let light = lightOf(was.colour);
    // something was spilled, and never came out again
    let spilled = smoothstep(.0, .09, (place.broad.y - .5) * 1.1 + (place.wide.x - .5) * .8 + (place.small.y - .5) * .25 + amount * .3 - .52);
    // the yarn thins, and the lowest loops go first
    let thin = map * .8 - .16 + (place.wide.y - .5) * .7 + (place.broad.w - .5) * .7 + (place.small.x - .5) * .3 + (.55 - was.height) * .3 +
      (place.fine.y - .5) * .1;
    let gone = smoothstep(.0, .07, thin);
    var now = was;
    now.colour = mix(was.colour, mix(was.colour, vec3f(light) * vec3f(1.08, 1., .88), .4) * .85, flat1);
    now.colour *= mix(vec3f(1.), vec3f(.52, .42, .32), spilled * .75);
    now.slope = was.slope * (1. - flat1 * .4);
    now.catches = max(flat1 * .35, smoothstep(-.3, .0, thin) * .5);
    if (gone > 0.) {
      var jute = beneath(place);
      jute.colour *= (.75 + .5 * place.small.w) * (1. - .4 * (1. - smoothstep(.0, .25, thin)));
      now = instead(now, jute, gone);
    }
    return now;
  }
`
}

export const CARPET = {
  key: 'carpet',
  name: 'Carpet',
  size: SIZE,
  settings: {
    woven: { words: 'Woven', choices: ['Plain', 'Flecked', 'Diamonds', 'Bands'], value: 1 },
    colour: { words: 'Colour',
      colours: { red: [.2, .032, .028], grey: [.13, .13, .128], blue: [.04, .07, .13], green: [.05, .085, .05],
        brown: [.13, .08, .045] } },
    second: { words: 'The other colour',
      colours: { ochre: [.38, .24, .085], cream: [.42, .37, .27], rust: [.28, .09, .03], night: [.03, .04, .055] } }
  },
  under: { material: CLOTH, look: { colour: [.34, .26, .155], woven: 1 } },
  own: [WEAR],
  damp: 'stains and mould',
  along: { wear: { damp: .3, moss: .7 } },
  effects: [{ effect: STAINS, hold: 0.6 }, { effect: DIRT, hold: 1 }, { effect: MOSS, hold: 1.33 }],
  pattern: /* wgsl */ `
  // every loop a short, fat worm, lying its own way, with the twist of the yarn on it
  fn carpetHigh(uv: vec2f, wide: vec2f) -> f32 {
    let p = uv * ${LOOPS}. + vec2f(grain(uv, vec2f(31.), wide).height, grain(uv + .3, vec2f(31.), wide).height) * .8;
    let cell = floor(p);
    var high = 0.;
    for (var i = 0; i < 9; i++) {
      let other = cell + vec2f(f32(i % 3), f32(i / 3)) - 1.;
      let round = (other % ${LOOPS}. + ${LOOPS}.) % ${LOOPS}.;
      let away = p - other - .3 - .4 * vec2f(chance(round + 5.1), chance(round + 37.9));
      let turn = (chance(round + 61.7) - .5) * 2.4;
      let along = vec2f(cos(turn), sin(turn));
      let q = vec2f(dot(away, along) * .78, dot(away, vec2f(-along.y, along.x)) * 1.45);
      let here = sqrt(max(1. - dot(q, q) * 1.6, 0.)) * (.7 + .3 * chance(round + 17.9));
      high = max(high, here * (.9 + .1 * sin((q.x + q.y) * 16.)));
    }
    return clamp(high * .9 + grain(uv + .6, vec2f(460.), wide).height * .2, 0., 1.);
  }
  ${fromHeights({ key: 'carpet', size: SIZE, deep: .0028, steepest: .47, lost: .05 })}
`,
  surface: /* wgsl */ `
  fn carpetSurface(relief: Pattern, look: CarpetLook, place: Place) -> Surface {
    // one loop, one colour
    // the slope leads to the middle of the loop, or its colour would end in a square
    let loop1 = floor(place.uv * ${LOOPS}. + relief.slope * 1.3);
    let at = (loop1 + .5) * ${SIZE / LOOPS};
    let seen = smoothstep(.006, .0025, place.reach);
    var other = 0.;
    if (look.woven > 2.5) {
      let x = abs(fract(at.y / .42) - .5) * .42;
      other = max(step(abs(x - .05), .0125), step(abs(x - .083), .004));
    } else if (look.woven > 1.5) {
      let p = abs(fract(at / vec2f(.17, .24)) - .5);
      let far = p.x + p.y;
      other = max(step(abs(far - .5), .05), step(far, .13));
    } else if (look.woven > .5) {
      other = mix(.13, step(chance(loop1 + 3.3), .16) * (.5 + .5 * chance(loop1 + 9.1)), seen);
    }
    var made: Surface;
    let yarn = mix(look.colour.rgb, look.second.rgb, other);
    made.colour = yarn * (.3 + .95 * relief.height) * (.86 + .28 * mix(.5, chance(loop1 + 13.7), seen));
    made.dull = .98;
    made.height = relief.height;
    made.slope = relief.slope;
    made.lost = relief.lost;
    made.catches = .3 * (1. - relief.height);
    return made;
  }
`
}
