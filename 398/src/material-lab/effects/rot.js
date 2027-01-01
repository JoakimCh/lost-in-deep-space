// Rot, what damp does to wood: rust for boards. First a dark stain. Then the wood shrinks and breaks up, along the grain and
// across it, into brown blocks that one could crumble between two fingers, and in the worst spots they have fallen out. It
// starts where water stays: at the ends of boards, in the gaps, low down and wherever varnish has gone (was.catches).
// Only for materials with boards: it needs board, fromBoard and alongGrain (../materials/wood.js).
// What a file like this consists of: dirt.js
import { fromHeights } from '../noise.js'

export const ROT = {
  key: 'rot',
  name: 'rot',
  words: 'Rot, from damp',
  size: .5,
  // blocks with flat tops, each at a height of its own, like worn stairs. u runs along the grain: long gaps lie that way,
  // and short straight cracks go across, in every row elsewhere. height: 0 in the gaps
  pattern: /* wgsl */ `
  // lines that are unevenly apart: how far the nearest one is, counted in those, and a number for what lies between
  fn between(p: f32, many: f32, seed: f32) -> vec2f {
    let first = floor(p);
    var low = -9.;
    var high = 9.;
    var number = 0.;
    for (var i = -1.; i < 2.5; i += 1.) {
      let round = (first + i + many) % many;
      let line = first + i + (chance(vec2f(round, seed)) - .5) * .95 - p;
      if (line <= 0. && line > low) {
        low = line;
        number = round;
      }
      if (line > 0.) { high = min(high, line); }
    }
    return vec2f(min(-low, high), number);
  }
  fn rotHigh(uv: vec2f, wide: vec2f) -> f32 {
    let bent = uv + vec2f(grain(uv, vec2f(9., 30.), wide).height * .03, grain(uv.yx + .4, vec2f(4., 3.), wide).height * .03) +
      vec2f(grain(uv + .6, vec2f(80.), wide).height, grain(uv.yx + .9, vec2f(80.), wide).height) * .0035;
    let row = between(bent.y * 21., 21., 7.3);
    let column = between(bent.x * 6., 6., row.y + 51.7);
    // some are broken once more
    let finer = between(bent.x * 17., 17., row.y + 91.1);
    let broken = chance(vec2f(row.y, column.y) + 33.7) > .68;
    let own = chance(vec2f(row.y, column.y + select(0., finer.y * 9. + 1., broken)) + 17.9);
    let fibre = grain(uv + .2, vec2f(9., 210.), wide).height * .24 + grain(uv + .5, vec2f(25., 440.), wide).height * .18;
    // Most cracks are hairs, and only here and there one gapes. All of them equally deep looked like a brick wall
    let gapes = smoothstep(-.05, .3, grain(uv + .15, vec2f(5., 13.), wide).height);
    let along = 1. - (1. - smoothstep(.0001, .0008 + .003 * gapes, row.x / 21. * .5)) * (.3 + .7 * gapes);
    let wider = smoothstep(-.1, .35, grain(uv + .77, vec2f(11., 17.), wide).height);
    let across = 1. - (1. - smoothstep(.0001, .0006 + .0016 * wider, column.x / 6. * .5)) * (.25 + .7 * wider);
    let hair = select(1., .62 + .38 * smoothstep(.0001, .0007, finer.x / 17. * .5), broken);
    return clamp((.42 + .42 * own + fibre) * along * across * hair, 0., 1.);
  }
  ${fromHeights({ key: 'rot', size: .5, deep: .007, steepest: .47, lost: .015 })}
`,
  code: /* wgsl */ `
  fn rot(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    // every board its own: one holds while the next one crumbles
    let wet = place.weak * .75 + place.sheltered * .25 + exp(-max(board.end, 0.) / .06) * .35 + exp(-max(board.edge, 0.) / .01) * .12 +
      (chance(board.id + 83.3) - .5) * .5 + was.catches * .15 + amount * hold * 1.4 - 1.05;
    if (wet < -.95) { return was; }
    let streak = alongGrain();
    let relief = rotRelief(board.fibres);
    let uneven = (streak.z - .5) * .9 + (place.small.y - .5) * .1 + (place.grit.x - .5) * .05;
    let stain = smoothstep(-.55, .05, wet + uneven + (board.fibre.height - .5) * .35);
    // the cracks run ahead into wood that still looks whole
    let cracked = smoothstep(-.16, .0, wet + uneven * .5) * smoothstep(.3, .05, relief.height);
    let rotten = smoothstep(-.04, .1, wet + uneven + (relief.height - .5) * .55);
    // the lowest cubes fall out first
    let fallen = wet - .66 + uneven * .6 + (.5 - relief.height) * .85;
    let gone = smoothstep(.0, .035, fallen);
    // dusty and brown on top, dark only down in the gaps: black all over it looks burnt
    let dusty = mix(vec3f(.155, .078, .038), vec3f(.15, .1, .063), streak.w) * (.3 + .6 * place.small.x + .8 * place.broad.w);
    let brown = mix(vec3f(.02, .01, .006), dusty * (.5 + .8 * relief.height), smoothstep(.02, .4, relief.height));
    // damp wood is darker all over
    let damp = was.colour * (1. - .4 * smoothstep(-.95, -.2, wet));
    var now = was;
    now.colour = mix(damp * mix(vec3f(1.), vec3f(.44, .33, .26), stain), brown, rotten) * (1. - cracked * .75);
    now.dull = mix(mix(was.dull, .75, stain * .7), .96, rotten);
    now.height = mix(was.height, relief.height, rotten);
    now.slope = mix(was.slope, fromBoard(relief.slope) * 1.3, max(rotten, cracked * .6));
    now.lost = mix(was.lost, relief.lost, rotten);
    now.catches = mix(was.catches, .3, max(stain * .5, rotten));
    if (fallen > -.12) {
      // Where blocks fell out one sees the next ones, deeper in and in the shade. Only far in is it dark
      var behind = board.fibres;
      behind.uv += vec2f(.37, .53);
      let next = rotRelief(behind);
      let shade = mix(.5, .28, smoothstep(0., .1, fallen)) * (1. - smoothstep(.2, .55, fallen + (.5 - next.height) * .3));
      now.colour = mix(now.colour * (1. - smoothstep(-.12, .0, fallen) * .35), dusty * smoothstep(.02, .5, next.height) * shade, gone);
      now.slope = mix(now.slope, fromBoard(next.slope), gone);
      now.height *= 1. - gone * .7;
      now.catches = mix(now.catches, .1, gone);
    }
    return now;
  }
`
}
