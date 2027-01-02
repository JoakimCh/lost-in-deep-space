// Bark, on the trunks and roots that have come aboard: long rough plates with deep furrows between them, all upright. With
// the years lichen grows on it, and where it has come loose the smooth wood shows.
// What a file like this consists of: metal.js
import { MOSS } from '../effects/moss.js'
import { fromHeights } from '../noise.js'

const SIZE = 1

const WEAR = {
  name: 'wear',
  words: 'Old: lichen, and bark falls off',
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, amount: f32) -> Surface {
    let map = wornMap(place, amount);
    // lichen: pale rosettes, flat on the highest parts
    let grows = (place.broad.z - .5) * .8 + (place.small.y - .5) * .9 + (place.grit.x - .5) * .5 + (was.height - .6) * .5 + amount * .6 - .62;
    let lichen = smoothstep(.0, .05, grows);
    let pale = mix(vec3f(.15, .175, .125), vec3f(.225, .22, .15), place.small.w) * (.6 + .7 * place.fine.x);
    var now = was;
    now.colour = mix(was.colour * (1. - .25 * smoothstep(-.1, .0, grows)), pale, lichen * .75);
    // it comes off in long plates: the furrows are where they break
    let broken = map * .6 - .3 + (place.wide.y - .5) * .9 + (place.runs.x - .5) * .6 + (place.small.z - .5) * .15 + (.5 - was.height) * .12;
    let edge = edgeOf(broken, place, 1.5);
    now.colour *= 1. - .3 * exp(min(edge.inside, 0.) / .004);
    if (edge.gone > 0.) {
      let fibre = barkRelief(Place(place.uv * vec2f(7.3, .31), place.dx * vec2f(7.3, .31), place.dy * vec2f(7.3, .31), place.at, place.normal,
        place.reach, place.blur, place.wide, place.broad, place.small, place.grit, place.fine, place.runs, place.weak, place.touched,
        place.sheltered, place.hit));
      // the thick bark throws its shade on the wood
      let shade = 1. - .75 * exp(-max(edge.inside, 0.) / .008);
      let wood = mix(vec3f(.3, .215, .13), vec3f(.2, .175, .14), place.broad.w) * (.75 + .3 * fibre.height) * shade;
      now = instead(now, Surface(wood, .8, 0., .2, vec2f(fibre.slope.x * .35, 0.) - edge.into * exp(-max(edge.inside, 0.) / .002) * .5,
        .01, 0., .25), edge.gone);
    }
    return now;
  }
`
}

export const BARK = {
  key: 'bark',
  name: 'Bark',
  size: SIZE,
  settings: {
    colour: { words: 'Colour',
      colours: { oak: [.11, .078, .053], pine: [.155, .078, .044], grey: [.15, .138, .118], dark: [.055, .041, .03] } },
    furrowed: { words: 'Furrows', from: 0, to: 1, value: .7 }
  },
  own: [WEAR],
  damp: 'lichen and moss',
  along: { wear: { damp: .4, moss: .3 } },
  effects: [{ effect: MOSS, hold: 1.31 }],
  pattern: /* wgsl */ `
  // Furrows lie where stretched noise goes through 0: so they run upright, split and meet again. Plates cut out as cells
  // were all of one size, and looked like a stone wall
  fn barkHigh(uv: vec2f, wide: vec2f) -> f32 {
    let bent = uv + vec2f(grain(uv, vec2f(12., 18.), wide).height * .0175 + grain(uv + .3, vec2f(44., 52.), wide).height * .007 +
      grain(uv + .6, vec2f(160.), wide).height * .0035, grain(uv + .8, vec2f(26.), wide).height * .015);
    let ridge = abs(grain(bent, vec2f(26., 6.), wide).height + grain(bent + .21, vec2f(58., 14.), wide).height * .45);
    let split = abs(grain(bent + .37, vec2f(74., 18.), wide).height);
    // short cracks across, and only on some ridges
    let across = abs(grain(bent + .53, vec2f(18., 46.), wide).height) + smoothstep(.05, -.15, grain(uv + .11, vec2f(22., 14.), wide).height) * .45;
    let top = smoothstep(.0, .2, ridge);
    let steps = floor((ridge * 2.6 + grain(bent + .7, vec2f(62., 34.), wide).height * .6) * 5.) / 5.;
    let rough = grain(bent + .2, vec2f(100., 38.), wide).height * .25 + grain(bent + .5, vec2f(300., 120.), wide).height * .22 +
      grain(uv + .9, vec2f(660., 500.), wide).height * .16;
    return clamp(.06 + top * (.3 + steps * .36 + rough) * (.45 + .55 * smoothstep(.0, .07, split)) * (.5 + .5 * smoothstep(.0, .06, across)) +
      ridge * .25 + grain(uv + .4, vec2f(180., 22.), wide).height * .12, 0., 1.);
  }
  ${fromHeights({ key: 'bark', size: SIZE, deep: .022, steepest: .48, lost: .03 })}
`,
  surface: /* wgsl */ `
  fn barkSurface(relief: Pattern, look: BarkLook, place: Place) -> Surface {
    let at = place.uv * ${SIZE};
    let flakes = patches4(at * vec2f(38., 12.) + 3.);
    let tone = flakes.x * .55 + patches(at * 3.1 + 17.) * .45;
    let deep = smoothstep(.42, .08, relief.height) * look.furrowed;
    var made: Surface;
    // weathered grey on top, warmer where it has lately split, and dark down in the furrows
    let grey = vec3f(lightOf(look.colour.rgb)) * vec3f(1.1, 1., .88) * .95;
    made.colour = mix(look.colour.rgb, grey, smoothstep(.45, .85, relief.height) * .5 * tone + .1) * (.7 + .6 * tone) * (.12 + 1.15 * relief.height);
    // the inner bark shows red-brown where a flake came off
    made.colour = mix(made.colour, look.colour.rgb * vec3f(1.25, .85, .6) * .7, smoothstep(.55, .7, flakes.y * .6 + tone * .4) * .4);
    made.colour *= 1. - deep * .8;
    made.dull = .94;
    made.height = relief.height;
    made.slope = relief.slope * (.35 + .75 * look.furrowed);
    made.lost = relief.lost;
    made.catches = .25 + .6 * deep;
    return made;
  }
`
}
