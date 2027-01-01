// Metal: rolled, brushed or polished, of six kinds, flat, as tread plate or as a grating. Clean: whatever happens to it later is an effect.
//
// What a material file says (put together in ../paint.js):
//   key          what its functions in the shader begin with
//   name, size   size: how many metres one baked picture of it covers
//   settings     what can be changed while one looks. { words, colours } is a colour, { words, from, to, value } a number, { words, choices,
//                value } one of a list, which the shader gets as its place in that. brings: for each of them, other settings that go with it
//                The shader gets them together, as a <Key>Look
//   under        what shows where it has come off: { material, look }, look being the settings of that one. The effects
//                find it as beneath(place)
//   own          effects that only this material has, written like the shared ones. They come first. Wear is always one
//                of them, by the name of wear: every material wears in its own way. They get no hold, and are only called when
//                there is some of it
//   ages         where there is rust or moss it is worn as well, at least this many times their amounts (a number, or a line for the shader), or they would sit
//                on metal that shines like new
//   effects      which shared effects it takes (../effects), one on top of the other, and how well each gets hold of it.
//                by: the effect it comes along with, and then it has no amount of its own. when: a condition in the
//                shader, for what only happens to some. words: what its slider is called here
//   last         fn <key>Last(made, place) -> Surface, called after all effects: for what none of them may cover
//   pattern      fn <key>Pattern(uv, wide) -> Pattern: its relief. This, and only this, is what gets baked. uv
//                counts in pictures, wide is how much of one a dot covers
//   surface      fn <key>Surface(relief, look, place) -> Surface: what that looks like. Worked out for every dot,
//                so colour and the like can change without baking anew
import { DENTS } from '../effects/dents.js'
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { RUST } from '../effects/rust.js'
import { TARNISH } from '../effects/tarnish.js'
import { WORN_STEEL } from '../effects/worn.js'

const SIZE = .5
const COLOURS = { steel: [.56, .55, .53], dark: [.2, .2, .21], pale: [.66, .65, .63], chrome: [.72, .73, .74],
  aluminium: [.78, .79, .8], brass: [.72, .5, .2], copper: [.75, .36, .22] }

const WEAR = {
  name: 'wear',
  words: 'Worn',
  code: /* wgsl */ `
  ${WORN_STEEL}
  fn wear(was: Surface, place: Place, amount: f32) -> Surface {
    let map = wornMap(place, amount);
    var now = wornSteel(was, place, map, scratches(place, amount), amount);
    if (dial.look.plate > .5) {
      // soles keep the tops of a tread plate bright, and push the dirt down between them
      let trodden = lozenge.z * smoothstep(-.9, .1, map + (place.grit.y - .5) * .4);
      now.slope = mix(now.slope, was.slope, .7);
      now.colour = mix(now.colour, was.colour * .95, trodden * .7);
      now.dull = mix(now.dull, .34, trodden * .7);
      now.catches = max(now.catches * (1. - trodden), (1. - lozenge.z) * .45 * min(amount * 2., 1.));
    }
    return now;
  }
`
}

