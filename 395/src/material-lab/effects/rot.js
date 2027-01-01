// Rot, what damp does to wood: rust for boards. First a dark stain. Then the wood shrinks and breaks up, along the grain and
// across it, into brown cubes that one could crumble between two fingers, and in the worst spots they have fallen out. It
// starts where water stays: at the ends of boards, in the gaps, low down and wherever varnish has gone (was.catches).
// Only for materials with boards: it needs board, fromBoard and alongGrain (../materials/wood.js).
// What a file like this consists of: dirt.js
export const ROT = {
  key: 'rot',
  name: 'rot',
  words: 'Rot, from damp',
  size: .5,
  // the cubes, some 2 to 5 cm, u along the grain. height: 0 in the cracks, and every cube stands at a height of its own
  pattern: /* wgsl */ `
  // lines that are not quite evenly apart: how far the nearest one is, counted in those, and a number for what lies between
  fn between(p: f32, many: f32, seed: f32) -> vec2f {
    let first = floor(p);
    var low = -9.;
    var high = 9.;
    var number = 0.;
    for (var i = -1.; i < 2.5; i += 1.) {
      let round = (first + i + many) % many;
      let line = first + i + (chance(vec2f(round, seed)) - .5) * .7 - p;
      if (line <= 0. && line > low) {
        low = line;
        number = round;
      }
      if (line > 0.) { high = min(high, line); }
    }
    return vec2f(min(-low, high), number);
  }
  fn rotHigh(uv: vec2f, wide: vec2f) -> f32 {
    let bent = uv + vec2f(grain(uv, vec2f(8.), wide).height, grain(uv.yx + .4, vec2f(8.), wide).height) * .03 +
      vec2f(grain(uv + .6, vec2f(50.), wide).height, grain(uv.yx + .9, vec2f(50.), wide).height) * .008;
    let row = between(bent.y * 19., 19., 7.3);
    let column = between(bent.x * 13., 13., row.y + 51.7);
    let finer = between(bent.x * 41., 41., row.y + 91.1);
    let away = min(min(row.x / 19., column.x / 13.), finer.x / 41. + .0035) * .5;
    let own = chance(vec2f(row.y, column.y) + 17.9);
    let fibre = grain(uv + .2, vec2f(12., 190.), wide).height * .22 + grain(uv + .5, vec2f(40., 400.), wide).height * .15;
    return clamp((.45 + .4 * own + fibre) * (.45 * smoothstep(.0002, .0016, away) + .55 * smoothstep(0., .008, away)), 0., 1.);
  }
  fn rotPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let high = rotHigh(uv, wide);
    // 5 mm from the lowest to the highest
    let steep = vec2f(rotHigh(uv + vec2f(wide.x, 0.), wide) - high, rotHigh(uv + vec2f(0., wide.y), wide) - high) *
      .005 / (wide * .5);
    return Pattern(high, steep / max(1., length(steep) / .42), .015);
  }
`,
  code: /* wgsl */ `
  fn rot(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    // every board its own: one holds while the next one crumbles
    let wet = place.weak * .75 + place.sheltered * .25 + exp(-max(board.end, 0.) / .06) * .35 + exp(-max(board.edge, 0.) / .01) * .12 +
      (chance(board.id + 83.3) - .5) * .5 + was.catches * .15 + amount * hold * 1.4 - 1.05;
    if (wet < -.95) { return was; }
    let streak = alongGrain();
    let relief = rotRelief(board.fibres);
    let uneven = (streak.z - .5) * .9 + (place.small.y - .5) * .15 + (place.grit.x - .5) * .1;
    let stain = smoothstep(-.55, .05, wet + uneven + (board.fibre.height - .5) * .35);
    // the cracks run ahead into wood that still looks whole
    let cracked = smoothstep(-.16, .0, wet + uneven * .5) * smoothstep(.3, .05, relief.height);
    let rotten = smoothstep(-.04, .1, wet + uneven + (relief.height - .5) * .15);
    // the lowest cubes fall out first
    let fallen = wet - .66 + uneven * .6 + (.5 - relief.height) * .55;
    let gone = smoothstep(.0, .035, fallen);
    let brown = mix(vec3f(.022, .011, .006), mix(vec3f(.2, .098, .043), vec3f(.13, .08, .05), streak.w), relief.height) *
      (.6 + .8 * place.small.x);
    // damp wood is darker all over
    let damp = was.colour * (1. - .4 * smoothstep(-.95, -.2, wet));
    var now = was;
    now.colour = mix(damp * mix(vec3f(1.), vec3f(.42, .35, .3), stain), brown, rotten) * (1. - cracked * .75);
    now.dull = mix(mix(was.dull, .75, stain * .7), .96, rotten);
    now.height = mix(was.height, relief.height, rotten);
    now.slope = mix(was.slope, fromBoard(relief.slope) * 1.3, max(rotten, cracked * .6));
    now.lost = mix(was.lost, relief.lost, rotten);
    now.catches = mix(was.catches, .75, max(stain * .5, rotten));
    // behind the boards it is dark
    now.colour = mix(now.colour * (1. - smoothstep(-.12, .0, fallen) * .45), vec3f(.005, .0045, .004), gone);
    now.slope *= 1. - gone;
    now.catches *= 1. - gone;
    return now;
  }
`
}
