// WGSL shared by the material shader and the compute passes. All per-frame state lives in one list of 256 vec4, a
// uniform buffer: gl(i) reads it.
// It used to be a float texture, and reading that cost every pixel more than any single light. GL_DRAW is for whatever
// is drawn (GB is given to it, see `stage` in renderer.js), GL_COMPUTE for the compute passes. What stands where:
// numbers.js
export const G_SIZE = 296
export const LAMP0 = 24
export const MAX_LAMPS = 24
export const SLOTS = 20
// The light grid ends 24 m from him. Beyond it every room in view brings a light of its own, worked out from its lamps
// (World.beyond): slots 256 up, four to a room (light at one end, box, box, light at the other end), how many in
// gl(21).w
export const BEYOND = point => /* wgsl */ `
  {
    let az = abs(${point}.z + gl(19).z);
    if (az > 96.2 && az < 337.) {
      sky = vec3f(0.);
      let nb = i32(gl(21).w);
      for (var i = 0; i < nb; i++) {
        let k = 256 + i * 4;
        let a = gl(k + 1);
        let b = gl(k + 2);
        if (all(${point} > a.xyz) && all(${point} < b.xyz)) {
          let u = (${point} - a.xyz) / (b.xyz - a.xyz);
          sky = mix(gl(k).rgb, gl(k + 3).rgb, select(u.x, u.z, a.w > .5));
          break;
        }
      }
    }
  }
`
export const NUMBERS = `uniform array<vec4f, ${G_SIZE}>`
export const GL_DRAW = 'fn gl(i: i32) -> vec4f { return GB[i]; }'
export const GL_COMPUTE =
  `@group(0) @binding(0) var<uniform> GB: array<vec4f, ${G_SIZE}>; fn gl(i: i32) -> vec4f { return GB[i]; }\n`
// What every shader of the scene is given, by the names it uses (stages() in renderer.js fills it in), and the picture
// a surface can carry: the atlas, or a poster
const VOLUME = 'texture_3d<f32>'
const LAYERS = 'texture_2d_array<f32>'
const FLAT = 'texture_2d<f32>'
export const GIVEN = { GB: NUMBERS, eye: 'uniform Eye', A: LAYERS, B: LAYERS, C: LAYERS, As: 'sampler', N3: VOLUME,
  Vs: 'sampler', vox: VOLUME, shade: VOLUME, sh0: VOLUME, sh1: VOLUME, sh2: VOLUME, fog: VOLUME, Fs: 'sampler',
  shad: FLAT }
export const SHEET = { atlas: FLAT, Ats: 'sampler' }

export const LIB = /* wgsl */ `
  const WIN = vec3f(48.0, 12.0, 48.0);
  fn crtHash(a: f32, b: f32, c: f32) -> f32 {
    return fract(sin(dot(vec3f(a, b, c), vec3f(12.9898, 78.233, 37.719))) * 43758.547);
  }
  fn crt(m: f32, uv: vec2f, t: f32, s: f32) -> f32 {
    // what a busy computer looks like from across the room
    if (m < .5) {
      let g = vec2f(uv.x * 30., uv.y * 17. );
      let c = floor(g.x);
      let r = floor(g.y) + floor(t * 5.);
      let f = fract(g);
      let p = floor(f * vec2f(4., 6.));
      if (p.x > 2.5 || p.y > 4.5 || c < 1. || c > 28. || (c > 5.5 && (c - 6.) % 3. > 1.5)) {
        return 0.;
      }
      return step(.45, crtHash(c * 7. + p.x, (r % 977.) * 11. + p.y, s)) * select(.75, .4, c < 5.5);
    }
    if (m < 1.5) {
      var v = 0.;
      for (var i = 0.; i < 3.; i += 1.) {
        let x = uv.x * 5. + t * .5;
        let y = .2 + i * .3 + sin(x * (1.3 + i) + s + i) * .06 + sin(x * (5. + i * 3.)) * .03 +
          (crtHash(floor(x * 14.), i, s) - .5) * .02 * i;
        v += smoothstep(.022, .006, abs(uv.y - y));
      }
      let gr = step(.96, fract(uv.x * 8. + t * .8)) + step(.96, fract(uv.y * 7.));
      return min(v, 1.) + gr * .1;
    }
    if (m < 2.5) {
      let g = vec2f((uv.x - .28) * 22.7, uv.y * 17.);
      if (g.x < 0. || g.x > 10.) {
        return select(0., step(.45, crtHash(floor(g.x * 3.), floor(g.y * 4.), s)) * .5, g.x > 11.5 && g.x < 14.5 &&
          g.y > 2. && g.y < 5.) + step(abs(g.x - 5.) - 5.25, .1) * step(4.95, abs(g.x - 5.)) * .7;
      }
      let c = floor(g);
      let f = fract(g);
      let e = step(.1, f.x) * step(.1, f.y);
      let ep = floor(t / 26.);
      let h = 2. + floor(crtHash(c.x, ep, s) * 5.);
      let q = floor(t * 3.) ;
      let px = floor(crtHash(floor(q / 13.), 3., s) * 8.);
      let py = q % 13. - 1.;
      let fall = step(px, c.x) * step(c.x, px + 1.) * step(py, c.y) * step(c.y, py + 1.);
      return e * max(step(17. - h, c.y) * (.4 + .5 * crtHash(c.x, c.y, ep)) *
        step(.12, crtHash(c.x, c.y, ep + 5.)), fall);
    }
    if (m < 3.5) {
      let p = (uv - .5) * vec2f(2.5, 2.);
      let r = length(p);
      let a = atan2(p.y, p.x) / 6.2832;
      let sw = fract(a - t * .18);
      var v = (step(.985, fract(r * 4. + .5)) + smoothstep(.012, .004, min(abs(p.x), abs(p.y)))) * .3;
      for (var i = 0.; i < 5.; i += 1.) {
        let b = (vec2f(crtHash(i, 1., s), crtHash(i, 2., s)) - .5) * 1.4;
        v += smoothstep(.05, .02, length(p - b)) * (1. - fract(t * .18 - atan2(b.y, b.x) / 6.2832 + 1.)) * 1.4;
      }
      v += pow(1. - fract(1. - sw), 14.) * .55;
      return v * step(r, 1.);
    }
    if (m < 4.5) {
      let c = floor(uv.x * 18.);
      let h = .2 + .6 * crtHash(c, floor(t * .7), s) * .5 + .3 * (.5 + .5 * sin(c * .7 + t * .6 + s));
      return step(.2, fract(uv.x * 18.)) * step(1. - h, uv.y + .06) * step(uv.y, .92) *
        step(.25, fract(uv.y * 26.)) * .8;
    }
    if (m < 5.5) {
      let p = (uv - .5) * vec2f(1.3, 1.);
      var v = 0.;
      for (var i = 0.; i < 3.; i += 1.) {
        let z = fract(t * .05 + i / 3.);
        let q = p * (3. + 22. * (1. - z));
        let c = floor(q);
        let o = vec2f(crtHash(c.x, c.y, i), crtHash(c.x, c.y, i + 9.)) * .6 + .2;
        v += smoothstep(.13, .04, length(fract(q) - o)) * step(.55, crtHash(c.x, c.y, i + 20.)) * z * (1. - z) * 4.;
      }
      return v;
    }
    if (m < 6.5) {
      let g = uv * vec2f(28., 18.);
      let c = floor(g);
      let f = fract(g);
      let e = step(.12, f.x) * step(.12, f.y);
      var v = 0.;
      for (var i = 0.; i < 13.; i += 1.) {
        let k = floor(t * 7.) - i;
        let b = floor(vec2f(14. + 10.5 * sin(k * .11 + s), 9. + 6.5 * sin(k * .147 + 1.)));
        v = max(v, step(length(c - b), .1) * (1. - i * .05));
      }
      let fo = floor(vec2f(crtHash(floor(t * .3), 1., s), crtHash(floor(t * .3), 2., s)) * vec2f(26., 16.)) + 1.;
      v = max(v, step(length(c - fo), .1) * step(.4, fract(t * 2.)));
      return v * e + (1. - step(.012, uv.x) * step(uv.x, .988) * step(.016, uv.y) * step(uv.y, .984)) * .5;
    }
    let x = uv.x * 3.;
    let k = fract(x);
    let w = floor(fract(t * .35) * 100.) / 100.;
    var y = .45;
    y -= .26 * exp(-pow((k - .5) * 26., 2.));
    y += .1 * exp(-pow((k - .57) * 30., 2.));
    y -= .05 * exp(-pow((k - .75) * 12., 2.));
    let fade = 1. - fract(w - uv.x + 1.);
    let tx = step(.5, crtHash(floor(uv.x * 60.), floor(uv.y * 44.), s)) * step(.78, uv.y) * step(uv.y, .93) *
      step(uv.x, .6) * step(.05, uv.x) * step(.3, fract(uv.y * 14.7));
    return smoothstep(.05, .012, abs(uv.y - y)) * (.15 + pow(fade, 2.)) + tx * .5;
  }
  fn hash1(p: vec3f) -> f32 {
    var q = fract(p * vec3f(.1031, .1030, .0973));
    q += dot(q, q.yxz + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  fn hash2(p: vec2f) -> f32 {
    var q = fract(vec3f(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  fn ign(p: vec2f) -> f32 { return fract(52.9829189 * fract(dot(p, vec2f(.06711056, .00583715)))); }
  // Somebody standing: feet at the origin, facing +z, 1.77 m, in a jacket. Good enough for an old mirror, and for
  // nothing closer
  fn cap3(p: vec3f, a: vec3f, b: vec3f, r: f32) -> f32 {
    let q = p - a;
    let d = b - a;
    return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r;
  }
  fn smn(a: f32, b: f32, k: f32) -> f32 {
    let h = max(k - abs(a - b), 0.) / k;
    return min(a, b) - h * h * k * .25;
  }
  fn manD(q: vec3f) -> f32 {
    let p = vec3f(abs(q.x), q.y, q.z);
    let hd = min((length((p - vec3f(0., 1.665, .012)) / vec3f(.076, .105, .096)) - 1.) * .076,
      (length((p - vec3f(0., 1.605, .035)) / vec3f(.054, .075, .066)) - 1.) * .054);
    var d = smn(hd, cap3(p, vec3f(0., 1.44, -.01), vec3f(0., 1.57, .0), .05), .035);
    let y = clamp((p.y - .92) / .46, 0., 1.);
    let w = mix(.105, .135, y);
    let b = abs(p - vec3f(0., 1.15, 0.)) - vec3f(w, .24, .035);
    var t = length(max(b, vec3f(0.))) + min(max(b.x, max(b.y, b.z)), 0.) - .062;
    t = smn(t, cap3(p, vec3f(.05, 1.43, -.012), vec3f(.165, 1.375, -.005), .056), .09);
    t = smn(t, (length((p - vec3f(0., 1.47, -.012)) / vec3f(.088, .042, .08)) - 1.) * .042, .03);
    t = smn(t, cap3(p, vec3f(.185, 1.37, 0.), vec3f(.238, 1.12, -.025), .052), .05);
    t = min(t, smn(cap3(p, vec3f(.238, 1.12, -.025), vec3f(.226, .90, .035), .043),
      (length((p - vec3f(.222, .82, .055)) / vec3f(.03, .075, .042)) - 1.) * .03, .025));
    t = smn(t, cap3(p, vec3f(.088, .9, 0.), vec3f(.1, .06, 0.), .076), .04);
    return smn(d, t, .02);
  }
  // normal and distance along the ray; w < 0: missed. k: how much of the pixel it covers
  fn body(ro0: vec3f, rd0: vec3f, o: vec3f, f: vec2f, k: ptr<function, f32>) -> vec4f {
    *k = 0.;
    let q = ro0 - o;
    let ro = vec3f(q.x * f.y - q.z * f.x, q.y, q.x * f.x + q.z * f.y);
    let rd = vec3f(rd0.x * f.y - rd0.z * f.x, rd0.y, rd0.x * f.x + rd0.z * f.y);
    let mid = -dot(ro.xz, rd.xz) / max(dot(rd.xz, rd.xz), 1e-4);
    if (mid < 0. || length(ro.xz + rd.xz * mid) > .4) { return vec4f(0., 0., 0., -1.); }
    var t = max(mid - .5, .02);
    var best = 1.;
    var bt = t;
    for (var i = 0; i < 40; i++) {
      let d = manD(ro + rd * t);
      if (d < best) {
        best = d;
        bt = t;
      }
      if (d < .003 || t > mid + .6) { break; }
      t += d * .9;
    }
    let soft = .004 + bt * .0035;
    *k = 1. - smoothstep(.0032, .0032 + soft, best);
    if (*k <= 0.) { return vec4f(0., 0., 0., -1.); }
    let p = ro + rd * bt;
    let e = vec2f(.012, -.012);
    let n = normalize(e.xyy * manD(p + e.xyy) + e.yyx * manD(p + e.yyx) + e.yxy * manD(p + e.yxy) + e.xxx *
      manD(p + e.xxx));
    return vec4f(n.x * f.y + n.z * f.x, n.y, n.z * f.y - n.x * f.x, bt);
  }
  fn flick(s: f32, t: f32) -> f32 {
    if (s < .5) { return 0.; }
    if (s < 1.5) { return 1.; }
    return .06 + .94 * smoothstep(-.2, .1, sin(t * 7.3 + s) * sin(t * 3.1 + s * 1.7) + .55 *
      sin(t * .47 + s * 2.3) + .3);
  }
  fn octE(d: vec3f, hemi: f32) -> vec2f {
    if (hemi != 0.) {
      let z = max(d.z * hemi, 0.);
      let p = d.xy / (abs(d.x) + abs(d.y) + z + 1e-5);
      return vec2f(p.x + p.y, p.x - p.y) * .5 + .5;
    }
    var p = d.xz / (abs(d.x) + abs(d.y) + abs(d.z));
    if (d.y < 0.) { p = (1. - abs(p.yx)) * select(vec2f(-1.), vec2f(1.), p >= vec2f(0.)); }
    return p * .5 + .5;
  }
  fn octD(uv: vec2f, hemi: f32) -> vec3f {
    let e = uv * 2. - 1.;
    if (hemi != 0.) {
      let p = vec2f(e.x + e.y, e.x - e.y) * .5;
      return normalize(vec3f(p, (1. - abs(p.x) - abs(p.y)) * hemi));
    }
    var v = vec3f(e.x, 1. - abs(e.x) - abs(e.y), e.y);
    if (v.y < 0.) {
      let q = (1. - abs(v.zx)) * select(vec2f(-1.), vec2f(1.), v.xz >= vec2f(0.));
      v.x = q.x;
      v.z = q.y;
    }
    return normalize(v);
  }
  fn shEval(s0: vec4f, s1: vec4f, s2: vec4f, d: vec3f, k: f32) -> vec3f {
    let v = vec4f(1., d * k);
    return max(vec3f(dot(s0, v), dot(s1, v), dot(s2, v)), vec3f(0.));
  }
  fn shSpec(s0: vec4f, s1: vec4f, s2: vec4f, d: vec3f, k: f32) -> vec3f {
    let W = vec3f(.3, .59, .11);
    let c = max(vec3f(s0.x, s1.x, s2.x), vec3f(0.));
    let v = s0.yzw * W.x + s1.yzw * W.y + s2.yzw * W.z;
    return c * max(1. + k * dot(v, d) / max(dot(c, W), 1e-5), 0.);
  }
  fn voxI(p: vec3f) -> vec3i {
    let n = vec3i(192, 48, 192);
    let i = vec3i(floor(p * 4.));
    return ((i % n) + n) % n;
  }
  // Fuzzy occlusion through the voxel field: soft contact shadows for any light, no shadow maps.
  fn voxShadow(vox: texture_3d<f32>, S: sampler, a: vec3f, b: vec3f, steps: f32, j: f32) -> f32 {
    let d = b - a;
    let L = length(d);
    let e = min(.4 / L, .3);
    var o = 0.;
    for (var i = 0.; i < steps; i += 1.) {
      let t = mix(e, 1. - e, (i + j) / steps);
      o += smoothstep(.35, 1., textureSampleLevel(vox, S, (a + d * t) / WIN, 0.).a) * max(L / steps, .5);
    }
    return exp(-o * 2.2);
  }
`

