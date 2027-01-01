// Dirt, for any material. It comes along with wear: where hands and feet come they leave grime around what they rub bare
// (was.catches), and what they bring stays in corners and seams and on what faces up. Never loose blotches in the middle
// of nowhere: those looked like mould. It is a film that darkens what is below, and only where it is thick does it hide it.
// Where it lies goes by the slow noise, its edges by a relief of its own: without that it looks out of focus close up.
//
// What an effect file says: name (the shader finds its amount as dial.<name>), words for the slider, and
//   key, size, pattern   only where it has a relief of its own, as in materials/metal.js. Found as <key>Relief(place)
//   code   fn <name>(was, place, amount, hold) -> Surface. An amount of 0 changes nothing at all. Kinds of numbers it can
//          use: Place and Surface in paint.js. hold: how well it gets
//          hold of this material, 0 to 1
export const DIRT = {
  name: 'dirt',
  words: 'Dirt',
  key: 'grime',
  size: .5,
  // blots, in them smaller ones, down to single specks of a millimetre
  pattern: /* wgsl */ `
  fn grimePattern(uv: vec2f, wide: vec2f) -> Pattern {
    let blot = grain(uv, vec2f(26.), wide);
    let spot = grain(uv.yx + .43, vec2f(61.), wide);
    let speck = grain(uv + .19, vec2f(140.), wide);
    let grit = grain(uv.yx + .67, vec2f(310.), wide);
    let dust = grain(uv + .91, vec2f(490.), wide);
    return Pattern(clamp(.5 + blot.height * .25 + spot.height * .35 + speck.height * .4 + grit.height * .35 +
      dust.height * .25, 0., 1.), speck.slope * .02 + grit.slope.yx * .05 + dust.slope * .06,
      speck.lost * .0004 + grit.lost * .0025 + dust.lost * .0036);
  }
`,
  code: /* wgsl */ `
  fn dirt(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let up = max(place.normal.y, 0.);
    let side = 1. - abs(place.normal.y);
    let uneven = .55 + (place.wide.y - .5) * .9 + (place.broad.x - .5) * .8 + (place.small.z - .5) * .5 +
      (place.grit.w - .5) * .4;
    let runs = side * smoothstep(.5, .8, place.runs.x) * smoothstep(.45, .7, place.broad.z) * .5;
    let lies = place.sheltered * .9 + up * .8 + runs + .12;
    let soft = (lies * max(uneven, 0.) * amount + was.catches * (.3 + .32 * uneven) * min(amount * 5., 1.)) * (.6 + hold);
    // thousands of hands: a dark, greasy band where they take hold, fading out around it. It comes before anything else, and
    // what they have rubbed bare they also keep cleaner
    let hands = clamp(place.touched * 1.15 * (.55 + .7 * uneven), 0., 1.) * smoothstep(0., .24, amount) *
      (1. - was.metal * .65) * step(0., was.catches);
    if (max(soft, hands) <= .02) { return was; }
    let relief = grimeRelief(place);
    // a film with a fine grain in it. Cut off sharply by the relief it turned into clumps, like mould
    let thick = clamp(soft * (.75 + .5 * relief.height) + (relief.height - .5) * .14 * smoothstep(.05, .5, soft), 0., 1.);
    let hides = smoothstep(.75, 1.5, soft + (relief.height - .5) * .35) * .6;
    var now = was;
    // brown, but of what is below only how light it is counts: a brown film over cream made it yellow, a grey one sooty.
    // A little of its own colour stays, or on green it is taken for rust
    let stained = mix(vec3f(.4, .31, .215), vec3f(.3, .27, .235), was.metal) * dot(was.colour, vec3f(.25, .6, .15));
    now.colour = mix(mix(was.colour, mix(stained, was.colour * .33, .3), thick),
      vec3f(.032, .029, .025) * (.5 + relief.height), hides);
    now.dull = mix(was.dull, .88, thick * .8);
    now.metal = was.metal * (1. - hides * .7);
    let greasy = hands * (.7 + .5 * relief.height);
    now.colour *= mix(vec3f(1.), vec3f(.25, .215, .175), min(greasy, 1.));
    now.dull = mix(now.dull, .42, greasy * .7);
    now.slope = was.slope * (1. - hides) + relief.slope * thick;
    now.lost = was.lost * (1. - hides) + relief.lost * thick;
    return now;
  }
`
}
