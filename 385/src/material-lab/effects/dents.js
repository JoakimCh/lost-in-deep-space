// Dents, where something heavy hit it: shallow bowls of some centimetres, and small deep ones. They come along with wear,
// a few of them. What is hit wears sooner: the paint cracks there (wornMap in worn.js), so the blows are worked out first, and bend the surface last, whatever it is by then.
// What a file like this consists of: dirt.js. first: what is called before all effects
export const DENTS = {
  name: 'dents',
  words: 'Dents',
  first: 'strike',
  code: /* wgsl */ `
  // at most one blow in every square. Gives how it bends the surface, and how hard it was
  fn blow(place: Place, cells: f32, many: f32, steep: f32) -> vec3f {
    let p = place.uv * cells;
    let cell = floor(p);
    // it gets deeper while the slider moves, instead of jumping out
    let here = smoothstep(0., .06, many - chance(cell + 5.9));
    if (here <= 0.) { return vec3f(0.); }
    let size = .07 + .25 * chance(cell + 23.3) * chance(cell + 31.9);
    let middle = (vec2f(chance(cell + 37.1), chance(cell + 47.9)) - .5) * (.9 - 2.6 * size);
    let turn = chance(cell + 13.7) * 6.283;
    let along = vec2f(cos(turn), sin(turn));
    // longer than wide, and not quite round
    let away = p - cell - .5 - middle + (place.small.xy - .5) * size * .7;
    let long = dot(away, along) * mix(.45, 1., chance(cell + 67.3));
    let wide = dot(away, vec2f(-along.y, along.x)) * 1.2;
    let far = (long * long + wide * wide) / (size * size);
    if (far >= 1.) { return vec3f(0.); }
    let hard = here * (.5 + .5 * chance(cell + 79.1));
    return vec3f(away / size * (1. - far) * 2.6 * steep * hard, (1. - far) * hard);
  }
  fn strike(place: ptr<function, Place>, amount: f32) {
    if (amount <= 0.) { return; }
    (*place).hit = blow(*place, .9, amount * .5, .11) + blow(*place, 3.1, amount * .07, .17);
  }
  fn dents(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    var now = was;
    now.slope += place.hit.xy;
    return now;
  }
`
}