// Where things grow, rust and are wet, in patches of 6 and 22 m: read in the corners of each surface, not in every
// pixel (that cost a phone 9 of 38 ms). uber() turns it into amounts Mirrors field() in core.js
export const FIELD = /* wgsl */ `
  fn field(p: vec3f) -> vec3f {
    return textureSampleLevel(N3, Vs, p / vec3f(22., 9., 22.) / 32., 0.).xyz * .62 +
      textureSampleLevel(N3, Vs, p / vec3f(6., 5., 6.) / 32., 0.).xyz * .38;
  }
`

export const SIGHTS = /* wgsl */ `
  // A tank he has shot at (game/shards.js), two slots each from 288: the middle and the height of the water, how much
  // it sloshes | the clock of the fish, 1 if in use.
  fn tank(c: vec2f, y: f32, t: f32) -> vec3f {
    for (var i = 288; i < 296; i += 2) {
      let a = gl(i);
      let b = gl(i + 1);
      if (b.y > .5 && all(abs(a.xz - c) < vec2f(.15)) && abs(a.y - y) < 2.) {
        return vec3f(a.y - y, a.w, b.x);
      }
    }
    return vec3f(9., 0., t);
  }
  // Inside an aquarium: the ray goes in through the glass, and meets fish, weed, sand or the far side. q: metres from
  // the middle, y from half height
  fn aqua(N3: texture_3d<f32>, Vs: sampler, ex: f32, q: vec2f, y: f32, rd0: vec3f, n0: vec3f, t: f32, mk: f32,
    W: vec3f) -> vec3f {
    // mk: how long since anybody cleaned it. W: from tank(), the surface measured from where the ray goes in
    var k = i32(ex + .5) - 132;
    var ro = vec3f(q.x, y, q.y);
    var rd = refract(rd0, n0, .78);
    let sw = k >= 60;
    var ra = rd0;
    if (sw) {
      k -= 60;
      ro = ro.zyx;
      rd = rd.zyx;
      ra = ra.zyx;
    }
    let hs = vec3f(.5 + f32(k % 12) * .25, .85, .3 + f32(k / 12) * .2);
    let lv = y + W.x;
    let wav = W.y * (.05 * sin(ro.x * 3.1 + t * 5.) + .03 * sin(ro.z * 7. - t * 7.3 + ro.x * 5.));
    let line = ro.y - lv - wav;
    var glint = smoothstep(.007, .002, abs(line)) * .35;
    if (line > 0.) {
      // above the water: through the air down to it, or across to the far glass
      let ia = select(ra, vec3f(1e-4), abs(ra) < vec3f(1e-4));
      let a3 = (sign(ia) * hs - ro) / ia;
      let ta = min(min(a3.x, a3.y), a3.z);
      let tw = -line / min(ra.y, -1e-4);
      let e = ro + ra * ta;
      if (ra.y > -1e-3 || tw > ta) {
        return select(vec3f(.05, .11, .115) * (.5 + .7 * smoothstep(-.85, .85, e.y)) + .03 *
          smoothstep(.62, .8, textureSampleLevel(N3, Vs, vec3f(e.x * 3., e.y * .35, e.z * 3.), 0.).x),
          vec3f(.45, .85, .9), ra.y > 0. && a3.y <= min(a3.x, a3.z));
      }
      ro += ra * tw;
      let s = vec2f(cos(ro.x * 3.1 + t * 5.) * .16, cos(ro.z * 7. - t * 7.3 + ro.x * 5.) * .2) * W.y +
        (textureSampleLevel(N3, Vs, vec3f(ro.x * 1.3, t * .12, ro.z * 1.3), 0.).xy - .5) * .12;
      let n = normalize(vec3f(-s.x, 1., -s.y));
      rd = refract(ra, n, .75);
      glint += pow(1. - max(dot(-ra, n), 0.), 5.) * .7;
    }
    let id = select(rd, vec3f(1e-4), abs(rd) < vec3f(1e-4));
    let t3 = (select(-hs, vec3f(hs.x, min(hs.y, lv), hs.z), id > vec3f(0.)) - ro) / id;
    let far = max(min(min(t3.x, t3.y), t3.z), 0.);
    var hit = far;
    let e = ro + rd * far;
    let up = e.y / .85 * .5 + .5;
    let ca = pow(1. - min(abs(textureSampleLevel(N3, Vs, vec3f(e.x * .5, t * .05, e.z * .5), 0.).x -
      textureSampleLevel(N3, Vs, vec3f(e.z * .6, t * .06 + .4, e.x * .6), 0.).y) * 5., 1.), 5.);
    var c = vec3f(.02, .16, .19) * (.35 + up * 1.1);
    if (t3.y <= min(t3.x, t3.z)) {
      if (rd.y < 0.) {
        c = vec3f(.52, .44, .30) * (.45 + .4 * hash2(floor(e.xz * 60.)) + ca * 1.5);
      } else {
        c = vec3f(.5, .95, 1.) * (.8 + ca * 2.);
      }
    }
    for (var i = 0; i < 11; i++) {
      // weed: each blade a swaying upright ribbon that faces him
      let f = f32(i);
      let cl = floor(f * .34);
      let b = clamp(vec2f(hash1(vec3f(cl, 3., f32(k))) * 2. - 1. + (hash1(vec3f(f, 6., 2.)) - .5) * .5 / hs.x,
        hash1(vec3f(f, 5., f32(k))) * 2. - 1.), vec2f(-1.), vec2f(1.)) * (hs.xz - .12);
      let l2 = max(dot(rd.xz, rd.xz), 1e-4);
      let s = dot(b - ro.xz, rd.xz) / l2;
      if (s < 0. || s > hit) { continue; }
      let p = ro + rd * s;
      let v = (p.y + .85) / (.6 + hash1(vec3f(f, 9., 1.)) * 1.0);
      if (v < 0. || v > 1. || p.y > lv) { continue; }
      let sd = (b.x - p.x) * rd.z / sqrt(l2) - (b.y - p.z) * rd.x / sqrt(l2) + .10 * v *
        sin(t * .7 + p.y * 2.6 + f * 1.7);
      // leaves on either side of a thin stem by turns, each pointing up and outwards
      let lf = fract(p.y * 7. - abs(sd) * 11. + step(0., sd) * .5 + f * .37);
      let w = max(.006, .085 * (1. - v * .7) * smoothstep(0., .3, lf) * smoothstep(.95, .4, lf));
      if (abs(sd) < w) {
        hit = s;
        c = mix(vec3f(.03, .16, .05), vec3f(.22, .42, .08), v * v) * (.55 + .6 * smoothstep(.0, .008, abs(sd))) *
          (.6 + .4 * lf) * (.6 + ca * .3 + v * .7);
      }
    }
    for (var i = 0; i < 13; i++) {
      // fish: a small shoal that keeps together, and two big ones that keep to themselves
      let f = f32(i);
      let big = i > 10;
      let h = vec3f(hash1(vec3f(f, 1., 2.)), hash1(vec3f(f, 2., 7.)), hash1(vec3f(f, 4., 4.)));
      let z = select(.8 + h.x * .35, 2.1, big);
      let om = select(.33, -.13 - h.y * .05, big);
      let a = W.z * om + select(f * .15 * clamp(2.8 / hs.x, 1., 3.4) + h.y * .25 + .22 * sin(W.z * .23 + f), f *
        2.6, big);
      let R = (hs.xz - vec2f(.16, .1) * z) * select(.55 + h.z * .42, .8, big);
      var o = vec3f(cos(a) * R.x, (h.x - .5) * select(.75, .5, big) + .12 *
        sin(t * .31 + h.z * 6. + select(0., f, big)) + select(.15, -.35, big), sin(a) * R.y);
      o.y = max(min(o.y, lv - .05 * z), -.85 + .03 * z);
      let hd = normalize(vec2f(-sin(a) * R.x, cos(a) * R.y) * sign(om) + vec2f(1e-4, 0.));
      let pn = vec3f(hd.y, 0., -hd.x);
      let n = normalize(pn * select(-1., 1., dot(pn, rd) < 0.) - rd * .45);
      let s = dot(o - ro, n) / dot(rd, n);
      if (s < 0. || s > hit) { continue; }
      let p = (ro + rd * s - o) / z;
      let u = dot(p.xz, hd);
      let wag = sin(W.z * select(9., 3., big) + f * 2.) ;
      if (abs(u) > .17 || abs(p.y) > .07) { continue; }
      let bw = .036 * sqrt(max(1. - pow(abs(u - .02) / .1, 2.), 0.));
      let tail = u < -.06 && u > -.145 - wag * .012 && abs(p.y) < (-u - .052) * .55 && abs(p.y) > (-u - .115) * .7;
      let fin = u < .05 && u > -.03 && p.y > 0. && p.y < bw + .016 * (1. - abs(u - .0) * 16.);
      if (abs(p.y) < bw || tail || fin) {
        hit = s;
        let kd = i32(h.y * 2.99);
        var fc = select(select(vec3f(1., .36, .06), vec3f(.55, .75, .85), kd == 1), vec3f(.95, .80, .25), kd == 2);
        if (big) {
          fc = mix(vec3f(.92, .88, .8), vec3f(.95, .25, .05),
            step(.52, textureSampleLevel(N3, Vs, vec3f(u * 2.2 + f, p.y * 2.5, f * .3), 0.).x));
        }
        if (kd == 1 && !big) {
          fc = mix(fc, vec3f(.05, .25, .7), smoothstep(.012, .004, abs(p.y - .006)));
        }
        fc *= .5 + .7 * smoothstep(-.035, .035, p.y);
        if (tail || (fin && abs(p.y) > bw)) { fc *= .65; }
        if (length(vec2f(u - .085, p.y - .008)) < .0065) { fc = vec3f(.0); }
        c = fc * (.75 + ca * .5);
      }
    }
    let p5 = ro + rd * min(hit, .5);
    let ray = smoothstep(.40, .90, textureSampleLevel(N3, Vs, vec3f(p5.x * .38 + p5.y * .10, t * .03, p5.z * .38),
      0.).x * .75 + .25 * textureSampleLevel(N3, Vs, vec3f(p5.x * .9 + p5.y * .23, t * .05, p5.z * .9), 0.).y);
    let mist = mix(vec3f(.015, .20, .24), vec3f(.05, .17, .05), mk) *
      (.35 + .8 * (p5.y / .85 * .5 + .5) + ray * .8);
    return (c * exp(-hit * vec3f(1.0, .32, .26) * (1. + mk)) + mist * (1. - exp(-hit * (.62 + mk * 1.1)))) * 1.1 +
      vec3f(.5, .95, 1.) * glint;
  }
  // What an old mirror shows: the room as the light field knows it, the lamps, and the one who is looking
  fn mirr(vox: texture_3d<f32>, Vs: sampler, s0: texture_3d<f32>, s1: texture_3d<f32>, s2: texture_3d<f32>,
    wp: vec3f, n: vec3f, R: vec3f, j: f32) -> vec3f {
    let cam = gl(0).xyz;
    let ro = wp + n * .3 + R * .02;
    var t = j * .04;
    var A = 0.;
    var c = vec3f(0.);
    var hit = 30.;
    for (var i = 0; i < 42; i++) {
      let p = ro + R * t;
      let v = textureSampleLevel(vox, Vs, p / WIN, 0.);
      let a = smoothstep(.25, .75, v.a);
      if (a > .02) {
        let b = (p - R * .28) / WIN;
        var e = shEval(textureSampleLevel(s0, Vs, b, 0.), textureSampleLevel(s1, Vs, b, 0.),
          textureSampleLevel(s2, Vs, b, 0.), -R, 1.2);
        let nl = min(i32(gl(20).y), 5);
        let bp = p - R * .28;
        for (var k = 0; k < nl; k++) {
          let m = ${LAMP0} + k * 4;
          if (any(bp < gl(m + 2).xyz) || any(bp > gl(m + 3).xyz)) { continue; }
          let l0 = gl(m);
          let l1 = gl(m + 1);
          let d2 = dot(l0.xyz - bp, l0.xyz - bp);
          let w = max(1. - d2 * d2 / (l1.w * l1.w * l1.w * l1.w), 0.);
          e += l1.rgb * l0.w * w * w / (d2 + .4) * .42;
        }
        c += (1. - A) * a * v.rgb / max(v.a, .01) * .8 * e;
        A += (1. - A) * a;
        if (A > .95) {
          hit = t;
          break;
        }
      }
      t += .1 + t * .035;
    }
    let fw = normalize(gl(18).xz + vec2f(1e-4));
    let g = gl(120);
    for (var i = 0; i < 2; i++) {
      // him, and once in the whole game somebody by the door
      if (i == 1 && g.w <= 0.) { break; }
      let o = select(vec3f(cam.x, cam.y - 1.665, cam.z), g.xyz, i == 1);
      let f = select(fw, normalize(cam.xz - g.xz), i == 1);
      var cov = 0.;
      let b = body(ro, R, o, f, &cov);
      if (b.w < 0. || b.w > hit + select(.2, .8, i == 1)) { continue; }
      let p = ro + R * b.w;
      let bn = (p + b.xyz * .3) / WIN;
      var e = shEval(textureSampleLevel(s0, Vs, bn, 0.), textureSampleLevel(s1, Vs, bn, 0.),
        textureSampleLevel(s2, Vs, bn, 0.), b.xyz, 2.);
      let nl = min(i32(gl(20).y), 5);
      for (var k = 0; k < nl; k++) {
        let m = ${LAMP0} + k * 4;
        let l0 = gl(m);
        let l1 = gl(m + 1);
        let d = l0.xyz - p;
        let d2 = dot(d, d);
        let w = max(1. - d2 * d2 / (l1.w * l1.w * l1.w * l1.w), 0.);
        e += l1.rgb * l0.w * w * w / (d2 + .3) * max(dot(d, b.xyz) / sqrt(d2 + .001) * .8 + .2, 0.);
      }
      let up = p.y - o.y;
      let front = dot(normalize(p.xz - o.xz + vec2f(1e-4)), f);
      let face = up > 1.53 && front > .15 && up < 1.73 - .02 * front;
      let cuff = up < .87;
      let al = select(select(vec3f(.085, .095, .10), vec3f(.045, .038, .03), up > 1.53), vec3f(.15, .115, .095) *
        (1. - .45 * smoothstep(.022, .0, abs(up - 1.665))), face) * select(1., .3, i == 1) *
        (.65 + .35 * smoothstep(-.1, .6, b.y + .4));
      c = mix(c, al * e, cov * select(1., g.w, i == 1));
      if (i == 0 && cov > .5) { hit = b.w; }
    }
    let nl = min(i32(gl(20).y), 5);
    for (var k = 0; k < nl; k++) {
      let m = ${LAMP0} + k * 4;
      let l0 = gl(m);
      let q = l0.xyz - ro;
      let s = dot(q, R);
      if (s < 0. || s > hit + .5) { continue; }
      let d = length(q - R * s);
      c += gl(m + 1).rgb * l0.w * (smoothstep(.16, .08, d) * 1.2 + .006 / (d * d + .03));
    }
    let fp = gl(1);
    if (fp.w > 0.) {
      let q = fp.xyz - ro;
      let s = max(dot(q, R), 0.);
      let d = length(q - R * s);
      c += vec3f(1., .93, .8) * fp.w * pow(max(-dot(gl(2).xyz, R), 0.), 6.) *
        (smoothstep(.035, .02, d) * 1.4 + .0012 / (d * d + .006));
    }
    return c;
  }
  // The sky on a planetarium's dome. Slots 121-124 say where it hangs and what is on; 130 and up hold the named stars
  // (40) and then the lines between them (38 pairs)
  fn field9(d: vec3f, K: f32, thr: f32, sz: f32) -> vec3f {
    let i = floor(d * K);
    let h = hash1(i + K);
    if (h < thr) { return vec3f(0.); }
    let o = i + .3 + .4 * vec3f(hash1(i + 3.1), hash1(i + 7.7), hash1(i + 11.3));
    if (abs(length(o) - K) > .3) { return vec3f(0.); }
    let m = hash1(i + 19.);
    let r = sz * (.7 + 1.3 * pow(m, 5.));
    return mix(vec3f(1., .82, .62), vec3f(.72, .84, 1.), hash1(i + 23.)) * (.25 + pow(m, 4.) * 1.3) *
      (1. - smoothstep(r * .35, r, length(normalize(o) - d)));
  }
  fn disc9(d: vec3f, p: vec3f, r: f32, N3: texture_3d<f32>, Vs: sampler, tint: vec3f) -> vec4f {
    let q = d - p * dot(d, p);
    let l = length(q) / r;
    if (l > 1.6 || dot(d, p) < 0.) { return vec4f(0.); }
    let n = normalize(q / r + p * sqrt(max(1. - l * l, 0.)));
    let c = textureSampleLevel(N3, Vs, n * .37 + tint, 0.);
    let lit = smoothstep(-.12, .5, dot(n, normalize(vec3f(.5, .35, .6) + p * -.15)));
    return vec4f(tint * (.35 + .9 * c.x) * (.75 + .5 * c.w) * (.05 + lit), 1. - smoothstep(.97, 1.03, l));
  }
  fn sky9(N3: texture_3d<f32>, Vs: sampler, wp: vec3f) -> vec3f {
    let a = gl(121);
    let D = gl(124);
    if (D.x < .5) { return vec3f(0.); }
    let q0 = (wp - a.xyz) / vec3f(D.x, D.y, D.x);
    if (dot(q0, q0) > 1.3) { return vec3f(0.); }
    let d = normalize(q0 + vec3f(0., 1e-4, 0.));
    let b = gl(122);
    let k = gl(123);
    let t = D.z;
    var c = vec3f(0.);
    if (a.w > .01) {
      let tl = select(0., .56, b.x < .5);
      var e = vec3f(d.x, d.y * cos(tl) - d.z * sin(tl), d.y * sin(tl) + d.z * cos(tl));
      let cr = cos(b.w);
      let sr = sin(b.w);
      e = vec3f(e.x * cr - e.z * sr, e.y, e.x * sr + e.z * cr);
      let e2 = e + b.x * vec3f(3., 5., 1.);
      c = mix(vec3f(.016, .024, .060), vec3f(.0035, .005, .016), smoothstep(0., .75, d.y));
      if (b.x > 1.5) {
        c += vec3f(.42, .10, .035) * exp(-max(d.y, 0.) * 8.) * (.6 + .4 * d.x) + vec3f(.05, .012, .05) *
          exp(-d.y * 2.5);
      }
      let bd = dot(e, normalize(select(vec3f(.45, .48, .75), vec3f(-.6, .3, .74), b.x > .5)));
      let n1 = textureSampleLevel(N3, Vs, e2 * .21, 0.);
      let n2 = textureSampleLevel(N3, Vs, e2 * .73 + .3, 0.);
      let mw = exp(-bd * bd * 11.);
      let cl = n1.x * .55 + n2.y * .45;
      c += vec3f(.055, .062, .095) * mw * smoothstep(.34, .66, cl) + vec3f(.05, .035, .03) * exp(-bd * bd * 60.) *
        smoothstep(.4, .7, n2.x);
      c *= 1. - .6 * exp(-bd * bd * 90.) * smoothstep(.5, .62, n1.w);
      let dens = mw * .25;
      c += field9(e, 13., .76 - dens, .0030) * 1.5 + field9(e, 25., .74 - dens, .0021) +
        field9(e, 43., .76 - dens * 1.6, .0016) * .7;
      let ns = i32(k.x);
      for (var i = 0; i < ns; i++) {
        let p = gl(130 + i);
        let l = length(e - p.xyz);
        if (l > .09) { continue; }
        let m = abs(p.w);
        let r = .0036 + .0030 * m;
        let tw = .9 + .1 * sin(t * (3. + f32(i % 5)) + f32(i));
        c += select(vec3f(.86, .93, 1.), vec3f(1., .66, .36), p.w < 0.) * m * tw *
          (1.7 * (1. - smoothstep(r * .4, r, l)) + .0000045 * m / (l * l + .00003));
      }
      let nm = i32(min(k.y, ceil(b.z)));
      for (var i = 0; i < nm; i++) {
        let p = gl(170 + i * 2).xyz;
        let z = gl(171 + i * 2).xyz;
        let g = p + (z - p) * clamp(b.z - f32(i), 0., 1.);
        let q = e - p;
        let u = g - p;
        let h = clamp(dot(q, u) / max(dot(u, u), 1e-6), 0., 1.);
        let l = length(e - normalize(p + u * h));
        if (b.x > .5 && b.x < 1.5) {
          c += vec3f(1., .62, .22) * (.55 * (1. - smoothstep(.0016, .0034, l)) + .7 *
            (1. - smoothstep(.004, .0075, length(e - p))));
          if (b.z - f32(i) < 1.) { c += vec3f(1., .8, .5) * .00006 / (dot(e - g, e - g) + .00004); }
        } else {
          let gap = smoothstep(.012, .02, min(length(e - p), length(e - z)));
          c += select(vec3f(.13, .22, .38), vec3f(.40, .32, .16), b.x > 1.5) * gap *
            (1. - smoothstep(.0012, .0036, l));
        }
      }
      if (b.x > 1.5) {
        let up = 1. - exp(-t * .09);
        let y1 = -.06 + up * .52;
        let m1 = disc9(d, normalize(vec3f(.75, y1, -.65)), .105, N3, Vs, vec3f(.95, .80, .62));
        let y2 = -.25 + up * .92;
        let m2 = disc9(d, normalize(vec3f(.98, y2, -.05)), .048, N3, Vs, vec3f(.62, .74, .86));
        c = mix(c, m1.rgb, m1.a);
        c = mix(c, m2.rgb, m2.a);
      }
      if (b.x < .5 || b.x > 1.5) {
        let w = floor(t / 9.);
        let f = fract(t / 9.) * 9.;
        if (f < .8) {
          let s = normalize(vec3f(hash1(vec3f(w, 1., 2.)) - .5, .35 + .5 * hash1(vec3f(w, 5., 2.)),
            hash1(vec3f(w, 3., 8.)) - .5));
          let v = normalize(cross(s, vec3f(hash1(vec3f(w, 9., 1.)) - .5, .4, .3)));
          let q = d - s;
          let u = clamp(dot(q, v), 0., .55 * min(f * 2.2, 1.));
          c += vec3f(.8, .9, 1.) * (1. - smoothstep(.001, .0035, length(q - v * u))) * smoothstep(0., .5, u) *
            (1. - smoothstep(.45, .8, f));
        }
        let az = normalize(d.xz);
        let aa = atan2(az.y, az.x);
        let ho = textureSampleLevel(N3, Vs, vec3f(az * .33, .2 + b.x), 0.).x * .19 +
          textureSampleLevel(N3, Vs, vec3f(az * 1.3, .7), 0.).y * .05 - .045;
        let al = d.y;
        var land = smoothstep(.002, -.002, al - ho);
        if (b.x < .5) {
          let g = vec2f(aa * 118., al * 165.);
          let tn = smoothstep(.35, .6, sin(aa * 1. + 1.2));
          let hs = .028 + .030 * hash1(vec3f(floor(aa * 24.), 4., 1.));
          land = max(land, tn * step(al, hs));
          let mast = tn * step(abs(fract(aa * 9.) - .5), .012) *
            step(al, .10 + .05 * hash1(vec3f(floor(aa * 9.), 2., 2.)));
          land = max(land, mast);
          c = mix(c, vec3f(.0015, .002, .004), land);
          let id = floor(g);
          let f2 = fract(g);
          let on = step(.83, hash2(id + 40.)) * step(abs(f2.x - .5), .26) * step(abs(f2.y - .5), .3) *
            step(al, max(hs * tn, ho * .8) - .006) * step(.006, al);
          c += vec3f(1., .62, .25) * on * (.35 + .9 * tn) * .7;
        } else {
          let tr = fract(aa * 13.) - .5;
          let hh = hash1(vec3f(floor(aa * 13.), 6., 3.));
          land = max(land, step(.45, hh) * step(abs(tr) * .9 / 13., max(ho + .05 + .035 * hh - al, 0.) * .32));
          c = mix(c, vec3f(.012, .004, .006), land);
        }
      }
      c *= a.w;
    }
    return c + k.z * k.w * vec3f(.62, .44, .25) * (.07 + .55 * exp(-d.y * 3.2));
  }
`

