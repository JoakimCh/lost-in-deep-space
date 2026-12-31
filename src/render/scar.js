// What a bullet or a blow leaves behind. Two small see-through materials, drawn after everything solid.
// SCAR: marks on a surface. It never paints a colour of its own: it multiplies what is already in the picture, so a
// hole is lit, dirty and hazy exactly like the wall it is in.
//   u: -1 to 1 across the mark. a.x: 0 a hole in metal, 1 a crater in tile or plaster, 2 torn wood, 3 cloth and paper,
//     4 soil, 5 a scrape along metal; a.y: its own number; a.z: how much of it. c: the surface's own tint
// FLY: what is in the air for a moment: 0 a spark, 1 dust or smoke, 2 the flash at the muzzle
import { LAMP0 } from './lib.js'

const NOISE = `
  fn vn2(q: vec2f) -> f32 {
    let i = floor(q);
    let f = smoothstep(vec2f(0.), vec2f(1.), fract(q));
    let h = fract(sin(vec4f(dot(i, vec2f(12.99, 78.23)), dot(i + vec2f(1., 0.), vec2f(12.99, 78.23)),
      dot(i + vec2f(0., 1.), vec2f(12.99, 78.23)), dot(i + 1., vec2f(12.99, 78.23)))) * 43758.5);
    return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
  }
`
const ROOMS = each => `
  let nd = i32(gl(20).y);
  for (var j = 0; j < nd; j++) {
    let m = ${LAMP0} + j * 4;
    let lo = gl(m + 2).xyz;
    let hi = gl(m + 3);
    if (hi.w <= 0. || any(wp < lo) || any(wp > hi.xyz)) { continue; }
    let l0 = gl(m);
    let l1 = gl(m + 1);
    let d = l0.xyz - wp;
    let d2 = dot(d, d);
    let r2 = l1.w * l1.w;
    if (d2 > r2) { continue; }
    let w = 1. - d2 * d2 / (r2 * r2);
    let e = l1.rgb * l0.w * hi.w * w * w / (d2 + .12);
    let L = d * inverseSqrt(d2);
    ${each}
  }
`
const TORCH = each => `
  let fp = gl(1);
  if (fp.w > 0.) {
    let d = fp.xyz - wp;
    let d2 = dot(d, d);
    let L = d * inverseSqrt(d2);
    let e = vec3f(1., .93, .8) * fp.w * smoothstep(.8, .97, dot(-L, gl(2).xyz)) / (d2 + 2.6);
    ${each}
  }
`
const LAMPS = each => ROOMS(each) + '\n  ' + TORCH(each)

