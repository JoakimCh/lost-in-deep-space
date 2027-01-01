// Rust, for anything with iron in it. Its amount is how damp the place is: dry metal never rusts, however worn. Where it
// starts is the ship's weak spots, first where wear has laid the metal bare (was.bare). From there it creeps in under what
// covers it, and only breaks through whole paint when it is very damp. Below it, brown water has run down what stands
// upright. Where it lies is worked out for every dot, what it looks like there is a relief of its own.
// What a file like this consists of: dirt.js
export const RUST = {
  key: 'rust',
  name: 'rust',
  words: 'Rust, from damp',
  size: .5,
  // crumbs on crusts, and pits
  pattern: /* wgsl */ `
  fn rustPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let crust = grain(uv, vec2f(22.), wide);
    let scab = grain(uv.yx + .31, vec2f(64.), wide);
    let crumb = grain(uv + .57, vec2f(170.), wide);
    let fine = grain(uv.yx + .83, vec2f(430.), wide);
    return Pattern(clamp(.5 + crust.height * .35 + scab.height * .45 + crumb.height * .4 + fine.height * .25, 0., 1.),
      crust.slope * .03 + scab.slope.yx * .07 + crumb.slope * .12 + fine.slope.yx * .1,
      crust.lost * .0009 + scab.lost * .0049 + crumb.lost * .0144 + fine.lost * .01);
  }
`,
  code: /* wgsl */ `
  fn rust(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let lies = place.weak * .9 + (place.small.y - .5) * .5 + (place.grit.z - .5) * .4 + (.5 - was.height) * .15 +
      amount * hold * 1.35 - .85 - (1. - was.bare) * 1.15;
    let climb = rise(dpdx(lies), dpdy(lies), place);
    let side = 1. - abs(place.normal.y);
    let run = side * amount * smoothstep(.5, .72, place.runs.z) * smoothstep(-.1, .15, place.weak);
    if (lies < -.5 && run <= 0.) { return was; }

    let relief = rustRelief(place);
    let here = lies + (relief.height - .5) * .35;
    let eaten = smoothstep(-.04, .16, here);
    let stain = smoothstep(-.3, .05, here) * (1. - eaten);
    // older in large patches too: where all is rust, its relief alone would be seen to repeat
    let old = smoothstep(.05, .6, min(lies, .3) + (place.broad.w - .5) * 1.3 + (place.small.w - .5) * .6);
    let young = mix(vec3f(.10, .032, .012), vec3f(.19, .068, .02), relief.height);
    let crust = mix(young, vec3f(.028, .013, .009), old * (1.1 - relief.height * .8)) * (.45 + 1.1 * relief.height) *
      (.55 + .9 * place.broad.z);
    let brown = clamp(stain * .75 + run * .6 * (1. - eaten), 0., 1.);
    var now = was;
    // the brown is a thin film: metal under it stays metal, or it would turn pale instead of dark
    now.colour = mix(was.colour * mix(vec3f(1.), vec3f(.36, .19, .1), brown), crust, eaten);
    now.dull = mix(mix(was.dull, .7, brown * .7), .94, eaten);
    now.metal = was.metal * (1. - eaten);
    now.height = mix(was.height, relief.height, eaten);
    // it swells: about a millimetre high
    let swell = climb * .0016;
    now.slope = was.slope * (1. - eaten) + relief.slope * eaten +
      swell / max(1., length(swell) * 2.) * max(eaten, stain * .4);
    now.lost = mix(was.lost, relief.lost, eaten);
    now.rubbed = was.rubbed * (1. - eaten); // rough again: dirt holds on
    return now;
  }
`
}
