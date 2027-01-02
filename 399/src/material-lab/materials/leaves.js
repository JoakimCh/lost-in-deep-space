// Leaves: fallen ones that lie on one another on the ground, or growing ones that cover a wall. Every leaf is worked out for
// every dot, in three layers, and so no two are alike and nothing repeats. They wither from the edge inwards and get holes.
// What a file like this consists of: metal.js
import { MOSS } from '../effects/moss.js'
import { EARTH } from './earth.js'

const SIZE = .5
const APART = .07 // from one leaf to the next in a layer, in metres

const WEAR = {
  name: 'wear',
  words: 'Withered',
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, amount: f32) -> Surface {
    if (leaf.number < 0.) { return was; }
    // each leaf has its own time
    let old = amount * 1.15 - leaf.number * .6 + (place.wide.x - .5) * .5 - .1;
    let spots = (place.small.x - .5) * .5 + (place.grit.y - .5) * .5 + (place.fine.z - .5) * .15;
    let brown = smoothstep(-.1, .25, old - leaf.inside / .02 * .5 + spots + .15);
    let light = lightOf(was.colour);
    let dry = mix(vec3f(1.5, 1., .5), vec3f(1.1, .85, .6), place.broad.x) * (light * .75 + .012);
    var now = was;
    // green ones go yellow before they go brown
    now.colour = mix(was.colour, mix(was.colour, light * vec3f(2., 1.3, .3), .7), smoothstep(-.2, .3, old));
    now.colour = mix(now.colour, dry * (.7 + .6 * place.grit.w), brown);
    now.dull = mix(was.dull, .93, max(brown, smoothstep(-.2, .4, old)));
    // the veins last longest
    let eaten = old - .6 + spots * 1.1 - leaf.vein * .25 - leaf.inside * 4.;
    let hole = smoothstep(.0, .04, eaten);
    now.colour *= 1. - .5 * smoothstep(-.08, .0, eaten);
    now = instead(now, groundOf(place), hole);
    now.catches = max(now.catches, brown * .5);
    return now;
  }
`
}

export const LEAVES = {
  key: 'leaves',
  name: 'Leaves',
  size: SIZE,
  settings: {
    grows: { words: 'Leaves', choices: ['Fallen', 'Growing'], value: 0,
      brings: [{ colour: [.19, .088, .037], second: [.33, .195, .075] }, { colour: [.03, .066, .016],
        second: [.085, .135, .032] }] },
    colour: { words: 'Colour',
      colours: { brown: [.19, .088, .037], green: [.03, .066, .016], red: [.22, .045, .02], dark: [.07, .042, .024] } },
    second: { words: 'Others are',
      colours: { ochre: [.33, .195, .075], pale: [.36, .28, .17], lime: [.085, .135, .032], yellow: [.4, .25, .03] } },
    many: { words: 'How many', from: 0, to: 1, value: .9 }
  },
  under: { material: EARTH, look: { colour: [.05, .035, .022], wet: .4, stones: 0 } },
  own: [WEAR],
  damp: 'fallen ones rot',
  along: { wear: { damp: 'mix(.6, 0., dial.look.grows)' } },
  effects: [{ effect: MOSS, hold: 'mix(1.24, .9, dial.look.grows)' }],
  pattern: /* wgsl */ `
  // the skin of a leaf: it bulges a little between its finest veins
  fn leavesPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let broad = grain(uv, vec2f(23.), wide);
    let fine = grain(uv + .4, vec2f(110.), wide);
    return Pattern(.5 + broad.height * .4 + fine.height * .35, broad.slope * .09 + fine.slope * .08, broad.lost * .008 + fine.lost * .0064);
  }
