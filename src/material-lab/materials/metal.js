// Metal: rolled, brushed or polished, in any colour. Clean: whatever happens to it later is an effect.
//
// What a material file says (put together in ../paint.js):
//   name, size   size: how many metres one baked picture of it covers
//   settings     what can be changed while one looks. { words, colours } is a colour, { words, from, to, value } a number.
//                The shader finds them as dial.<name>
//   own          effects that only this material has, written like the shared ones. They come first
//   effects      which shared effects it takes (../effects), one on top of the other, and how well each gets hold of it.
//                not: the colours that it never happens to
//   pattern      fn pattern(uv, wide) -> Pattern: its relief. This, and only this, is what gets baked. The shader way
//                works it out for every dot instead, so both show the same. uv counts in pictures, wide is how much of
//                one a dot covers
//   surface      fn surface(pattern) -> Surface: what that looks like. Worked out for every dot in both ways, so colour
//                and the like can change without baking anew
import { DIRT } from '../effects/dirt.js'
import { RUST } from '../effects/rust.js'

export const METAL = {
  name: 'Metal',
  size: .5,
  settings: {
    colour: { words: 'Colour',
      colours: { steel: [.56, .55, .53], aluminium: [.78, .79, .8], dark: [.2, .2, .21], brass: [.72, .5, .2],
        copper: [.75, .36, .22] } },
    dull: { words: 'Dull', from: .12, to: .9, value: .36 },
    brushed: { words: 'Brushed', from: 0, to: 1, value: .5 }
  },
  own: [],
  effects: [{ effect: RUST, hold: 1, not: ['aluminium', 'brass', 'copper'] }, { effect: DIRT, hold: .7 }],
  pattern: /* wgsl */ `
  // brush strokes: long along u, from 8 mm down to a third of a millimetre wide. The finest are finer than a baked picture
  // can hold
  fn pattern(uv: vec2f, wide: vec2f) -> Pattern {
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
  fn surface(relief: Pattern) -> Surface {
    let stroke = (relief.height - .5) * dial.brushed;
    var made: Surface;
    made.colour = dial.colour.rgb * (1. + stroke * .25);
    made.dull = clamp(dial.dull - stroke * .2, .05, 1.);
    made.metal = 1.;
    made.height = relief.height;
    made.slope = relief.slope * dial.brushed;
    made.lost = relief.lost * dial.brushed * dial.brushed;
    made.bare = 1.;
    return made;
  }
`
}
