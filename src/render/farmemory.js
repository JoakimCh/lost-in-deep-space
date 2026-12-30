// "Far memory": everything vast (the Hollow, the outside of the ship) is never rendered per frame.
// A compute pass ray-marches a signed-distance world a few tiles at a time into a panorama that stores
// colour + distance. Each screen pixel then *remembers* it: a couple of texture fetches with parallax correction.
import { LIB } from './lib.js'
import { computePass } from './gpu.js'
const FAR = LIB + /* wgsl */`
struct FU { org: vec4f, tile: vec4f, inf: vec4f };  // org.xyz abs, hemi | tile xy px, size, zoom | mode, looks so far, jitter xy, or the middle of the zoomed piece
@group(0) @binding(0) var<uniform> U: FU; @group(0) @binding(1) var N3: texture_3d<f32>; @group(0) @binding(2) var S: sampler; @group(0) @binding(3) var A: texture_2d_array<f32>; @group(0) @binding(4) var o: texture_storage_2d<rgba16float, write>; @group(0) @binding(5) var was: texture_2d<f32>;
var<private> fine: f32 = 0.; // painting for a telescope: no short cuts
fn ns(p: vec3f) -> vec4f { return textureSampleLevel(N3, S, p / 32., 0.); }
fn box3(p: vec3f, b: vec3f) -> f32 { let q = abs(p) - b; return length(max(q, vec3f(0.))) + min(max(q.x, max(q.y, q.z)), 0.); }
fn box2(p: vec2f, b: vec2f) -> f32 { let q = abs(p) - b; return length(max(q, vec2f(0.))) + min(max(q.x, q.y), 0.); }
fn md(x: f32, m: f32) -> f32 { return x - m * floor(x / m); }
fn smin(a: f32, b: f32, k: f32) -> f32 { let h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// relief of the canyon walls: nested blocks, like a city seen from the side
fn relief(p: vec2f, s: f32) -> f32 {
  let c1 = floor(p / vec2f(24., 18.)); let h1 = hash2(c1 + s); var d = h1 * 5.; let c2 = floor(p / vec2f(8., 4.5)); let h2_ = hash2(c2 + s + 31.); if (h2_ > .45) { d += (h2_ - .45) * 4.; } let c3 = floor(p / vec2f(2., 1.5)); let h3 = hash2(c3 + s + 77.); if (h3 > .7) { d += (h3 - .7) * 1.6; } if (h2_ < .10) { d -= 2.5; } return d;
}
fn ground(p: vec2f) -> f32 { let n = ns(vec3f(p.x * .03, .5, p.y * .03)).x * .7 + ns(vec3f(p.x * .09, 3.5, p.y * .09)).y * .3; return -26. + n * 34. + pow(abs(p.y) / 96., 3.) * 22.; }
fn canopy(p: vec3f) -> f32 { let n = ns(vec3f(p.x * .22, p.y * .12, p.z * .22)); let m = ns(p * .7); return n.x * 9. + n.y * 4. + m.z * 2.2; }
fn hollow(p: vec3f) -> vec2f { // distance, material
  let az = abs(p.z); var r = vec2f(97. - az, 1.); if (r.x < 6.) { r.x = 104. - relief(p.xy, select(0., 100., p.z > 0.)) - az; r.x = r.x * .75; }
  let xm = md(p.x, 96.) - 48.; // structural ribs
  let q = box2(vec2f(p.y - 128., p.z), vec2f(146. - 34., 90. - 34.)) - 34.; let rib = max(abs(xm) - 2.6, -q); let rib2 = max(abs(abs(xm) - 2.6) - .5, -q - 1.4); let rb = min(rib, rib2); if (rb < r.x) { r = vec2f(rb, 2.); }
  let ce = 281. - p.y - select(0., 3., abs(md(p.x, 12.) - 6.) < 1.) - 0.; if (ce < r.x) { r = vec2f(ce, 2.); }
  let seg = floor(p.x / 48.); let ls = box3(vec3f(md(p.x, 48.) - 24., p.y - 277. + 9. * step(.86, hash2(vec2f(seg, 4.))) * (md(p.x, 48.) - 24.) / 24., abs(az) - 38.), vec3f(20., 1., 2.2)); if (ls < r.x) { r = vec2f(ls, 5.); }
  for (var i = 0; i < 4; i++) { let f = f32(i); let c = vec2f(array<f32, 4>(212., 158., 74., 190.)[i], array<f32, 4>(-82., 79., -84., 86.)[i]); let R = array<f32, 4>(5.5, 3.2, 4., 2.)[i]; var d = length(p.yz - c) - R; let fl = abs(md(p.x + f * 7., 24.) - 12.) - .6; d = min(d, max(d - .6, fl)); let gap = step(.93, hash2(vec2f(floor(p.x / 72.), f + 9.))); if (gap < .5) { if (d < r.x) { r = vec2f(d, 3.); } } }
  // footbridges, matching the ones that can be walked
  let bx = md(p.x - 22. + 192., 384.) - 192.; let by = md(p.y - 22.5 + 22.5, 45.) - 22.5; if (p.y > 0. && p.y < 270.) { var b = box3(vec3f(bx, by + .3, 0.), vec3f(1.5, .25, 97.)); b = min(b, box3(vec3f(abs(bx) - 1.35, by - 1.08, 0.), vec3f(.05, .05, 97.))); b = min(b, max(box2(vec2f(abs(bx) - 1.4, md(p.z, 8.) - 4.), vec2f(.09)), abs(by - 1.6) - 1.9)); if (abs(md(U.org.x - 22. + 192., 384.) - 192.) < 16. && abs(p.y - U.org.y) < 8.) { b = max(b, 40. - abs(p.z - U.org.z)); } /* the one he stands on is there for real */ if (b < r.x) { r = vec2f(b, 2.); } }
  // things that hang: cables and roots from the ceiling
  { let c = floor(p.xz / vec2f(26., 24.)); let h = hash2(c + 5.); let h2_ = hash2(c + 55.); let l = vec2f(md(p.x, 26.) - 13., md(p.z, 24.) - 12.) + (vec2f(h, h2_) - .5) * 14. + vec2f(sin(p.y * .05 + h * 9.), cos(p.y * .043 + h2_ * 9.)) * 2.4; let len = 60. + h * h * 190.; let R = .18 + pow(h2_, 5.) * 1.7; var d = max(length(l) - R * (1. + .3 * sin(p.y * .4 + h * 20.) * h2_), 281. - len - p.y); if (h > .35) { d *= .8; if (d < r.x) { r = vec2f(d, 4.); } } if (fine > .5 || dot(p - U.org.xyz, p - U.org.xyz) < 20000.) { let b = min(13. - abs(md(p.x, 26.) - 13.), 12. - abs(md(p.z, 24.) - 12.)); r.x = min(r.x, b * 1.7 + select(5., 1.2, fine > .5)); } }
  // fungal towers
  { let c = floor(p.x / 150.); let h = hash2(vec2f(c, 12.)); let h2_ = hash2(vec2f(c, 19.)); let lz = p.z - (h - .5) * 110.; let lx = md(p.x, 150.) - 75. - (h2_ - .5) * 50.; let H = 45. + h2_ * 95.; let w = vec2f(lx + sin(p.y * .03 + h * 6.) * 6., lz + cos(p.y * .035) * 5.); let rad = length(w); var d = rad - (3.2 + 9. * exp(-max(p.y, 0.) * .06) + .6 * sin(atan2(w.y, w.x) * 9.)); d = max(d, p.y - H);
    let R = 17. + h * 20.; let cy = p.y - H; let cap = max(length(vec3f(w.x, cy * 1.9, w.y)) - R, -cy - 1.5 + rad * .10); let gill = cap + .25 * sin(atan2(w.y, w.x) * 60.) * step(cy, 0.); d = smin(d, gill, 5.);
    let c2 = p.y - H * .55; let R2 = R * .5; let w2 = w - vec2f(R2 * .7, 0.); d = smin(d, max(length(vec3f(w2.x, c2 * 1.8, w2.y)) - R2, -c2 - 1.), 3.); d *= .72; if (h > .25 && d < r.x) { r = vec2f(d, 6.); } }
  // wrecked tram hanging off its rail
  { let tx = md(p.x + 60., 520.) - 260.; let t = vec3f(tx, p.y - 118., p.z + 30.); let rl = box2(t.yz - vec2f(9., 0.), vec2f(.5, .8)); let a = .28; let u = vec3f(t.x * cos(a) + t.y * sin(a), t.y * cos(a) - t.x * sin(a), t.z); let car = box3(u, vec3f(13., 2.2, 2.)) - .6; let d = min(max(rl, abs(tx) - 170.), car); if (d < r.x) { r = vec2f(d, 3.); } }
  let gy = p.y - ground(p.xz); if (gy < 30.) { let d = (gy - canopy(p)) * .5; if (d < r.x) { r = vec2f(d, 7.); } }
  return r;
}
fn small(p: vec3f) -> vec2f { // the planned ship from outside: one plain wall with plates and trunks on it, now and then a housing, a mast or a rail of handholds. Nothing larger than a deck or two
  let az = abs(p.z); let s = select(0., 100., p.z > 0.); let c1 = hash2(floor(p.xy / vec2f(12., 9.)) + s); let c2 = hash2(floor(p.xy / vec2f(4., 4.5)) + s + 31.); var r = vec2f((az - 335.6 - .3 * step(.6, c1) - .22 * step(.75, c2)) * .8, 1.); r.x = max(r.x, max(p.y - 42., -p.y - 3.));
  let c = floor(p.x / 34.); let h = hash2(vec2f(c, s)); let g = hash2(vec2f(c, s + 9.)); let l = vec3f(md(p.x, 34.) - 17. - (g - .5) * 12., p.y - 3. - g * 34., az - 336.); let b = min(box3(l, vec3f(2. + 3. * h, 1.1 + g, .8 + 1.9 * h)) - .15, box3(l - vec3f(0., 2.2, 0.), vec3f(6. + 5. * g, .22, .55))); if (b < r.x) { r = vec2f(b, 2.); }
  if (h > .45) { let m = max(length(vec2f(l.x - 6., l.y - 1.)) - .09, az - 336. - 7. * h); let d = min(m, length(vec3f(l.x - 6., l.y - 1., l.z - 7. * h)) - .22); if (d < r.x) { r = vec2f(d, 2.); } }
  { let q = vec3f(md(p.x, 1.5) - .75, md(p.y, 13.5) - 1.1, az - 336.55); let d = min(length(q.yz) - .035, box3(q - vec3f(0., 0., -.25), vec3f(.03, .03, .28))); if (d < r.x) { r = vec2f(max(d, abs(p.y - 20.) - 21.), 2.); } }
  return r;
}
fn hull(p: vec3f) -> vec2f {
  let az = abs(p.z); let s = select(0., 100., p.z > 0.); var r = vec2f(az - 336., 1.); if (r.x < 14.) { r.x = (az - 329. - relief(p.xy, s)) * .7; } else { r.x -= 9.; }
  r.x = max(r.x, max(p.y - 278., -p.y - 12.)); 
  { let c = floor(p.x / 170.); let h = hash2(vec2f(c, s)); let l = vec3f(md(p.x, 170.) - 85., p.y - 40. - h * 190., az - 336.); let d = min(box3(l, vec3f(16. + h * 20., 9., 14. + 40. * h)), box3(l - vec3f(0., 0., 40.), vec3f(3., 3., 50. * h + 12.))); if (d < r.x) { r = vec2f(d, 2.); } let m = length(vec2f(l.x - 30., l.y - 12.)) - .7; let mast = max(m, az - 336. - 90. * h); if (mast < r.x) { r = vec2f(mast, 2.); } }
  // the ring: once it turned
  { let xm = md(p.x - 640. + 700., 1400.) - 700.; let q = vec2f(length(vec2f(p.y - 135., p.z)) - 640., xm); let d = box2(q, vec2f(16., 34.)) - 3.; let w = max(abs(q.x) - 19.6, abs(abs(q.y) - 20.) - 3.); let an = atan2(p.z, p.y - 135.); let gone = smoothstep(.0, .04, abs(an + 2.2) - .22); let dd = min(d, w); let ring = max(dd, (gone * -30. + 15.)); if (ring < r.x) { r = vec2f(ring, 3.); }
    let sa = md(an + .39, .785398) - .3927; let rr = length(vec2f(p.y - 135., p.z)); let sp = max(length(vec2f(sa * rr, xm)) - 9., rr - 640.); if (sp < r.x) { r = vec2f(sp * .8, 2.); } }
  { let xm = md(p.x + 333., 900.) - 450.; let v = vec3f(xm, p.y - 300., az - 200.); let d = max(box3(v, vec3f(60., 120., 1.2)), -box3(vec3f(md(v.x, 12.) - 6., v.y, v.z), vec3f(.4, 200., 5.))); if (d < r.x) { r = vec2f(d * .8, 2.); } } // radiator fins
  return r;
}
fn mp(p: vec3f, mode: f32) -> vec2f { if (mode < .5) { return hollow(p); } if (mode > 1.5) { return small(p); } return hull(p); }
// what a telescope finds behind a lit pane: light from a lamp, curtains, a blind, a plant on the sill. Once in a long while a coat on a hook, or what looks like one
fn room(u: vec2f, c: vec2f) -> vec3f {
  let a = hash2(c + 3.7); let b = hash2(c + 8.1); let e = hash2(c + 15.3); let l = u - vec2f(.2 + .6 * a, .25 + .6 * b); var k = vec3f(.45 + 1.5 * exp(-dot(l, l) * 7.)); k *= mix(.72, 1., step(.30, u.y)) ; 
  let fold = .75 + .25 * sin(u.x * 70. + sin(u.y * 5.) * 1.5); let d = min(u.x, 1. - u.x); let open_ = .06 + .26 * a * (1.1 - .4 * u.y); if (e < .55 && d < open_) { k = mix(vec3f(.42, .20, .12), vec3f(.22, .34, .20), step(.5, b)) * fold; }
  if (e > .55 && e < .8 && u.y > 1. - b * .9) { k *= .30 + .35 * step(.35, fract(u.y * 16.)); }
  let q = (u - vec2f(.25 + .5 * b, .0)) * vec2f(1.5, 1.); if (a > .45) { let pot = step(abs(q.x), .07 + q.y * .15) * step(q.y, .16); let an = atan2(q.x, q.y - .14); let r = length(q - vec2f(0., .14)); let leaf = step(r, (.14 + .22 * hash2(vec2f(floor(an * 2.4), a))) * (.55 + .45 * abs(cos(an * 5.)))) * step(.12, q.y); if (pot + leaf > 0.) { k = vec3f(.05, .07, .04); } }
  if (hash2(c + 44.) > .965) { let s = (u - vec2f(.62, 0.)) * vec2f(1.5, 1.); let body = step(abs(s.x), .15 - .06 * smoothstep(.35, .62, s.y)) * step(s.y, .60); let head = step(length(s - vec2f(0., .70)), .085); if (body + head > 0.) { k = vec3f(.045, .04, .035); } }
  if ((hash2(c + 21.) > .35 && abs(u.x - .5) < .022) || (hash2(c + 29.) > .6 && abs(u.y - .62) < .03)) { k = vec3f(.03); } return k;
}
fn strip(x: f32) -> f32 { let c = floor(x / 48.); let h = hash2(vec2f(c, 91.)); return select(0., .5 + h, h > .52); }
fn day(x: f32) -> f32 { let u = x / 48. - .5; let i = floor(u); let f = u - i; return mix(mix(strip((i - .0) * 48. + 1.), strip((i + 1.) * 48. + 1.), f), .5 * (strip((i - 1.) * 48. + 1.) + strip((i + 2.) * 48. + 1.)), .45); }
fn shaft(p: vec3f) -> f32 { let s = ns(vec3f(p.x * .16 + p.y * .02, .3, p.z * .16)).x * .6 + ns(vec3f(p.x * .4 + p.y * .05, 7.3, p.z * .4)).y * .4; return smoothstep(.40, .72, s); }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) gid: vec3u) {
  let px = vec2f(gid.xy) + U.tile.xy; let size = U.tile.z; let hemi = U.org.w; let mode = U.inf.x; let ro = U.org.xyz; let zk = U.tile.w; let rd = octD(select((px + .5 + U.inf.zw) / size, ((px + .5) / size - .5) / max(zk, 1.) + U.inf.zw, zk > 1.), hemi); let pxa = 2.2 / size / max(zk, 1.);
  var t = .5; var m = vec2f(0.); var hit = false; let mx = select(1500., 2600., mode > .5); var glow = 0.;
  if (mode > .5) { t = max((338.5 - abs(ro.z)) / max(abs(rd.z), 1e-4), .5); } else if (abs(ro.z) > 95.) { t = max((abs(ro.z) - 95.) / max(abs(rd.z), .02), .5); } let near_ = zk > 1.; fine = select(0., 1., near_); let N = select(165, 260, near_); let stp = select(.9, .55, near_); for (var i = 0; i < N; i++) { m = mp(ro + rd * t, mode); if (m.x < pxa * t * .6 + .004) { hit = true; break; } t += max(m.x * stp, .02); if (t > mx) { break; } }
  var c = vec3f(0.); let p = ro + rd * t;
  if (hit) {
    let e = max(.03, t * pxa * 1.2); let k = vec2f(1., -1.); let n = normalize(k.xyy * mp(p + k.xyy * e, mode).x + k.yyx * mp(p + k.yyx * e, mode).x + k.yxy * mp(p + k.yxy * e, mode).x + k.xxx * mp(p + k.xxx * e, mode).x);
    var ao = 1.; if (mode < .5) { ao = clamp(.35 + mp(p + n * 3., mode).x / 5., .2, 1.) * clamp(.5 + mp(p + n * 9., mode).x / 16., .4, 1.); } else { ao = clamp(.3 + mp(p + n * 4., mode).x / 6., .2, 1.); }
    // real baked materials, dominant-axis projected, plus large-scale weathering
    let an = abs(n); var tv = p.xy; if (an.x > an.y && an.x > an.z) { tv = p.zy; } else if (an.y > an.z) { tv = p.xz; }
    let lod = clamp(log2(t * pxa * 1024. / 6.), 0., 8.); let big = ns(p * .045); let med = ns(p * .3); let strk = ns(vec3f(p.x * .5, p.y * .02, p.z * .5)); let id = i32(m.y); var alb: vec3f; var em = vec3f(0.); let L0 = select(0, 1, id == 2);
    let a = textureSampleLevel(A, S, tv / 6., L0, lod).rgb; let ru = textureSampleLevel(A, S, tv / 7., 2, lod).rgb; let cell = floor(p.xy / vec2f(8., 4.5)); let hc = hash2(cell + 3.); alb = a * mix(vec3f(.8, .78, .7), vec3f(.45, .6, .62), hc) * (.5 + .6 * hash2(floor(p.xy / vec2f(24., 18.)))); if (id == 2) { alb = a * 1.3; }
    alb = mix(alb, ru, smoothstep(.38, .62, big.x * .5 + strk.y * .5 + (med.x - .5) * .3)); alb *= mix(1., .35, smoothstep(.45, .7, strk.x) * (1. - an.y));
    if (mode > .5 && id == 2) { // what sticks out of the hull is close enough to be looked at: plates in staggered rows, a rib now and then, rust running down from the seams, a few panes
      let sz = vec2f(4.8, 2.4); let row = floor(tv.y / sz.y); let u = vec2f(tv.x / sz.x + .37 * row, tv.y / sz.y); let pc = floor(u) + 60. * an.x; let f = fract(u); let e2 = min(f, 1. - f) * sz; let wd = t * pxa; let far_ = clamp(.09 / wd, 0., 1.);
      alb *= mix(1., .62 + .7 * hash2(pc + 5.), .5 + .5 * far_); alb = mix(alb, ru * .8, smoothstep(.5, .0, 1. - f.y) * smoothstep(.45, .75, ns(vec3f(tv.x * 1.6, row * 3., 4.)).x) * .6 * far_);
      alb *= 1. - .8 * far_ * (1. - smoothstep(.035, .06 + wd, min(e2.x, e2.y))); let rv = abs(fract(tv * 2.5) - .5) / 2.5; alb *= 1. + .5 * clamp(.03 / wd, 0., 1.) * (1. - smoothstep(.02, .035 + wd, length(rv))) * step(min(e2.x, e2.y), .2);
      let rb = abs(fract(tv.x / 14.4) - .5) * 14.4; alb *= 1. - .55 * (1. - smoothstep(.22, .26 + wd, rb)) + .5 * (1. - smoothstep(.03, .06 + wd, abs(rb - .24)));
      if (an.y < .5 && fract(row / 3.) < .1 && rb > .6) { let pw = abs(f - vec2f(.5, .55)) * sz - vec2f(.42, .3); let ed = max(pw.x, pw.y); let on = step(.95, hash2(pc + 31.)); alb *= mix(1., .3, 1. - smoothstep(.06, .1 + wd, ed)); em = mix(vec3f(1., .62, .3), vec3f(.6, .85, 1.), step(.985, hash2(pc + 31.))) * on * (1. - smoothstep(-.02, .03 + wd, ed)) * 1.3 * step(.06, abs(f.x - .5) * sz.x); }
    }
    if (mode < .5) {
      let mo = textureSampleLevel(A, S, tv / 5., 6, lod).rgb * 1.5; let gr = smoothstep(.42, .62, big.z * .55 + med.y * .3 + n.y * .35 + (110. - p.y) * .0012); 
      if (id == 4) { alb = mix(vec3f(.05, .04, .03), mo, .6); } else if (id == 6) { let under = step(n.y, -.15); alb = mix(vec3f(.30, .17, .11), vec3f(.36, .30, .2), med.x) * (.6 + big.y * .7); alb = mix(alb, mo * 1.2, smoothstep(.3, .9, n.y) * .7 * big.x); em = vec3f(.05, .55, .5) * under * (.12 + .3 * med.x) * step(40., p.y); let sp = smoothstep(.80, .9, ns(p * .9).w); em += vec3f(.1, .8, .65) * sp * .2; }
      else if (id == 7) { let q = ns(p * .11); alb = mix(vec3f(.035, .075, .02), vec3f(.13, .16, .035), med.x); alb = mix(alb, vec3f(.20, .07, .06), smoothstep(.55, .66, q.x)); alb = mix(alb, vec3f(.05, .14, .15), smoothstep(.58, .68, q.y)); alb *= .5 + ns(p * 1.6).x; let bio = smoothstep(.62, .74, ns(p * .8).w) * smoothstep(.5, .62, ns(p * .05 + 9.).z); em = mix(vec3f(.05, .9, .7), vec3f(.45, .2, 1.), step(.5, q.z)) * bio * .5; }
      else { alb = mix(alb, mo, gr); }
      if (id == 5) { em = vec3f(1., .93, .78) * strip(p.x) * 5. * (.6 + .4 * step(.2, fract(p.x * .25))); }
      // lit cells: someone's lights, or only the ship's?
      if (id == 1 && an.z > .7) { let w = fract(p.xy / vec2f(4., 4.5)); let wc = floor(p.xy / vec2f(4., 4.5)) + select(0., 51., p.z > 0.); let h = hash2(wc + 13.); let in_ = step(.22, w.x) * step(w.x, .78) * step(.35, w.y) * step(w.y, .72); if (in_ > 0. && t > 14.) { let cl = smoothstep(.50, .66, ns(vec3f(wc * vec2f(.5, .9), h * .0 + 4.)).z); let on = step(.9965 - .16 * cl * cl, h); alb *= mix(.18, 1., on * .4); let wcol = mix(vec3f(1., .6, .25), vec3f(.55, .85, 1.), step(.975, h)); em = wcol * on * (1.1 + 1.5 * hash2(wc)) * (.55 + .6 * ns(vec3f(p.xy * 2., h * 40.)).x);
        if (zk > 1.) { em *= room((w - vec2f(.22, .35)) / vec2f(.56, .37), wc) * .8; } } }
      let dl = day(p.x) * exp(-(281. - p.y) * .0035); let sh = mix(.35, 1., shaft(p)); let sun = max(dot(n, normalize(vec3f(.12, 1., -sign(p.z) * .35))), 0.); let amb = vec3f(.075, .12, .115) + vec3f(.16, .19, .15) * dl * (.6 + .4 * n.y); let wrap = select(0., .3, id == 7 || id == 6); 
      c = alb * (amb * ao * 1.5 + vec3f(1., .92, .75) * dl * sh * mix(sun, 1., wrap) * 3.2 * mix(ao, 1., .3)) + em;
    } else {
      let sd = normalize(vec3f(-.80, .52, .20 * sign(p.z))); var sh = 1.; { var tt = 2.; for (var i = 0; i < 26; i++) { let h = mp(p + n * .6 + sd * tt, mode).x; sh = min(sh, 9. * h / tt); tt += clamp(h, 1.5, 60.); if (h < .05 || tt > 700.) { break; } } sh = clamp(sh, 0., 1.); }
      let w = fract(p.xy / vec2f(4., 4.5)); let wc = floor(p.xy / vec2f(4., 4.5)); let h = hash2(wc + 13. + sign(p.z)); if (id == 1 && an.z > .8) { let in_ = step(.3, w.x) * step(w.x, .7) * step(.4, w.y) * step(w.y, .65); let on = step(.988, h); em = vec3f(1., .62, .3) * in_ * on * 1.6; alb *= 1. - in_ * .6; }
      if (id == 3) { let ang = atan2(p.z, p.y - 135.) * 160.; let iw = step(.35, fract(ang)) * step(abs(fract(p.x / 5.) - .5), .18); let hw = hash2(floor(vec2f(ang, p.x / 5.)) + 7.); em = vec3f(.9, .75, .5) * iw * step(.93, hw) * 2.4; }
      c = alb * (vec3f(.62, .7, .85) * max(dot(n, sd), 0.) * sh * 2.4 + vec3f(.016, .021, .030) * ao) + em;
    }
  }
  if (!hit && mode > .5) { // the sky itself: the galaxy edge on, its dust, and one cloud on either side of the ship
    let wp_ = rd + (vec3f(ns(rd * 4. + 2.).x, ns(rd * 4. + 9.).y, ns(rd * 4. + 17.).z) - .5) * .30; let f1 = ns(wp_ * 6.).x * .5 + ns(wp_ * 13. + 5.).y * .27 + ns(wp_ * 28. + 11.).z * .15 + ns(wp_ * 60. + 3.).x * .08; let f2 = ns(wp_ * 7. + 21.).z * .5 + ns(wp_ * 15. + 8.).x * .28 + ns(wp_ * 33. + 1.).y * .22;
    let b = dot(rd, normalize(vec3f(.46, .88, .08 * sign(rd.z)))) + (f1 - .5) * .10; let band = exp(-b * b * 22.); let lane = exp(-pow((b + (f2 - .5) * .34) * 11., 2.)) * smoothstep(.30, .62, f2);
    let core = exp(-(1. - dot(rd, normalize(vec3f(-.62, .30, sign(rd.z))))) * 7.); c = vec3f(.0016, .0019, .0030) + mix(vec3f(.020, .021, .026), vec3f(.075, .055, .036), core) * band * (.45 + 1.1 * f1) * (1. - lane * .88);
    let nd = 1. - dot(rd, normalize(vec3f(.46, .10, sign(rd.z)))); let g = exp(-nd * 16.); let f = smoothstep(.36, .80, f2 * .75 + g * .22); let hue = select(vec3f(.012, .040, .050), vec3f(.060, .013, .016), rd.z > 0.); c += (hue + vec3f(.03, .022, .02) * f * g) * f * g * 1.5 * smoothstep(.25, .6, f1);
  }
  if (mode < .5) { // air with a century of spores in it: height fog + light shafts, integrated along the ray
    let T_ = min(t, mx); var tr = 1.; var L = vec3f(0.); var z0 = 0.; let j = ign(px);
    for (var i = 0; i < 20; i++) { let z1 = T_ * pow((f32(i) + 1.) / 20., 1.6); let q = ro + rd * mix(z0, z1, j); let ds = z1 - z0; z0 = z1; let n = ns(q * .05).x * .6 + ns(q * .17).y * .4; let D = .0009 + .010 * exp(-max(q.y + 8., 0.) * .032) * smoothstep(.3, .75, n) * 1.6 + .0016 * n; let dl = day(q.x) * exp(-(281. - q.y) * .003); let col = vec3f(.045, .08, .078) + vec3f(.72, .74, .55) * dl * (.12 + 1.5 * shaft(q)); let a = exp(-D * ds); L += tr * (1. - a) * col; tr *= a; }
    c = c * tr + L;
  }
  var res = vec4f(min(c, vec3f(30.)), select(6e4, t, hit)); if (U.inf.y > .5) { let w = textureLoad(was, vec2i(px), 0); let k = U.inf.y; // each new look is averaged into the ones before, gently where it is bright
    let a = w.rgb / (1. + w.rgb); let b = res.rgb / (1. + res.rgb); let m = min(mix(a, b, 1. / (k + 1.)), vec3f(.97)); res = vec4f(m / (1. - m), w.a); }
  textureStore(o, vec2u(px), res);
}`
const LOOKS = 9
const octE = (d, h) => { const z = Math.max(d[2] * h, 0), s = Math.abs(d[0]) + Math.abs(d[1]) + z + 1e-5; return [(d[0] + d[1]) / s / 2 + .5, (d[0] - d[1]) / s / 2 + .5] }
export class FarMemory {
  constructor(device, noiseTex, arrA, size, tilesPerFrame) {
    this.device = device; this.size = size; this.tpf = tilesPerFrame; const U = GPUTextureUsage; this.T = tilesPerFrame < 1 ? 64 : 128; /* smaller pieces where one of them is already felt */ this.nt = size / this.T; this.due = 0
    this.tex = [0, 1].map(() => device.createTexture({ size: [size, size], format: 'rgba16float', usage: U.TEXTURE_BINDING | U.STORAGE_BINDING }))
    this.pass = computePass(device, FAR, 'far'); const s = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' })
    this.ub = Array.from({ length: 16 }, () => device.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }))
    this.bg = this.tex.map((t, i) => this.ub.map(b => this.pass.bind([{ buffer: b }, noiseTex.createView(), s, arrA.createView(), t.createView(), this.tex[1 - i].createView()]))); this.looks = 0; this.k = 0
    this.front = 0; this.org = [null, null]; this.next = 0; this.blend = 1; this.active = false; this.mode = 0; this.hemi = 0; this.off = 0; this.order = [...Array(this.nt * this.nt).keys()].sort((a, b) => this.dc(a) - this.dc(b)); this.busy = false
  }
  dc(i) { const n = this.nt, c = (n - 1) / 2; return Math.hypot(i % n - c, (i / n | 0) - c) } // centre tiles first
  // off: added to z, so that the wall he looks out through lies where the painted hull has its wall (336)
  set(active, mode, hemi, off = 0) { if (active && (!this.active || mode !== this.mode || hemi !== this.hemi || off !== this.off)) { this.org = [null, null]; this.next = 0; this.busy = false } this.active = active; this.mode = mode; this.hemi = hemi; this.off = off }
  get pieces() { const n = this.tpf * (128 / this.T) ** 2; return n < 1 ? n : Math.min(16, n) } // in one picture. tpf counts pieces of 128 dots, whatever size they have here
  // Through a telescope: the spare picture is spent on the small piece he looks at, so it starts soft and comes into focus. aim = { d: direction, half: half the opening, as a tangent }
  peek(enc, p, dt) {
    const e = octE(this.aim.d, this.hemi), half = this.aim.half * .5, k = Math.max(1.01, .5 / (half * 1.9)), W = this.win ||= { c: null, k, n: 1e9, w: 0, last: e, org: [...p] }, off = c => Math.max(Math.abs(e[0] - c[0]), Math.abs(e[1] - c[1])), fast = off(W.last) / Math.max(dt, .001); W.last = e
    if (!W.c || off(W.c) > half * (W.n < this.order.length ? 1 : .55) && fast < half * 1.2) { W.next = e }
    if (W.next) { W.w = Math.max(0, W.w - dt * 6); if (W.w > 0) return; W.c = W.next; W.next = null; W.k = k; W.n = 0; W.org = [...p] }
    if (W.n >= this.order.length) { W.w = Math.min(1, W.w + dt * 2); return }
    const back = 1 - this.front; for (let i = 0; i < Math.min(16, Math.max(1, this.pieces * 2)) && W.n < this.order.length; i++) { const q = this.order[W.n++]; this.device.queue.writeBuffer(this.ub[i], 0, new Float32Array([W.org[0], W.org[1], W.org[2] + this.off, this.hemi, (q % this.nt) * this.T, (q / this.nt | 0) * this.T, this.size, W.k, this.mode, 0, ...W.c])); this.pass.go(enc, this.bg[back][i], this.T / 8, this.T / 8) }
  }
  // While he walks, the picture is painted from the spot he will have reached by the time it is halfway through being shown. Along the ship only, or on a bridge also across it
  ahead(p) {
    const w = this.vel, T = 1.5 * (this.order.length / this.pieces * this.beat + .4), fast = Math.hypot(w[0], w[2]) > 7, m = fast ? 40 : 4, d = [w[0] * T, 0, this.hemi ? 0 : w[2] * T], l = Math.hypot(...d); if (l < .3) return [...p]
    const k = Math.min(1, m / l), z = p[2] + d[2] * k; return [p[0] + d[0] * k, p[1], this.mode < .5 && Math.abs(p[2]) < 94 ? Math.max(-94, Math.min(94, z)) : p[2]]
  }
  update(enc, p, dt) {
    if (!this.active) { this.at = null; return }
    { const a = this.at, w = this.vel ||= [0, 0, 0], k = Math.min(1, dt * 5); if (dt > 0) { for (let i = 0; i < 3; i++) { const s = a ? (p[i] - a[i]) / dt : 0; w[i] += ((Math.abs(s) > 40 ? 0 : s) - w[i]) * k } this.at = [...p]; this.beat = (this.beat || dt) + (dt - (this.beat || dt)) * .1 } }
    if (this.aim && this.hemi && this.org[this.front]) { this.busy = false; this.blend = 1; return this.peek(enc, p, dt) } if (this.win) { this.win = null; this.busy = false }
    if (this.blend < 1) { this.blend = Math.min(1, this.blend + dt * 2.5); if (this.blend < 1) return }
    const back = 1 - this.front, cur = this.org[this.front]
    const still = cur && Math.hypot(p[0] - cur[0], p[1] - cur[1], p[2] - cur[2]) < .6 // standing still, the picture is painted again and again from the same spot, a hair to the side each time: the longer he looks, the clearer it gets
    if (this.busy && this.k && !still) this.busy = false
    if (this.rest && cur && !(this.busy && !this.k) && Math.hypot(p[0] - cur[0], p[1] - cur[1], p[2] - cur[2]) < 6) { this.busy = false; return } // nobody sees it: old, but near enough
    if (!this.busy) { if (still && this.looks >= LOOKS) return; this.busy = true; this.next = 0; this.k = still ? this.looks : 0; this.org[back] = still ? [...cur] : this.ahead(p); const q = this.k; this.j = q ? [(q * .754878) % 1 - .5, (q * .56984) % 1 - .5] : [0, 0] }
    const o = this.org[back]
    this.due = Math.min(16, this.due % 1 + this.pieces); for (let i = 0; i < Math.floor(this.due) && this.next < this.order.length; i++) { const k = this.order[this.next++]; this.device.queue.writeBuffer(this.ub[i], 0, new Float32Array([o[0], o[1], o[2] + this.off, this.hemi, (k % this.nt) * this.T, (k / this.nt | 0) * this.T, this.size, 0, this.mode, this.k, ...this.j])); this.pass.go(enc, this.bg[back][i], this.T / 8, this.T / 8) }
    if (this.next >= this.order.length) { this.busy = false; this.looks = this.k + 1; this.front = back; this.blend = cur ? 0 : 1 }
  }
  get ready() { return !!this.org[this.front] }
}
