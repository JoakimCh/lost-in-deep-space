// Bakes every material on the GPU at startup: no image files at all. 15 tileable layers x (albedo+height,
// normal+rough+metal).
import { computePass } from '../lib/gpu.js'

const LAYERS = 15

const NOISE = /* wgsl */ `
  fn h2(p: vec2f) -> vec2f {
    var q = fract(vec3f(p.xyx) * vec3f(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }
  fn h1(p: vec2f) -> f32 { return h2(p).x; }
  fn vn(p: vec2f, per: vec2f) -> f32 {
    let i = floor(p);
    let f = p - i;
    let u = f * f * f * (f * (f * 6. - 15.) + 10.);
    let w = (i % per + per) % per;
    let x = ((i + 1.) % per + per) % per;
    return mix(mix(h1(w), h1(vec2f(x.x, w.y)), u.x), mix(h1(vec2f(w.x, x.y)), h1(x), u.x), u.y);
  }
  fn fbm(uv: vec2f, per: vec2f, oct: i32) -> f32 {
    var a = .5;
    var s = 0.;
    var n = 0.;
    var p = per;
    for (var i = 0; i < oct; i++) {
      s += a * vn(uv * p + 17.3 * f32(i) * 0. , p);
      n += a;
      a *= .5;
      p *= 2.;
    }
    return s / n;
  }
  fn rid(uv: vec2f, per: vec2f, oct: i32) -> f32 {
    var a = .5;
    var s = 0.;
    var n = 0.;
    var p = per;
    for (var i = 0; i < oct; i++) {
      s += a * (1. - abs(vn(uv * p, p) * 2. - 1.));
      n += a;
      a *= .5;
      p *= 2.;
    }
    return s / n;
  }
  fn wor(uv: vec2f, per: vec2f, seed: f32) -> vec3f {
    let p = uv * per;
    let i = floor(p);
    var a = 9.;
    var b = 9.;
    var id = 0.;
    for (var y = -1.; y <= 1.; y += 1.) {
      for (var x = -1.; x <= 1.; x += 1.) {
        let c = i + vec2f(x, y);
        let w = (c % per + per) % per;
        let o = h2(w + seed);
        let d = length(c + o - p);
        if (d < a) {
          b = a;
          a = d;
          id = h1(w + seed + 7.);
        } else if (d < b) {
          b = d;
        }
      }
    }
    return vec3f(a, b, id);
  }
  fn ss(a: f32, b: f32, x: f32) -> f32 { return smoothstep(a, b, x); }
`

