// Dirt, for any material. It only adds, where wear only takes away: dust settles on what faces up, grime runs down what
// stands upright, and both stay in low spots, scratches, corners and along edges. Where is decided by the ship's slow noise, so it does not repeat.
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
    let broad = place.broad;
    let small = place.small;
    let grit = place.grit;
    let up = max(place.normal.y, 0.);
    let side = 1. - abs(place.normal.y);
    // it does not run down everywhere, only below where enough has gathered
    let runs = (place.runs.x - .5) * side * smoothstep(.35, .7, broad.x * .7 + small.x * .3);
    let patches = (place.wide.y - .5) * 1.1 + (broad.x - .5) * .6 + (small.z - .5) * .55 + (grit.w - .5) * .3 + runs * .8;
    let lies = patches + up * .35 + (.5 - was.height) * .3;
    
    let thick = smoothstep(-.1, .8, lies + amount * (1. + .9 * hold) - .75 + was.catches * .55 + place.sheltered * .45);
    let film = amount * hold * (.35 + .3 * grit.y); // thin and nearly everywhere: it only takes the shine away
    let cover = clamp(max(thick * .86, film * .7), 0., 1.);
    var now = was;
    now.colour = mix(was.colour, mix(vec3f(.014, .010, .006), vec3f(.055, .045, .032), up * .6 + small.y * .4) *
      (.7 + .6 * grit.x), cover);
    now.dull = mix(was.dull, .92, max(cover, film));
    // thin dirt only darkens metal: half metal, half not, it would turn pale
    now.metal = was.metal * (1. - smoothstep(.4, .95, cover));
    now.slope = was.slope * (1. - thick * .8);
    now.lost = was.lost * (1. - thick * .8);
    return now;
  }
`
}