`,
  surface: /* wgsl */ `
  // The leaf on top here. number: its own, under 0 where there is none. inside: how far from its edge, in metres. vein: how
  // much of this dot is a vein. at: where on the leaf, along and across it, -1 to 1. along: which way it points
  // below: how many layers lie over it. shade: how near to the edge of a leaf above it
  struct Leaf { number: f32, inside: f32, vein: f32, at: vec2f, along: vec2f, below: f32, shade: f32, half: f32 }
  var<private> leaf: Leaf; // found by the clean leaves, and used again when they wither
  fn findLeaf(at: vec2f, look: LeavesLook, place: Place) {
    leaf = Leaf(-1., 0., 0., vec2f(0.), vec2f(1., 0.), 3., 0., 1.);
    for (var layer = 0.; layer < 2.5; layer += 1.) {
      // every layer lies turned, or their rows would fall together
      let turned = mat2x2f(cos(layer * 1.1 + .3), sin(layer * 1.1 + .3), -sin(layer * 1.1 + .3), cos(layer * 1.1 + .3));
      let p = turned * at / ${APART} + layer * 7.37;
      let first = floor(p - .5);
      let odds = look.many * (.6 + .4 * layer) * (.7 + .7 * patches(at * 2.3 + layer * 9.));
      var shade = 0.;
      for (var i = 0; i < 4; i++) {
        let cell = first + vec2f(f32(i & 1), f32(i >> 1));
        let own = cell + layer * 31.7;
        if (chance(own + 3.1) > odds) { continue; }
        let middle = cell + .5 + (vec2f(chance(own + 11.3), chance(own + 23.9)) - .5) * .6;
        // growing ones hang down, fallen ones lie as they fell
        let turn = select(chance(own + 41.1) * 6.2832, 4.7124 + (chance(own + 41.1) - .5) * 1.9, look.grows > .5);
        let along = vec2f(cos(turn), sin(turn));
        let half = ${APART} * (.5 + .2 * chance(own + 53.7));
        let away = transpose(turned) * (p - middle) * ${APART};
        let q = vec2f(dot(away, along), dot(away, vec2f(-along.y, along.x))) / half;
        let bent = q.y - (chance(own + 61.1) - .5) * .5 * (q.x * q.x - .3);
        // broad near its stalk and pointed at the other end. Its edge has teeth
        let x = clamp(q.x, -1., 1.);
        let broad = (.42 + .2 * look.grows + .14 * chance(own + 67.3)) * sqrt(max(1. - x * x, 0.)) * (1. - .5 * x) +
          .025 * (1. - abs(x)) * sin(x * 31.);
        let inside = (min(broad - abs(bent), 1. - abs(q.x))) * half;
        if (inside <= 0.) {
          shade = max(shade, exp(inside / .007));
          continue;
        }
        let number = chance(own + 71.9);
        if (number <= leaf.number) { continue; }
        // one vein down the middle, and others that leave it slantwise
        let side = abs(fract((q.x - abs(bent) * .8) * 4.5) - .5) / 4.5 * half;
        let vein = max(lineOf(abs(bent) * half, .0008 * (1.2 - x), place), lineOf(side, .00035, place) * .6);
        leaf = Leaf(number, inside, vein, vec2f(q.x, bent), along, layer, leaf.shade, half);
      }
      if (leaf.number >= 0.) { return; }
      leaf.shade = max(leaf.shade, shade);
    }
  }
  // what one sees between them: earth, or the dark behind growing ones
  fn groundOf(place: Place) -> Surface {
    var ground = beneath(place);
    ground.colour *= mix(1. - leaf.shade * .7, .16, dial.look.grows);
    return ground;
  }
  fn leavesSurface(relief: Pattern, look: LeavesLook, place: Place) -> Surface {
    let at = place.uv * ${SIZE};
    findLeaf(at, look, place);
    if (leaf.number < 0.) { return groundOf(place); }
    let other = fract(leaf.number * 17.3);
    let dark = fract(leaf.number * 41.9);
    var made: Surface;
    made.colour = mix(look.colour.rgb, look.second.rgb, other * other) * (.6 + .75 * dark) * (.75 + .5 * relief.height);
    // veins are paler. Deeper layers lie in the shade of those above
    made.colour = mix(made.colour, made.colour * 1.5 + .012, leaf.vein * .8);
    made.colour *= (1. - leaf.below * .24) * (1. - leaf.shade * .65);
    made.dull = mix(.72, .45, look.grows) + .15 * dark;
    made.height = relief.height;
    // each lies a little askew, folded along its middle and curled up at the edge
    let across = vec2f(-leaf.along.y, leaf.along.x);
    let askew = (vec2f(fract(leaf.number * 7.7), fract(leaf.number * 29.3)) - .5) * .5;
    let fold = (sign(leaf.at.y) * .12 + leaf.at.y * (fract(leaf.number * 53.1) - .3) * .9);
    made.slope = relief.slope + askew + across * fold + leaf.along * leaf.at.x * (dark - .5) * .5;
    made.slope *= smoothstep(.012, .004, place.reach);
    made.lost = relief.lost + .03 * smoothstep(.002, .01, place.reach);
    made.catches = .35 + .4 * leaf.shade;
    return made;
  }
`
}