const PASS1 = NOISE + /* wgsl */ `
  @group(0) @binding(0) var<uniform> U: vec4f;
  @group(0) @binding(1) var oA: texture_storage_2d<rgba8unorm, write>;
  @group(0) @binding(2) var oH: texture_storage_2d<rgba16float, write>;
  @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
    let sz = U.y;
    let uv = (vec2f(id.xy) + .5) / sz;
    let L = i32(U.x);
    var alb = vec3f(.5);
    var h = .5;
    var r = .5;
    var m = 0.;
    let wb = uv + (vec2f(fbm(uv, vec2f(4.), 4), fbm(uv + .5, vec2f(4.), 4)) - .5) * .12;
    let big = fbm(uv, vec2f(3.), 5);
    let mid = fbm(uv + .31, vec2f(12.), 5);
    let fine = fbm(uv + .71, vec2f(90.), 3);
    if (L == 0) {
      // chipped, sun-less paint over primer and steel
      let cf = fbm(wb, vec2f(7.), 6) * .42 + fbm(wb + .31, vec2f(26.), 5) * .40 + mid * .18;
      let chip = ss(.592, .612, cf + ss(.93, 1., vn(uv * vec2f(200., 6.), vec2f(200., 6.))) * .02);
      let prim = ss(.566, .592, cf);
      let scr = ss(.965, .99, vn(uv * vec2f(9., 420.) + vec2f(0., mid * 3.), vec2f(9., 420.))) * ss(.45, .6, big);
      let orange = fbm(uv, vec2f(160.), 2);
      alb = vec3f(.43, .43, .40) * (.82 + .3 * big) * (.93 + .14 * fine);
      alb = mix(alb, vec3f(.30, .17, .11), prim * .8);
      alb = mix(alb, vec3f(.25, .22, .195), chip);
      alb = mix(alb, vec3f(.3), scr * .5);
      h = .78 + orange * .05 + mid * .05 - prim * .16 - chip * .30 - scr * .12;
      r = mix(.42 + mid * .25, .5, chip);
      m = chip * .5;
    } else if (L == 1) {
      // greasy bare steel
      let br = vn(uv * vec2f(6., 700.), vec2f(6., 700.)) * .5 + vn(uv * vec2f(3., 256.), vec2f(3., 256.)) * .5;
      let gr = ss(.42, .72, fbm(wb, vec2f(5.), 6));
      let pit = ss(.16, .05, wor(uv, vec2f(46.), 3.).x) * ss(.5, .6, mid);
      let dent = ss(.34, .0, wor(uv, vec2f(5.), 9.).x);
      alb = vec3f(.21, .205, .20) * (.7 + .5 * br);
      alb = mix(alb, vec3f(.055, .047, .038), gr * .8);
      alb *= 1. - pit * .6;
      h = .6 + br * .06 - pit * .35 - dent * .2 + mid * .1;
      r = mix(.38 + br * .18, .28 + fine * .3, gr);
      m = mix(.92, .35, gr);
    } else if (L == 2) {
      // rust
      let f1 = fbm(wb, vec2f(9.), 7);
      let fl = wor(wb, vec2f(14.), 1.);
      let scale = ss(.02, .2, fl.y - fl.x);
      let blis = ss(.5, .1, wor(uv, vec2f(38.), 4.).x);
      alb = mix(vec3f(.085, .035, .02), vec3f(.33, .135, .045), f1);
      alb = mix(alb, vec3f(.50, .235, .07), ss(.55, .8, mid) * .7);
      alb = mix(alb, vec3f(.045, .025, .02), ss(.62, .4, big) * .6);
      alb *= .75 + fine * .5;
      h = f1 * .55 + scale * fl.z * .22 + blis * .16 + fine * .1;
      r = .88 + fine * .1;
      m = .05;
    } else if (L == 3) {
      // lozenge tread plate
      let n = 12.;
      let p = uv * n;
      let c = floor(p);
      let f = fract(p) - .5;
      let s = select(-1., 1., (i32(c.x) + i32(c.y)) % 2 == 0);
      let q = vec2f(f.x + s * f.y, f.x - s * f.y) * .7071;
      let d = length(vec2f(q.x / .56, q.y / .15));
      let bump = ss(1., .72, d);
      let wear = ss(.35, .7, big);
      let gr = ss(.4, .65, mid) * (1. - bump * .8);
      alb = mix(vec3f(.17, .165, .155), vec3f(.34, .33, .31), bump * (.35 + .65 * wear));
      alb = mix(alb, vec3f(.05, .04, .03), gr * .85);
      h = .35 + bump * (.5 - wear * .12) + mid * .1 + fine * .04;
      r = mix(.55, .3, bump * wear) + gr * .3;
      m = .85 * (1. - gr * .85);
    } else if (L == 4) {
      // bar grating over a dark crawlspace
      let n = 26.;
      let bx = abs(fract(uv.x * n) - .5) * 2.;
      let by = abs(fract(uv.y * 6.5 * 2.) - .5) * 2.;
      let bar = max(ss(.60, .72, bx), ss(.86, .90, by));
      let k = fbm(uv, vec2f(8.), 5);
      let gunk = ss(.6, .66, fbm(wb, vec2f(6.), 6));
      alb = mix(vec3f(.006, .005, .004), mix(vec3f(.22, .21, .20), vec3f(.10, .06, .035), ss(.4, .6, k)), bar);
      alb = mix(alb, vec3f(.05, .042, .03), gunk);
      h = mix(mix(0., .85 + fine * .1, bar), .6 + mid * .2, gunk);
      r = mix(.95, .45 + k * .3, bar);
      m = bar * .7 * (1. - gunk);
    } else if (L == 5) {
      let sc = ss(.93, .99, vn(uv * vec2f(5., 300.), vec2f(5., 300.)));
      alb = vec3f(.035) * (.7 + mid * .7) + ss(.55, .75, big) * vec3f(.05, .045, .035) + sc * .04;
      h = .6 + fine * .1 + mid * .1 - sc * .2;
      r = .55 + big * .3;
    } else if (L == 6) {
      // moss: cushions of cushions
      let w1 = wor(wb, vec2f(7.), 1.);
      let w2 = wor(uv + fine * .01, vec2f(34.), 2.);
      let w3 = wor(uv, vec2f(120.), 3.);
      let c1 = 1. - ss(0., .85, w1.x);
      let c2 = 1. - ss(0., .8, w2.x);
      let c3 = 1. - ss(0., .75, w3.x);
      h = c1 * .42 + c2 * .3 + c3 * .24;
      alb = mix(vec3f(.012, .02, .006), vec3f(.085, .135, .028), ss(.15, .75, h));
      alb = mix(alb, vec3f(.20, .21, .05), c3 * ss(.5, .75, big) * .7);
      alb = mix(alb, vec3f(.12, .075, .03), ss(.62, .75, mid) * .6);
      alb *= .8 + .4 * w2.z;
      r = .92;
    } else if (L == 7) {
      // flesh / slime mat
      let w1 = wor(wb, vec2f(6.), 5.);
      let w2 = wor(wb, vec2f(22.), 6.);
      let vein = ss(.80, .95, rid(wb, vec2f(5.), 4));
      let v2 = ss(.82, .95, rid(wb + .4, vec2f(13.), 3));
      let c1 = 1. - ss(0., .9, w1.x);
      let c2 = 1. - ss(0., .7, w2.x);
      alb = mix(vec3f(.10, .035, .025), vec3f(.33, .17, .11), c1 * .6 + big * .4);
      alb = mix(alb, vec3f(.40, .30, .13), c2 * ss(.5, .65, mid));
      alb = mix(alb, vec3f(.13, .02, .035), vein * .8);
      alb = mix(alb, vec3f(.09, .03, .05), v2 * .6);
      h = .15 + c1 * .35 + c2 * .22 + vein * .24 + v2 * .1;
      r = .20 + mid * .28;
    } else if (L == 8) {
      let g = rid(uv + vec2f(mid * .03, 0.), vec2f(14., 3.), 5);
      let k = ss(.35, .75, g);
      alb = mix(vec3f(.03, .02, .012), vec3f(.17, .115, .07), k) * (.7 + fine * .6);
      alb = mix(alb, vec3f(.10, .12, .06), ss(.6, .7, mid) * .6);
      h = g * .75 + fine * .15;
      r = .85;
    } else if (L == 9) {
      let n = 90.;
      let wv = sin(uv.x * n * 6.2832) * sin(uv.y * n * 6.2832);
      let st = ss(.5, .62, fbm(wb, vec2f(4.), 5));
      let fold = rid(wb, vec2f(3.), 3);
      alb = vec3f(.34, .32, .28) * (.8 + .15 * wv) * (.7 + .5 * mid);
      alb = mix(alb, vec3f(.20, .17, .13), st * .16);
      h = .5 + wv * .1 + fold * .3 + mid * .1;
      r = .95;
    } else if (L == 10) {
      // ceramic tile
      let n = 8.;
      let p = uv * n;
      let c = floor(p);
      let f = abs(fract(p) - .5) * 2.;
      let e = max(f.x, f.y);
      let gr = ss(.93, .965, e);
      let k = h1(c + 3.);
      let gone = 0.;
      let crack = ss(.03, .0, abs(wor(wb, vec2f(5.), 2.).y - wor(wb, vec2f(5.), 2.).x)) * step(.55, h1(c + 9.));
      let dirt = ss(.45, .75, fbm(wb, vec2f(6.), 6));
      alb = vec3f(.56, .58, .55) * (.88 + .16 * h1(c));
      alb = mix(alb, vec3f(.25, .19, .10), dirt * .55);
      alb = mix(alb, vec3f(.10, .08, .055), max(gr, crack * .8));
      alb = mix(alb, vec3f(.20, .18, .15) * (.6 + mid * .7), gone);
      h = mix(.8 + (k - .5) * .08, .45, max(gr, crack * .5)) - gone * (.4 - mid * .2) - ss(.8, 1., e) * .06;
      r = mix(.13 + dirt * .4, .9, max(gr, gone));
    } else if (L == 12) {
      // timber, grain along v
      let wx = uv + vec2f(fbm(uv, vec2f(4., 2.), 3) - .5, 0.) * .06;
      let d = fbm(wx, vec2f(6., 1.), 3);
      let g = .5 + .5 * sin(d * 74.);
      let fib = vn(uv * vec2f(230., 6.), vec2f(230., 6.)) * .6 + vn(uv * vec2f(90., 3.), vec2f(90., 3.)) * .4;
      let pore = ss(.74, .9, vn(uv * vec2f(300., 22.), vec2f(300., 22.)));
      alb = mix(vec3f(.115, .078, .050), vec3f(.235, .168, .112), g * .42 + fib * .58) * (.82 + .36 * big);
      alb = mix(alb, alb * .45, pore * .7);
      let wear = ss(.6, .72, mid);
      alb = mix(alb, alb * vec3f(.75, .74, .74), wear * .5);
      h = .62 + g * .08 + fib * .14 - pore * .22;
      r = .44 + fib * .14 + wear * .22;
    } else if (L == 13) {
      // wallpaper: three patterns, one in each channel; the colours come from the wall
      let p = uv * vec2f(6., 4.);
      let sw = .16 * sin(p.y * 6.2832);
      let x = fract(p.x + .5 * (floor(p.y / 4.))) - .5;
      let st = ss(.022, .010, abs(x - sw * .5));
      var lf = 0.;
      for (var k = 0; k < 4; k++) {
        let fy = (f32(k) + .5) / 4.;
        let s = select(-1., 1., k % 2 == 0);
        var dy = fract(p.y) - fy;
        dy -= round(dy);
        let o = vec2f((x - .08 * sin(fy * 6.2832) - s * .17) * 1., dy * 1.5);
        let q = vec2f(o.x * .8 + s * o.y * .6, -s * o.x * .6 + o.y * .8);
        lf = max(lf, ss(1.05, .92, length(q / vec2f(.17, .062))) - ss(.012, .004, abs(q.y)) * .6);
      }
      let s2 = fract(uv.x * 10.);
      let band = ss(.0, .02, s2 - .5) * .34;
      let thin = ss(.012, .006, abs(s2 - .06)) + ss(.012, .006, abs(s2 - .44));
      let c2 = vec2f(s2 - .25, fract(uv.y * 10. + .5 * (floor(uv.x * 10.) % 2.)) - .5);
      let dot2 = ss(.075, .06, abs(c2.x) + abs(c2.y)) ;
      let q3 = fract(uv * 5.) - .5;
      let e = max(abs(q3.x), abs(q3.y));
      let rd = length(max(abs(q3) - .18, vec2f(0.))) + min(max(abs(q3.x), abs(q3.y)) - .18, 0.);
      let rr = ss(.0, .012, .27 - rd - .02) * ss(.0, .012, rd - .16) * .6 + ss(.0, .012, .10 - rd) *
        ss(.0, .012, rd + .03) + ss(.0, .01, -.10 - rd) * .8;
      alb = clamp(vec3f(max(st, lf), band + thin + dot2, rr), vec3f(0.), vec3f(1.)) * (.92 + .08 * fine);
      h = .7 + fine * .1 + mid * .08;
      r = .8 + fine * .1;
    } else if (L == 14) {
      // carpet, looped pile trodden flat along the usual ways
      let w = wor(uv, vec2f(120.), 4.);
      let lp = 1. - ss(0., .8, w.x);
      let tr = ss(.45, .65, big);
      alb = vec3f(.30, .29, .27) * (.45 + .6 * lp) * (.8 + .3 * w.z) * (1. - tr * .05) * (.96 + .08 * mid);
      h = .3 + lp * .5 * (1. - tr * .5) + mid * .1;
      r = .95;
    } else {
      let w = wor(uv, vec2f(26.), 2.);
      let peb = ss(.42, .2, w.x) * step(.6, w.z);
      alb = mix(vec3f(.045, .032, .02), vec3f(.13, .095, .06), mid) * (.7 + .6 * fine);
      alb = mix(alb, vec3f(.17, .16, .14) * (.6 + w.z * .6), peb);
      h = big * .35 + mid * .3 + peb * .3 + fine * .12;
      r = .95 - peb * .2;
    }
    textureStore(oA, id.xy, vec4f(alb, clamp(h, 0., 1.)));
    textureStore(oH, id.xy, vec4f(h, r, m, 0.));
  }
`

