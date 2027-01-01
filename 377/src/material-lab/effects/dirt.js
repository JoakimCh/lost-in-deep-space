// Dirt, for any material. It comes along with wear: where hands and feet come they leave grime around what they rub bare
// (was.catches), and what they bring stays in corners and seams and on what faces up. Never loose blotches in the middle
// of nowhere: those looked like mould. It is a film that darkens what is below, and only where it is thick does it hide it.
//
// What an effect file says: name (the shader finds its amount as dial.<name>), words for the slider, and
//   key, size, pattern   only where it has a relief of its own, as in materials/metal.js. Found as <key>Relief(place)
//   code   fn <name>(was, place, amount, hold) -> Surface. An amount of 0 changes nothing at all. Kinds of numbers it can
//          use: Place and Surface in paint.js. hold: how well it gets
//          hold of this material, 0 to 1
export const DIRT = {
  name: 'dirt',
  words: 'Dirt',
  code: /* wgsl */ `
  fn dirt(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let up = max(place.normal.y, 0.);
    let side = 1. - abs(place.normal.y);
    let uneven = .55 + (place.wide.y - .5) * .9 + (place.broad.x - .5) * .8 + (place.small.z - .5) * .5 +
      (place.grit.w - .5) * .4;
    let runs = side * smoothstep(.5, .8, place.runs.x) * smoothstep(.45, .7, place.broad.z) * .5;
    let lies = was.catches * .75 + place.sheltered * .9 + up * .8 + runs + .12;
    let thick = clamp(lies * max(uneven, 0.) * amount * (.6 + hold), 0., 1.);
    let hides = smoothstep(.6, 1., thick) * .7;
    var now = was;
    now.colour = mix(was.colour * mix(vec3f(1.), vec3f(.38, .31, .23), thick),
      vec3f(.03, .024, .016) * (.7 + .6 * place.grit.x), hides);
    now.dull = mix(was.dull, .85, thick * .75);
    now.metal = was.metal * (1. - hides * .6);
    now.slope = was.slope * (1. - hides);
    now.lost = was.lost * (1. - hides);
    return now;
  }
`
}