const SCAR = `
  fn scar(wp: vec3f, n0: vec3f, cam: vec3f, u0: vec2f, a: vec4f, c: vec3f) -> vec4f {
    let u = u0 * (1. - .5 * a.w); // a.w = 1: cut down to its middle half, near an edge
    let p1 = dpdx(wp);
    let p2 = dpdy(wp);
    let u1 = dpdx(u);
    let u2 = dpdy(u);
    let V = normalize(cam - wp);
    let N = normalize(n0);
    let det = u1.x * u2.y - u2.x * u1.y;
    let sg = select(-1., 1., det > 0.);
    let T = normalize((p1 * u2.y - p2 * u1.y) * sg);
    let B = normalize((p2 * u1.x - p1 * u2.x) * sg);
    let r = length(u);
    let dir = u / max(r, 1e-4);
    let s = a.y * 37.;
    let rag = vn2(dir * 2.6 + s) * .6 + vn2(dir * 7. - s) * .4;
    let g = vn2(u * 9. + s) * .6 + vn2(u * 23. - s) * .4;
    let tint = clamp(c, vec3f(.09), vec3f(1.2));
    var f = vec3f(1.);
    var m = 0.;
    var slope = 0.;
    var way = dir;
    var shine = 0.;
    let k = a.x;
    if (k < .5) {
      // the lip stands up round the hole, the sheet is dented in for some way round it, and the paint has sprung off
      let bare = smoothstep(.5, .4, r + (rag - .5) * .42);
      let hole = smoothstep(.215, .175, r + (rag - .5) * .06);
      let lip = smoothstep(.17, .235, r) * smoothstep(.34, .25, r);
      let grey = vec3f(.5, .5, .49) * (.75 + .5 * vn2(vec2f(atan2(u.y, u.x) * 9., r * 5.) + s));
      f = mix(vec3f(1. - .4 * smoothstep(.95, .3, r) * (.5 + g)), grey / tint, bare);
      f = mix(f, vec3f(.012), hole);
      m = smoothstep(1., .82, r);
      slope = lip * .9 - smoothstep(.95, .5, r) * smoothstep(.24, .4, r) * .5;
      shine = bare * (1. - hole);
      slope *= 1. - hole;
    } else if (k < 1.5) {
      // a shallow bowl with a broken edge, paler inside, and a few cracks running out of it
      let e = r + (rag - .5) * .5;
      let bowl = smoothstep(.56, .5, e);
      let deep = smoothstep(.2, .08, r + (g - .5) * .1);
      let an = atan2(u.y, u.x) / 6.28318 * 6. + a.y * 5.;
      let w = abs(fract(an + (vn2(vec2f(r * 6., s)) - .5) * .5) - .5) * r;
      let crack = smoothstep(.03, .008, w) * step(.45, fract(sin(floor(an) * 12.99 + s) * 43758.5)) *
        smoothstep(1., .7, r + (rag - .5) * .3) * (1. - bowl);
      f = mix(vec3f(1. + .12 * smoothstep(1., .5, r) * g), vec3f(.74, .71, .65) * (.62 + .6 * g) / tint, bowl);
      f = mix(f, vec3f(.1), deep);
      f *= 1. - .75 * crack;
      f *= 1. - .35 * smoothstep(.07, .0, abs(e - .53));
      m = smoothstep(1., .85, r);
      slope = -bowl * smoothstep(.0, .5, e) * 1.1 + (g - .5) * bowl * .8;
    } else if (k < 2.5) {
      // torn along the grain: raw wood in long splinters
      let q = vec2f(u.x * 2.1, u.y);
      let st = vn2(vec2f(u.x * 17. + s, u.y * 1.6 - s));
      let e = length(q) + (st - .5) * .75;
      let raw = smoothstep(.72, .6, e);
      let hole = smoothstep(.15, .1, length(vec2f(u.x * 1.25, u.y)) + (st - .5) * .1);
      f = mix(vec3f(1.), vec3f(1.02, .74, .44) * (.6 + .8 * vn2(vec2f(u.x * 34. - s, u.y * 3.))) / tint, raw);
      f *= 1. - .4 * smoothstep(.1, .0, abs(e - .58));
      f = mix(f, vec3f(.015), hole);
      m = smoothstep(1., .9, r);
      slope = (st - .5) * .9 * raw;
      way = vec2f(1., 0.);
    } else if (k < 3.5) {
      let e = r + (rag - .5) * .35 + (g - .5) * .12;
      f = mix(mix(vec3f(1.), vec3f(.42, .37, .32), smoothstep(.95, .45, e) * .8), vec3f(.03),
        smoothstep(.36, .27, e));
      m = smoothstep(1., .85, r);
      slope = -.5 * smoothstep(.8, .4, r) * smoothstep(.3, .4, r);
    } else if (k < 4.5) {
      let e = r + (rag - .5) * .5;
      f = vec3f(1. - .72 * smoothstep(.6, .3, e)) * (.8 + .4 * g);
      m = smoothstep(1., .6, r);
      slope = 1.1 * smoothstep(.85, .62, e) * smoothstep(.4, .6, e) - .8 * smoothstep(.6, .4, e);
    } else if (k > 9.5) {
      // the bar on wood, tile, plaster: a short shallow dent with a bruise round it, nothing goes through. Only what is
      // there gets lighter and darker
      let w = .3 * sqrt(max(0., 1. - u.x * u.x * 1.9)) * (.75 + .5 * vn2(vec2f(u.x * 5., s)));
      let y = u.y / max(w, .001);
      let dent = smoothstep(1., .35, abs(y)) * step(abs(u.x), .72);
      let rim = smoothstep(.5, .0, abs(abs(y) - 1.15)) * smoothstep(.85, .5, abs(u.x));
      f = vec3f(1. - .3 * dent * (.6 + .7 * g) + .2 * rim * g - .1 * smoothstep(.9, .3, r));
      m = smoothstep(1., .8, r);
      slope = -sign(u.y) * dent * smoothstep(.0, .5, abs(y)) * .6;
      way = vec2f(0., 1.);
    } else if (k > 7.5) {
      // something wet that flew: a ragged middle, runners and drops round it. 8 blood, 9 what a spider is full of
      let ray = pow(vn2(dir * 4. + s) * .65 + vn2(dir * 11. - s) * .35, 2.) * 1.05;
      let e = r - ray * .55 + (g - .5) * .3;
      let big = smoothstep(.4, .32, e);
      let dr = smoothstep(.68, .74, vn2(u * 8. + s)) * smoothstep(1., .4, r);
      var w = max(big, dr);
      // on a wall it runs down
      if (abs(n0.y) < .5) {
        let cx = u.x * 8. + s;
        let id = floor(cx);
        let len = vn2(vec2f(id * 7.31, s)) * 1.1 - .1;
        let thin = smoothstep(.24, .1, abs(fract(cx) - .5 + (vn2(vec2f(u.y * 5., id)) - .5) * .2));
        w = max(w, thin * smoothstep(-len - .02, -len + .05, u.y) * step(u.y, .02) *
          smoothstep(.36, .2, abs(u.x)) * step(.3, len));
      }
      let thick = .35 + .85 * g;
      let hue = select(vec3f(.62, .5, .03), vec3f(.3, .012, .008), k < 8.5);
      f = mix(vec3f(1.), hue * thick / tint, w * .94);
      m = smoothstep(1., .9, r);
      shine = w * .35;
      slope = (g - .5) * .5 * w;
    } else if (k > 6.5) {
      let e = length(u * vec2f(.8, 1.5)) + (rag - .5) * .4;
      let bare = smoothstep(.55, .4, e);
      f = mix(vec3f(1. - .3 * smoothstep(.95, .4, e)), vec3f(.62, .61, .58) *
        (.7 + .5 * vn2(vec2f(u.x * 3. + s, u.y * 30.))) / tint, bare);
      m = smoothstep(1., .85, r);
      slope = -.8 * smoothstep(.6, .2, e) * smoothstep(.0, .25, e);
      shine = bare; // glanced off: a shallow dent, scraped bright
    } else if (k > 5.5) {
      let e = r + (rag - .5) * .55 + (g - .5) * .25;
      f = vec3f(.06, .055, .05) + .9 * smoothstep(.15, 1., e);
      m = smoothstep(1., .7, r); // soot
    } else {
      // the bar: a long bright scrape, deepest in the middle
      let w = .16 * (1. - u.x * u.x) * (.7 + .6 * vn2(vec2f(u.x * 4., s)));
      let st = vn2(vec2f(u.x * 3. + s, u.y * 46.));
      let bare = smoothstep(1.15, .75, abs(u.y) / max(w, .001) + (st - .5) * .7) * step(abs(u.x), .97);
      f = mix(vec3f(1. - .3 * smoothstep(.5, .1, abs(u.y)) * (1. - u.x * u.x)), vec3f(.55, .55, .54) *
        (.6 + .7 * st) / tint, bare);
      m = smoothstep(1., .8, r);
      slope = -sign(u.y) * smoothstep(.0, .1, abs(u.y)) * smoothstep(.5, .15, abs(u.y)) * .55;
      way = vec2f(0., 1.) ;
      shine = bare;
    }
    let W = normalize(N + (T * way.x + B * way.y) * slope);
    let R = reflect(-V, W);
    var A = 0.;
    var E = 0.;
    var S = 0.;
    ${
  LAMPS(
    '{ let i = dot(e, vec3f(.33)); A += i; E += i * max(dot(N, L), 0.); S += i * max(dot(W, L), 0.) + shine * i * pow(max(dot(R, L), 0.), 24.) * 1.6; }'
  )
}
    let rel = clamp((S + A * .22 + 1e-4) / (E + A * .22 + 1e-4), .25, 2.6);
    m *= a.z * mix(1., smoothstep(.5, .43, r), a.w);
    return vec4f(clamp(f * rel, vec3f(0.), vec3f(select(1.6, 4., k > 7.5 && k < 9.5))) * m, m);
  }
`

