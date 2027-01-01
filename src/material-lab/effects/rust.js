// Rust, for anything with iron in it. It starts where the metal lies bare (was.bare), creeps in under what covers it, and
// only breaks through whole paint when there is very much of it. Below it, brown water has run down what stands upright.
// What a file like this consists of: dirt.js
export const RUST = {
  name: 'rust',
  words: 'Rust',
  code: /* wgsl */ `
  fn rust(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let lies = (place.broad.x - .5) * 1.1 + (place.small.y - .5) * .7 + (place.grit.z - .5) * .5 +
      (place.fine.x - .5) * .3 + (.5 - was.height) * .15 + amount * hold * 1.35 - .85 - (1. - was.bare) * 1.15;
    let climb = rise(dpdx(lies), dpdy(lies), place);
    let eaten = smoothstep(-.04, .16, lies);
    let stain = smoothstep(-.3, .05, lies) * (1. - eaten);
    let old = smoothstep(.05, .6, lies + (place.small.w - .5) * .5);
    let side = 1. - abs(place.normal.y);
    let run = side * amount * smoothstep(.5, .72, place.runs.z) * smoothstep(.42, .7, place.broad.x) * (1. - eaten);

    var now = was;
    let young = mix(vec3f(.10, .032, .012), vec3f(.17, .062, .02), place.grit.y);
    let crust = mix(young, vec3f(.028, .013, .009), old * (.55 + .45 * place.fine.z)) * (.7 + .6 * place.fine.y);
    let brown = clamp(stain * .75 + run * .6, 0., 1.);
    // the brown is a thin film: metal under it stays metal, or it would turn pale instead of dark
    now.colour = mix(was.colour * mix(vec3f(1.), vec3f(.36, .19, .1), brown), crust, eaten);
    now.dull = mix(mix(was.dull, .7, brown * .7), .94, eaten);
    now.metal = was.metal * (1. - eaten);
    now.height = mix(was.height, .5 + (place.grit.z - .5) * .8, eaten);
    // it swells: about a millimetre high
    let swell = climb * .0016;
    now.slope = was.slope * (1. - eaten) + swell / max(1., length(swell) * 2.) * max(eaten, stain * .4);
    now.lost = mix(was.lost, .03, eaten);
    return now;
  }
`
}