const PASS2 = /* wgsl */ `
  @group(0) @binding(0) var<uniform> U: vec4f;
  @group(0) @binding(1) var iH: texture_2d<f32>;
  @group(0) @binding(2) var oB: texture_storage_2d<rgba8unorm, write>;
  @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
    let n = i32(U.y);
    let p = vec2i(id.xy);
    let k = U.z;
    var g = vec2f(0.);
    let c = textureLoad(iH, p, 0);
    for (var i = -1; i <= 1; i++) {
      let w = f32(2 - abs(i));
      g.x += w * (textureLoad(iH, (p + vec2i(1, i) + n) % n, 0).r -
        textureLoad(iH, (p + vec2i(-1, i) + n) % n, 0).r);
      g.y += w * (textureLoad(iH, (p + vec2i(i, 1) + n) % n, 0).r -
        textureLoad(iH, (p + vec2i(i, -1) + n) % n, 0).r);
    }
    let N = normalize(vec3f(-g * k * U.y / 1024., 1.));
    textureStore(oB, id.xy, vec4f(N.xy * .5 + .5, c.g, c.b));
  }
`

const MIP = /* wgsl */ `
  @group(0) @binding(0) var i: texture_2d<f32>;
  @group(0) @binding(1) var o: texture_storage_2d<rgba8unorm, write>;
  @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
    let p = vec2i(id.xy) * 2;
    let m = vec2i(textureDimensions(i)) - 1;
    var s = vec4f(0.);
    for (var k = 0; k < 4; k++) { s += textureLoad(i, min(p + vec2i(k & 1, k >> 1), m), 0); }
    textureStore(o, id.xy, s * .25);
  }
`

