// What damp does to metals that do not rust, along with the slider of the rust. Brass and copper turn brown, then green.
// Aluminium goes grey and grows white crusts. Chrome keeps its shine, but rusts through in small pits. Stainless steel only
// gets stained. Only for metal, by its kind (../materials/metal.js), and it reads the relief of the rust.
// What a file like this consists of: dirt.js
export const TARNISH = {
  name: 'tarnish',
  by: 'damp',
  code: /* wgsl */ `
  fn verdigris(was: Surface, place: Place, lies: f32, amount: f32, copper: f32) -> Surface {
    let relief = rustRelief(place);
    // brown all over, but hands keep it polished
    let brown = smoothstep(-.1, .55, amount * 1.1 + (place.broad.x - .5) * .8 + (place.small.x - .5) * .3 - min(place.touched, 1.) * .3);
    // green where water stays: in seams, where it runs down, and in the weak spots
    let here = lies + was.catches * .12 + place.sheltered * .22 + smoothstep(.5, .75, place.runs.x) * .25 + copper * .08 - .3 +
      (relief.height - .5) * .4;
    // thin and see-through where it begins, thick further in
    let green = smoothstep(-.06, .14, here + (place.fine.x - .5) * .12);
    let rim = smoothstep(-.2, .0, here);
    let light = (.45 + .7 * place.broad.z + .4 * place.grit.w) * (1. - .5 * smoothstep(.62, .8, place.small.w));
    let crust = mix(vec3f(.022, .058, .046), mix(vec3f(.15, .285, .225), vec3f(.115, .255, .25), place.small.z), relief.height) * light;
    var now = was;
    now.colour = was.colour * mix(vec3f(1.), vec3f(.4, .31, .22), brown * .8) * (1. - rim * .5);
    now.dull = mix(was.dull, .6, max(brown * .8, rim));
    now.colour = mix(now.colour, crust, green);
    now.dull = mix(now.dull, .95, green);
    now.metal = was.metal * (1. - green);
    now.height = mix(was.height, relief.height, green);
    now.slope = mix(was.slope, relief.slope * .9, smoothstep(.02, .2, here));
    now.lost = mix(was.lost, relief.lost, green);
    // all bare, or moss would take it for the edge of broken paint. And copper is poison to it
    now.bare = mix(was.bare, 1., green);
    now.catches = was.catches * (1. - green);
    return now;
  }
  fn whiteCrust(was: Surface, place: Place, lies: f32) -> Surface {
    let relief = rustRelief(place);
    let film = smoothstep(-.75, .1, lies);
    let here = lies - .34 + (place.small.w - .5) * .8 + (place.grit.x - .5) * 1.1 + (place.fine.x - .5) * .3 + (relief.height - .5) * .7;
    let crust = smoothstep(.0, .22, here);
    // the worst spots are eaten out in the middle
    let pit = smoothstep(.55, .68, here);
    var now = was;
    now.colour = mix(was.colour * (1. - film * .42), vec3f(.42, .425, .41) * (.45 + .8 * relief.height), crust * .8);
    now.colour *= 1. - pit * .75;
    now.dull = mix(mix(was.dull, .68, film), .95, crust);
    now.metal = was.metal * (1. - crust * .85);
    now.slope = was.slope * (1. - film * .6) + relief.slope * max(crust, pit);
    now.lost = was.lost + film * .01;
    now.bare = mix(was.bare, 1., crust);
    now.catches = max(was.catches, crust * .4);
    return now;
  }
  fn pitted(was: Surface, place: Place, lies: f32, chrome: f32) -> Surface {
    // tiny pits in crowds, each with a brown stain around it, and at the very end the plating lifts
    let crowd = smoothstep(-.45, .25, lies);
    let spot = place.fine.x * .5 + place.grit.y * .5 + crowd * .1 * chrome;
    let pit = smoothstep(.72, .76, spot) * chrome * step(.01, crowd);
    let halo = smoothstep(.64, .74, spot) * crowd * (1. - pit) * chrome;
    let lifted = smoothstep(.0, .05, lies - .68 + (place.grit.z - .5) * .3) * chrome;
    let stain = smoothstep(-.35, .4, lies + (place.runs.z - .5) * .9) * (1. - chrome * .6);
    let rusty = mix(vec3f(.045, .02, .011), vec3f(.17, .062, .02), place.grit.w) * (.6 + .8 * place.fine.y);
    let eaten = max(pit, lifted);
    var now = was;
    now.colour = was.colour * mix(vec3f(1.), vec3f(.6, .43, .27), clamp(halo * .7 + stain * .55, 0., 1.)) * (1. - crowd * .15);
    now.dull = mix(was.dull, max(was.dull, .5), clamp(halo + stain * .5 + crowd * .25, 0., 1.));
    now.colour = mix(now.colour, rusty, eaten);
    now.dull = mix(now.dull, .93, eaten);
    now.metal = was.metal * (1. - eaten);
    now.slope = mix(was.slope, (place.fine.zw - .5) * .6, eaten);
    now.bare = mix(was.bare * .5, 1., eaten);
    return now;
  }
  fn tarnish(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    let lies = place.weak * .9 + (place.small.y - .5) * .5 + (place.grit.z - .5) * .35 + amount * hold * 1.35 - .85;
    let kind = dial.look.kind;
    if (kind > 3.5) { return verdigris(was, place, lies, amount, step(4.5, kind)); }
    if (kind > 2.5) { return whiteCrust(was, place, lies); }
    return pitted(was, place, lies, step(1.5, kind));
  }
`
}