const FLY = bare => `
  fn fly(wp: vec3f, u: vec2f, a: vec4f, c: vec3f, even: vec3f) -> vec4f {
    let r = length(u);
    let s = a.y * 37.;
    // covers as much as it gives, or the sum passes 1 and cannot be stored
    if (a.x < .5) {
      let w = smoothstep(1., .1, abs(u.y)) * smoothstep(-1., .75, u.x) * smoothstep(1., .85, u.x);
      let o = c * w * w;
      let q = o / (1. + max(o.r, max(o.g, o.b)));
      return vec4f(q, max(q.r, max(q.g, q.b)));
    }
    if (a.x > 4.5) {
      // a ring on water, seen from above: a bright crest, a dark slope inside it, a second one following. Lit by the
      // lamps like dust
      let q = r + (vn2(u * 2. + s) - .5) * .05;
      let b = smoothstep(.12, .0, abs(q - .82)) + .22 * smoothstep(.1, .0, abs(q - .52));
      let w = b * (.55 + .6 * vn2(u * 1.3 - s)) * smoothstep(1., .93, r) * a.z;
      if (w < .004) { return vec4f(0.); }
      var S = even * .5;
      ${TORCH('S += e * .5;')}
      let o = c * (S + .01) * w;
      return vec4f(o / (1. + max(o.r / w, max(o.g / w, o.b / w))), w * .6);
    }
    if (a.x > 3.5) {
      // a ball of burning gas: billows, white inside, orange and then sooty red as it cools
      let b = (vn2(u * 1.6 + s) - .5) * .8 + (vn2(u * 3.7 - s + a.w) - .5) * .5 + (vn2(u * 8.3 + s) - .5) * .22;
      let e = r * 1.1 + b;
      let w = smoothstep(.95, .35, e) * smoothstep(1., .75, r) * a.z;
      let hot = smoothstep(.75, .1, e) * (1. - a.w * .8);
      let o = mix(vec3f(1.5, .3, .05), vec3f(12., 7., 2.6), hot * hot) * w;
      let q = o / (1. + max(o.r, max(o.g, o.b)));
      return vec4f(q * .96, max(max(q.r, max(q.g, q.b)), w * .5));
    }
    if (a.x > 1.5) {
      // burning gas: a white heart and ragged tongues
      let an = atan2(u.y, u.x);
      let t = vn2(vec2f(cos(an), sin(an)) * 2.4 + s) * .7 + vn2(vec2f(cos(an), sin(an)) * 6. - s) * .3;
      let e = r / (.22 + .8 * t * t * 1.5);
      let w = smoothstep(1., .15, e) * smoothstep(1., .7, r) * a.z;
      let o = mix(vec3f(5., 1.7, .4), vec3f(16., 11., 6.), smoothstep(.55, .05, e)) * w;
      let q = o / (1. + max(o.r, max(o.g, o.b)));
      return vec4f(q * .96, max(q.r, max(q.g, q.b)));
    }
    let n = ${bare ? 'vn2(u * 2.4 + s)' : 'vn2(u * 1.9 + s) * .6 + vn2(u * 4.7 - s) * .4'};
    let w = smoothstep(1., .2, r + (n - .5) * .9) * a.z * (.55 + .7 * n);
    if (w < .004) { return vec4f(0.); }
    var S = even * .42;
    ${TORCH('S += e * .42;')}
    let o = c * (S + .012) * w;
    return vec4f(o / (1. + max(o.r / w, max(o.g / w, o.b / w))), w);
  }
`

