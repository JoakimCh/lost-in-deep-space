// Dents, where something heavy hit it: shallow bowls of some centimetres, and small deep ones. They come along with wear,
// a few of them. What is hit wears sooner: the paint cracks there (wornMap in worn.js), so the blows are worked out first, and bend the surface last, whatever it is by then.
// What a file like this consists of: dirt.js. first: what is called before all effects
export const DENTS = {
  name: 'dents',
  first: 'strike',
  code: /* wgsl */ `
  // at most one blow in every square. Gives how it bends the surface, and how hard it was
  fn blow(place: Place, cells: f32, many: f32, steep: f32) -> vec3f {
    let p = place.uv * cells;
    let cell = floor(p);
    let dice = chances(cell + 5.9);
    // it gets deeper while the slider moves, instead of jumping out
    let here = smoothstep(0., .06, many - dice.x);
    if (here <= 0.) { return vec3f(0.); }
    let more = chances(cell + 37.1);
    let size = .04 + .3 * dice.y * dice.z;
    let middle = (more.xy - .5) * (.9 - 2.6 * size);
    let turn = dice.w * 6.283;
    let along = vec2f(cos(turn), sin(turn));
    // longer than wide, and not quite round
    let away = p - cell - .5 - middle + (place.small.xy - .5) * size * .7;
    let long = dot(away, along) * mix(.45, 1., more.z);
    let wide = dot(away, vec2f(-along.y, along.x)) * 1.2;
    let far = (long * long + wide * wide) / (size * size);
    if (far >= 1.) { return vec3f(0.); }
    let hard = here * (.5 + .5 * more.w);
    return vec3f(away / size * (1. - far) * 2.6 * steep * hard, (1. - far) * hard);
  }
  fn strike(place: ptr<function, Place>, amount: f32) {
    // far off there is nothing to see of them
    let seen = smoothstep(.016, .008, (*place).reach);
    if (amount * seen <= 0.) { return; }
    (*place).hit = blow(*place, 1.3, amount * .45, .13) * seen;
  }
  fn dents(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    var now = was;
    now.slope += place.hit.xy;
    return now;
  }
`
}
