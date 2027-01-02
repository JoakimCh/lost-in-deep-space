// Leaves: fallen ones that lie on one another on the ground, or growing ones that cover a wall. One layer of leaves is baked,
// and laid three times, each time turned and scaled another way: so nothing is seen to repeat. Worked out for every dot they
// cost five times as much as any other material. They wither from the edge inwards and get holes.
// What a file like this consists of: metal.js
import { MOSS } from '../effects/moss.js'
import { STEEPEST } from '../paint.js'
import { EARTH } from './earth.js'

const SIZE = .5
const DEEP = .06 // the height of the picture tells how far a leaf's edge is: from half of this outside to half inside, in metres

// One layer, as it is baked. The lowest number lies on top: so taking away the highest ones never leaves a hole in another
const LAID = /* wgsl */ `
  const MANY = 7.; // leaves across a picture
  // number: its own. inside: how far from its edge, in metres, under 0 beside it. at: where on the leaf, along and across it,
  // -1 to 1. along: which way it points. half: half its length, in metres
  struct Laid { number: f32, inside: f32, at: vec2f, along: vec2f, half: f32 }
  fn laidAt(uv: vec2f) -> Laid {
    let p = uv * MANY;
    let cell = floor(p);
    var top = Laid(9., -1., vec2f(0.), vec2f(1., 0.), 1.);
    for (var i = 0; i < 9; i++) {
      let other = cell + vec2f(f32(i % 3), f32(i / 3)) - 1.;
      let round = (other % MANY + MANY) % MANY;
      let dice = chances(round + 3.1);
      let more = chances(round + 53.7);
      // they hang down, more or less
      let turn = 4.7124 + (dice.w - .5) * 2.1;
      let along = vec2f(cos(turn), sin(turn));
      let apart = ${SIZE} / MANY;
      let half = apart * (.5 + .2 * more.x);
      let away = (p - other - .5 - (dice.yz - .5) * .6) * apart;
      let q = vec2f(dot(away, along), dot(away, vec2f(-along.y, along.x))) / half;
      let bent = q.y - (more.y - .5) * .5 * (q.x * q.x - .3);
      // broad near its stalk and pointed at the other end. Its edge has teeth
      let x = clamp(q.x, -1., 1.);
      let broad = (.48 + .14 * more.z) * sqrt(max(1. - x * x, 0.)) * (1. - .5 * x) + .025 * (1. - abs(x)) * sin(x * 31.);
      let inside = min(broad - abs(bent), 1. - abs(q.x)) * half;
      // in steps, or the numbers of two would run into one another
      let number = (floor(dice.x * 32.) + .5) / 32.;
      if (select((inside > top.inside), (top.inside <= 0. || number < top.number), (inside > 0.))) {
        top = Laid(number, inside, vec2f(q.x, bent), along, half);
      }
    }
    return top;
  }
`

const WEAR = {
  name: 'wear',
  words: 'Withered',
  key: 'leafSkin',
  size: SIZE,
  // the skin of a leaf, which bulges a little between its finest veins. lost: how much of a dot is a vein
  pattern: /* wgsl */ `
  ${LAID}
  fn leafSkinPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let leaf = laidAt(uv);
    let broad = grain(uv, vec2f(23.), wide);
    let fine = grain(uv + .4, vec2f(110.), wide);
    // one vein down the middle, and others that leave it slantwise
    let off = abs(leaf.at.y);
    let middle = smoothstep(.0008, .0, off * leaf.half - .0008 * (1.2 - leaf.at.x));
    let side = smoothstep(.0007, .0, abs(fract((leaf.at.x - off * .8) * 4.5) - .5) / 4.5 * leaf.half);
    let slope = broad.slope * .09 + fine.slope * .08;
    return Pattern(.5 + broad.height * .4 + fine.height * .35, slope,
      max(middle, side * .6) * ${STEEPEST * STEEPEST} - dot(slope, slope));
  }
`,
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
  ${LAID}
  // height: how far inside its leaf. slope: how the leaf lies. lost: its number
  fn leavesPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let leaf = laidAt(uv);
    let own = chances(vec2f(leaf.number * 71.3, leaf.half * 911.));
    // each lies a little askew, folded along its middle and curled up at the edge
    let across = vec2f(-leaf.along.y, leaf.along.x);
    let fold = sign(leaf.at.y) * .12 + clamp(leaf.at.y, -.6, .6) * (own.x - .3) * .9;
    var slope = (own.yz - .5) * .5 + across * fold + leaf.along * clamp(leaf.at.x, -1., 1.) * (own.w - .5) * .5;
    slope /= max(1., length(slope) / .48);
    return Pattern(clamp(.5 + leaf.inside / ${DEEP}, 0., 1.), slope, leaf.number * ${
    STEEPEST * STEEPEST
  } - dot(slope, slope));
  }