// What the air between does to a finished dot
const HAZE = /* wgsl */ `
  let z = dot(wp - cam, normalize(gl(18).xyz));
  let fz = log(max(z, .3) / .3) / log(150.);
  let fg = textureSampleLevel(fog, Fs, vec3f(frag.xy / g7.xy, fz), 0.);
  let o = min(vec3f(Lo) * fg.a + fg.rgb, vec3f(60.));
  // squeezed, so edges of bright things average cleanly; undone by hdr() in renderer.js
  return vec4f(o / (1. + max(o.r, max(o.g, o.b))), 1.);
`

// The holes: a robot's hatch and what the rats came through (ex from 8). A shader of their own: inside the big one
// their code made every screen, sign and lamp dearer on a phone chip, also where there is no hole for miles
export const HOLES = /* wgsl */ `
  // Holes in a wall with a space behind them that is only worked out, never built: a flat piece stands in the opening
  // and shows what lies behind each dot. Light that gets in there: what falls on the opening, his flashlight and the
  // nearest lamps, each only as far as it really comes in. p: where, in metres right, up and in from the foot of the
  // opening
  fn intoHole(s0: texture_3d<f32>, s1: texture_3d<f32>, s2: texture_3d<f32>, Vs: sampler, wp: vec3f, w: vec3f,
    N: vec3f, R: vec3f, p: vec3f, nl: vec3f, half: vec2f) -> vec3f {
    let nw = R * nl.x + vec3f(0., nl.y, 0.) - N * nl.z;
    let b = (wp + N * .35) / WIN;
    let mid = vec3f(0., half.y, 0.);
    let dv = mid - p;
    let d2 = dot(dv, dv);
    let dn = dv * inverseSqrt(d2 + 1e-5);
    let A = half.x * half.y * 4.;
    let come = shEval(textureSampleLevel(s0, Vs, b, 0.), textureSampleLevel(s1, Vs, b, 0.),
      textureSampleLevel(s2, Vs, b, 0.), N, 1.6);
    var E = come * (A * (max(dot(dn, nl), 0.) * .9 + .1) * max(-dn.z, .04) / (d2 + A * .35)) * .55;
    let n = min(i32(gl(20).y), 5);
    for (var i = -1; i < n; i++) {
      // -1: the flashlight
      var at = gl(1).xyz;
      var c = vec3f(1., .93, .8) * gl(1).w;
      if (i < 0 && gl(1).w <= 0.) { continue; }
      if (i >= 0) {
        let k = ${LAMP0} + i * 4;
        if (any(wp < gl(k + 2).xyz) || any(wp > gl(k + 3).xyz)) { continue; }
        at = gl(k).xyz;
        c = gl(k + 1).rgb * gl(k).w;
      }
      let l = at - w;
      let m = dot(l, l);
      let D = l * inverseSqrt(m);
      let out = dot(D, N);
      if (out < .02) { continue; }
      let q = p.xy + vec2f(dot(D, R), D.y) * (p.z / out);
      let e = .012 + p.z * .05; // where that light passes the opening
      let e2 = abs(q - vec2f(0., half.y)) - half;
      let open = smoothstep(e, -e, e2.x) * smoothstep(e, -e, e2.y);
      if (open <= 0.) { continue; }
      if (i < 0) {
        let fd = gl(2);
        let x = (1. - dot(-D, fd.xyz)) / (1. - fd.w);
        if (x > 1.) { continue; }
        c *= exp(-x * 4.5) * .95 + .45 * smoothstep(1., .72, x);
      } else {
        let r = gl(${LAMP0} + i * 4 + 1).w;
        let f = max(1. - m * m / (r * r * r * r), 0.);
        c *= f * f;
      }
      E += c * open * max(dot(D, nw), 0.) / (m + .3);
    }
    return E;
  }
  // A robot's way home: through the hatch, and then along inside the wall, to the right (s 1) or the left (-1)
  fn cubby(N3: texture_3d<f32>, Vs: sampler, s0: texture_3d<f32>, s1: texture_3d<f32>, s2: texture_3d<f32>,
    uv: vec2f, wp: vec3f, ap: vec3f, N: vec3f, V: vec3f, s: f32, live: f32, dirt: f32) -> vec3f {
    let R = normalize(cross(vec3f(0., 1., 0.), N)) * s;
    let rd = vec3f(-dot(V, R), -V.y, max(dot(V, N), .001));
    let ro = vec3f(uv.x * s, uv.y, 0.);
    let D = .64;
    let H = .79;
    let inv = 1. / (rd + vec3f(1e-6));
    let tz = D * inv.z;
    let ty = select(-ro.y, H - ro.y, rd.y > 0.) * inv.y;
    let tx = select(-.345 - ro.x, 4. - ro.x, rd.x > 0.) * inv.x;
    let t = min(tz, min(ty, tx));
    let p = ro + rd * t;
    let w = wp - V * t;
    let g = textureSampleLevel(N3, Vs, (ap - V * t) * vec3f(1.9), 0.);
    let g2 = textureSampleLevel(N3, Vs, (ap - V * t) * vec3f(.55), 0.);
    let px = t * .0016 + .0012;
    var n = vec3f(0.);
    var a = vec3f(.34, .35, .34);
    var e = vec3f(0.);
    // the wheels have been here
    if (t == tz) {
      n = vec3f(0., 0., -1.);
      let u = fract(p.x / .42 + .5) - .5;
      let rib = smoothstep(.020 + px, .020, abs(u) * .42);
      a *= 1. - .55 * rib;
      // plates with a joint between them
      n = normalize(vec3f(select(0., sign(u) * .7, abs(u) * .42 > .02 && abs(u) * .42 < .032), 0., -1.));
      let c = abs(p.y - .2) / .022;
      if (c < 1.) {
        a = vec3f(.035);
        n = normalize(vec3f(0., (p.y - .2) / .022, -.7));
      }
      a *= 1. - .5 * smoothstep(.05, .0, abs(p.y - .165)); // a cable along the wall, and its shadow
      let q = smoothstep(.006 + px, .004, abs(p.y - .43)) * step(-.3, p.x);
      a = mix(a, vec3f(.5), q);
      e = vec3f(.42, .85, 1.) * q * .55 * live;
    } else if (t == ty) {
      n = vec3f(0., -sign(rd.y), 0.);
      if (rd.y < 0.) {
        a = vec3f(.16, .16, .155);
        let along = min(abs(p.z - .15), abs(p.z - .49));
        let tr = smoothstep(.055, .02, select(along, min(along, min(abs(p.x - .17), abs(p.x + .17))), p.x < .25));
        a *= 1. - .5 * tr;
      }
    } else {
      n = vec3f(-sign(rd.x), 0., 0.);
    }
    let cr = min(min(p.y, H - p.y), min(D - p.z + .02, p.x + .36));
    a *= mix(.45, 1., smoothstep(0., .09, cr));
    // dust in the corners, grime everywhere
    a *= mix(vec3f(1.), vec3f(.42, .34, .25), saturate((g.x * .6 + g2.y * .6 - .42) * 2.2) * saturate(.35 + dirt));
    var E = intoHole(s0, s1, s2, Vs, wp, w, N, R, p, n, vec2f(.33, .37));
    let l = vec2f(D - p.z, .43 - p.y);
    E += vec3f(.42, .85, 1.) * live * .010 / (dot(l, l) + .03) *
      (.35 + .65 * max(dot(n, normalize(vec3f(0., l.y, l.x + .02))), 0.)) * step(-.4, p.x);
    return a * E * exp(-max(p.x - 1.4, 0.) * .9) + e;
  }
  // Where the rats come from: a burrow through whatever the wall is stuffed with. It bends away before one can see
  // where it goes
  fn burrow(N3: texture_3d<f32>, Vs: sampler, s0: texture_3d<f32>, s1: texture_3d<f32>, s2: texture_3d<f32>,
    uv: vec2f, wp: vec3f, ap: vec3f, N: vec3f, V: vec3f, s: f32, time: f32) -> vec3f {
    let R = normalize(cross(vec3f(0., 1., 0.), N)) * s;
    let rd = vec3f(-dot(V, R), -V.y, max(dot(V, N), .001));
    let ro = vec3f(uv.x * s, uv.y, 0.);
    let seed = floor(ap.x * 3. + ap.z * 5.);
    var t = .002;
    var p = ro;
    var c = vec2f(0.);
    var g = vec4f(0.);
    for (var i = 0; i < 22; i++) {
      p = ro + rd * t;
      c = vec2f(1.5 * p.z * p.z + .012 * sin(p.z * 31. + seed), .052 + .018 * sin(p.z * 13. + seed));
      g = textureSampleLevel(N3, Vs, (ap - V * t) * 2.6, 0.);
      let r = .084 + (g.x - .5) * .05 - p.z * .05;
      let d = min(r - length(p.xy - c), p.y - .001 - g.y * .008);
      if (d < .0015 || p.z > .62) { break; }
      t += max(d * .62, .002);
    }
    let w = wp - V * t;
    let g2 = textureSampleLevel(N3, Vs, (ap - V * t) * 3.4, 0.);
    let floor1 = p.y < .012 + g.y * .01;
    var n = normalize(vec3f(c - p.xy, -.25));
    if (floor1) { n = vec3f(0., 1., 0.); }
    n = normalize(n + (vec3f(g2.xyz) - .5) * .4);
    var a = mix(vec3f(.066, .050, .037), vec3f(.040, .031, .024), smoothstep(.2, .8, g2.x));
    a = mix(a, vec3f(.13, .108, .07), smoothstep(.56, .76, g2.y * .35 + g.z * .65) * select(1., .5, floor1));
    // dust, and tufts of old insulation
    a *= (.7 + .5 * g2.z) * exp(-p.z * 26.) * .8 * mix(.25, 1., smoothstep(.0, .05, .084 - abs(p.x - c.x))) *
      mix(.35, 1., smoothstep(.0, .03, p.z));
    let E = intoHole(s0, s1, s2, Vs, wp, w, N, R, p, n, vec2f(.07, .055));
    var o = a * E * smoothstep(.62, .25, p.z);
    // now and then somebody is at home, and his lamp finds two eyes. They are gone when he comes near
    let k = floor(time / 6.) + seed;
    let on = step(.72, fract(sin(k * 12.9898) * 43758.5453)) * step(.10, fract(time / 6.)) *
      step(fract(time / 6.), .8) * step(.05, abs(fract(time * .37 + seed * .3) - .5));
    let far = length(gl(0).xz - wp.xz);
    let fl = gl(1);
    let D = normalize(fl.xyz - wp);
    let lit = step(.01, fl.w) * smoothstep(gl(2).w, 1., dot(-D, gl(2).xyz));
    if (on * lit > 0. && far > 2.3 && p.z > .2) {
      let q = ro + rd * (.2 / rd.z);
      let m = vec2f(1.5 * .04, .05);
      for (var i = -1.; i < 2.; i += 2.) {
        let d = length(q.xy - m - vec2f(i * .013, 0.));
        o += vec3f(1., .62, .38) * smoothstep(.0055, .002, d) * lit * .7;
      }
    }
    return o;
  }
`