export const METAL = {
  key: 'metal',
  name: 'Metal',
  size: SIZE,
  settings: {
    kind: { words: 'Metal', choices: ['Steel', 'Stainless', 'Chrome', 'Aluminium', 'Brass', 'Copper'], value: 0,
      brings: [{ colour: COLOURS.steel, dull: .36 }, { colour: COLOURS.pale, dull: .32 }, { colour: COLOURS.chrome,
        dull: .12 }, { colour: COLOURS.aluminium, dull: .4 }, { colour: COLOURS.brass, dull: .26 }, {
        colour: COLOURS.copper,
        dull: .28
      }] },
    plate: { words: 'Plate', choices: ['Flat', 'Tread', 'Grating'], value: 0 },
    colour: { words: 'Colour', colours: COLOURS },
    dull: { words: 'Dull', from: .12, to: .9, value: .36 },
    brushed: { words: 'Brushed', from: 0, to: 1, value: .5 }
  },
  own: [WEAR],
  // damp eats steel. The others it hardly wears
  ages: { rust: 'select(.4, 1.25, dial.look.kind < .5)', moss: 1.1 },
  effects: [{ effect: RUST, hold: 1.15, words: 'Damp: rust or tarnish', when: 'dial.look.kind < .5' }, {
    effect: TARNISH,
    hold: 1.1,
    by: 'rust',
    when: 'dial.look.kind > .5'
  }, { effect: DIRT, hold: .8, by: 'wear' }, { effect: DENTS, hold: 1, by: 'wear' }, { effect: MOSS,
    hold: 'MOSS_HOLDS[u32(dial.look.kind)]' }],
  pattern: /* wgsl */ `
  // brush strokes: long along u, from 8 mm down to a third of a millimetre wide. The finest are finer than a baked picture
  // can hold
  fn metalPattern(uv: vec2f, wide: vec2f) -> Pattern {
    var all = Pattern(.5, vec2f(0.), 0.);
    addStrokes(&all, uv, wide, vec2f(2., 60.), .34, .045);
    addStrokes(&all, uv, wide, vec2f(5., 190.), .34, .06);
    addStrokes(&all, uv, wide, vec2f(12., 480.), .22, .065);
    addStrokes(&all, uv, wide, vec2f(30., 1400.), .1, .065);
    return all;
  }
  fn addStrokes(all: ptr<function, Pattern>, uv: vec2f, wide: vec2f, cells: vec2f, high: f32, steep: f32) {
    let some = grain(uv, cells, wide);
    (*all).height += some.height * high;
    (*all).slope += some.slope * vec2f(cells.x / cells.y, 1.) * steep;
    (*all).lost += some.lost * steep * steep;
  }
`,
  surface: /* wgsl */ `
  // The raised lozenges of a tread plate, each at right angles to the next. How this dot slopes, and how much of a top it is
  // moss on steel, stainless, chrome, aluminium, brass and copper: the smoother the less, and copper is poison to it
  const MOSS_HOLDS = array(1.39, 1.31, 1.25, 1.36, 1.26, 1.18);
  var<private> lozenge: vec3f;
  var<private> solid: f32; // how much of this dot is metal, and not a hole in the grating
  var<private> wall: f32; // how light it still is beside a bar, down in the hole
  fn lozengeAt(at: vec2f, reach: f32) -> vec3f {
    let p = at / .026;
    let cell = floor(p);
    let lies = select(-1., 1., abs((cell.x + cell.y) % 2.) < .5);
    let along = vec2f(1., lies) * .7071;
    let beside = vec2f(-along.y, along.x);
    let away = p - cell - .5;
    let here = vec2f(dot(away, along) / .6, dot(away, beside) / .17);
    // pointed at both ends
    let far = abs(here.y) + here.x * here.x;
    let seen = smoothstep(.005, .0015, reach);
    let steep = smoothstep(.45, .8, far) * smoothstep(1.15, .9, far) * seen;
    let down = normalize(beside * sign(here.y) * .9 + along * here.x * .5 + 1e-5);
    return vec3f(-down * steep * .55, mix(.25, smoothstep(1., .7, far), seen));
  }
  fn metalSurface(relief: Pattern, look: MetalLook, place: Place) -> Surface {
    let stroke = (relief.height - .5) * look.brushed;
    var made: Surface;
    made.colour = look.colour.rgb * (1. + stroke * .25);
    made.dull = clamp(look.dull - stroke * .2, .05, 1.);
    made.metal = 1.;
    made.height = relief.height;
    made.slope = relief.slope * look.brushed;
    made.lost = relief.lost * look.brushed * look.brushed;
    solid = 1.;
    if (look.plate > 1.5) {
      // upright bars of 5 mm, every 34 mm, and thinner rods across them. Both are rounded at their edges
      let at = place.uv * ${SIZE};
      let off = (fract(at / vec2f(.032, .1)) - .5) * vec2f(.032, .1);
      let bar = lineOf(abs(off.x), .0036, place);
      solid = max(bar, lineOf(abs(off.y), .003, place));
      // the bars are 3 cm deep: of one side one sees a little, in the dark
      wall = .16 * exp(-max(-off.x - .0036, 0.) / .004) * step(off.x, 0.);
      let near = smoothstep(.003, .001, place.reach);
      made.slope += select(vec2f(0., -off.y / .003), vec2f(-off.x / .0036, 0.), bar > .5) * .3 * near;
      lozenge = vec3f(0., 0., .6);
    } else if (look.plate > .5) {
      lozenge = lozengeAt(place.uv * ${SIZE}, place.reach);
      made.slope += lozenge.xy;
      made.height = made.height * .4 + lozenge.z * .6;
    }
    made.bare = .7; // its skin still keeps some of the damp off, until that is worn away
    return made;
  }
`,
  last: /* wgsl */ `
  // through a grating one looks down into the dark
  fn metalLast(made: Surface, place: Place) -> Surface {
    return instead(Surface(made.colour * wall + .0035, 1., 0., 0., vec2f(0.), 0., 0., 0.), made, solid);
  }
`
}