`,
  surface: /* wgsl */ `
  // The leaf on top here. number: its own, under 0 where there is none. inside: how far from its edge, in metres. vein: how
  // much of this dot is a vein. below: how many layers lie over it. shade: how near to the edge of a leaf above it
  struct Leaf { number: f32, inside: f32, vein: f32, below: f32, shade: f32, slope: vec2f, height: f32 }
  var<private> leaf: Leaf; // found by the clean leaves, and used again when they wither
  // a picture as it was baked: here a number stands where others have what is lost
  fn readLeaf(picture: texture_2d<f32>, layer: mat2x2f, place: Place, beside: f32) -> vec4f {
    return textureSampleGrad(picture, pictured, layer * place.uv + beside, layer * place.dx, layer * place.dy);
  }
  fn findLeaf(look: LeavesLook, place: Place) {
    leaf = Leaf(-1., 0., 0., 3., 0., vec2f(0.), .5);
    // fallen ones lie every way: a third of the way round from layer to layer. Growing ones all hang, only not quite alike
    let way = select(vec2f(-.5, .866), vec2f(.96, .28), look.grows > .5);
    let turn = mat2x2f(way, vec2f(-way.y, way.x)) * 1.13;
    var layer = mat2x2f(.94, .17, -.17, .94);
    for (var i = 0.; i < 2.5; i += 1.) {
      let read = readLeaf(leavesPicture, layer, place, i * .37);
      let inside = (read.a - .5) * ${DEEP};
      let odds = floor(look.many * (.7 + .2 * i) * 32.) / 32.;
      if (inside > 0. && read.z < odds) {
        let skin = readLeaf(leafSkinPicture, layer, place, i * .37);
        leaf = Leaf(read.z / odds, inside, skin.z, i, leaf.shade, (read.xy + skin.xy - 1.) * ${
    2 * STEEPEST
  } * layer, skin.a);
        return;
      }
      let near = max(1. + inside / .012, 0.) * step(read.z, odds) * step(inside, 0.);
      leaf.shade = max(leaf.shade, near * near);
      layer = turn * layer;
    }
  }
  // what one sees between them: earth, or the dark behind growing ones
  fn groundOf(place: Place) -> Surface {
    var ground = beneath(place);
    ground.colour *= mix(1. - leaf.shade * .7, .16, dial.look.grows);
    return ground;
  }
  fn leavesSurface(relief: Pattern, look: LeavesLook, place: Place) -> Surface {
    findLeaf(look, place);
    if (leaf.number < 0.) { return groundOf(place); }
    // up and down, not in jumps: between two leaves the numbers run together
    let other = abs(fract(leaf.number * 3.) * 2. - 1.);
    let dark = abs(fract(leaf.number * 5. + .3) * 2. - 1.);
    var made: Surface;
    made.colour = mix(look.colour.rgb, look.second.rgb, other * other) * (.6 + .75 * dark) * (.75 + .5 * leaf.height);
    // veins are paler. Deeper layers lie in the shade of those above
    made.colour = mix(made.colour, made.colour * 1.5 + .012, leaf.vein * .8);
    made.colour *= (1. - leaf.below * .24) * (1. - leaf.shade * .65);
    made.dull = mix(.72, .45, look.grows) + .15 * dark;
    made.height = leaf.height;
    made.slope = leaf.slope * smoothstep(.012, .004, place.reach);
    made.lost = .004 + .03 * smoothstep(.002, .01, place.reach);
    made.catches = .35 + .4 * leaf.shade;
    return made;
  }
`
}