export const HOLE = /* wgsl */ `
  fn hole(wp: vec3f, ap: vec3f, nrm: vec3f, uv: vec2f, mat: vec4f, frag: vec4f, dirt: f32) -> vec4f {
    let g0 = gl(0);
    let cam = g0.xyz;
    let time = g0.w;
    let g7 = gl(7);
    let V = normalize(cam - wp);
    let N = normalize(nrm);
    let filth = abs(dirt) * 1.984;
    let e = i32(mat.w * 255. + .5);
    let no = e > 11;
    let k = select(e, e - 4, no);
    let s = select(1., -1., (k & 1) == 1);
    var Lo: vec3f; // 8 and 9 a robot's hatch, 10 and 11 a rat's, 12 more a hatch without power
    if (k < 10) {
      Lo = cubby(N3, Vs, sh0, sh1, sh2, uv, wp, ap, N, V, s, select(gl(20).z, 0., no), filth);
    } else {
      Lo = burrow(N3, Vs, sh0, sh1, sh2, uv, wp, ap, N, V, s, time);
    }
    ${HAZE}
  }
`

// full: with the effects that look into another space (busy screens, mirrors, domes, aquariums). They are so big that
// merely having them in the shader
// makes every pixel on board more than twice as slow, so only the triangles that need them get them: isRare() in
// ship/geo.js decides which.
// bare: for old devices (`surf: simple` in gfx.js). Grime, rust, moss and puddles stay; the thin films and streaks on
// top of them, the relief of moss and rust, and the shine that lamps give, go. A fifth of the time of a picture on an
// old tablet, and hardly to be seen there
export const uber = (full, water = full, bare = false) => /* wgsl */ `
  fn uber(wp: vec3f, ap: vec3f, nrm: vec3f, uv: vec2f, col0: vec4f, mat: vec4f, frag: vec4f, dirt: f32,
    fld: vec3f) -> vec4f {
    let col = vec4f(col0.rgb * 4., col0.a);
    let ch = h4(col);
    let mh = h4(mat);
    let g0 = gl(0);
    let cam = g0.xyz;
    let time = g0.w;
    let g6 = gl(6);
    let q = g6.w;
    let g7 = gl(7);
    let power = gl(20).z;
    let id = i32(mat.x * 255. + .5);
    let ex = mat.w * 255.;
    let V0 = cam - wp;
    let dist = length(V0);
    let V = V0 / dist;
    var N0 = select(V, nrm * inverseSqrt(max(dot(nrm, nrm), 1e-12)), dot(nrm, nrm) > 1e-5);
    /* a flattened spot in a mesh has no direction, and would shine white */ let px = dpdx(wp);
    let py = dpdy(wp);
    let ux = dpdx(uv);
    let uy = dpdy(uv);
    // cotangent frame, no stored tangents
    let pyn = cross(py, N0);
    let pxn = cross(N0, px);
    var T = pyn * ux.x + pxn * uy.x;
    var Bt = pyn * ux.y + pxn * uy.y;
    let im = inverseSqrt(max(max(dot(T, T), dot(Bt, Bt)), 1e-20));
    T *= im;
    Bt *= im;
    var LMAP = array<i32, 25>(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 6, 5, 5, 10, 9, 7, 5, 9, 0, 5, 12, 13, 14);
    let bk = id < 12 || id > 21; // bk: a baked surface that dirt, moss and water take hold of
    var USC = array<f32, 15>(.55, .7, .6, 1., 1., 1.4, 1.1, .9, 1.3, 1.6, .8, .6, .9, .8, 1.1);
    let layer = LMAP[clamp(id, 0, 24)];
    let us = USC[layer];
    var suv = uv * us;
    let gx = ux * us;
    let gy = uy * us;
    let near = dist < 4. && q > 1.5 && bk;
    if (near) {
      // parallax: walk the baked height field a few steps
      let vt = vec3f(dot(V, T), dot(V, Bt), max(dot(V, N0), .25));
      let scale = select(.006, .02, id == 4) * us * (1. - dist / 4.) *
        select(1., smoothstep(.1, .45, abs(dirt) * 1.984), id == 0);
      let d = vt.xy / vt.z * scale;
      var h = 1.;
      var last = 1.;
      var duv = vec2f(0.);
      for (var i = 0; i < 7; i++) {
        let s = textureSampleGrad(A, As, suv - duv, layer, gx, gy).a;
        if (s >= h) { break; }
        last = h;
        h -= 1. / 7.;
        duv += d / 7.;
      }
      suv -= duv;
    }
    var a = h4(textureSampleGrad(A, As, suv, layer, gx, gy));
    var b = h4(textureSampleGrad(B, As, suv, layer, gx, gy));
    var alb = a.rgb * ch.rgb * 1.0;
    var nt = b.xy * 2. - 1.;
    var rough = b.z;
    var metal = b.w;
    var h = a.a;
    var emis = h3(0.);
    var trans = hf(0.);
    let filth = hf(abs(dirt) * 1.984);
    let clean = saturate(1. - filth * 1.6); // condition of this place: 0 spotless, 1 neglected, 1.7 foul
    // tint about 1 and up, not copper or brass: stainless, brushed and wiped down
    if (id == 1) {
      let st = smoothstep(.85, 1.15, min(ch.r, ch.b)) * (1. - .45 * min(filth, 1.));
      alb = mix(alb, ch.rgb * (.2 + a.r * .85), st);
      nt *= 1. - st * .7;
      h = mix(h, .8, st);
      metal = mix(metal, .72, st);
    }
    // where someone still paints over the chips
    if (id == 0) {
      let bare = smoothstep(.75, .64, h) * smoothstep(filth - .09, filth + .09,
        h4(textureSampleLevel(N3, Vs, ap * .13, 0.)).z);
      h = mix(h, .8, bare);
      nt *= 1. - bare * .75;
      alb = mix(alb, h3(.40, .41, .38) * ch.rgb, bare);
      metal *= 1. - bare;
      rough = mix(rough, .42, bare);
      let even = smoothstep(.3, .75, clean);
      nt *= 1. - even * .88;
      h = mix(h, .8, even);
    }
    var fine = h3(0.);
    if (q > .5 && dist < select(5., 2.5, id == 15) && (bk || id == 15)) {
      // close up every material has a second picture, of scratches, threads and pores (CLOSE1 in bake.js)
      let m = (h4(textureSampleGrad(C, As, suv * 5.3, layer, gx * 5.3, gy * 5.3)) - .5) *
        hf(smoothstep(select(5., 2.5, id == 15), select(1.5, .8, id == 15), dist));
      fine = m.xyz;
      let top = select(hf(1.), .12 + .88 * smoothstep(.5, .75, h), id == 3);
      /* on deck plate only the raised part is bare metal, the grime between hides the rest */ nt += m.xy * 2. *
        top;
      alb *= 1. + 1.5 * m.z * top;
      rough = clamp(rough + m.w * .8 * top - select(hf(0.), top * .1 * hf(smoothstep(5., 1.5, dist)), id == 3),
        .05, 1.);
    }
    let flesh = dirt < -.02;
    let grow = hf(smoothstep(.40, .68, fld.x));
    let rust = hf(smoothstep(.25, .75, fld.y));
    let wet = hf(smoothstep(.42, .66, fld.z)) * min(filth * 1.1, 1.25);
    let n1 = h4(textureSampleLevel(N3, Vs, ap * .055, 0.));
    let n2 = h4(textureSampleLevel(N3, Vs, ap * .27, 0.));
    let n3 = h4(textureSampleLevel(N3, Vs, ap * 1.37, 0.));
    ${
  full
    ? 'let n4 = h4(textureSampleLevel(N3, Vs, ap * 5.1, 0.));'
    : 'let n4 = saturate((h4(b.y, b.x, 1. - b.y, 1. - b.x) - .5) * 1.5 + .5);' /* the finest grain comes from the relief of the surface itself: dirt settles in it */
}
    let spots = saturate((n1.z + (n3.z - .5) * .3) * 5. - 2.);
    let rag = (n3.x - .5) * .55 + (n4.y - .5) * .35;
    let up = max(hf(N0.y), 0.);
    let side = 1. - abs(hf(N0.y));
    let str = ${
  bare
    ? 'n1.zxyw * .5 + n2.yzwx * .5'
    : 'h4(textureSampleLevel(N3, Vs, vec3f(ap.x * .32, ap.y * .012, ap.z * .32), 0.))'
}; // vertical run-off streaks
    // the ship's own white housings: they age with the room they stand in, by the same rules as walls
    let white = id == 15 && ex > 3.5 && ex < 5.5;
    if (id == 15) {
      let fi = filth * select(hf(1.), hf(.4), ex > 1.5);
      alb = min(ch.rgb * .46, h3(.5)) * mix(1., .32, smoothstep(.38, .82, n2.x * .8 + n3.y * .25) * min(fi, 1.2) *
        spots);
      alb = mix(alb, alb * h3(.6, .5, .3), min(fi, 1.) * .6 * smoothstep(.35, .65, n1.y));
      rough = .3 + n2.y * .3;
      metal = 0.;
      nt = fine.xy * select(hf(0.), hf(1.), ex < 5.5);
      h = .5;
      if (white) {
        let low = hf(smoothstep(.9, 0., fract(ap.y / 4.5) * 4.5));
        let run = side * smoothstep(.46, .68, str.x + (n4.x - .5) * .16) + low * .5 +
          smoothstep(.5, .7, n1.y * .5 + n2.z * .3 + n3.w * .2) * .6;
        let k = min(filth, 1.3);
        alb *= mix(h3(1.), h3(.42, .34, .24), saturate(run * k * .75));
        rough = mix(rough, .8, saturate(run * k * .5));
      }
    }
    if (id == 10) {
      // tiles that have let go, more of them where nobody has cared; never in a repeating pattern
      let c = floor(suv * 8.);
      let k = hf(hash1(vec3f(c, 7.)));
      let far = hf(smoothstep(.35, .9, max(length(gx), length(gy)) * 8.));
      let p = .012 + .06 * min(filth, 1.5) * smoothstep(.35, .7, n1.x);
      let q = h2(abs(fract(suv * 8.) - .5) * 2.);
      let rim = smoothstep(.97, .82, max(q.x, q.y));
      let on = select(hf(0.), hf(1.), k < p) * (1. - far);
      alb = mix(alb, h3(.17, .155, .13) * (.55 + .7 * n4.x) * (.45 + .55 * rim), on);
      nt = mix(nt, (h2(n4.x, n4.y) - .5) * .7, on);
      rough = mix(rough, .93, on);
      h = mix(h, .2, on);
      alb *= 1. + (hf(hash1(vec3f(c, 3.))) - .5) * .2 * (1. - far);
    }
    if (id == 10 && ex > .5) {
      // tiles laid in a pattern: 1 checkers, 2 a dark one now and then, 3 small crosses. Gone before it can shimmer
      let c = floor(suv * 8.);
      let k = i32(ex + .5);
      let m4 = c - floor(c / 4.) * 4.;
      let m2 = floor(c / 2.);
      let ch = m2.x + m2.y - floor((m2.x + m2.y) / 2.) * 2.;
      let o = c + vec2f(0., 2.) * step(4., c.x - floor(c.x / 8.) * 8.);
      let m = o - floor(o / 4.) * 4.;
      let on = select(select(select(0., 1., abs(m.x - 1.) + abs(m.y - 1.) < 1.5), select(0., 1., m4.x + m4.y < .5),
        k == 2), ch, k == 1);
      let mean = select(select(.31, .063, k == 2), .5, k == 1);
      alb *= mix(h3(1.), h3(.3, .31, .33), hf(mix(on, mean,
        smoothstep(.35, .9, max(length(gx), length(gy)) * 8.))));
    }
    if (id == 9) {
      // cloth takes stains from the place it lies in, not from its weave
      let sq = n1.x * .3 + n2.y * .5 + n3.x * .2 - .5;
      let k = min(filth, 1.6) * spots;
      /* here a lot, there hardly any: evenly spread they look like a leopard */ alb *=
        mix(h3(1.), h3(.52, .42, .30), smoothstep(-.02, .18, sq + .05 * k - .06) * .7 * min(k, 1.));
      alb *= mix(h3(1.), h3(.6, .52, .42), smoothstep(.022, .0, abs(sq + .05 * k - .05)) * .6 * min(k, 1.));
    }
    if (id == 23) {
      // wallpaper: ground colour and motif, faded, water-stained, and torn where the damp got behind it
      let k = i32(ex + .5) % 4;
      let pl = ex > 7.5;
      if (pl) {
        nt *= .12;
        h = .55 + n4.x * .1;
      }
      let m = select(select(select(0., a.b, k == 2), a.g, k == 1), a.r, k == 0);
      let c2 = select(ch.rgb * 1.75 + .06, ch.rgb * .42, ex > 3.5);
      alb = mix(ch.rgb, c2, m) * .42 * (.86 + .28 * n2.w);
      let sq = n1.x * .5 + n2.z * .5 - .5 + (n3.x - .5) * .12;
      let ri = smoothstep(.05, .012, abs(sq - .075)) * .8 + smoothstep(.07, .12, sq) * .35;
      alb = mix(alb, alb * h3(.62, .47, .30), ri * min(filth, 1.));
      let tq = n2.x * .5 + n3.y * .32 + n4.x * .18 - .72 + filth * .1 - select(hf(0.), hf(.035), pl);
      let to = smoothstep(.0, .008, tq);
      let rim = smoothstep(-.012, .0, tq) * (1. - smoothstep(.012, .022, tq));
      alb = mix(alb, h3(.27, .24, .19) * (.75 + .5 * n4.y), to);
      alb = mix(alb, h3(.42, .39, .32), rim * select(hf(.8), hf(.25), pl));
      h = mix(h, .2, to);
    }
    // Rust and moss each bring a baked surface of their own. Where they meet moss lies on top, so every dot reads only
    // one of the two (od), further down; rust under moss is plain colour
    var ga = hf(-1.);
    var ra = hf(-1.);
    var rm = hf(0.);
    var flat = hf(0.);
    if (bk || white) {
      let low = hf(smoothstep(1.2, 0., fract(ap.y / 4.5) * 4.5) * .22);
      let gr = (grow + max(mh.z - .52, 0.) * 1.5) * mh.z * 2.;
      ga = gr * (.55 + .6 * up + low) + (n2.y - .5) * 1.0 + (n1.w - .5) * .7 - h * .22 - .30 - clean * .5 +
        (n3.z - .5) * .7 + (n4.w - .5) * .35;
      if (id == 6 || id == 7) { ga = -1.; }
    }
    if (id < 5 || id == 10 || id > 21 || white) {
      if (!white) {
        let grime = clamp((n1.y * .5 + n2.z * .3 + n3.w * .2 - .30) * 1.6 + side * (str.x - .52) * 1.7 + (.4 - h) *
          .7, 0., .9) * min(filth, 1.25);
        alb = mix(alb, alb * h3(.23, .19, .14), grime);
        rough = mix(rough, .75, grime * .6);
      }
      if (id < 5 || white) {
        // rust eats in from the low spots of the paint. On the deck it is trodden flat: wide dark stains, starting from
        // the welds between the plates
        let deck = select(0., smoothstep(.7, .95, hf(N0.y)), id > 2);
        let sq = h2(abs(fract(ap.xz * .5 + .5) - .5) * 2.);
        let weld = min(sq.x, sq.y);
        let seam = smoothstep(.34, .0, weld + (n3.y - .5) * .3);
        if (id == 3 && dist < 16.) {
          let lw = max(.007, length(px.xz) + length(py.xz));
          alb *= 1. - .6 * deck * hf(smoothstep(lw * 1.6, lw * .4, f32(weld)) * (.007 / lw) *
            smoothstep(16., 8., dist));
        }
        flat = deck;
        ra = mix(rust * mh.y * 1.7 + (n2.x - .5) * .9 + (n1.x - .5) * .5 + side * (str.y - .5) * .55 - h * .52 -
          .17 - clean * .55 + rag * 1.55 - select(hf(0.), .07 + clean * .45, white), rust * mh.y * .9 +
          (n1.x - .5) * 1.5 + (n2.x - .5) * 1.1 + (n3.x - .5) * .4 + seam * .3 - h * .22 - .36 - clean * .6, deck);
        rm = smoothstep(mix(.08, -.02, deck), mix(.20, .42, deck), ra);
        ${
  bare
    ? ''
    : `
      let bleed = smoothstep(-.42, .10, ra) * (1. - rm) *
        (side * smoothstep(.44, .64, str.x + (n4.x - .5) * .12) * .85 + .22) * (1. - clean * .8);
      alb *= mix(h3(1.), h3(.66, .43, .27), bleed);
      rough = mix(rough, .8, bleed * .5);
    `
}
      }
      ${
  bare
    ? ''
    : `
      if (!white) {
        let film = smoothstep(.45, .8, n1.z + up * .15) * .55 * min(filth, 1.5);
        alb = mix(alb, h3(.12, .105, .085) * (.7 + n2.y * .6), film * up);
        rough = mix(rough, .92, film * up * .8);
      }
    `
}
    }
    if (id == 22) {
      // wood that has stood damp for years: brown to black, split along the grain, grey and furry where it dried again
      let damp = smoothstep(.05, .42, mh.y) * smoothstep(.2, .7, filth);
      let ro = smoothstep(.40, .60, n1.y * .3 + n2.x * .4 + n3.y * .3 + damp * .26 - .10 + (n4.x - .5) * .12) *
        damp;
      alb *= mix(h3(1.), h3(.50, .40, .30), damp);
      if (ro > .01) {
        let gr = h4(textureSampleLevel(N3, Vs, vec3f(suv.x * 2.6, suv.y * .11, .37), 0.));
        let split = smoothstep(.60, .70, gr.y + (ro - .8) * .16);
        let soft = n2.z * .5 + n3.w * .5;
        let old = mix(h3(.060, .036, .020), h3(.135, .098, .066), smoothstep(.35, .65, gr.x * .6 + soft * .4));
        alb = mix(alb, old * (.65 + .7 * h), ro * .88);
        alb = mix(alb, h3(.014, .013, .010), smoothstep(.54, .66, soft + (n4.y - .5) * .2) * ro * .7);
        alb *= 1. - split * ro * .8;
        nt *= 1. + ro * .5;
        rough = mix(rough, .93, ro);
        h -= split * ro * .4;
      }
    }
    ${
  bare
    ? ''
    : `
      if (filth > 1.1 && bk) {
        let gz = smoothstep(.42, .62, n1.x * .6 + n2.y * .5 + side * (str.w - .5) * .8 + (.3 - h) * .3) *
          (filth - 1.1) * 1.3;
        alb = mix(alb, h3(.055, .036, .014) * (.6 + n3.x), min(gz, .85));
        rough = mix(rough, .22, gz * .9);
        metal *= 1. - min(gz, 1.);
      }
    `
}
    // living layer: height-blended moss or wet flesh, following the same field the plants were seeded from
    var gm = hf(0.);
    if (rm > .01 || ga > .02) {
      let mossy = ga > .02;
      let od = select(2, select(6, 7, flesh), mossy);
      let os = select(.8, select(1.6, 1.3, flesh), mossy);
      // one tile of moss, but every patch of ground takes another piece of it, or the clumps line up in rows. The
      // patches have ragged edges, so no seam shows
      let pi = floor((n1.y * .6 + n2.x * .4) * 9. + (n3.x - .5) * 1.6 + (n4.x - .5) * .8);
      let ps = suv * os + select(vec2f(.37), sin(vec2f(3.1, 7.3) * f32(pi)) * 5., mossy);
      let o1 = h4(textureSampleGrad(A, As, ps, od, gx * os, gy * os));
      let o2 = ${bare ? 'h4(.5, .5, .9, 0.)' : 'h4(textureSampleGrad(B, As, ps, od, gx * os, gy * os))'};
      if (rm > .01) {
        let edge = rm * (1. - rm) * 4. * (1. - flat);
        let r1 = select(o1.rgb, h3(.169, .067, .027) * (.6 + .8 * n4.x), mossy);
        let rc = max(r1, h3(.034, .019, .010)) * mix(h3(1.9, 1.5, 1.25), h3(1.45, 1.05, .85),
          smoothstep(.15, .75, ra + (n4.y - .5) * .5));
        alb = mix(alb, mix(rc, rc * h3(.50, .44, .40), flat), rm * (.86 + .14 * h) * (1. - flat * .22)) *
          (1. - edge * .18);
        rough = mix(rough, select(o2.z, hf(.92), mossy), rm);
        metal *= 1. - rm;
        if (!mossy) {
          nt = mix(nt, o2.xy * 2. - 1., rm * (1. - flat * .7));
          h = mix(h, o1.a, rm * (1. - flat));
        }
      }
      if (mossy) {
        // lusher here, drier there
        let tone = select(mix(h3(.66, .78, .76), h3(1.17, 1.1, .95), smoothstep(.3, .7, n2.z * .55 + n1.z * .45)),
          h3(1.), flesh);
        gm = smoothstep(.0, .35, ga * 1.6 + o1.a * .5 - .28);
        alb = mix(alb * (1. - .45 * smoothstep(-.12, .04, ga) * (1. - gm)), o1.rgb * tone, gm);
        nt = mix(nt, o2.xy * 2. - 1., gm);
        rough = mix(rough, o2.z, gm);
        metal *= 1. - gm;
        h = mix(h, o1.a, gm);
        trans = gm * .25;
      }
    }
    if (id == 6 || id == 7) { trans = .3; }
    if (id == 9 && abs(ex - 3.) < .5) {
      trans = .6;
    } // one layer of cloth on a line: light comes through
    // water: pooled on floors, weeping down walls
    var pud = hf(0.);
    let soak = saturate(1. - ch.a * 2.86); // nothing is shaded below .4: what is less stands in water
    if (bk) {
      pud = smoothstep(.50, .60, wet * .5 + n1.x * .55 + (n2.w - .5) * .16 - h * .16 - .04) *
        smoothstep(.9, .99, hf(N0.y)) * (1. - gm * .7);
      pud = max(pud, smoothstep(.18, .42, soak - h * .16 + (n1.x - .5) * .5)); // a puddle of its own (leak.js)
      let weep = wet * side * smoothstep(.45, .62, str.z) * .8;
      let w = max(pud, weep);
      rough = mix(rough, select(hf(.05), hf(.62), id == 24), w);
      alb *= 1. - .5 * max(w, wet * .4) - .22 * soak * pud;
      nt *= 1. - pud * .93;
      metal *= 1. - pud;
    }
    let nl = length(nt);
    if (nl > .95) { nt *= .95 / nl; }
    var N = normalize(T * f32(nt.x) + Bt * f32(nt.y) + N0 * f32(sqrt(max(1. - dot(nt, nt), .05))));
    if (pud > .3) {
      let t = time * .7;
      let w = textureSampleLevel(N3, Vs, vec3f(ap.x * .5, t * .2, ap.z * .5), 0.).xy - .5;
      N = normalize(N + vec3f(w.x, 0., w.y) * .02);
    }
    // ---- special surfaces
    var skinpool = hf(0.);
    if (id == 12) {
      // leaf
      let v = hf(abs(uv.x - .5) * 2.);
      let vein = smoothstep(.12, .0, v) + .5 * hf(smoothstep(.35, .0, abs(fract(uv.y * 7. + f32(v) * 1.6) - .5)));
      alb = ch.rgb * h3(.17, .21, .12) * (.7 + .5 * n2.x + vein * .35);
      alb = mix(alb, h3(.13, .085, .03), smoothstep(.55, 1., mh.y * .8 + n2.y * .5 * v + hf(uv.y) * .2 - .1));
      rough = .42;
      metal = 0.;
      trans = .8;
      N = N0;
      if (dot(N, V) < 0.) { N = -N; }
    }
    ${
  full
    ? `
      else if (id == 13) {
        // CRT
        let hue = floor(ex / 32.);
        let mode = ex - hue * 32.;
        // the last kind has colours of its own, that go by lines
        let bands = .55 + .45 * cos(6.2832 * (floor(uv.y * 11.) * .37 + vec3f(0., .33, .67)));
        let ph = select(select(select(vec3f(.10, 1., .30), vec3f(1., .52, .1), hue > .5), vec3f(.6, .85, 1.),
          hue > 1.5), bands, hue > 2.5);
        if (mode > 15.5) {
          let li = .72 + .28 * sin(uv.y * 520.);
          let ed = 1. - pow(max(abs(uv.x - .5), abs(uv.y - .5)) * 2., 9.);
          emis = h3((ph * crt(mode - 16., uv, time, floor(ap.x * .5) + floor(ap.z * .5) * 7.) * 2.2 * li + ph *
            .03) * max(ed, 0.) * power * (.93 + .07 * sin(time * 53.)));
        } else if (ex > .5) {
          let ex0 = ex;
          let ex = mode;
          let cell = vec2f(ex % 4., floor(ex / 4.));
          let roll = fract(time * .13 + ex * .37);
          let jit = select(0., .012 * sin(time * 40. + uv.y * 30.), hash1(vec3f(floor(time * 7.), ex, 1.)) > .965);
          let su = clamp(vec2f(uv.x + jit, uv.y), vec2f(.005), vec2f(.995));
          let s = textureSampleLevel(atlas, Ats, (cell + su) / vec2f(4., 10.), 0.).r;
          let line = .72 + .28 * sin(uv.y * 520.);
          let e = 1. - pow(max(abs(uv.x - .5), abs(uv.y - .5)) * 2., 9.);
          emis = h3((ph * s * 2.6 * line + ph * .045 * (1. + smoothstep(.1, .0, abs(uv.y - roll)))) * e * power *
            (.93 + .07 * sin(time * 53.)));
        }
        alb = h3(.012, .016, .014) + n2.x * .02;
        rough = .12 + smoothstep(.45, .7, n2.y) * .4;
        metal = 0.;
        N = N0;
      } else if (id == 14) {
        let s = flick(ex, time) * power;
        emis = h3(pow(col.rgb, vec3f(1.4)) * s * 7. * (.6 + .4 * dot(N0, V)));
        alb = ch.rgb * .35 + .04;
        rough = .25;
        metal = 0.;
        N = N0;
      }
    `
    : ''
} ${
  full
    ? `
      else if (id == 15) {
        N = N0;
        if (ex > 6.5) {
          // the inside of a planetarium's dome: smooth plaster, and whatever is thrown on it
          let sm = hf(max(smoothstep(.485, .497, abs(fract(uv.x * 24.) - .5)),
            smoothstep(.49, .4975, abs(fract(uv.y * 6.) - .5))));
          let st = smoothstep(.52, .78, n1.x * .5 + n2.y * .3 + n3.x * .1 + filth * .14);
          let k9 = (1. - .22 * sm) * (1. - .24 * st);
          emis = h3(sky9(N3, Vs, wp)) * k9;
          alb = h3(.30, .29, .27) * k9;
          rough = .7;
        } else if (ex > 5.5) {
          // a mirror, losing its silver from the edges and wherever damp got in
          let old = smoothstep(.56, .74, n1.x * .5 + n2.y * .38 + filth * .14);
          let film = smoothstep(.35, .8, n3.x * .5 + n1.w * .5) * .5;
          emis = h3(mirr(vox, Vs, sh0, sh1, sh2, wp, N0, reflect(-V, N0), ign(frag.xy))) * h3(.74, .80, .77) *
            (1. - old * .85) * (1. - film * .3);
          alb = mix(h3(.006 + film * .02), h3(.055, .045, .03), old);
          rough = .36;
        }
      } else if (id == 16) {
        alb = ch.rgb * .085 * (.35 + 1.1 * n4.x) * (.6 + .8 * hf(smoothstep(-.6, .6, -N0.y)));
        rough = .75;
        trans = .15;
        metal = 0.;
        if (ex > 1.5) {
          // skin stretched over sinew: strands run along the limbs, veins, a damp shine
          let st = h4(textureSampleLevel(N3, Vs, ap * vec3f(3.7, .42, 3.7) + .3, 0.));
          let ve = smoothstep(.045, .0, abs(st.z - .5)) * smoothstep(.4, .6, n3.w);
          alb = ch.rgb * .085 * mix(.35, 1.5, st.x) * (.55 + .9 * n3.y) * (1. - ve * .55);
          alb = mix(alb, alb * h3(1.05, .62, .56), smoothstep(.45, .7, n2.x * .6 + n3.x * .4));
          rough = .4 + .35 * n3.z;
          trans = .05;
          let sn = vec3f(h3(st.x - .5, (n3.y - .5) * .35, st.y - .5) * .95);
          N = normalize(N0 + sn - N0 * dot(sn, N0));
          h = st.x;
        }
      } else if (id == 17) {
        let fr = 1. - max(dot(N0, V), 0.);
        let pulse = .75 + .25 * sin(time * .9 + ap.x * 2. + ap.z * 3.);
        let br = max(col.r, max(col.g, col.b));
        emis = h3(col.rgb * col.rgb * 2.4 * pulse * (1.1 - fr * .8) * (.5 + f32(n2.x)) * smoothstep(.1, .3, br));
        if (ex > 30.) {
          emis = h3(col.rgb * (1.4 + 1.2 * textureSampleLevel(N3, Vs,
            vec3f(ap.x * .1, ap.y * .06 - time * .03, ap.z * .1), 0.).x) * 5. * (.6 + .4 * power));
        }
        alb = ch.rgb * .3 + .015;
        rough = .15;
        metal = 0.;
        N = N0;
      } else if (id == 18) {
        alb = h3(.01);
        rough = .05;
        metal = 0.;
        N = N0;
      } else if (id == 19) {
        let cell = vec2f(ex % 4., floor(ex / 4.) + 4.);
        let own = ex > 39.;
        let k = select(vec2f(.25, .1), vec2f(1.), own);
        let s = h3(textureSampleGrad(atlas, Ats, select((cell + clamp(fract(uv), vec2f(.012), vec2f(.988))) * k,
          uv, own), ux * k, uy * k).rgb);
        alb = s * s * ch.rgb * .75 * mix(1., .35, smoothstep(.45, .75, n2.x));
        rough = .85;
        metal = 0.;
        let mould = saturate(mh.z * 3.2 - .15) * smoothstep(.3, .9, filth);
        if (mould > 0.) {
          alb *= mix(h3(1.), h3(.70, .56, .34), mould * smoothstep(.30, .62, n2.y * .6 + n3.x * .4));
          alb = mix(alb, h3(.045, .05, .025), mould * smoothstep(.60, .74, n3.y * .55 + n4.x * .3 + n2.z * .25));
        }
        /* paper in a damp room: yellow, then speckled */ if (gm > 0.) {
          alb = mix(alb, h3(.05, .07, .02), gm);
        }
      }
    `
    : ''
} ${
  water
    ? `
      if (id == 21) {
        // standing water: black, with a skin of dust, rings under every drip and around your legs
        let n1W = vec4f(n1);
        let n2W = vec4f(n2);
        let n3W = vec4f(n3);
        let n4W = vec4f(n4);
        let filthW = f32(filth);
        let growW = f32(grow);
        var albW = vec3f(0.);
        var roughW = 0.;
        var emisW = vec3f(0.);
        let t = time;
        let w1 = textureSampleLevel(N3, Vs, vec3f(ap.x * .21, t * .035, ap.z * .21), 0.).xy - .5;
        let w2 = textureSampleLevel(N3, Vs, vec3f(ap.z * .8, t * .09, ap.x * .8), 0.).zw - .5;
        var s = w1 * .035 + w2 * .02;
        let me = wp.xz - cam.xz;
        let md = max(length(me), .05);
        let wade = gl(22).w;
        s += me / md * cos(md * 17. - t * 9.) * exp(-md * 1.15) * .22 * (wade + .06);
        for (var k = 0; k < 2; k++) {
          let g2 = ap.xz * .42 + f32(k) * 7.37;
          let ce = floor(g2);
          let ph = t * .33 + hash1(vec3f(ce, 3.));
          let o = vec2f(hash1(vec3f(ce, floor(ph))), hash1(vec3f(ce, floor(ph) + 41.))) * .5 + .25;
          let v = (fract(g2) - o) / .42;
          let r = length(v) + .001;
          let a = fract(ph);
          let b = r - a * 1.1;
          s += v / r * sin(b * 42.) * exp(-b * b * 90.) * .16 * (1. - a) * smoothstep(1.05, .5, r);
        }
        let skin = smoothstep(.5, .85, n1W.x * .6 + n2W.y * .34 + n3W.z * .14) * .6;
        albW = mix(vec3f(.010, .014, .012), mix(vec3f(.075, .066, .045), vec3f(.05, .075, .022), saturate(growW)),
          skin * .55);
        roughW = mix(.045, .2, skin);
        metal = 0.;
        h = 1.;
        trans = 0.;
        N = normalize(vec3f(-s.x * (1. - skin * .6), 1., -s.y * (1. - skin * .6)));
        if (ex > 131.5) {
          let w9 = ${
      full
        ? 'aqua(N3, Vs, ex, uv - 10., fract(ap.y / 4.5) * 4.5 - 1.45, -V, N0, time, saturate(filthW - .55), tank(wp.xz - uv + 10., ap.y, time))'
        : 'vec3f(0.)'
    };
          let ed = smoothstep(.62, .80, n1W.x * .45 + n2W.y * .4 + (abs(fract(ap.y / 4.5) * 4.5 - 1.45) / .85) *
            .34 + filthW * .10 - .10);
          emisW = w9 * power * (1. - ed * .9);
          albW = mix(vec3f(.004), vec3f(.03, .05, .012), ed);
          roughW = .03;
          N = N0;
          skinpool = 1.;
        } else if (ex > 1.5) {
          // a swimming pool: clear. The eye goes on through the surface to the tiles. ex carries its size and whether
          // it is lit; uv is metres from the middle, plus ten
          let k = i32(ex + .5) - 2;
          let hs = vec2f(f32((k / 2) % 8), f32(k / 16)) * .5 + 2.;
          N = normalize(vec3f(-s.x * .7, 1., -s.y * .7));
          let rf = refract(-V, N, .75);
          let q0 = uv - 10.;
          let tx = (sign(rf.x) * hs.x - q0.x) / select(rf.x, 1e-4, abs(rf.x) < 1e-4);
          let tz = (sign(rf.z) * hs.y - q0.y) / select(rf.z, 1e-4, abs(rf.z) < 1e-4);
          let tb = .95 / max(-rf.y, .05);
          let tm = max(min(min(tx, tz), tb), 0.);
          let hp = vec3f(q0.x, 0., q0.y) + rf * tm;
          let fl = tb <= min(tx, tz);
          let g3 = select(select(hp.xy, hp.zy, tx < tz), hp.xz, fl) * 5.;
          let lw = .035 + tm * .012;
          let gl3 = abs(fract(g3) - .5);
          let gr3 = smoothstep(.5 - lw * 1.6, .5 - lw * .5, max(gl3.x, gl3.y));
          let hv = hash1(vec3f(floor(g3), 7.));
          var tc = mix(vec3f(.42, .62, .64), vec3f(.30, .55, .60), hv);
          tc = mix(tc, vec3f(.55, .60, .58), gr3 * .8);
          let ln = select(abs(fract((select(hp.x, hp.z, hs.x > hs.y)) / 1.5 + .5) - .5) * 1.5, 1., !fl);
          tc = mix(tc, vec3f(.04, .10, .20), smoothstep(.13, .11, ln));
          let c1a = textureSampleLevel(N3, Vs, vec3f(hp.x * .42 + t * .02, t * .05, hp.z * .42), 0.).x;
          let c2a = textureSampleLevel(N3, Vs, vec3f(hp.z * .55, t * .06 + .4, hp.x * .55 - t * .02), 0.).y;
          let ca3 = pow(1. - min(abs(c1a - c2a) * 5., 1.), 5.);
          let mu = smoothstep(.25, .8, filthW);
          let at3 = exp(-tm * mix(vec3f(.55, .10, .08), vec3f(3.4, 2.3, 3.1), mu));
          tc = mix(tc * mix(1., .6 + .4 * n1W.x, mu), vec3f(.055, .085, .038), mu * .3) * at3 +
            vec3f(.040, .060, .022) * (1. - at3) * mu * (.7 + .6 * n2W.x);
          if ((k & 1) == 1) {
            emisW = tc * vec3f(.55, 1., 1.) * (.55 + ca3 * 1.5) * power;
            albW = tc * .3;
          } else {
            albW = tc * mix(.42, 1., mu);
          }
          roughW = .03;
          skinpool = 1.;
          let scum = smoothstep(.55, .66, n1W.x * .45 + n2W.y * .35 + n3W.z * .2 + (n4W.x - .5) * .1 +
            saturate(growW) * .05) * mu;
          albW = mix(albW, vec3f(.075, .105, .030) * (.5 + n4W.y), scum * .9);
          emisW *= 1. - scum * .85;
          roughW = mix(roughW, .7, scum);
          N = normalize(mix(N, N0, scum));
        }
        alb = h3(albW);
        rough = hf(roughW);
        emis = h3(emisW);
      }
    `
    : ''
}
    ${
  full
    ? `
      if (id == 20) {
        // signs: enamel, printed letters, some lit from inside
        let ink = hf(textureSampleGrad(atlas, Ats, uv, ux${bare ? ' * .5' : ''}, uy${bare ? ' * .5' : ''}).r);
        let dark = ex > .5 && ex < 1.5;
        let wear = smoothstep(.4, .86, n2.x * .7 + n3.y * .4) * min(filth, 1.2) * (.3 + .7 * spots);
        let c = select(h3(.62, .6, .52), h3(.02), dark);
        alb = mix(ch.rgb, c, ink * (1. - wear * .5)) * (1. - wear * .6);
        rough = .5;
        metal = 0.;
        N = N0;
        emis = select(h3(.5, .5, .4) * .022, h3(1., .93, .75) * .55 * hf(power), ex > 1.5) * ink * (1. - wear * .5);
        if (ex > 1.5) { emis += ch.rgb * .12 * hf(power); }
        if (dark) { emis = h3(0.); }
      }
    `
    : ''
}
    alb = min(alb, h3(.62)); // nothing on board is whiter than old paint
    // ---- lighting
    let nv = max(dot(N, V), .02);
    let ro = f32(rough);
    let al = max(ro * ro, .006);
    let F0 = l3(mix(h3(hf(select(.04, select(.17, .03, skinpool > .5), id == 21))), alb, metal));
    let dif = l3(alb * (1. - metal));
    let tra = lf(trans);
    // nothing here may go over 65000, or it turns into a white or black dot: every light is held under 4000
    var Lo = l3(0.);
    let inW = gl(5).xyz;
    let we = smoothstep(vec3f(0.), vec3f(1.5), wp - inW) * smoothstep(vec3f(0.), vec3f(1.5), inW + WIN - wp);
    let win = we.x * we.y * we.z;
    let shut = textureSampleLevel(vox, Vs, (wp + N0 * .42) / WIN, 0.).a;
    let occ = lf(select(col.a, 1., col.a < .35) * mix(.45, 1., smoothstep(0., .5, f32(h))) *
      (1. - .55 * win * shut));
    var sp = (wp + N0 * .34) / WIN;
    var c0 = textureSampleLevel(sh0, Vs, sp, 0.);
    var c1 = textureSampleLevel(sh1, Vs, sp, 0.);
    var c2 = textureSampleLevel(sh2, Vs, sp, 0.);
    // The back of a thing by a wall would look for its light inside the next room: there it takes what is on his side.
    // Asked a second time, and only there: with one lookup whose place depends on shut, every dot had to wait for that
    // first (4 ms of 28 on the old tablet). Even the second one costs that chip 3 ms. So for old devices (bare) it is
    // simply dark in there
    ${
  bare
    ? 'let dim = 1. - win * smoothstep(.5, .95, shut); c0 *= dim; c1 *= dim; c2 *= dim;'
    : 'if (shut > .2) { sp = (wp + mix(N0 * .34, N0 * .05 + V * .4, smoothstep(.2, .55, shut))) / WIN; c0 = textureSampleLevel(sh0, Vs, sp, 0.); c1 = textureSampleLevel(sh1, Vs, sp, 0.); c2 = textureSampleLevel(sh2, Vs, sp, 0.); }'
}
    var sky = gl(22).rgb;
    if (win < 1.) ${BEYOND('wp')} let irr = mix(sky * (.6 + .4 * N.y), shEval(c0, c1, c2, N, 2.), win) + g6.y *
      (.55 + .45 * N.y + .25 * N.x) * vec3f(.72, .95, 1.1);
    Lo += dif * l3(irr) * occ;
    if (tra > 0.) { Lo += dif * tra * .7 * l3(mix(sky, shEval(c0, c1, c2, -N, 2.), win)); }
    // ambient specular; smooth surfaces trace the voxel field for a real reflection
    let R = reflect(-V, N);
    var spec = mix(sky, shSpec(c0, c1, c2, R, mix(2.6, 1., ro)), win);
    if (ro < .35 && (q > .5 || id == 21) && dist < 14. && win > .5) {
      var t = .3;
      let j = ign(frag.xy);
      t += j * .15;
      for (var i = 0; i < 16; i++) {
        let p = wp + N0 * .12 + R * t;
        let v = textureSampleLevel(vox, Vs, p / WIN, 0.);
        if (v.a > .5) {
          let r3 = (p - R * .3) / WIN;
          let s = v.rgb / v.a * shSpec(textureSampleLevel(sh0, Vs, r3, 0.), textureSampleLevel(sh1, Vs, r3, 0.),
            textureSampleLevel(sh2, Vs, r3, 0.), R, 1.5);
          spec = mix(s, spec, smoothstep(.1, .35, ro));
          break;
        }
        t += .16 + t * .16;
      }
    }
    let ab = vec4f(-1., -.0275, -.572, .022) * ro + vec4f(1., .0425, 1.04, -.04);
    let a4 = min(ab.x * ab.x, exp2(-9.28 * nv)) * ab.x + ab.y;
    let env = F0 * lf(-1.04 * a4 + ab.z) + lf(1.04 * a4 + ab.w);
    Lo += l3(min(spec, vec3f(4000.))) * env * occ;
    // lamps
    let nd = i32(gl(20).y);
    let jit = ign(frag.xy + 5.588238 * g7.z);
    for (var i = 0; i < nd; i++) {
      let k = ${LAMP0} + i * 4;
      let lo4 = gl(k + 2);
      let lo = lo4.xyz;
      let hi4 = gl(k + 3);
      let hi = hi4.xyz;
      if (hi4.w <= 0. || any(wp < lo) || any(wp > hi)) { continue; }
      let l0 = gl(k);
      let l1 = gl(k + 1);
      let d = l0.xyz - wp;
      let d2 = dot(d, d);
      let r = l1.w;
      if (d2 > r * r || (id == 13 && ex > .5 && d2 < .5)) {
        continue;
      } // a lit screen does not mirror its own light
      let L = d * inverseSqrt(d2);
      let nl = dot(N, L);
      let tr = f32(tra) * max(-nl, 0.) * .6;
      if (nl <= 0. && tr <= 0.) { continue; }
      let w = 1. - d2 * d2 / (r * r * r * r);
      var E = l1.rgb * l0.w * hi4.w * w * w / (d2 + .12);
      let sn = vec3f(textureDimensions(shade)) / vec3f(1., 1., ${SLOTS}.);
      let sq = clamp((wp + N0 * .3 - lo) / (hi - lo) * sn, vec3f(.5), sn - .5);
      let sv = textureSampleLevel(shade, Vs, (sq + vec3f(0., 0., lo4.w * sn.z)) / vec3f(textureDimensions(shade)),
        0.);
      let e2 = min(wp.xz - lo.xz, hi.xz - wp.xz);
      E *= mix(1., sv.r, win) * select(sv.g, 1., min(e2.x, e2.y) > .5);
      // its shadow, remembered (shade.js). Outside the window the voxels repeat
      /* past its own walls it shines only through openings */ Lo +=
        l3(min(E * (vec3f(dif) * (max(nl, 0.) + tr)${
  bare ? '' : ' + max(nl, 0.) * ggx(N, V, L, al, vec3f(F0), nv)'
}), vec3f(4000.)));
    }
    // flashlight: cookie, shadow map, retro-reflective eyes
    let fp = gl(1);
    if (fp.w > 0.) {
      let fd = gl(2);
      let d = fp.xyz - wp;
      let d2 = dot(d, d);
      let L = d / sqrt(d2);
      let ca = dot(-L, fd.xyz);
      if (ca > fd.w) {
        let m = mat4x4f(gl(8), gl(9), gl(10), gl(11));
        let c = m * vec4f(wp + N0 * .012, 1.);
        let su = vec2f(c.x, -c.y) / c.w * .5 + .5;
        let dim = vec2f(textureDimensions(shad));
        var s = 0.;
        let ang = jit * 6.283;
        if (g7.w > 0.) {
          for (var i = 0; i < 4; i++) {
            let an = ang + f32(i) * 1.571;
            let o = vec2f(cos(an), sin(an)) * (.6 + f32(i) * .5);
            s += step(length(d) - .02 - .004 * sqrt(d2),
              textureLoad(shad, clamp(vec2i(su * dim + o), vec2i(0), vec2i(dim) - 1), 0).r);
          }
          s *= .25;
        } else {
          s = 1.;
        }
        let x = (1. - ca) / (1. - fd.w);
        let ring = .85 + .15 * cos(sqrt(x) * 17.)${bare ? '' : ' + .1 * (hash2(floor(su * 9.)) - .5)'};
        let cookie = (exp(-x * 4.5) * .95 + .45 * smoothstep(1., .72, x)) * ring;
        let E = vec3f(1., .93, .8) * fp.w * cookie * s / (d2 + 2.6);
        let nl = dot(N, L);
        Lo += l3(min(E * (vec3f(dif) * (max(nl, 0.) + f32(tra) * max(-nl, 0.) * .5) + max(nl, 0.) *
          min(ggx(N, V, L, max(al, .05), vec3f(F0), nv), vec3f(1.6))), vec3f(4000.)));
        if (id == 18) {
          Lo += l3(min(E * vec3f(.5, .9, .35) * 12. * pow(max(dot(N0, V), 0.), 3.), vec3f(4000.)));
        }
      }
      let bp = gl(3);
      let bn = gl(4);
      let bd = bp.xyz - wp;
      let b2 = dot(bd, bd);
      let bl = bd / sqrt(b2);
      Lo += dif * l3(bp.w * vec3f(1., .9, .75) * max(dot(bn.xyz, -bl), 0.) * (max(dot(N, bl), 0.) + .15) /
        (b2 + 1.2)) * occ;
    }
    Lo += l3(emis);
    ${HAZE}
  }
`

