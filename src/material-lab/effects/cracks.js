// Cracks that meet, as a texture, for the wear of whatever is brittle: paint and glaze. Worked out for every dot they
// would cost far too much. Read as crackAt(place, times), and everything in it is in metres.
export const CRACKS = {
  key: 'crack',
  size: .5,
  // times: how many times closer together than they were baked. Few and far apart for concrete, tiny ones for rubber
  reading: /* wgsl */ `
  // off: how far the nearest crack is, in metres, as far as a centimetre (as baked). way: where it lies, .35 long. piece: a
  // number for the piece that this dot is in, 0 to 1
  struct Crack { off: f32, way: vec2f, piece: f32 }
  fn crackAt(place: Place, times: f32) -> Crack {
    var there = place;
    there.uv *= times;
    there.dx *= times;
    there.dy *= times;
    let net = crackRelief(there);
    return Crack((1. - net.height) * .01 / times, net.slope, (net.lost + dot(net.slope, net.slope) - .1225) / .12);
  }
`,
  // Cracks that meet, as dry paint breaks: pieces of some 7 cm, and in them smaller ones. height: how near the nearest
  // crack is, 1 on it and 0 from a centimetre away. slope: which way that crack lies, .35 long. lost: a number for every
  // piece, 0 to .12, and room for the slope: the two together do not jump where the way turns
  pattern: /* wgsl */ `
  // how far the nearest crack is, in metres, a number for this piece, and which way the crack lies. many: pieces across a picture
  fn split(uv: vec2f, many: f32) -> vec4f {
    let p = uv * many;
    let cell = floor(p);
    var mine = vec2f(0.);
    var number = 0.;
    var nearest = 99.;
    for (var i = 0; i < 25; i++) {
      let other = cell + vec2f(f32(i % 5), f32(i / 5)) - 2.;
      let round = (other % many + many) % many;
      let away = other + vec2f(chance(round + 7.3), chance(round + 51.7)) - p;
      if (dot(away, away) < nearest) {
        nearest = dot(away, away);
        mine = away;
        number = chance(round + 23.1);
      }
    }
    var far = 99.;
    var way = vec2f(0.);
    for (var i = 0; i < 25; i++) {
      let other = cell + vec2f(f32(i % 5), f32(i / 5)) - 2.;
      let round = (other % many + many) % many;
      let between = other + vec2f(chance(round + 7.3), chance(round + 51.7)) - p - mine;
      if (dot(between, between) < .0001) { continue; }
      let here = dot(mine + between * .5, normalize(between));
      if (here < far) {
        far = here;
        way = normalize(between);
      }
    }
    return vec4f(far * .5 / many, number, way);
  }
  fn crackPattern(uv: vec2f, wide: vec2f) -> Pattern {
    // they wander, and are ragged
    let bent = vec2f(grain(uv, vec2f(9.), wide).height, grain(uv.yx + .37, vec2f(9.), wide).height) * .03 +
      vec2f(grain(uv + .61, vec2f(40.), wide).height, grain(uv.yx + .83, vec2f(40.), wide).height) * .005 +
      vec2f(grain(uv + .17, vec2f(150.), wide).height, grain(uv.yx + .29, vec2f(150.), wide).height) * .0015;
    let large = split(uv + bent, 7.);
    let small = split(uv + bent.yx + .5, 17.);
    let high = max(1. - large.x / .01, .87 - small.x / .01);
    let way = select(small.zw, large.zw, large.x < small.x + .0013) * .35;
    return Pattern(high, way, (large.y + small.y) * .06);
  }
`
}
