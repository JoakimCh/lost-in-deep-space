// Mortar: what tiles lie in. It fills the joints between them, and shows where one has fallen off (tiles.js).
// What a file like this consists of: metal.js
export const MORTAR = {
  key: 'mortar',
  name: 'Mortar',
  size: .5,
  settings: {
    colour: { words: 'Colour', colours: { grey: [.3, .285, .255] } },
    dull: { words: 'Dull', from: .6, to: 1, value: .93 }
  },
  pattern: /* wgsl */ `
  // soft unevenness, and sand of 1 to 3 mm
  fn mortarPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let broad = grain(uv, vec2f(21.), wide);
    let lumps = grain(uv + .37, vec2f(88.), wide);
    let sand = grain(uv.yx + .71, vec2f(240.), wide);
    let fine = grain(uv + .13, vec2f(480.), wide);
    return Pattern(clamp(.5 + broad.height * .3 + lumps.height * .3 + sand.height * .35 + fine.height * .3, 0., 1.),
      broad.slope * .03 + lumps.slope * .07 + sand.slope.yx * .12 + fine.slope * .1,
      broad.lost * .0009 + lumps.lost * .0049 + sand.lost * .0144 + fine.lost * .01);
  }
`,
  surface: /* wgsl */ `
  fn mortarSurface(relief: Pattern, look: MortarLook, place: Place) -> Surface {
    var made: Surface;
    made.colour = look.colour.rgb * (.65 + .7 * relief.height);
    made.dull = look.dull;
    made.height = relief.height;
    made.slope = relief.slope;
    made.lost = relief.lost;
    made.catches = .8; // rough, and it soaks things up
    return made;
  }
`
}
