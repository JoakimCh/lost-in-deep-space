// Moss, for any material. It needs damp, which is its amount, and something that holds on to dirt and water: seams,
// corners, cracks, and the broken edge of worn paint (was.catches). So it lies around the damage and not in it: whatever
// wore the surface wears off the moss too, bare steel is too smooth, and rust that is still at work sheds it. On old rust
// there are a few cushions. Before it comes a thin green film. Lies on top of everything else.
// What a file like this consists of: dirt.js
import { fromHeights } from '../noise.js'

export const MOSS = {
  key: 'moss',
  name: 'moss',
  by: 'moss',
  size: .5,
  // uneven cushions of some 5 cm, on them tufts of 1 cm, and on those the fuzz of single shoots, 1 to 4 mm
  pattern: /* wgsl */ `
  // round lumps side by side, large and small: 1 in the middle of one, 0 between them
  fn lumps(uv: vec2f, many: f32) -> f32 {
    let p = uv * many;
    let cell = floor(p);
    var nearest = 9.;
    for (var i = 0; i < 9; i++) {
      let other = cell + vec2f(f32(i % 3), f32(i / 3)) - 1.;
      let round = (other % many + many) % many;
      let away = other + vec2f(chance(round + 5.1), chance(round + 37.9)) - p;
      nearest = min(nearest, dot(away, away) * (.7 + 1.6 * chance(round + 71.3)));
    }
    return max(1. - nearest, 0.);
  }
  fn mossHigh(uv: vec2f, wide: vec2f) -> f32 {
    let bent = uv + vec2f(grain(uv, vec2f(12.), wide).height, grain(uv.yx + .4, vec2f(12.), wide).height) * .03 +
      vec2f(grain(uv + .6, vec2f(90.), wide).height, grain(uv.yx + .9, vec2f(90.), wide).height) * .005;
    let fuzz = grain(uv + .2, vec2f(130.), wide).height * .2 + grain(uv.yx + .5, vec2f(260.), wide).height * .24 +
      grain(uv + .8, vec2f(470.), wide).height * .2;
    return clamp(.12 + lumps(bent, 10.) * .3 + lumps(bent + .3, 43.) * .32 + fuzz, 0., 1.);
  }
  ${fromHeights({ key: 'moss', size: .5, deep: .006, lost: .02 })}
`,
  code: /* wgsl */ `
  fn moss(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    let bare = clamp(was.bare, 0., 1.);
    let rusty = bare * (1. - was.metal);
    // a little dirt helps much, more of it hardly more: or moss took over half of all worn paint
    let dirty = clamp(was.catches, 0., 1.);
    let holds = dirty * (1. - .62 * dirty) * (1. - bare) * .8 + bare * (1. - bare) * (1. - was.metal) * 2.6 + rusty * .45 + place.sheltered * .5 +
      max(place.normal.y, 0.) * .5;
    let sheds = was.metal * (.1 + .1 * bare) + rusty * .3 + min(place.touched, 1.) * .4;
    let lies = holds + hold - 1. - sheds + (place.wide.z - .5) * .9 + (place.broad.w - .5) * .7 + (place.small.x - .5) * .5 +
      (place.grit.y - .5) * .3 + sqrt(amount) * 1.62 - 1.72;
    if (lies < -.6) { return was; }
    let relief = mossRelief(place);
    let here = lies + (relief.height - .4) * .9;
    let grown = smoothstep(-.02, .05, here);
    // the cushions stand up and throw a little shade beside them
    let shade = smoothstep(-.16, .0, here) * (1. - grown);
    let film = smoothstep(-.55, .0, here) * (1. - grown);
    let light = lightOf(was.colour);
    // lush here, dry there, and lighter at the tips
    let lush = clamp(.5 + (place.broad.x - .5) * 1.4 + (place.small.w - .5) * .7, 0., 1.);
    let tips = smoothstep(.25, .85, relief.height);
    let green = mix(vec3f(.006, .009, .003), mix(vec3f(.082, .082, .026), vec3f(.05, .078, .018), lush), tips) *
      (.75 + .5 * place.grit.z);
    // and here and there it has dried up
    let dried = smoothstep(.53, .62, place.broad.y * .55 + place.small.y * .3 + place.grit.x * .15) * .8;
    var colour = mix(green, vec3f(.074, .055, .027) * (.25 + tips), dried);
    if (place.living > .5) { // the foul parts of the ship: a wet mat of flesh, paler on top
      colour = mix(vec3f(.03, .008, .007), mix(vec3f(.17, .055, .04), vec3f(.25, .12, .085), lush), tips) * (.7 + .6 * place.grit.z);
    }
    var now = was;
    now.colour = mix(mix(was.colour, mix(vec3f(.3, .36, .15), vec3f(.4, .25, .2), place.living) * light, film * .75) * (1. - shade * .55), colour, grown);
    now.dull = mix(mix(was.dull, .8, film * .6), mix(.97, .38, place.living), grown);
    now.metal = was.metal * (1. - grown);
    now.height = mix(was.height, relief.height, grown);
    now.slope = was.slope * (1. - grown) + relief.slope * grown * 1.3;
    now.lost = mix(was.lost, relief.lost, grown);
    now.bare = was.bare * (1. - grown);
    return now;
  }
`
}