// What a surface looks like from half a metre: scratches, brush strokes, threads, pores. A picture of its own for every
// layer, 20 to 35 cm wide, that fades in
// where he stands close (uber in lib.js). First the height, then its slope, how light and how dull it makes the spot:
// .5 changes nothing.
const CLOSE1 = NOISE + /* wgsl */ `
  @group(0) @binding(0) var<uniform> U: vec4f;
  @group(0) @binding(1) var oH: texture_storage_2d<rgba16float, write>;
  // Thin lines at any angle, deepest in the middle. n: how many across, w: half their width, share: how many of the
  // places have one
  fn scr(uv: vec2f, n: f32, seed: f32, w: f32, share: f32) -> f32 {
    let p = uv * n;
    let c = floor(p);
    var v = 0.;
    for (var y = -1.; y <= 1.; y += 1.) {
      for (var x = -1.; x <= 1.; x += 1.) {
        let o = c + vec2f(x, y);
        let i = (o % n + n) % n;
        let a = h2(i + seed);
        let b = h2(i + seed + 31.);
        let e = h2(i + seed + 67.);
        if (e.x > share) { continue; }
        let d = p - o - a;
        let r = b.x * 6.2832;
        let q = vec2f(cos(r), sin(r));
        let t = clamp(dot(d, q) / (.25 + .7 * b.y), -1., 1.);
        let s = dot(d, vec2f(-q.y, q.x)) + (e.y - .5) * .2 * t * t;
        v = max(v, ss(1., .3, abs(s) / (w * n)) * (1. - t * t) * (.4 + .6 * fract(e.y * 7.3)));
      }
    }
    return v;
  }
  @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
    let uv = (vec2f(id.xy) + .5) / U.y;
    let L = i32(U.x);
    var h = .5;
    let fine = vn(uv * 256., vec2f(256.)) - .5;
    let mid = fbm(uv, vec2f(24.), 3) - .5;
    let wb = uv + (vec2f(vn(uv * 9., vec2f(9.)), vn(uv * 9. + .5, vec2f(9.))) - .5) * .02;
    // the skin of an orange, as paint dries, and what has rubbed along it
    if (L == 0) {
      let peel = vn(wb * 88., vec2f(88.)) - .5;
      h = .62 + peel * .16 + fine * .05 - .5 * scr(uv, 4., 3., .0014, .7) - .3 * scr(uv, 11., 9., .0010, .5);
    }
    // rolled and brushed steel, scuffed by boots and trolleys. No pits: they make it look cast
    else if (L == 1) {
      h = .5 + (vn(uv * vec2f(5., 256.), vec2f(5., 256.)) - .5) * .30 +
        (vn(uv * vec2f(14., 170.), vec2f(14., 170.)) - .5) * .2 - .36 * scr(uv, 6., 3., .0012, .7) - .2 *
        scr(uv, 14., 9., .0009, .6);
    } else if (L == 2) {
      let c = wor(wb, vec2f(64.), 3.);
      h = .34 + (fbm(uv, vec2f(30.), 4) - .5) * .8 + .3 * (1. - c.x) * c.z;
    } else if (L == 3) {
      h = .52 + (vn(uv * vec2f(5., 256.), vec2f(5., 256.)) - .5) * .34 +
        (vn(uv * vec2f(14., 170.), vec2f(14., 170.)) - .5) * .24 - .4 * scr(uv, 7., 3., .0013, .8) - .25 *
        scr(uv, 15., 9., .0010, .7);
    }
    // hair cracks in the glaze, a pin hole here and there
    else if (L == 4) {
      h = .5 + mid * .4 + fine * .16;
    } else if (L == 5) {
      let c = wor(uv, vec2f(84.), 3.);
      h = .45 + .26 * (1. - c.x) + mid * .15 - .22 * scr(uv, 7., 9., .0012, .5);
    } else if (L == 6) {
      let c = wor(wb, vec2f(58.), 3.);
      let l = wor(uv, vec2f(150.), 5.);
      h = .15 + .5 * sqrt(max(1. - c.x * c.x * 1.4, 0.)) * (.6 + .4 * c.z) + .3 * (1. - l.x);
    } else if (L == 7) {
      let c = wor(wb, vec2f(46.), 3.);
      h = .55 + .2 * ss(.0, .25, c.y - c.x) - .2 + mid * .2;
    } else if (L == 8) {
      h = .5 + (vn(vec2f(wb.x * 130., uv.y * 9.), vec2f(130., 9.)) - .5) * .5 + mid * .5;
    } else if (L == 9 || L == 14) {
      let n = select(120., 84., L == 14);
      let q = uv * n;
      let c = floor(q);
      let f = fract(q) - .5;
      let over = i32(c.x + c.y) % 2 == 0;
      let a = select(f.yx, f.xy, over);
      // threads over and under each other, no two quite as thick
      let k = h1(select(vec2f(c.x, 1.), vec2f(2., c.y), over));
      h = .2 + .55 * (1. - 3.4 * a.y * a.y) * (1. - 1.2 * a.x * a.x) + .16 * (k - .5) + .07 *
        sin((a.x + a.y * .5) * 19.) + mid * .3;
      if (L == 14) { h = h * .5 + .45 * (1. - wor(uv, vec2f(70.), 8.).x) + fine * .2; }
    } else if (L == 10) {
      let c = wor(wb, vec2f(13.), 3.);
      h = .62 + (vn(uv * 20., vec2f(20.)) - .5) * .06 - .22 * ss(.035, .0, c.y - c.x) *
        ss(.35, .6, vn(uv * 5., vec2f(5.))) - .28 * scr(uv, 5., 9., .0008, .5) - .3 *
        ss(.13, .06, wor(uv, vec2f(22.), 5.).x) * step(.9, wor(uv, vec2f(22.), 5.).z);
    }
    // fibres in the paper
    else if (L == 11) {
      let c = wor(uv, vec2f(74.), 3.);
      let g = wor(uv, vec2f(22.), 5.);
      h = .35 + .3 * (1. - c.x) * c.z + mid * .5 + .3 * ss(.3, .1, g.x) * step(.6, g.z);
    } else if (L == 12) {
      let x = uv.x + .006 * (vn(uv * 5., vec2f(5.)) - .5);
      let f = vn(vec2f(x * 250., uv.y * 7.), vec2f(250., 7.)) - .5;
      let g = vn(vec2f(x * 96., uv.y * 4.), vec2f(96., 4.)) - .5;
      let pore = ss(.74, .93, vn(vec2f(x * 210., uv.y * 12.), vec2f(210., 12.)));
      h = .56 + .26 * f + .3 * g - .34 * pore - .2 * scr(uv, 5., 9., .0010, .4);
    } else {
      h = .5 + mid * .3 + fine * .16 + .2 * (scr(uv, 26., 3., .0016, .8) - .15);
    }
    textureStore(oH, id.xy, vec4f(h, 0., 0., 0.));
  }
`

