// Woven cloth over foam, as on seats, bunks and padded walls. It fades, wears thin where people sit and lean, and there the
// threads give way one by one, until the yellow foam shows.
// What a file like this consists of: metal.js
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { WORN_MAP } from '../effects/worn.js'

// hold: not used, this is cloth's own
const WEAR = {
  name: 'wear',
  words: 'Worn',
  code: /* wgsl */ `
  ${WORN_MAP}
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let map = wornMap(place, amount);
    let faded = smoothstep(-.9, .2, map + (place.wide.w - .5) * .5);
    let thin = smoothstep(-.45, .5, map + (place.small.x - .5) * .25 + (place.broad.y - .5) * .5 + (weave.height - .5) * .3);
    // over 0 it is through. The threads on top hold out longest, and so hang over the edge of the hole
    let through = map - .42 + (place.broad.y - .5) * 1.2 + (place.small.z - .5) * .3 + (place.grit.x - .5) * .08 +
      (.55 - weave.height) * .16 + (place.fine.y - .5) * .06;
    let gone = smoothstep(.0, .035, through);
    let light = dot(was.colour, vec3f(.25, .6, .15));

    var now = was;
    now.colour = mix(was.colour, mix(was.colour, vec3f(light) * vec3f(1.06, 1., .9), .5) * 1.15 + .012, faded * .8);
    // where it is thin one sees the pale threads that lie below
    now.colour = mix(now.colour, vec3f(.3, .27, .21) * (.4 + weave.height), thin * .4);
    now.slope = was.slope * (1. + thin * .4);
    now.catches = max(faded * .25, thin * .5);
    // crumbling foam, in the shade of the cloth around it
    let crumbs = place.fine.x * .5 + place.grit.z * .5;
    let foam = mix(vec3f(.27, .215, .13), vec3f(.44, .385, .27), smoothstep(.25, .65, crumbs)) * (.75 + .4 * place.small.y);
    now.colour = mix(now.colour * (1. - smoothstep(-.1, .0, through) * .25), foam * (1. - .6 * exp(-max(through, 0.) / .05)), gone);
    now.slope = mix(now.slope, (place.fine.zw - .5) * .4 + (place.grit.xy - .5) * .3, gone);
    now.catches = mix(now.catches, .5, gone);
    return now;
  }
`
}

export const CLOTH = {
  key: 'cloth',
  name: 'Cloth',
  size: .5,
  settings: {
    colour: { words: 'Colour',
      colours: { grey: [.2, .195, .18], red: [.28, .05, .038], blue: [.055, .095, .2], green: [.07, .14, .085],
        ochre: [.36, .22, .07], white: [.56, .54, .48] } },
    woven: { words: 'Coarse', from: 0, to: 1, value: .6 }
  },
  own: [WEAR],
  ages: { moss: .8 },
  effects: [{ effect: DIRT, hold: 1, by: 'wear' }, { effect: MOSS, hold: 1.15 }],
  pattern: /* wgsl */ `
  // over one thread and under the next, each a little over 2 mm wide and none quite as thick as the other
  fn clothHigh(uv: vec2f, wide: vec2f) -> f32 {
    let bent = uv + vec2f(grain(uv, vec2f(7.), wide).height, grain(uv + .4, vec2f(7.), wide).height) * .006;
    let p = bent * 220.;
    let cell = floor(p);
    let off = p - cell - .5;
    let over = (cell.x + cell.y) % 2. == 0.;
    let across = select(off.x, off.y, over);
    let along = select(off.y, off.x, over);
    let line = (select(cell.x, cell.y, over) + 220.) % 220.;
    let thick = .8 + .4 * chance(vec2f(line, select(3.7, 9.1, over)));
    let lint = grain(uv + .6, vec2f(440.), wide).height * .25;
    return clamp((1. - across * across * 3.2) * (.45 + .55 * cos(along * 3.)) * thick + lint, 0., 1.);
  }
  fn clothPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let high = clothHigh(uv, wide);
    let steep = vec2f(clothHigh(uv + vec2f(wide.x, 0.), wide) - high, clothHigh(uv + vec2f(0., wide.y), wide) - high) *
      .0005 / (wide * .5);
    return Pattern(high, steep / max(1., length(steep) / .45), .02);
  }
`,
  surface: /* wgsl */ `
  var<private> weave: Pattern; // used again by its wear
  fn clothSurface(relief: Pattern, look: ClothLook, place: Place) -> Surface {
    weave = relief;
    var made: Surface;
    made.colour = look.colour.rgb * mix(1., .45 + .9 * relief.height, .3 + .7 * look.woven);
    made.dull = .97;
    made.height = relief.height;
    made.slope = relief.slope * (.3 + .9 * look.woven);
    made.lost = relief.lost;
    made.catches = .2;
    return made;
  }
`
}