// The small numbers of the surface shader. halves: colours, patterns, dirt; lights: what lasts through the lighting. 16
// bits each where the chip can (a phone saves a third of its time), 32 where it cannot or `half` is off
export const SMALL = (halves, lights) =>
  [['h', halves], ['l', lights]].map(([key, on]) => {
    const file = on ? 'f16' : 'f32'
    return `alias ${key}f = ${file}; alias ${key}2 = vec2<${file}>; alias ${key}3 = vec3<${file}>; alias ${key}4 = vec4<${file}>;`
  }).join('\n')

export const PLAIN = uber(false)
export const FULL = uber(true)
export const BARE = [uber(false, false, true), uber(true, true, true)]
// For see-through things with a lamp loop of their own (m: where the lamp's numbers begin, lo, hi: its box). The box
// reaches half a metre past the walls of the lamp's room, for the doorways: there it shines only in front of an opening
export const OPENING = `
  var open = 1.;
  {
    let e2 = min(wp.xz - lo.xz, hi.xz - wp.xz);
    if (min(e2.x, e2.y) < .5) {
      let sn = vec3f(textureDimensions(shade)) / vec3f(1., 1., ${SLOTS}.);
      let sq = clamp((wp - lo) / (hi.xyz - lo) * sn, vec3f(.5), sn - .5);
      open = textureSampleLevel(shade, Vs, (sq + vec3f(0., 0., gl(m + 2).w * sn.z)) /
        vec3f(textureDimensions(shade)), 0.).g;
    }
  }
  if (open < .01) { continue; }
`

export const BRDF = /* wgsl */ `
  fn ggx(N: vec3f, V: vec3f, L: vec3f, a: f32, F0: vec3f, nv: f32) -> vec3f {
    let H = normalize(V + L);
    let nh = max(dot(N, H), 0.);
    let nl = max(dot(N, L), .001);
    let a2 = a * a;
    let d = nh * nh * (a2 - 1.) + 1.;
    let D = a2 / (3.14159 * d * d + 1e-6);
    let v = .5 / mix(2. * nl * nv, nl + nv, a);
    let F = F0 + (1. - F0) * pow(1. - max(dot(V, H), 0.), 5.);
    // only water glints that hard: glazed and painted things seen edge on burnt out
    return min(D * v * F, vec3f(mix(40., 4., smoothstep(.01, .06, a))));
  }
`