const CLOSE2 = /* wgsl */ `
  @group(0) @binding(0) var<uniform> U: vec4f;
  @group(0) @binding(1) var iH: texture_2d<f32>;
  @group(0) @binding(2) var oC: texture_storage_2d<rgba8unorm, write>;
  @group(0) @binding(3) var<uniform> K: vec4f;
  @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
    // K: mean height | how much hollows darken | how much duller they are
    let n = i32(U.y);
    let p = vec2i(id.xy);
    let c = textureLoad(iH, p, 0).r - K.x;
    let g = vec2f(textureLoad(iH, (p + vec2i(1, 0) + n) % n, 0).r -
      textureLoad(iH, (p + vec2i(-1, 0) + n) % n, 0).r, textureLoad(iH, (p + vec2i(0, 1) + n) % n, 0).r -
      textureLoad(iH, (p + vec2i(0, -1) + n) % n, 0).r);
    let N = normalize(vec3f(-g * U.z * U.y / 512., 1.));
    textureStore(oC, id.xy, clamp(vec4f(N.xy * .5 + .5, .5 + c * K.y, .5 - c * K.z), vec4f(0.), vec4f(1.)));
  }
`

// layer by layer: how steep, mean height, how much hollows darken (less than 0: they shine through pale), how much
// duller they are
const CLOSE = [[1, .57, -.5, .8], [.7, .47, .45, .7], [1.4, .48, .7, 0], [.35, .46, .5, .3], [1, .5, .5, .3], [1, .57,
  .6, .4], [1.7, .5, .8, 0], [1, .45, .4, .4], [1, .5, .7, 0], [1.3, .45, .7, 0], [.6, .61, .9, .9], [1.3, .47, .7, 0],
  [.9, .5, .75, .35], [.7, .5, .45, 0], [1.5, .5, .7, 0]]

