// The patterns tiles are laid in, and how two colours are mixed in them. A new one is one more entry in a list: joints,
// wear and moss only ask which tile a dot is in, and where in it.

// From at, counted in widths of a tile, each finds: id, whole numbers of its own. off: how far from the middle of the tile.
// size: how wide and high it is. other: 1 if it is the other kind, for two colours by turns. Left alone, that is every second
export const LAID = {
  squares: { words: 'Squares', code: /* wgsl */ `
    laid.id = floor(at);
    laid.off = at - laid.id - .5;` },
  staggered: { words: 'Staggered', code: /* wgsl */ `
    let moved = at + vec2f(abs(floor(at.y) % 2.) * .5, 0.);
    laid.id = floor(moved);
    laid.off = moved - laid.id - .5;` },
  bricks: { words: 'Bricks', code: /* wgsl */ `
    laid.size = vec2f(1., .5);
    let moved = at / laid.size + vec2f(abs(floor(at.y * 2.) % 2.) * .5, 0.);
    laid.id = floor(moved);
    laid.off = (moved - laid.id - .5) * laid.size;` },
  thirds: { words: 'Thirds', code: /* wgsl */ `
    laid.size = vec2f(1., .5);
    let row = floor(at.y * 2.);
    let moved = at / laid.size + vec2f((row - 3. * floor(row / 3.)) / 3., 0.);
    laid.id = floor(moved);
    laid.off = (moved - laid.id - .5) * laid.size;` },
  upright: { words: 'Upright', code: /* wgsl */ `
    laid.size = vec2f(.5, 1.);
    laid.id = floor(at / laid.size);
    laid.off = at - (laid.id + .5) * laid.size;` },
  // half squares: every fourth along a row begins a lying one, and the two after it belong to standing ones
  herringbone: { words: 'Herringbone', code: /* wgsl */ `
    let half = floor(at * 2.);
    let step = half.x - half.y - 4. * floor((half.x - half.y) / 4.);
    let lies = step < 1.5;
    laid.size = select(vec2f(.5, 1.), vec2f(1., .5), lies);
    laid.id = half - select(vec2f(0., 3. - step), vec2f(step, 0.), lies);
    laid.off = at - laid.id * .5 - laid.size * .5;` },
  // two lying, two standing
  basket: { words: 'Basket', code: /* wgsl */ `
    let pair = floor(at);
    let lies = abs((pair.x + pair.y) % 2.) < .5;
    let second = step(vec2f(.5), at - pair) * select(vec2f(1., 0.), vec2f(0., 1.), lies);
    laid.size = select(vec2f(.5, 1.), vec2f(1., .5), lies);
    laid.id = pair * 2. + second;
    laid.off = at - pair - second * .5 - laid.size * .5;
    laid.other = select(1., 0., lies);` },
  // In half squares: of every five along a row, four belong to large tiles and one is a small one
  largeAndSmall: { words: 'Large and small', code: /* wgsl */ `
    let half = floor(at * 2.);
    let along = half.x + 3. * half.y;
    let step = along - 5. * floor(along / 5.);
    let small = step == 2.;
    laid.size = vec2f(select(1., .5, small));
    laid.id = half - select(vec2f(step % 3., floor(step / 3.)), vec2f(0.), small);
    laid.off = at - laid.id * .5 - laid.size * .5;
    laid.other = select(0., 1., small);` }
}

// How much of the second colour a tile has. id and other as above, middle: where the tile is, in widths of a tile
export const MIXED = {
  plain: { words: 'One colour', code: 'return 0.;' },
  turns: { words: 'By turns', code: 'return other;' },
  bands: { words: 'Bands', code: 'return step(abs(floor(middle.y) % 6.), .5);' },
  scattered: { words: 'A few', code: 'return step(chance(id + 101.3), .1);' }
}

const choose = list =>
  Object.values(list).map(({ code }, i) => `${i ? `case ${i}` : 'default'}: { ${code} }`).join('\n')
export const choicesOf = list => Object.values(list).map(({ words }) => words)

export const PATTERNS = /* wgsl */ `
  struct Laid { id: vec2f, off: vec2f, size: vec2f, other: f32 }
  fn layTile(at: vec2f, way: f32) -> Laid {
    var laid: Laid;
    laid.size = vec2f(1.);
    laid.other = -1.;
    switch i32(way) { ${choose(LAID)} }
    if (laid.other < 0.) { laid.other = abs((laid.id.x + laid.id.y) % 2.); }
    return laid;
  }
  fn secondColour(id: vec2f, middle: vec2f, other: f32, way: f32) -> f32 {
    switch i32(way) { ${choose(MIXED)} }
  }
`
