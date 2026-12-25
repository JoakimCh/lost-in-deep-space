// WGSL shared by the material shader and the compute passes. All per-frame state lives in one tiny float texture `G`.
export const G_SIZE = 128, LAMP0 = 24, MAX_LAMPS = 24
export const LIB = /* wgsl */`
const WIN = vec3f(48.0, 12.0, 48.0);
fn gl(G: texture_2d<f32>, i: i32) -> vec4f { return textureLoad(G, vec2i(i, 0), 0); }
fn hash1(p: vec3f) -> f32 { var q = fract(p * vec3f(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.x + q.y) * q.z); }
fn hash2(p: vec2f) -> f32 { var q = fract(vec3f(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
fn ign(p: vec2f) -> f32 { return fract(52.9829189 * fract(dot(p, vec2f(.06711056, .00583715)))); }
fn flick(s: f32, t: f32) -> f32 {
  if (s < .5) { return 0.; } if (s < 1.5) { return 1.; }
  return .06 + .94 * smoothstep(-.2, .1, sin(t * 7.3 + s) * sin(t * 3.1 + s * 1.7) + .55 * sin(t * .47 + s * 2.3) + .3);
}
fn octE(d: vec3f, hemi: f32) -> vec2f {
  if (hemi != 0.) { let z = max(d.z * hemi, 0.); let p = d.xy / (abs(d.x) + abs(d.y) + z + 1e-5); return vec2f(p.x + p.y, p.x - p.y) * .5 + .5; }
  var p = d.xz / (abs(d.x) + abs(d.y) + abs(d.z)); if (d.y < 0.) { p = (1. - abs(p.yx)) * select(vec2f(-1.), vec2f(1.), p >= vec2f(0.)); } return p * .5 + .5;
}
fn octD(uv: vec2f, hemi: f32) -> vec3f {
  let e = uv * 2. - 1.;
  if (hemi != 0.) { let p = vec2f(e.x + e.y, e.x - e.y) * .5; return normalize(vec3f(p, (1. - abs(p.x) - abs(p.y)) * hemi)); }
  var v = vec3f(e.x, 1. - abs(e.x) - abs(e.y), e.y); if (v.y < 0.) { let q = (1. - abs(v.zx)) * select(vec2f(-1.), vec2f(1.), v.xz >= vec2f(0.)); v.x = q.x; v.z = q.y; } return normalize(v);
}
fn shEval(s0: vec4f, s1: vec4f, s2: vec4f, d: vec3f, k: f32) -> vec3f { let v = vec4f(1., d * k); return max(vec3f(dot(s0, v), dot(s1, v), dot(s2, v)), vec3f(0.)); }
fn shSpec(s0: vec4f, s1: vec4f, s2: vec4f, d: vec3f, k: f32) -> vec3f { let W = vec3f(.3, .59, .11); let c = max(vec3f(s0.x, s1.x, s2.x), vec3f(0.)); let v = s0.yzw * W.x + s1.yzw * W.y + s2.yzw * W.z; return c * max(1. + k * dot(v, d) / max(dot(c, W), 1e-5), 0.); }
fn voxI(p: vec3f) -> vec3i { let n = vec3i(192, 48, 192); let i = vec3i(floor(p * 4.)); return ((i % n) + n) % n; }
// Fuzzy occlusion through the voxel field: soft contact shadows for any light, no shadow maps.
fn voxShadow(vox: texture_3d<f32>, S: sampler, a: vec3f, b: vec3f, steps: f32, j: f32) -> f32 {
  let d = b - a; let L = length(d); let e = min(.4 / L, .3); var o = 0.;
  for (var i = 0.; i < steps; i += 1.) { let t = mix(e, 1. - e, (i + j) / steps); o += smoothstep(.35, 1., textureSampleLevel(vox, S, (a + d * t) / WIN, 0.).a) * max(L / steps, .5); }
  return exp(-o * 2.2);
}
struct Field { growth: f32, rust: f32, wet: f32, flesh: f32 };
fn field(N: texture_3d<f32>, S: sampler, p: vec3f) -> Field { // mirrors core.js field()
  let a = textureSampleLevel(N, S, p / vec3f(22., 9., 22.) / 32., 0.) * .62 + textureSampleLevel(N, S, p / vec3f(6., 5., 6.) / 32., 0.) * .38;
  let f = textureSampleLevel(N, S, p / vec3f(55., 14., 55.) / 32., 0.).w;
  return Field(smoothstep(.40, .68, a.x), smoothstep(.25, .75, a.y), smoothstep(.42, .66, a.z), smoothstep(.47, .60, f));
}
`
export const UBER = /* wgsl */`
fn uber(G: texture_2d<f32>, A: texture_2d_array<f32>, As: sampler, B: texture_2d_array<f32>, N3: texture_3d<f32>, Vs: sampler, vox: texture_3d<f32>,
  sh0: texture_3d<f32>, sh1: texture_3d<f32>, sh2: texture_3d<f32>, fog: texture_3d<f32>, Fs: sampler, shad: texture_2d<f32>, atlas: texture_2d<f32>, Ats: sampler,
  wp: vec3f, nrm: vec3f, uv: vec2f, col0: vec4f, mat: vec4f, frag: vec4f, dirt: f32) -> vec4f {
  let col = vec4f(col0.rgb * 4., col0.a); let g0 = gl(G, 0); let cam = g0.xyz; let time = g0.w; let g6 = gl(G, 6); let q = g6.w; let g7 = gl(G, 7); let O = gl(G, 19).xyz; let power = gl(G, 20).z;
  let id = i32(mat.x * 255. + .5); let ex = mat.w * 255.; let V0 = cam - wp; let dist = length(V0); let V = V0 / dist; var N0 = normalize(nrm);
  let px = dpdx(wp); let py = dpdy(wp); let ux = dpdx(uv); let uy = dpdy(uv); let ap = wp + O;
  // cotangent frame, no stored tangents
  let pyn = cross(py, N0); let pxn = cross(N0, px); var T = pyn * ux.x + pxn * uy.x; var Bt = pyn * ux.y + pxn * uy.y; let im = inverseSqrt(max(max(dot(T, T), dot(Bt, Bt)), 1e-20)); T *= im; Bt *= im;
  var LMAP = array<i32, 25>(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 6, 5, 5, 10, 9, 7, 5, 9, 0, 5, 12, 13, 14); let bk = id < 12 || id > 21; // bk: a baked surface that dirt, moss and water take hold of
  var USC = array<f32, 15>(.55, .7, .6, 1., 1., 1.4, 1.1, .9, 1.3, 1.6, .8, .6, .9, .8, 1.1);
  let layer = LMAP[clamp(id, 0, 24)]; let us = USC[layer]; var suv = uv * us; let gx = ux * us; let gy = uy * us;
  let near = dist < 4. && q > 1.5 && bk;
  if (near) { // parallax: walk the baked height field a few steps
    let vt = vec3f(dot(V, T), dot(V, Bt), max(dot(V, N0), .25)); let scale = select(.006, .02, id == 4) * us * (1. - dist / 4.);
    let d = vt.xy / vt.z * scale; var h = 1.; var last = 1.; var duv = vec2f(0.);
    for (var i = 0; i < 7; i++) { let s = textureSampleGrad(A, As, suv - duv, layer, gx, gy).a; if (s >= h) { break; } last = h; h -= 1. / 7.; duv += d / 7.; }
    suv -= duv;
  }
  var a = textureSampleGrad(A, As, suv, layer, gx, gy); var b = textureSampleGrad(B, As, suv, layer, gx, gy);
  var alb = a.rgb * col.rgb * 1.0; var nt = b.xy * 2. - 1.; var rough = b.z; var metal = b.w; var h = a.a; var emis = vec3f(0.); var trans = 0.;
  let filth = abs(dirt) * 1.984; let clean = saturate(1. - filth * 1.6); // condition of this place: 0 spotless, 1 neglected, 1.7 foul
  if (id == 0) { let bare = smoothstep(.75, .64, h) * smoothstep(filth - .09, filth + .09, textureSampleLevel(N3, Vs, ap * .13, 0.).z); h = mix(h, .8, bare); nt *= 1. - bare * .75; alb = mix(alb, vec3f(.40, .41, .38) * col.rgb, bare); metal *= 1. - bare; rough = mix(rough, .42, bare); } // where someone still paints over the chips
  if (q > .5 && dist < 5. && bk) { // micro detail so nothing turns to mush at arm's length
    let m = textureSampleGrad(B, As, suv * 5.3, layer, gx * 5.3, gy * 5.3); nt += (m.xy * 2. - 1.) * .45 * (1. - dist / 5.); rough = clamp(rough + (m.z - .5) * .15, .03, 1.);
  }
  var f = field(N3, Vs, ap); f.flesh = select(0., 1., dirt < -.02); f.wet = f.wet * min(filth * 1.1, 1.25);
  let n1 = textureSampleLevel(N3, Vs, ap * .055, 0.); let n2 = textureSampleLevel(N3, Vs, ap * .27, 0.); let n3 = textureSampleLevel(N3, Vs, ap * 1.37, 0.); let n4 = textureSampleLevel(N3, Vs, ap * 5.1, 0.); let rag = (n3.x - .5) * .55 + (n4.y - .5) * .35; let up = max(N0.y, 0.); let side = 1. - abs(N0.y);
  let str = textureSampleLevel(N3, Vs, vec3f(ap.x * .32, ap.y * .012, ap.z * .32), 0.); // vertical run-off streaks
  if (id == 10) { // tiles that have let go, more of them where nobody has cared; never in a repeating pattern
    let c = floor(suv * 8.); let k = hash1(vec3f(c, 7.)); let far = smoothstep(.35, .9, max(length(gx), length(gy)) * 8.); let p = .012 + .06 * min(filth, 1.5) * smoothstep(.35, .7, n1.x); let q = abs(fract(suv * 8.) - .5) * 2.; let rim = smoothstep(.97, .82, max(q.x, q.y)); let on = select(0., 1., k < p) * (1. - far);
    alb = mix(alb, vec3f(.17, .155, .13) * (.55 + .7 * n4.x) * (.45 + .55 * rim), on); nt = mix(nt, (vec2f(n4.x, n4.y) - .5) * .7, on); rough = mix(rough, .93, on); h = mix(h, .2, on); alb *= 1. + (hash1(vec3f(c, 3.)) - .5) * .2 * (1. - far);
  }
  if (id == 10 && ex > .5) { // tiles laid in a pattern: 1 checkers, 2 a dark one now and then, 3 small crosses. Gone before it can shimmer
    let c = floor(suv * 8.); let k = i32(ex + .5); let m4 = c - floor(c / 4.) * 4.; let m2 = floor(c / 2.); let ch = m2.x + m2.y - floor((m2.x + m2.y) / 2.) * 2.; let o = c + vec2f(0., 2.) * step(4., c.x - floor(c.x / 8.) * 8.); let m = o - floor(o / 4.) * 4.;
    let on = select(select(select(0., 1., abs(m.x - 1.) + abs(m.y - 1.) < 1.5), select(0., 1., m4.x + m4.y < .5), k == 2), ch, k == 1); let mean = select(select(.31, .063, k == 2), .5, k == 1);
    alb *= mix(vec3f(1.), vec3f(.3, .31, .33), mix(on, mean, smoothstep(.35, .9, max(length(gx), length(gy)) * 8.)));
  }
  if (id == 9) { // cloth takes stains from the place it lies in, not from its weave
    let sq = n1.x * .3 + n2.y * .5 + n3.x * .2 - .5; let k = min(filth, 1.6); alb *= mix(vec3f(1.), vec3f(.52, .42, .30), smoothstep(.0, .10, sq + .05 * k - .06) * .75 * min(k, 1.)); alb *= mix(vec3f(1.), vec3f(.6, .52, .42), smoothstep(.022, .0, abs(sq + .05 * k - .05)) * .6 * min(k, 1.));
  }
  if (id == 23) { // wallpaper: ground colour and motif, faded, water-stained, and torn where the damp got behind it
    let k = i32(ex + .5) % 4; let pl = ex > 7.5; if (pl) { nt *= .12; h = .55 + n4.x * .1; } let m = select(select(select(0., a.b, k == 2), a.g, k == 1), a.r, k == 0); let c2 = select(col.rgb * 1.75 + .06, col.rgb * .42, ex > 3.5); alb = mix(col.rgb, c2, m) * .42 * (.86 + .28 * n2.w);
    let sq = n1.x * .5 + n2.z * .5 - .5 + (n3.x - .5) * .12; let ri = smoothstep(.05, .012, abs(sq - .075)) * .8 + smoothstep(.07, .12, sq) * .35; alb = mix(alb, alb * vec3f(.62, .47, .30), ri * min(filth, 1.));
    let tq = n2.x * .5 + n3.y * .32 + n4.x * .18 - .72 + filth * .1 - select(0., .035, pl); let to = smoothstep(.0, .008, tq); let rim = smoothstep(-.012, .0, tq) * (1. - smoothstep(.012, .022, tq)); alb = mix(alb, vec3f(.27, .24, .19) * (.75 + .5 * n4.y), to); alb = mix(alb, vec3f(.42, .39, .32), rim * select(.8, .25, pl)); h = mix(h, .2, to); 
  }
  if (id < 5 || id == 10 || id > 21) {
    let grime = clamp((n1.y * .5 + n2.z * .3 + n3.w * .2 - .30) * 1.6 + side * (str.x - .52) * 1.7 + (.4 - h) * .7, 0., .9) * min(filth, 1.25);
    alb = mix(alb, alb * vec3f(.23, .19, .14), grime); rough = mix(rough, .75, grime * .6);
    if (id < 5) { // rust eats in from the low spots of the paint
      let ra = f.rust * mat.y * 1.7 + (n2.x - .5) * .9 + (n1.x - .5) * .5 + side * (str.y - .5) * .55 - h * .52 - .17 - clean * .55 + rag * 1.55; let rm = smoothstep(.08, .20, ra); let bleed = smoothstep(-.42, .10, ra) * (1. - rm) * (side * smoothstep(.44, .64, str.x + (n4.x - .5) * .12) * .85 + .22) * (1. - clean * .8); alb *= mix(vec3f(1.), vec3f(.66, .43, .27), bleed); rough = mix(rough, .8, bleed * .5);
      if (rm > .01) {
        let r1 = textureSampleGrad(A, As, suv * .8 + .37, 2, gx * .8, gy * .8); let r2 = textureSampleGrad(B, As, suv * .8 + .37, 2, gx * .8, gy * .8); let edge = rm * (1. - rm) * 4.;
        let rc = max(r1.rgb, vec3f(.034, .019, .010)) * mix(vec3f(1.9, 1.5, 1.25), vec3f(1.45, 1.05, .85), smoothstep(.15, .75, ra + (n4.y - .5) * .5)); alb = mix(alb, rc, rm * (.86 + .14 * h)); nt = mix(nt, r2.xy * 2. - 1., rm); rough = mix(rough, r2.z, rm); metal *= 1. - rm; h = mix(h, r1.a, rm); alb *= 1. - edge * .18;
      }
    }
    let film = smoothstep(.45, .8, n1.z + up * .15) * .55 * min(filth, 1.5); alb = mix(alb, vec3f(.12, .105, .085) * (.7 + n2.y * .6), film * up); rough = mix(rough, .92, film * up * .8);
  }
  if (filth > 1.1 && bk) { let gz = smoothstep(.42, .62, n1.x * .6 + n2.y * .5 + side * (str.w - .5) * .8 + (.3 - h) * .3) * (filth - 1.1) * 1.3; alb = mix(alb, vec3f(.055, .036, .014) * (.6 + n3.x), min(gz, .85)); rough = mix(rough, .22, gz * .9); metal *= 1. - min(gz, 1.); }
  // living layer: height-blended moss or wet flesh, following the same field the plants were seeded from
  var gm = 0.;
  if (bk) {
    let low = smoothstep(1.2, 0., fract(ap.y / 4.5) * 4.5) * .22; let gr = (f.growth + max(mat.z - .52, 0.) * 1.5) * mat.z * 2.;
    let ga = gr * (.55 + .6 * up + low) + (n2.y - .5) * 1.0 + (n1.w - .5) * .7 - h * .22 - .30 - clean * .5 + (n3.z - .5) * .7 + (n4.w - .5) * .35; gm = smoothstep(.02, .14, ga);
    if (gm > .01 && id != 6 && id != 7) {
      let gl2 = select(6, 7, f.flesh > .5); let gs = select(1.6, 1.3, f.flesh > .5); let m1 = textureSampleGrad(A, As, suv * gs + .13, gl2, gx * gs, gy * gs); let m2 = textureSampleGrad(B, As, suv * gs + .13, gl2, gx * gs, gy * gs);
      gm = smoothstep(.0, .35, ga * 1.6 + m1.a * .5 - .28); alb = mix(alb, m1.rgb, gm); nt = mix(nt, m2.xy * 2. - 1., gm); rough = mix(rough, m2.z, gm); metal *= 1. - gm; h = mix(h, m1.a, gm); trans = gm * .25;
      alb *= 1. - .45 * smoothstep(-.12, .04, ga) * (1. - gm);
    }
  }
  if (id == 6 || id == 7) { trans = .3; }
  // water: pooled on floors, weeping down walls
  let wet = f.wet; var pud = 0.;
  if (bk) {
    pud = smoothstep(.50, .60, wet * .5 + n1.x * .55 + (n2.w - .5) * .16 - h * .16 - .04) * smoothstep(.9, .99, N0.y) * (1. - gm * .7);
    let weep = wet * side * smoothstep(.45, .62, str.z) * .8; let w = max(pud, weep);
    rough = mix(rough, .05, w); alb *= 1. - .5 * max(w, wet * .4); nt *= 1. - pud * .93; metal *= 1. - pud;
  }
  let nl = length(nt); if (nl > .95) { nt *= .95 / nl; }
  var N = normalize(T * nt.x + Bt * nt.y + N0 * sqrt(max(1. - dot(nt, nt), .05)));
  if (pud > .3) { let t = time * .7; let w = textureSampleLevel(N3, Vs, vec3f(ap.x * .5, t * .2, ap.z * .5), 0.).xy - .5; N = normalize(N + vec3f(w.x, 0., w.y) * .02); }
  // ---- special surfaces
  if (id == 12) { // leaf
    let v = abs(uv.x - .5) * 2.; let vein = smoothstep(.12, .0, v) + .5 * smoothstep(.35, .0, abs(fract(uv.y * 7. + v * 1.6) - .5)); alb = col.rgb * vec3f(.17, .21, .12) * (.7 + .5 * n2.x + vein * .35); alb = mix(alb, vec3f(.13, .085, .03), smoothstep(.55, 1., mat.y * .8 + n2.y * .5 * v + uv.y * .2 - .1)); rough = .42; metal = 0.; trans = .8; N = N0; if (dot(N, V) < 0.) { N = -N; }
  } else if (id == 13) { // CRT
    var c = vec2f(0.); if (ex > .5) { let cell = vec2f(ex % 4., floor(ex / 4.)); let roll = fract(time * .13 + ex * .37); let jit = select(0., .012 * sin(time * 40. + uv.y * 30.), hash1(vec3f(floor(time * 7.), ex, 1.)) > .965);
      let su = clamp(vec2f(uv.x + jit, uv.y), vec2f(.005), vec2f(.995)); let s = textureSampleLevel(atlas, Ats, (cell + su) / vec2f(4., 10.), 0.).r; let line = .72 + .28 * sin(uv.y * 520.); let e = 1. - pow(max(abs(uv.x - .5), abs(uv.y - .5)) * 2., 9.);
      emis = (vec3f(.10, 1., .30) * s * 2.6 * line + vec3f(.004, .05, .016) * (1. + smoothstep(.1, .0, abs(uv.y - roll)))) * e * power * (.93 + .07 * sin(time * 53.)); }
    alb = vec3f(.012, .016, .014) + n2.x * .02; rough = .12 + smoothstep(.45, .7, n2.y) * .4; metal = 0.; N = N0; 
  } else if (id == 14) { let s = flick(ex, time) * power; emis = pow(col.rgb, vec3f(1.4)) * s * 7. * (.6 + .4 * dot(N0, V)); alb = col.rgb * .35 + .04; rough = .25; metal = 0.; N = N0; }
  else if (id == 15) { let fi = filth * select(1., .4, ex > 1.5); alb = min(col.rgb * .46, vec3f(.5)) * mix(1., .32, smoothstep(.4, .75, n2.x * .8 + n3.y * .25) * min(fi, 1.2)); alb = mix(alb, alb * vec3f(.6, .5, .3), min(fi, 1.) * .6 * smoothstep(.35, .65, n1.y)); rough = .3 + n2.y * .3; metal = 0.; N = N0; }
  else if (id == 16) { alb = col.rgb * .085 * (.35 + 1.1 * n4.x) * (.6 + .8 * smoothstep(-.6, .6, -N0.y)); rough = .75; trans = .15; metal = 0.; }
  else if (id == 17) { let fr = 1. - max(dot(N0, V), 0.); let pulse = .75 + .25 * sin(time * .9 + ap.x * 2. + ap.z * 3.); let br = max(col.r, max(col.g, col.b)); emis = col.rgb * col.rgb * 2.4 * pulse * (1.1 - fr * .8) * (.5 + n2.x) * smoothstep(.1, .3, br); if (ex > 30.) { emis = col.rgb * (1.4 + 1.2 * textureSampleLevel(N3, Vs, vec3f(ap.x * .1, ap.y * .06 - time * .03, ap.z * .1), 0.).x) * 5. * (.6 + .4 * power); } alb = col.rgb * .3 + .015; rough = .15; metal = 0.; N = N0; }
  else if (id == 18) { alb = vec3f(.01); rough = .05; metal = 0.; N = N0; }
  else if (id == 19) { let cell = vec2f(ex % 4., floor(ex / 4.) + 4.); let s = textureSampleGrad(atlas, Ats, (cell + clamp(fract(uv), vec2f(.012), vec2f(.988))) / vec2f(4., 10.), ux * vec2f(.25, .1), uy * vec2f(.25, .1)).rgb; alb = s * s * col.rgb * .75 * mix(1., .35, smoothstep(.45, .75, n2.x)); rough = .85; metal = 0.; if (gm > 0.) { alb = mix(alb, vec3f(.05, .07, .02), gm); } }

  if (id == 21) { // standing water: black, with a skin of dust, rings under every drip and around your legs
    let t = time; let w1 = textureSampleLevel(N3, Vs, vec3f(ap.x * .21, t * .035, ap.z * .21), 0.).xy - .5; let w2 = textureSampleLevel(N3, Vs, vec3f(ap.z * .8, t * .09, ap.x * .8), 0.).zw - .5; var s = w1 * .035 + w2 * .02;
    let me = wp.xz - cam.xz; let md = max(length(me), .05); let wade = gl(G, 22).w; s += me / md * cos(md * 17. - t * 9.) * exp(-md * 1.15) * .22 * (wade + .06);
    for (var k = 0; k < 2; k++) { let g2 = ap.xz * .42 + f32(k) * 7.37; let ce = floor(g2); let ph = t * .33 + hash1(vec3f(ce, 3.)); let o = vec2f(hash1(vec3f(ce, floor(ph))), hash1(vec3f(ce, floor(ph) + 41.))) * .5 + .25; let v = (fract(g2) - o) / .42; let r = length(v) + .001; let a = fract(ph); let b = r - a * 1.1; s += v / r * sin(b * 42.) * exp(-b * b * 90.) * .16 * (1. - a) * smoothstep(1.05, .5, r); }
    let skin = smoothstep(.5, .85, n1.x * .6 + n2.y * .34 + n3.z * .14) * .6; alb = mix(vec3f(.010, .014, .012), mix(vec3f(.075, .066, .045), vec3f(.05, .075, .022), saturate(f.growth)), skin * .55); rough = mix(.045, .2, skin); metal = 0.; h = 1.; trans = 0.;
    N = normalize(vec3f(-s.x * (1. - skin * .6), 1., -s.y * (1. - skin * .6)));
  }
  if (id == 20) { // signs: enamel, printed letters, some lit from inside
    let ink = textureSampleGrad(atlas, Ats, uv, ux, uy).r; let dark = ex > .5 && ex < 1.5; let wear = smoothstep(.5, .72, n2.x * .7 + n3.y * .4) * min(filth, 1.2);
    let c = select(vec3f(.62, .6, .52), vec3f(.02), dark); alb = mix(col.rgb, c, ink * (1. - wear * .5)) * (1. - wear * .6); rough = .5; metal = 0.; N = N0;
    emis = select(vec3f(.5, .5, .4) * .022, vec3f(1., .93, .75) * .55 * power, ex > 1.5) * ink * (1. - wear * .5); if (ex > 1.5) { emis += col.rgb * .12 * power; } if (dark) { emis = vec3f(0.); }
  }
  alb = min(alb, vec3f(.62)); // nothing on board is whiter than old paint
  // ---- lighting
  let nv = max(dot(N, V), .02); let al = max(rough * rough, .006); let F0 = mix(vec3f(select(.04, .17, id == 21)), alb, metal); let dif = alb * (1. - metal); var Lo = vec3f(0.);
  let inW = gl(G, 5).xyz; let we = smoothstep(vec3f(0.), vec3f(1.5), wp - inW) * smoothstep(vec3f(0.), vec3f(1.5), inW + WIN - wp); let win = we.x * we.y * we.z;
  var occ = col.a * mix(.45, 1., smoothstep(0., .5, h)); occ *= 1. - .55 * win * textureSampleLevel(vox, Vs, (wp + N0 * .42) / WIN, 0.).a;
  let sp = (wp + N0 * .34) / WIN; let c0 = textureSampleLevel(sh0, Vs, sp, 0.); let c1 = textureSampleLevel(sh1, Vs, sp, 0.); let c2 = textureSampleLevel(sh2, Vs, sp, 0.); let sky = gl(G, 22).rgb;
  let irr = mix(sky * (.6 + .4 * N.y), shEval(c0, c1, c2, N, 2.), win) + g6.y * (.55 + .45 * N.y + .25 * N.x) * vec3f(.72, .95, 1.1);
  Lo += dif * irr * occ; if (trans > 0.) { Lo += dif * trans * .7 * mix(sky, shEval(c0, c1, c2, -N, 2.), win); }
  // ambient specular; smooth surfaces trace the voxel field for a real reflection
  let R = reflect(-V, N); var spec = mix(sky, shSpec(c0, c1, c2, R, mix(2.6, 1., rough)), win);
  if (rough < .35 && (q > .5 || id == 21) && dist < 14. && win > .5) { var t = .3; let j = ign(frag.xy); t += j * .15; for (var i = 0; i < 16; i++) { let p = wp + N0 * .12 + R * t; let v = textureSampleLevel(vox, Vs, p / WIN, 0.); if (v.a > .5) { let r3 = (p - R * .3) / WIN; let s = v.rgb / v.a * shSpec(textureSampleLevel(sh0, Vs, r3, 0.), textureSampleLevel(sh1, Vs, r3, 0.), textureSampleLevel(sh2, Vs, r3, 0.), R, 1.5); spec = mix(s, spec, smoothstep(.1, .35, rough)); break; } t += .16 + t * .16; } }
  let ab = vec4f(-1., -.0275, -.572, .022) * rough + vec4f(1., .0425, 1.04, -.04); let a4 = min(ab.x * ab.x, exp2(-9.28 * nv)) * ab.x + ab.y; let env = F0 * (-1.04 * a4 + ab.z) + (1.04 * a4 + ab.w); Lo += spec * env * occ;
  // lamps
  let nd = i32(gl(G, 20).y); let jit = ign(frag.xy + 5.588238 * g7.z);
  for (var i = 0; i < nd; i++) {
    let k = ${LAMP0} + i * 4; let lo = gl(G, k + 2).xyz; let hi = gl(G, k + 3).xyz; if (any(wp < lo) || any(wp > hi)) { continue; }
    let l0 = gl(G, k); let l1 = gl(G, k + 1); let d = l0.xyz - wp; let d2 = dot(d, d); let r = l1.w; if (d2 > r * r) { continue; }
    let L = d * inverseSqrt(d2); let nl = dot(N, L); let tr = trans * max(-nl, 0.) * .6; if (nl <= 0. && tr <= 0.) { continue; }
    let w = 1. - d2 * d2 / (r * r * r * r); var E = l1.rgb * l0.w * w * w / (d2 + .12); if (win > .01) { E *= mix(1., voxShadow(vox, Vs, wp + N0 * .3, wp + d * min(1., 7. * inverseSqrt(d2)), select(5., 9., q > .5), jit), win); } // outside the window the voxels repeat
    Lo += E * (dif * (max(nl, 0.) + tr) + max(nl, 0.) * ggx(N, V, L, al, F0, nv));
  }
  // flashlight: cookie, shadow map, retro-reflective eyes
  let fp = gl(G, 1); if (fp.w > 0.) {
    let fd = gl(G, 2); let d = fp.xyz - wp; let d2 = dot(d, d); let L = d / sqrt(d2); let ca = dot(-L, fd.xyz); if (ca > fd.w) {
      let m = mat4x4f(gl(G, 8), gl(G, 9), gl(G, 10), gl(G, 11)); let c = m * vec4f(wp + N0 * .012, 1.); let su = vec2f(c.x, -c.y) / c.w * .5 + .5; let dim = vec2f(textureDimensions(shad)); var s = 0.; let ang = jit * 6.283;
      if (g7.w > 0.) { for (var i = 0; i < 4; i++) { let an = ang + f32(i) * 1.571; let o = vec2f(cos(an), sin(an)) * (.6 + f32(i) * .5); s += step(length(d) - .02 - .004 * sqrt(d2), textureLoad(shad, clamp(vec2i(su * dim + o), vec2i(0), vec2i(dim) - 1), 0).r); } s *= .25; } else { s = 1.; }
      let x = (1. - ca) / (1. - fd.w); let ring = .85 + .15 * cos(sqrt(x) * 17.) + .1 * (hash2(floor(su * 9.)) - .5); let cookie = (exp(-x * 4.5) * .95 + .45 * smoothstep(1., .72, x)) * ring;
      let E = vec3f(1., .93, .8) * fp.w * cookie * s / (d2 + 2.6); let nl = dot(N, L); Lo += E * (dif * (max(nl, 0.) + trans * max(-nl, 0.) * .5) + max(nl, 0.) * min(ggx(N, V, L, max(al, .05), F0, nv), vec3f(1.6))); if (id == 18) { Lo += E * vec3f(.5, .9, .35) * 12. * pow(max(dot(N0, V), 0.), 3.); }
    }
    let bp = gl(G, 3); let bn = gl(G, 4); let bd = bp.xyz - wp; let b2 = dot(bd, bd); let bl = bd / sqrt(b2); Lo += dif * bp.w * vec3f(1., .9, .75) * max(dot(bn.xyz, -bl), 0.) * (max(dot(N, bl), 0.) + .15) / (b2 + 1.2) * occ;
  }
  Lo += emis;
  let z = dot(wp - cam, normalize(gl(G, 18).xyz)); let fz = log(max(z, .3) / .3) / log(150.); let fg = textureSampleLevel(fog, Fs, vec3f(frag.xy / g7.xy, fz), 0.);
  let o = min(Lo * fg.a + fg.rgb, vec3f(60.)); return vec4f(o / (1. + max(o.r, max(o.g, o.b))), 1.); // squeezed, so edges of bright things average cleanly; undone by hdr() in renderer.js
}
`
export const BRDF = /* wgsl */`
fn ggx(N: vec3f, V: vec3f, L: vec3f, a: f32, F0: vec3f, nv: f32) -> vec3f {
  let H = normalize(V + L); let nh = max(dot(N, H), 0.); let nl = max(dot(N, L), .001); let a2 = a * a; let d = nh * nh * (a2 - 1.) + 1.; let D = a2 / (3.14159 * d * d + 1e-6);
  let v = .5 / mix(2. * nl * nv, nl + nv, a); let F = F0 + (1. - F0) * pow(1. - max(dot(V, H), 0.), 5.); return min(D * v * F, vec3f(40.));
}
`