// close: how large the close-up pictures are. Where they are never read, 8
// edit: changes the shader that paints them (the texture lab, src/lab)
export async function bakeMaterials(device, size, onProgress, close = 512, edit = code => code) {
  const mips = Math.log2(size) - 1
  const usage = GPUTextureUsage
  const makeTexture = () =>
    device.createTexture({ size: [size, size, LAYERS], format: 'rgba8unorm', mipLevelCount: mips,
      usage: usage.TEXTURE_BINDING | usage.STORAGE_BINDING | usage.COPY_SRC })
  const textureA = makeTexture()
  const textureB = makeTexture()
  const heightMap = device.createTexture({ size: [size, size], format: 'rgba16float',
    usage: usage.TEXTURE_BINDING | usage.STORAGE_BINDING })
  const pass1 = computePass(device, edit(PASS1))
  const pass2 = computePass(device, PASS2)
  const mipPass = computePass(device, MIP)
  const view = (texture, layer, level) =>
    texture.createView({ dimension: '2d', baseArrayLayer: layer, arrayLayerCount: 1, baseMipLevel: level,
      mipLevelCount: 1 })
  const bump = [2.2, 1.6, 4.5, 5, 7, 1.2, 9, 6, 5, 2.2, 5, 5, 1.6, .5, 4]
  for (let index = 0; index < LAYERS; index++) {
    const buffer = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    device.queue.writeBuffer(buffer, 0, new Float32Array([index, size, bump[index], 0]))
    const enc = device.createCommandEncoder()
    const count = size / 8
    pass1.run(enc, [{ buffer }, view(textureA, index, 0), heightMap.createView()], count, count)
    pass2.run(enc, [{ buffer }, heightMap.createView(), view(textureB, index, 0)], count, count)
    for (const texture of [textureA, textureB]) {
      for (let level = 1; level < mips; level++) {
        const groups = Math.ceil((size >> level) / 8)
        mipPass.run(enc, [view(texture, index, level - 1), view(texture, index, level)], groups, groups)
      }
    }
    device.queue.submit([enc.finish()])
    await device.queue.onSubmittedWorkDone()
    onProgress?.((index + 1) / LAYERS)
  }
  const mipLevelCount = Math.log2(close) - 1
  const closeUps = device.createTexture({ size: [close, close, LAYERS], format: 'rgba8unorm', mipLevelCount,
    usage: usage.TEXTURE_BINDING | usage.STORAGE_BINDING | usage.COPY_SRC | usage.COPY_DST })
  if (close < 64) {
    for (let index = 0; index < LAYERS; index++) {
      for (let mipLevel = 0; mipLevel < mipLevelCount; mipLevel++) {
        const pixels = close >> mipLevel
        device.queue.writeTexture({ texture: closeUps, mipLevel, origin: [0, 0, index] },
          new Uint8Array(pixels * pixels * 4).fill(128), {
          bytesPerRow: pixels * 4
        }, [pixels, pixels])
      }
    }
  } else {
    const close1 = computePass(device, CLOSE1)
    const close2 = computePass(device, CLOSE2)
    const texture = device.createTexture({ size: [close, close], format: 'rgba16float',
      usage: usage.TEXTURE_BINDING | usage.STORAGE_BINDING })
    const put = v => {
      const buffer = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      device.queue.writeBuffer(buffer, 0, new Float32Array(v))
      return { buffer }
    }
    for (let index = 0; index < LAYERS; index++) {
      const [steepness, ...numbers] = CLOSE[index]
      const numbers1 = put([index, close, steepness * 2.4, 0])
      const numbers2 = put([...numbers, 0])
      const enc = device.createCommandEncoder()
      const count = close / 8
      close1.run(enc, [numbers1, texture.createView()], count, count)
      close2.run(enc, [numbers1, texture.createView(), view(closeUps, index, 0), numbers2], count, count)
      for (let level = 1; level < mipLevelCount; level++) {
        const groups = Math.ceil((close >> level) / 8)
        mipPass.run(enc, [view(closeUps, index, level - 1), view(closeUps, index, level)], groups, groups)
      }
      device.queue.submit([enc.finish()])
      await device.queue.onSubmittedWorkDone()
    }
    texture.destroy()
  }
  heightMap.destroy()
  return { A: textureA, B: textureB, C: closeUps }
}
