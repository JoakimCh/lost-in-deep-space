// Biomass, what grows in the foulest corners of the ship: a wet mat of soft lumps with a net of veins over it, in the way of
// slime moulds. Nobody can say whether it is a plant. When it dries out it gets dull and dark, shrinks and cracks.
// What a file like this consists of: metal.js
import { CRACKS } from '../effects/cracks.js'
import { MOSS } from '../effects/moss.js'
import { fromHeights } from '../noise.js'

const SIZE = .5

const WEAR = {
  name: 'wear',
  words: 'Dried out',
  ...CRACKS,
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, years: f32) -> Surface {
    // where it is damp it does not dry
    let amount = years * (1. - dial.damp);
    let dry = smoothstep(-.1, .35, amount * 1.35 - .6 + (place.wide.x - .5) * .9 + (place.broad.y - .5) * .7 + (.5 - was.height) * .3);
    let skin = smoothstep(.0, .5, amount + (place.broad.z - .5) * .5);
    let net = crackAt(place, 1.7);
    let crack = lineOf(net.off + (place.fine.y - .5) * .0006, smoothstep(.5, 1., dry) * .0011 * (.4 + 1.2 * place.small.y), place);
    let light = lightOf(was.colour);
    var now = was;
    now.colour = mix(was.colour, vec3f(light) * vec3f(.85, .58, .38) * (.6 + .6 * place.grit.x) + .004, dry * .85) * (1. - crack * .85);
    now.dull = mix(mix(was.dull, max(was.dull, .45), skin), .92, dry);
    // shrivelled: finer and harder wrinkles
    now.slope = was.slope * (1. + .3 * dry) + (place.fine.xy - .5) * .35 * dry + net.way * exp(-max(net.off, 0.) / .002) * dry * .6;
    now.catches = mix(was.catches, .55, dry);
    return now;
  }
`
}

export const BIOMASS = {
  key: 'biomass',
  name: 'Biomass',
  size: SIZE,
  settings: {
    colour: { words: 'Colour',
      colours: { flesh: [.27, .105, .07], ochre: [.3, .165, .035], grey: [.2, .165, .13], dark: [.075, .03, .03] } },
    second: { words: 'Its veins',
      colours: { purple: [.11, .018, .035], yellow: [.5, .3, .03], pale: [.42, .31, .22], black: [.02, .012, .012] } },
    veined: { words: 'Veins', from: 0, to: 1, value: .5 },
    wet: { words: 'Wet', from: 0, to: 1, value: .7 }
  },
  own: [WEAR],
  damp: 'keeps it fresh',
  effects: [{ effect: MOSS, hold: 1.14 }],
  pattern: /* wgsl */ `
  // soft lumps that press against one another: 1 in the middle of one
  fn swollen(uv: vec2f, many: f32) -> f32 {
    let p = uv * many;
    let cell = floor(p);
    var sum = 0.;
    for (var i = 0; i < 25; i++) {
      let other = cell + vec2f(f32(i % 5), f32(i / 5)) - 2.;
      let round = (other % many + many) % many;
      let away = other + vec2f(chance(round + 5.1), chance(round + 37.9)) - p;
      sum += exp(-dot(away, away) * (4. + 9. * chance(round + 71.3)) * 1.6);
    }
    return 1. - exp(-sum * 1.3);
  }
  fn biomassHigh(uv: vec2f, wide: vec2f) -> f32 {
    let bent = uv + vec2f(grain(uv, vec2f(8.), wide).height, grain(uv.yx + .4, vec2f(8.), wide).height) * .05 +
      vec2f(grain(uv + .6, vec2f(37.), wide).height, grain(uv.yx + .9, vec2f(37.), wide).height) * .01;
    // small blisters in crowds
    let crowd = smoothstep(-.02, .3, grain(uv + .15, vec2f(6.), wide).height);
    return clamp(.1 + swollen(bent, 7.) * .5 + swollen(bent + .3, 19.) * .25 + swollen(bent + .7, 53.) * .24 * crowd +
      grain(uv + .8, vec2f(150.), wide).height * .05, 0., 1.);
  }
  ${fromHeights({ key: 'biomass', size: SIZE, deep: .024, steepest: .48, lost: .004 })}
`,
  surface: /* wgsl */ `
  fn biomassSurface(relief: Pattern, look: BiomassLook, place: Place) -> Surface {
    let at = place.uv * ${SIZE};
    let large = patches4(at * 5.1 + 7.);
    let small = patches4(at * 19. + 31.);
    let clouds = large.x * .6 + small.x * .4;
    // thick veins that lie on top, thicker here than there, and a finer net of them under the skin
    let thick = .0085 * look.veined * smoothstep(.3, .85, large.y * .75 + small.y * .35);
    let net = crackAt(place, .6);
    let vein = covered(thick - net.off, place);
    let fine = crackAt(place, 2.1);
    let under = smoothstep(.0022, .0, fine.off) * min(look.veined * 1.6, 1.) * smoothstep(.2, .6, clouds);
    let round = clamp(net.off / max(thick, 1e-4), 0., 1.);
    var made: Surface;
    // it lets a little light in: the thin parts are paler and yellower
    let pale = look.colour.rgb * 1.5 + vec3f(.05, .035, .008);
    made.colour = mix(look.colour.rgb * .22, mix(look.colour.rgb, pale, clouds), smoothstep(.1, .85, relief.height));
    made.colour = mix(made.colour, look.second.rgb, under * .75);
    made.colour = mix(made.colour, look.second.rgb * (1.25 - .5 * round), vein);
    made.dull = mix(.6, .1, max(look.wet, dial.damp)) + .12 * clouds;
    made.height = max(relief.height, vein * .9);
    made.slope = relief.slope * (1. - vein * .6) + net.way * round * vein * 1.5 + net.way * exp(-max(net.off - thick, 0.) / .002) * (1. - vein) * -.3 *
      step(1e-4, thick);
    made.lost = relief.lost;
    made.catches = .3 * (1. - relief.height);
    return made;
  }
`
}
