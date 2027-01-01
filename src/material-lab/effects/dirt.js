// Dirt, for any material: dust that settles on what faces up, grime that runs down what stands upright, both first in
// the low spots. Where is decided by the ship's slow noise, so it does not repeat.
//
// What an effect file says: name (the shader finds its amount as dial.<name>), words for the slider, and
//   code   fn <name>(was, place, amount, hold) -> Surface. An amount of 0 changes nothing at all. hold: how well it gets
//          hold of this material, 0 to 1
export const DIRT = {
  name: 'dirt',
  words: 'Dirt',
  code: /* wgsl */ `
  fn dirt(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let broad = slowNoise(place.at * .27);
    let small = slowNoise(place.at * 1.37);
    let grit = slowNoise(place.at * 5.1);
    let streaks = slowNoise(vec3f(place.at.x * 2.2, place.at.y * .09, place.at.z * 2.2));
    let up = max(place.normal.y, 0.);
    let side = 1. - abs(place.normal.y);
    // it does not run down everywhere, only below where enough has gathered
    let runs = (streaks.x - .5) * side * smoothstep(.35, .7, broad.x * .7 + small.x * .3);
    let patches = (broad.y - .5) * .9 + (small.z - .5) * .55 + (grit.w - .5) * .3 + runs * .8;
    let lies = patches + up * .35 + (.5 - was.height) * .3;
    let thick = smoothstep(-.1, .8, lies + amount * (1. + .9 * hold) - .75);
    let film = amount * hold * (.35 + .3 * grit.y); // thin and nearly everywhere: it only takes the shine away
    let cover = clamp(max(thick * .92, film * .7), 0., 1.);
    var now = was;
    now.colour = mix(was.colour, mix(vec3f(.014, .010, .006), vec3f(.055, .045, .032), up * .6 + small.y * .4) *
      (.7 + .6 * grit.x), cover);
    now.dull = mix(was.dull, .92, max(cover, film));
    now.metal = was.metal * (1. - cover);
    now.slope = was.slope * (1. - thick * .8);
    now.lost = was.lost * (1. - thick * .8);
    return now;
  }
`
}