// smoke, dust and rings take the lamps' light in the corners of their square: a cloud lies 25 deep, and going through
// all lamps for every dot of every one took 14.7 ms on the old tablet, now 7.3. The flashlight has an edge, so it stays
// with the dots
const EVEN = `fn evenly(wp: vec3f) -> vec3f { var S = vec3f(0.); ${ROOMS('S += e;')} return S; }`
const LISTS = { position: 'float32x3', normal: 'float32x3', uv: 'float32x2', aux: 'float32x4', tone: 'float32x3' }
const GIVES = { wp: 'vec3f', uv: 'vec2f', aux: 'vec4f', tone: 'vec3f' }
const CORNER = 'o.wp = wp; o.uv = v.uv; o.aux = v.aux; o.tone = v.tone;'

export const scarMat = renderer =>
  renderer.scar ||= renderer.material({
    name: 'scars',
    attributes: LISTS,
    sees: 'both',
    blend: 'tint',
    code: [NOISE, SCAR],
    gives: { ...GIVES, nrm: 'vec3f' },
    corner: CORNER + ' o.nrm = turned(v.normal);',
    dot: 'return scar(o.wp, select(-o.nrm, o.nrm, front), eye.at.xyz, o.uv, o.aux, o.tone);'
  })

export const flyMat = renderer =>
  renderer.fly ||= renderer.material({
    name: 'in the air',
    attributes: { position: LISTS.position, uv: LISTS.uv, aux: LISTS.aux, tone: LISTS.tone },
    sees: 'both',
    blend: 'air',
    code: [NOISE, EVEN, FLY(renderer.tier.bare)],
    gives: { ...GIVES, even: 'vec3f' },
    corner: CORNER + ' o.even = evenly(wp);',
    dot: 'return fly(o.wp, o.uv, o.aux, o.tone, o.even);'
  })
