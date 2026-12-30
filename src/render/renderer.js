import * as THREE from 'three/webgpu'
import { wgslFn, wgsl, texture, texture3D, sampler, positionWorld, normalWorld, attribute, uv, screenCoordinate, vec4, cameraPosition, float, varying, context, buffer, renderGroup, uniform, select, positionGeometry } from 'three/tsl'
const gfxNumbers = g => { const n = g.numbers(), o = {}; for (const i of DIALS) if (i.live) for (const k in i.of[g.get(i.k)][1]) o[k] = n[k]; o.lamps = n.lamps; return o }
import { DIALS } from './gfx.js'
import { Pick } from './pick.js'
import { LIB, FIELD, BRDF, PLAIN, FULL, BARE, SMALL, SIGHTS, HOLES, HOLE, GL_DRAW, G_SIZE, LAMP0, MAX_LAMPS, SLOTS } from './lib.js'
import { bakeMaterials } from './bake.js'
import { LightField } from './lightfield.js'
import { Shade, reach } from './shade.js'
import { FarMemory } from './farmemory.js'
import { Glow } from './glow.js'
import { carry } from './carry.js'
import { Sender } from './send.js'
import { wrap } from './gpu.js'
import { rareOf } from '../ship/geo.js'
import { noiseData, NOISE_N, VOX } from '../ship/core.js'
import { drawAtlas } from './atlas.js'

// How many lights the surfaces see at once, for phone, laptop, desktop: all of them, and how many of those are kept for small glows. reach: from how many metres a glow counts.
const MX = new THREE.Matrix4()
// Smoothing without extra samples: where neighbours differ, the picture is averaged along the edge, never across it. Takes the place of the sharpening there
const SOFT = `let W = vec3f(.3, .6, .1); let g = vec2f(dot(n1 - n2, W), dot(n3 - n4, W)); let m = length(g); if (m > .035) { let t = vec2f(-g.y, g.x) / m / vec2f(textureDimensions(t)); let e = (textureSampleLevel(t0, s, uv + t * .55, 0.).rgb + textureSampleLevel(t0, s, uv - t * .55, 0.).rgb) * .3 + (textureSampleLevel(t0, s, uv + t * 1.6, 0.).rgb + textureSampleLevel(t0, s, uv - t * 1.6, 0.).rgb) * .2; c = mix(c, hdr(e), smoothstep(.035, .1, m)); }`.replace(/\bt\b/g, 'k9').replace(/\bt0\b/g, 't').replace('textureDimensions(k9)', 'textureDimensions(t)')
// Edges: Calm. Less sharpening, no colour fringe, and a wider reach along the edge from a smaller difference on. Fewer dots blink when he turns, for a slightly softer picture
const CALM = `let W = vec3f(.3, .6, .1); let g = vec2f(dot(n1 - n2, W), dot(n3 - n4, W)); let m = length(g); if (m > .025) { let along = vec2f(-g.y, g.x) * (.95 / m) / vec2f(textureDimensions(t)); let e = (textureSampleLevel(t, s, uv + along, 0.).rgb + textureSampleLevel(t, s, uv - along, 0.).rgb) * .5; c = mix(c, hdr(e), smoothstep(.025, .085, m)); }`
const HDR = `fn hdr(c: vec3f) -> vec3f { return c / max(1. - max(c.r, max(c.g, c.b)), .016); }`
export const DOWN = `fn down(t: texture_2d<f32>, s: sampler, uv: vec2f, k: f32) -> vec4f { let p = 1. / vec2f(textureDimensions(t)); var c = vec3f(0.); for (var y = -1.5; y < 2.; y += 1.) { for (var x = -1.5; x < 2.; x += 1.) { var v = textureSampleLevel(t, s, uv + vec2f(x, y) * p * 1.6, 0.).rgb; if (k > .5) { v = min(hdr(v), vec3f(24.)); } c += v; } } c /= 16.; let l = max(c.r, max(c.g, c.b)); return vec4f(c * mix(1., max(l - .55, 0.) / max(l, 1e-4), k), 1.); }`
export const METER = `fn meter(t: texture_2d<f32>, s: sampler, uv: vec2f) -> vec4f { var m = 0.; for (var y = 0; y < 4; y++) { for (var x = 0; x < 4; x++) { let c = hdr(textureSampleLevel(t, s, uv + (vec2f(f32(x), f32(y)) - 1.5) / vec2f(64., 32.), 0.).rgb); m += log2(dot(c, vec3f(.2126, .7152, .0722)) + .0002); } } return vec4f(m / 16.); }` // how bright is it really: a handful of numbers, read back a few times a second
const BLUR = `fn blur(t: texture_2d<f32>, s: sampler, uv: vec2f, d: vec2f) -> vec4f { let p = d / vec2f(textureDimensions(t)); var c = textureSampleLevel(t, s, uv, 0.).rgb * .16; var w = array<f32, 5>(.15, .12, .08, .045, .025); for (var i = 1; i < 6; i++) { let o = p * f32(i) * 1.5; c += (textureSampleLevel(t, s, uv + o, 0.).rgb + textureSampleLevel(t, s, uv - o, 0.).rgb) * w[i - 1]; } return vec4f(c, 1.); }`
const HOLLOW = '.2, .215, .16' // what the great hall comes to on average, seen from its edge
const FRINGE = 'vec3f(textureSampleLevel(t, s, uv + ca, 0.).r, a.g, textureSampleLevel(t, s, uv - ca, 0.).b)' // red and blue drift apart towards the corners, as in a lens
export const FINAL = `fn fin(t: texture_2d<f32>, s: sampler, b1: texture_2d<f32>, b2: texture_2d<f32>, state0: vec4f, f0: texture_2d<f32>, f1: texture_2d<f32>, fog: texture_3d<f32>, fs: sampler, uv0: vec2f) -> vec4f {
  let q = uv0 - .5; let un = gl(21).z; let uv = uv0 + un * vec2f(sin(uv0.y * 9. + gl(0).w * 1.1), cos(uv0.x * 7. + gl(0).w * .9)) * .0045 * smoothstep(.5, .4, max(abs(q.x), abs(q.y))); let ca = q * dot(q, q) * .010; let a = textureSampleLevel(t, s, uv, 0.); var c = ${FRINGE};
  { let p = .8 / vec2f(textureDimensions(t)); let n1 = textureSampleLevel(t, s, uv + vec2f(p.x, 0.), 0.).rgb; let n2 = textureSampleLevel(t, s, uv - vec2f(p.x, 0.), 0.).rgb; let n3 = textureSampleLevel(t, s, uv + vec2f(0., p.y), 0.).rgb; let n4 = textureSampleLevel(t, s, uv - vec2f(0., p.y), 0.).rgb; // crisper, never beyond what is already there
    let lo = min(a.rgb, min(min(n1, n2), min(n3, n4))); let hi = max(a.rgb, max(max(n1, n2), max(n3, n4))); c = hdr(clamp(c + (a.rgb - (n1 + n2 + n3 + n4) * .25) * .9, lo, hi)); /*soft*/ }
  let g12 = gl(12); let g13 = gl(13); let g14 = gl(14); let time = gl(0).w;
  let mist = gl(18).w; if (a.a < .999 && (g14.x > .5 || mist > 0.)) { let e = uv * 2. - 1.; let d = normalize(gl(18).xyz + gl(16).xyz * e.x - gl(17).xyz * e.y); let cam = gl(0).xyz;
    var far = vec3f(0.); if (g14.x > .5 && g14.y > .5 && mist < 1.) {
      var fa = vec4f(0.); if (g13.w > 0.) { fa = recall(f0, s, cam - g12.xyz, d, g14.z, time, g14.w); far = fa.rgb; } // at either end only one painting counts, and the other may be half made: reading it cost a fifth of a picture on the bridge and left black patches
      if (g13.w < 1.) { let fb = recall(f1, s, cam - g13.xyz, d, g14.z, time, g14.w); far = fb.rgb; if (g13.w > 0.) { let same = smoothstep(.3, .1, abs(log((fa.a + .1) / (fb.a + .1)))); far = mix(fb.rgb, fa.rgb, mix(step(.5, g13.w), g13.w, same)); } } // from one painting to the next: softly where both show the same thing, in one step where one has a near edge and the other what is behind it, or he sees it twice
      let g23 = gl(23); if (g23.w > 0.) { var q: vec4f; if (g12.w > .5) { q = narrow(f0, s, d, g14.z, time, g14.w, g23); } else { q = narrow(f1, s, d, g14.z, time, g14.w, g23); } far = mix(far, q.rgb, q.a); } }
    far = mix(far, vec3f(${HOLLOW}), mist); let g15 = gl(15); if (g15.w > 0.) { let L = g15.xyz - cam; let ld = length(L); let x = dot(d, L / ld); far += vec3f(1., .85, .6) * g15.w * (smoothstep(.0000022, 0., 1. - x) * 9. + exp(-(1. - x) * 90000.) * .8); } // a light. moving.
    let fg = textureSampleLevel(fog, fs, vec3f(uv, .97), 0.); c = mix(far * mix(fg.a, 1., .35) + fg.rgb * .4, c, a.a); }
  c += textureSampleLevel(b1, s, uv, 0.).rgb * .30 + textureSampleLevel(b2, s, uv, 0.).rgb * .22; let g6 = gl(6); let vit = gl(21);
  c *= g6.z * (1. - dot(q, q) * 1.15); let lum = dot(c, vec3f(.2126, .7152, .0722)); c = mix(vec3f(lum), c, .92 - vit.x * .5) * mix(vec3f(1.), vec3f(.5, .95, .82) * (1. - 1.1 * dot(q, q)), un) * (1. - .55 * smoothstep(.7, 1., un)); // under water, and darker still in the bilges
  // AgX-like curve: long shoulder, muted highlights
  let x = max(c, vec3f(0.)); c = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); c = mix(c, c * c * (3. - 2. * c), .55); c *= mix(vec3f(.93, 1.02, 1.03), vec3f(1.03, 1., .95), smoothstep(.0, .5, lum));
  c *= 1. - vit.y; c = pow(clamp(c, vec3f(0.), vec3f(1.)), vec3f(1. / 2.2)); let gr = hash2(floor(uv * vec2f(textureDimensions(t))) + fract(time * 13.7) * 61.) - .5; c += gr * (.012 + .03 * lum * (1. - min(lum, .8))); return vec4f(c, 1.);
}`
const RECALL = `
fn stars(d: vec3f) -> vec3f { var c = vec3f(0.); for (var k = 0; k < 2; k++) { let s = 90. + f32(k) * 130.; let p = d * s; let i = floor(p); let h = hash1(i + f32(k) * 7.); if (h > .982) { let o = vec3f(hash1(i + 3.), hash1(i + 5.), hash1(i + 9.)) * .6 + .2; let q = normalize(i + o); let a = 1. - dot(q, d); let m = pow(hash1(i + 17.), 14.) * 5. + .05; c += mix(vec3f(1., .75, .55), vec3f(.7, .85, 1.), hash1(i + 23.)) * m * smoothstep(.0000022, .0000002, a) * 1.8; } } return c; }
fn nearStars(d: vec3f, time: f32) -> vec3f { // the ship makes way towards +x: stars close by slide aft, each shell further out slower, the rest stand still. The shells are tubes round the ship: seen from bow or stern they would crowd together, so there most are left out (keep)
  let r = max(length(d.yz), .04); let th = atan2(d.y, d.z) / 6.2831853 + .5; var c = vec3f(0.);
  for (var k = 0; k < 3; k++) { let P = array<f32, 3>(48., 24., 12.)[k]; let nt = array<f32, 3>(26., 34., 46.)[k]; let p = vec2f(d.x / r * 4. + time * P / 3600., th * nt); let i = floor(p); let q = vec3f(i.x - P * floor(i.x / P), i.y, f32(k) * 9. + 3.); let few = array<f32, 3>(.90, .84, .76)[k]; let rank = (hash1(q) - few) / (1. - few); if (rank > 0.) { let o = vec2f(hash1(q + 5.), hash1(q + 11.)) * .6 + .2; let along = (i.x + o.x - time * P / 3600.) / 4.; let sr = 1. / sqrt(1. + along * along); let keep = smoothstep(0., .12, min(1.12, 1.3 * sr * sr * sr) - rank); let e = (p - i - o) * vec2f(r * r / 4., r * 6.2831853 / nt); let a = length(e); let m = array<f32, 3>(3.4, 1.7, .9)[k] * (.35 + hash1(q + 17.)); let t = hash1(q + 23.); let col = mix(vec3f(1., .55, .25), mix(vec3f(1., .92, .8), vec3f(.6, .78, 1.), t), smoothstep(.12, .4, t)); c += col * m * keep * (exp(-a * a / .0000045) * 1.4 + .05 * exp(-a / .007)); } } return c; }
fn soft(f: texture_2d<f32>, s: sampler, e: vec2f, n: vec2f) -> vec3f { // cubic B-spline in four taps: the panorama lies at 45 degrees to the walls, plain filtering turns every upright edge into a comb
  let x = e * n - .5; let i = floor(x); let f1 = x - i; let f2 = f1 * f1; let f3 = f2 * f1; let w0 = (1. - f1) * (1. - f1) * (1. - f1) / 6.; let w1 = (4. - 6. * f2 + 3. * f3) / 6.; let w3 = f3 / 6.; let w2 = 1. - w0 - w1 - w3;
  let g0 = w0 + w1; let g1 = w2 + w3; let a = (i - .5 + w1 / g0) / n; let b = (i + 1.5 + w3 / g1) / n;
  return (textureSampleLevel(f, s, a, 0.).rgb * g0.x + textureSampleLevel(f, s, vec2f(b.x, a.y), 0.).rgb * g1.x) * g0.y + (textureSampleLevel(f, s, vec2f(a.x, b.y), 0.).rgb * g0.x + textureSampleLevel(f, s, b, 0.).rgb * g1.x) * g1.y; }
fn narrow(f: texture_2d<f32>, s: sampler, d: vec3f, hemi: f32, time: f32, mode: f32, w: vec4f) -> vec4f { // the small piece a telescope is pointed at, and how much of it to believe. It was painted from right here
  let n = vec2f(textureDimensions(f)); let e = (octE(d, hemi) - w.xy) * w.z + .5; let q = abs(e - .5); var c = soft(f, s, e, n); if (mode > .5) { c += (stars(d) + nearStars(d, time)) * step(5e4, textureLoad(f, vec2i(clamp(e, vec2f(0.), vec2f(.999)) * n), 0).a); } return vec4f(c, smoothstep(.5, .4, max(q.x, q.y)) * w.w); }
fn recall(f: texture_2d<f32>, s: sampler, off: vec3f, d: vec3f, hemi: f32, time: f32, mode: f32) -> vec4f { // and how far away that is
  // The picture was painted from a spot "off" away from here. Follow the line of sight outwards through its stored distances, in even steps across the picture, to the first
  // thing it really meets. Where it only slips behind the edge of something near, go on: that is a place the painter could not see, filled with what lies furthest back.
  if (hemi != 0. && d.z * hemi < .0) { return vec4f(0.); } let n = vec2f(textureDimensions(f)); var v = d; let l = length(off);
  if (l > .04) { // octE does not mind how long its vector is, so nothing is normalized on the way
    let top = vec2i(n) - 1; let N = i32(clamp(l * 9., 4., 9.)); let dv = 1. / (6. * f32(N)); var iv = 1. / 6.; var deep = 0.; var far = 0.; var q = d; var edge = d; var hid = false; var cut = false;
    for (var i = 0; i < N; i++) { iv = max(iv - dv, 2e-5); q = off * iv + d; let w = textureLoad(f, min(vec2i(octE(q, hemi) * n), top), 0).a; deep = max(deep, w); let g = w * iv;
      let on = dot(q, q) > g * g; if (on) { var a = iv + dv; var b = iv; for (var k = 0; k < 3; k++) { let m = (a + b) * .5; q = off * m + d; let e = textureLoad(f, min(vec2i(octE(q, hemi) * n), top), 0).a * m; if (dot(q, q) > e * e) { b = m; } else { a = m; } }
        q = off * b + d; let r = textureLoad(f, min(vec2i(octE(q, hemi) * n), top), 0).a; if (length(q) / b - r < .4 + r * .12) { deep = -1.; far = 1. / b; break; } if (!hid) { edge = off * a + d; cut = true; } } hid = on; }
    if (deep >= 0.) { far = min(deep, 5e4); q = off / far + d;
      // what lies there is hidden from the painter by the near thing itself, and looking it up would draw that thing a second time beside the real one: take what is seen just outside its edge, as in a mirror
      if (cut && textureLoad(f, min(vec2i(octE(q, hemi) * n), top), 0).a < far * .5) { q = edge * 2. - q; if (textureLoad(f, clamp(vec2i(octE(q, hemi) * n), vec2i(0), top), 0).a < far * .5) { q = edge; } } }
    let e = octE(q, hemi); let c = soft(f, s, e, n); if (mode > .5) { return vec4f(c + (stars(d) + nearStars(d, time)) * step(5e4, textureLoad(f, min(vec2i(e * n), top), 0).a), far); } return vec4f(c, far);
  }
  var t = textureLoad(f, vec2i(octE(v, hemi) * n), 0).a; for (var i = 0; i < 3; i++) { v = normalize(off + d * min(t, 5e4)); t = textureLoad(f, clamp(vec2i(octE(v, hemi) * n), vec2i(0), vec2i(n) - 1), 0).a; }
  let e = octE(v, hemi); let c = soft(f, s, e, n); if (mode > .5) { return vec4f(c + (stars(d) + nearStars(d, time)) * step(5e4, t), t); } return vec4f(c, t); }`

// How the scene is drawn, all in one pass. First only the depth of everything solid: a room is one mesh in no particular order, and the surface shader
// is nearly all the work there is, so it must not run for what ends up behind something else. Then everything, plain; then the few rare surfaces once more, in full.
// Three knows one range of triangles per entry in its list, and every entry costs it a round of bookkeeping. So the first range carries the others along (more),
// and ranges() draws them right after it: same mesh, same shader, nothing to set up again
const many = (R, geo, f) => { const d = geo.drawRange; if (R.length > 1 && !d.start && d.count === Infinity) { R[0].more = R; f(R[0]) } else for (const r of R) { r.more = null; f(r) } }
// The rare surfaces: nearly all of them in the big shader, holes in walls in their own
const rares = (R, geo, mat, f) => { if (!R.some(r => r.hole)) return many(R, geo, r => f(r, mat.full)); many(R.filter(r => !r.hole), geo, r => f(r, mat.full)); if (mat.hole) many(R.filter(r => r.hole), geo, r => f(r, mat.hole)) }
function ranges(backend) { const draw = backend._draw; backend._draw = function (o, info, data, pipe, binds, bufs, params, pass, ...rest) { draw.call(this, o, info, data, pipe, binds, bufs, params, pass, ...rest); const R = o.group?.more; if (R) for (let i = 1; i < R.length; i++) pass.drawIndexed(R[i].count, params.instanceCount, R[i].start, 0, 0) } }
// Three looks through every texture and number of a mesh again, in every pass of every picture, as soon as its material brings its own shader. Ours depend on nothing but the mesh's place
// (calm), and for that Three has a check of its own: where it is, its triangles, the size of the picture. Only what changed is gone through
function calmly(nodes, R) { const ask = nodes.needsRefresh; nodes.needsRefresh = function (o) { const c = o.material.calm; if (c) o.getMonitor().hasNode = !R.calm; return ask.call(this, o) } }
// Two more things Three asks of every mesh in every pass: whether lights, fog or surroundings are other ones than when it was first drawn (there are none here), and whether any of thirty
// settings of its pipeline changed. Once settled, only those that this game ever changes are looked at
function settled(r, R) {
  const make = r._objects.createRenderObject; r._objects.createRenderObject = function (...a) { const o = make.apply(this, a), ask = o.getDynamicCacheKey; o.getDynamicCacheKey = function () { return R.sure ? this.initialNodesCacheKey : ask.call(this) }; return o }
  const P = r._pipelines, ask = P._needsRenderUpdate; P._needsRenderUpdate = function (o) {
    const m = o.material; if (R.sure && o.sure && o.sureV === m.version && o.sureG === o.geometryVersion && o.sureS === m.side && o.sureT === m.transparent) return false
    if (ask.call(this, o)) { o.sure = false; return true } o.sure = true; o.sureV = m.version; o.sureG = o.geometryVersion; o.sureS = m.side; o.sureT = m.transparent; return false
  }
}
// Three keeps a record of every mesh it ever drew, with all its triangles, until the mesh itself is disposed of. Here only shapes are, so every room he left stayed in memory for good: some
// 150 MB for every eight places visited. Now the records go together with the shape, or when the mesh is taken out of
// the scene (small things share their shapes). One that comes back, or gets a new shape, is simply written down again
function forget(r) {
  const make = r._objects.createRenderObject; r._objects.createRenderObject = function (...a) {
    const o = make.apply(this, a), was = o.onGeometryDispose; o.geometry.removeEventListener('dispose', was); o.onGeometryDispose = () => { was(); o.dispose() }; o.geometry.addEventListener('dispose', o.onGeometryDispose)
    const up = [], end = o.onDispose, gone = () => o.dispose(); for (let m = o.object; m.parent; m = m.parent) up.push(m); /* a group may be taken out whole */ for (const m of up) m.addEventListener('removed', gone); o.onDispose = () => { for (const m of up) m.removeEventListener('removed', gone); end() }; return o
  }
}
// Shaders are made ready in the background. Three makes them while the picture waits, and the first start after every new build stood still for 20 seconds on a phone (after that the browser
// remembers them). Until all versions of a new material are there (depth, plain, full) nothing of it is drawn, or its depth alone would leave a black shape. Once they are, a shape that needs
// yet another version (put together in another way) only holds itself back. Passes over the whole picture (`now`) never wait: a photo is painted once. `wait` is what is still being made
function softly(r, R) {
  const B = r.backend, make = B.createRenderPipeline, draw = B.draw, of = m => m.of || m; R.wait = new Set(); R.soft = true
  B.createRenderPipeline = function (o, promises) {
    if (promises || !R.soft || o.material.now) { of(o.material).whole = true; return make.call(this, o, promises) }
    const L = [], m = of(o.material), t = !m.whole ? m : (m.full === o.material || m.hole === o.material) && m.full !== m ? null : o.geometry // who has to wait for it
    if (t) t.making = (t.making || 0) + 1; make.call(this, o, L); const p = Promise.all(L).then(() => { if (t && !--t.making && t === m) m.whole = true; R.wait.delete(p) }); R.wait.add(p)
  }
  B.draw = function (o, info) { if (o.group === NONE) return; const m = of(o.material); if (!m.whole && m.making || o.geometry.making || !this.get(o.pipeline).pipeline) return; return draw.call(this, o, info) }
}
// The first time a thing is drawn Three writes down a lot about it, close to a millisecond for each on a phone. Round a corner into a new corridor that came to thirty doors, drawers and papers in
// one picture: the longest stops there were, 50 to 65 ms. So the nearest few that have never been drawn go through it beforehand, while they are out of sight, with nothing to draw
const NONE = { start: 0, count: 0 }
class DepthFirst extends THREE.StandardDrawingPipeline {
  project(o, camera, order, list, clip) {
    super.project(o, camera, order, list, clip); if (!o.isScene || !this.ahead || !(this.on || this.lamp)) return
    const bit = this.lamp ? 2 : 1, e = camera.matrixWorld.elements, best = [], far = []; const look = q => { for (const m of q.children) { if (m.isGroup) { look(m); continue }
      if (!m.isMesh || (m.primed & bit) || !m.material.full || m.material.full === m.material || m.boxes && !m.shown || !m.layers.test(camera.layers)) continue // rooms are sent by themselves (World.work), animals have warmup.js
      const p = m.matrixWorld.elements, d = (p[12] - e[12]) ** 2 + (p[13] - e[13]) ** 2 * 4 + (p[14] - e[14]) ** 2; let i = best.length; while (i && far[i - 1] > d) i--; if (i < this.ahead) { best.splice(i, 0, m); far.splice(i, 0, d); best.length = far.length = Math.min(best.length, this.ahead) } } }; look(o)
    for (const m of best) { m.primed |= bit; const g = m.geometry, a = m.material; this.rareOf(g, a); if (this.on) { list.push(m, g, a.depthOnly, order - 1, 0, NONE, clip); if (g.rare) list.push(m, g, a.full, order + 1, 0, NONE, clip) } list.push(m, g, a, order, 0, NONE, clip) }
  }
  rareOf(geo, mat) { if (geo.rare === undefined && mat.full && mat.full !== mat) geo.rare = geo.attributes.mat && geo.index ? rareOf({ mat: geo.attributes.mat.array, idx: geo.index.array }) : null } // shapes put together by hand (the tram) need not say it themselves
  pushRenderItem(list, o, geo, mat, order, z, group, clip) {
    this.rareOf(geo, mat); o.primed |= this.lamp ? 2 : 1; if (this.on && mat.hole && !mat.hole.asked) { mat.hole.asked = true; list.push(o, geo, mat.hole, order + 1, z, NONE, clip) } // made ready behind the loading screen, long before he comes to one
    if (this.lamp && o.runs && o.lit) { if (o.lit.length) many(o.lit, geo, r => super.pushRenderItem(list, o, geo, mat, order, z, r, clip)); return }
    if (this.on && mat.full && o.runs) { many(o.runs, geo, r => { if (!this.once) list.push(o, geo, mat.depthOnly, order - 1, z, r, clip); super.pushRenderItem(list, o, geo, mat, order, z, r, clip) }); if (o.rare?.length && mat.full !== mat) rares(o.rare, geo, mat, (r, by) => list.push(o, geo, by, order + 1, z, r, clip)); return } // only the parts of a room that can be seen (World.trim)
    if (this.on && mat.full) { if (!this.once) list.push(o, geo, mat.depthOnly, order - 1, z, group, clip); if (geo.rare && mat.full !== mat) rares(geo.rare, geo, mat, (r, by) => list.push(o, geo, by, order + 1, z, r, clip)) }
    super.pushRenderItem(list, o, geo, mat, order, z, group, clip)
  }
}
const half = (d, i) => { if (!(d instanceof Uint16Array)) return d[i]; return THREE.DataUtils.fromHalfFloat(d[i]) }
export class Renderer {
  constructor(canvas, gfx) { this.canvas = canvas; this.gfx = gfx; this.t = gfx.numbers(); /* gfx.js: what the player has chosen */ this.scale = this.t.scale; this.lamps = []; this.O = [0, 0, 0] }
  tune() { const t = gfxNumbers(this.gfx), s = t.scale !== this.t.scale, o = t.over !== this.t.over; Object.assign(this.t, t); if (this.far) this.far.tpf = t.tpf; if (s || !t.auto && this.scale !== t.scale) { this.scale = t.scale; this.resize() } else if (o) this.resize() } // a setting that takes effect at once
  surface(code) { return code } // src/v2 makes a small change here
  async init(progress) {
    const r = this.r = new THREE.WebGPURenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance', alpha: false, depth: false })
    await r.init(); if (!r.backend.isWebGPUBackend) throw new Error('WebGPU is not available in this browser')
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.autoClear = true; this.pipe = r.drawingPipeline = new DepthFirst(); this.pipe.ahead = 2; /* things made ready in every picture; 0 = none */ ranges(r.backend); this.calm = true; calmly(r._nodes, this); this.sure = true; settled(r, this); forget(r); softly(r, this)
    const dev = this.dev = r.backend.device, t = this.t; this.carry = carry(dev); if (this.picks) this.pick = new Pick(this, this.picks); this.send = new Sender(r, dev); dev.lost?.then(i => { if (i.reason !== 'destroyed') this.onLost?.(i.message) })
    const U = GPUTextureUsage
    this.gData = new Float32Array(G_SIZE * 4); this.gGPU = dev.createBuffer({ size: G_SIZE * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    const state = buffer(this.gData, 'vec4', G_SIZE).setName('GB').setGroup(renderGroup), state0 = state.element(0), gl = wgsl(GL_DRAW) // Three sends it once per pass; naming state0 is what brings it into a shader
    const N = NOISE_N; this.noise = dev.createTexture({ size: [N, N, N], dimension: '3d', format: 'rgba8unorm', usage: U.TEXTURE_BINDING | U.COPY_DST }); dev.queue.writeTexture({ texture: this.noise }, noiseData, { bytesPerRow: N * 4, rowsPerImage: N }, [N, N, N])
    progress('baking surfaces', 0); const { A, B, C } = await bakeMaterials(dev, t.tex, p => progress('baking surfaces', p), t.close || 8); this.A = A; this.B = B
    this.light = new LightField(dev, this.gGPU, this.noise, t); this.shade = new Shade(dev, this.light, t.cells); this.far = new FarMemory(dev, this.noise, A, t.far, t.tpf)
    const atlas = new THREE.CanvasTexture(drawAtlas()); atlas.colorSpace = THREE.NoColorSpace; atlas.flipY = false; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.anisotropy = 4; this.atlas = atlas
    this.shadowRT = new THREE.RenderTarget(t.shadow || 8, t.shadow || 8, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true })
    this.shadowCam = new THREE.PerspectiveCamera(74, 1, .12, 30)
    const lib = wgsl(LIB), brdf = wgsl(BRDF), tex = { A: wrap(A, { repeat: true, mips: true, aniso: t.aniso[0] }), B: wrap(B, { repeat: true, mips: true, aniso: t.aniso[1] }) }
    tex.A = texture(tex.A); tex.B = texture(tex.B); tex.C = texture(wrap(C, { repeat: true, mips: true, aniso: t.aniso[1] })); const n3 = texture3D(wrap(this.noise, { repeat: true })), vx = texture3D(wrap(this.light.vox, { repeat: true })), sm = texture3D(wrap(this.shade.tex, { repeat: true })), sh = this.light.sh.map(s => texture3D(wrap(s, { half: true, repeat: true }))), fog = texture3D(wrap(this.light.fog, { half: true })), at = texture(atlas), sd = texture(this.shadowRT.texture)
    const half = this.half = this.halves && dev.features.has('shader-f16'), small = wgsl(SMALL(half, half)) // 16-bit numbers in the surface shader. On a phone (Mali) it saves a third of the picture's time, on the Intel chip it costs some: so main.js turns it on for phones only, or by ?half=1 / ?half=0
    if (half) { const g = small.generate; small.generate = function (b, ...a) { b.enableShaderF16(); return g.call(this, b, ...a) } }
    const plain = wgslFn(this.surface(t.bare ? BARE[0] : PLAIN), [gl, lib, small, brdf]), full = wgslFn(this.surface(t.bare ? BARE[1] : FULL), [gl, lib, small, wgsl(SIGHTS), brdf]), hole = wgslFn(HOLE, [gl, lib, wgsl(HOLES)])
    const field = wgslFn(FIELD)
    // Dirt, rust and moss come from a pattern that fills the whole ship. What stands still looks it up where it is; anything that can move keeps to the spot it had
    // when it was first seen (or userData.rest), or the stains would drift over it like the shadows of clouds. userData.fixed: never moves (rooms, water)
    const rest = uniform(new THREE.Vector4()).onObjectUpdate(({ object: o }, self) => { const u = o.userData, e = o.matrixWorld.elements; if (u.fixed) return self.value.set(0, 0, 0, 0); const p = u.rest ||= [e[12] + this.O[0], e[13] + this.O[1], e[14] + this.O[2]]; return self.value.set(p[0], p[1], p[2], 1) })
    const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.magFilter = THREE.LinearFilter; blank.minFilter = THREE.LinearMipmapLinearFilter; blank.needsUpdate = true; const own = texture(blank).onObjectUpdate(({ object: o }, self) => o.userData.sheet || self.value) // a poster brings its own picture (game/sheets.js)
    this.makeMaterial = (positionNode, opts = {}) => {
      const ap = select(rest.w.greaterThan(.5), positionGeometry.add(rest.xyz), positionWorld.add(state.element(19).xyz)); const inv = context({ invariant: true }), make = frag => { const m = new THREE.NodeMaterial(); m.side = opts.side ?? THREE.FrontSide; if (positionNode) m.positionNode = positionNode; m.fragmentNode = frag; m.contextNode = inv; return m } // invariant: all of them must land on exactly the same depth
      const args = { state0, A: tex.A, As: sampler(tex.A), B: tex.B, C: tex.C, N3: n3, Vs: sampler(n3), vox: vx, shade: sm, sh0: sh[0], sh1: sh[1], sh2: sh[2], fog, Fs: sampler(fog), shad: sd, atlas: opts.own ? own : at, Ats: sampler(opts.own ? own : at), wp: positionWorld, ap: varying(ap), fld: varying(field({ N: n3, S: sampler(n3), p: ap })), nrm: opts.normal || normalWorld, uv: uv(), col0: attribute('color', 'vec4'), mat: attribute('mat', 'vec4'), frag: screenCoordinate.xyxy, dirt: varying(attribute('normal', 'vec4').w) }
      const m = make((positionNode ? full : plain)(args)); m.full = positionNode ? m : make(full(args)); /* what moves by a shader of its own is small: all of it takes the big one, or each kind of animal would need two to be made ready */ m.depthOnly = make(vec4(0, 0, 0, 1)); m.depthOnly.colorWrite = false; m.full.of = m.depthOnly.of = m; if (!positionNode && !opts.own) { const { N3, Vs, wp, ap, nrm, uv, mat, frag, dirt, Fs } = args; m.hole = make(hole({ state0, N3, Vs, sh0: sh[0], sh1: sh[1], sh2: sh[2], fog, Fs, wp, ap, nrm, uv, mat, frag, dirt })); m.hole.of = m; m.calm = m.full.calm = m.hole.calm = m.depthOnly.calm = true } return m
    }
    this.mat = this.makeMaterial(); this.paper = this.makeMaterial(null, { own: 1 })
    this.shadowMat = new THREE.NodeMaterial(); this.shadowMat.fragmentNode = vec4(positionWorld.sub(cameraPosition).length(), 0, 0, 1); this.shadowMat.side = THREE.DoubleSide; this.shadowMat.blending = THREE.NoBlending; this.shadowMat.calm = true
    const rt = (w, h, o = {}) => new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.rt = rt(8, 8, { depthBuffer: true, samples: t.msaa, storeMultisampledColorBuffer: false, storeMultisampledDepthBuffer: false }); /* only the finished pixels are kept: sending all four samples of each to memory is what costs a phone most */ if (!t.msaa) this.rt.depthTexture = new THREE.DepthTexture(8, 8, THREE.FloatType); this.b1 = rt(4, 4); this.b1b = rt(4, 4); this.b2 = rt(2, 2); this.b2b = rt(2, 2)
    const hdrFn = wgsl(HDR), quad = (code, args, inc = []) => { const m = new THREE.NodeMaterial(); m.fragmentNode = wgslFn(code, [hdrFn, ...inc])(args); m.depthTest = m.depthWrite = false; m.now = true; return new THREE.QuadMesh(m) }
    const T = x => texture(x.texture), s0 = T(this.rt), UV = uv(); const U2 = (x, y) => vec4(x, y, 0, 0).xy
    this.qDown1 = quad(DOWN, { t: s0, s: sampler(s0), uv: UV, k: float(1) }); const b1 = T(this.b1), b1b = T(this.b1b), b2 = T(this.b2), b2b = T(this.b2b)
    this.qH1 = quad(BLUR, { t: b1, s: sampler(b1), uv: UV, d: U2(1, 0) }); this.qV1 = quad(BLUR, { t: b1b, s: sampler(b1b), uv: UV, d: U2(0, 1) }); this.qDown2 = quad(DOWN, { t: b1, s: sampler(b1), uv: UV, k: float(0) }); this.qH2 = quad(BLUR, { t: b2, s: sampler(b2), uv: UV, d: U2(1, 0) }); this.qV2 = quad(BLUR, { t: b2b, s: sampler(b2b), uv: UV, d: U2(0, 1) })
    this.glow = new Glow(r, this.dev, { HDR, DOWN, BLUR }); this.lumRT = rt(16, 8); this.qLum = quad(METER, { t: s0, s: sampler(s0), uv: UV })
    const F = this.far.tex.map(x => texture(wrap(x, { half: true }))); this.qFin = quad(t.soft > 1 ? FINAL.replace(FRINGE, 'a.rgb').replace('* .25) * .9, lo, hi)', '* .25) * .55, lo, hi)').replace('/*soft*/', CALM) : t.soft ? FINAL.replace('/*soft*/', SOFT) : FINAL, { t: s0, s: sampler(s0), b1, b2, state0, f0: F[0], f1: F[1], fog, fs: sampler(fog), uv0: UV }, [gl, lib, wgsl(RECALL)]); this.kit = { shade: sm, Vs: sampler(sm), O: state.element(19).xyz, quad, b1, b2, state0, F, fog, inc: [gl, lib, wgsl(RECALL)] }
    this.flash = { on: false, pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, -1), power: 0 }; this.bounce = { p: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0), i: 0 }
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(72, 1, .04, 260); this.env = { fog: .028, amb: .0015, exposure: 1.5, sky: [0, 0, 0], power: 1, desat: 0, fade: 0, walker: [0, 0, 0, 0] }; this.time = 0; this.frame = 0; this.resize()
  }
  resize() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); this.r.setPixelRatio(1); const W = Math.max(64, Math.round(w * d * Math.min(1, this.scale * this.t.over))), H = Math.max(64, Math.round(h * d * Math.min(1, this.scale * this.t.over))); this.r.setSize(W, H, false)
    const rw = Math.max(64, Math.round(w * d * this.scale)), rh = Math.max(64, Math.round(h * d * this.scale)); this.rt.setSize(rw, rh); for (const x of [this.b1, this.b1b]) x.setSize(rw >> 2, rh >> 2); for (const x of [this.b2, this.b2b]) x.setSize(rw >> 4, rh >> 4); this.size = [rw, rh]
    const a = w / h; this.camera.aspect = a; this.camera.fov = a > 1 ? 70 : 84; this.camera.updateProjectionMatrix()
  }
  extra(...l) { l.sort((a, b) => (b.brief || 0) - (a.brief || 0)); const n = this.lamps.near ?? this.t.lamps; this.lamps.unshift(...l); this.lamps.near = Math.min(SLOTS, n + l.length) } // lights that live for a moment (a shot, a fire) come on top of the places given out: with no lamp in view there were none, and a shot lit nothing
  inView() { // a small glow whose whole reach is outside the picture lights nothing he can see, so it is not drawn. It keeps its place, or the others would change as he turns his head
    const L = this.lamps, n = L.near; if (n === undefined) return; const c = this.camera, F = this.sight ||= new THREE.Frustum(), B = this.ball ||= new THREE.Sphere(); c.updateMatrixWorld(); F.setFromProjectionMatrix(MX.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem)
    const on = [], off = []; for (let i = 0; i < n; i++) { const l = L[i]; let ok = l.show !== false; /* set by collectLamps, which also knows doorways */ if (ok && l.r <= 5) { B.center.set(l.p[0] - this.O[0], l.p[1], l.p[2] - this.O[2]); B.radius = l.r + .1; ok = F.intersectsSphere(B) } (ok ? on : off).push(l) }
    const M = [...on, ...off, ...L.slice(n)]; M.near = on.length; this.lamps = M
  }
  writeG() {
    const g = this.gData, c = this.camera, f = this.flash, b = this.bounce, e = this.env, set = (i, ...v) => { for (let k = 0; k < v.length; k++) g[i * 4 + k] = v[k] }; c.updateMatrixWorld(); const m = c.matrixWorld.elements, th = Math.tan(c.fov * Math.PI / 360), tw = th * c.aspect
    set(0, c.position.x, c.position.y, c.position.z, this.time % 3600); set(1, f.pos.x, f.pos.y, f.pos.z, f.power); set(2, f.dir.x, f.dir.y, f.dir.z, Math.cos(.6)); set(3, b.p.x, b.p.y, b.p.z, f.power > 0 ? b.i : 0); set(4, b.n.x, b.n.y, b.n.z, 0)
    const wm = this.light.min || [0, 0, 0]; set(5, wm[0] * VOX - this.O[0], wm[1] * VOX - this.O[1], wm[2] * VOX - this.O[2], 0); set(6, e.fog, e.amb, e.exposure, this.t.fine); set(7, this.size[0], this.size[1], this.frame % 1024, this.t.shadow ? f.power > 0 ? 1 : 0 : 0)
    const sc = this.shadowCam; sc.position.copy(f.pos); sc.lookAt(f.pos.x + f.dir.x, f.pos.y + f.dir.y, f.pos.z + f.dir.z); sc.updateMatrixWorld(); sc.coordinateSystem = THREE.WebGPUCoordinateSystem; sc.updateProjectionMatrix(); const vp = new THREE.Matrix4().multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse).elements; for (let i = 0; i < 16; i++) g[32 + i] = vp[i]
    const F = this.far, a = F.org[F.front] || [0, 0, 0], o2 = F.org[1 - F.front] || a, rel = q => [q[0] - this.O[0], q[1] - this.O[1], q[2] - this.O[2]]
    // f0 is always texture 0: swap origins/blend instead of rebinding
    const A = F.front === 0 ? a : o2, B = F.front === 0 ? o2 : a; set(12, ...rel(A), F.front); if (F.win?.c) set(23, ...F.win.c, F.win.k, F.win.w); else set(23, 0, 0, 1, 0); set(13, ...rel(B), F.front === 0 ? F.blend : 1 - F.blend); if (F.blend >= 1) g[13 * 4 + 3] = F.front === 0 ? 1 : 0; set(14, F.active ? 1 : 0, F.ready ? 1 : 0, F.hemi, F.mode); set(15, ...e.walker)
    set(16, m[0] * tw, m[1] * tw, m[2] * tw, 0); set(17, m[4] * th, m[5] * th, m[6] * th, 0); set(18, -m[8], -m[9], -m[10], e.mist || 0); set(19, ...this.O, 0)
    const L = this.lamps, n = Math.min(MAX_LAMPS, L.length), nd = Math.min(n, L.near ?? this.t.lamps); set(20, n, nd, e.power, e.open || 0); set(120, ...(e.ghost || [0, 0, 0, 0])); { const j = e.plume; if (j) { const l = Math.hypot(...j.n); set(125, j.p[0] - this.O[0], j.p[1] - this.O[1], j.p[2] - this.O[2], j.k); set(126, j.n[0] / l, j.n[1] / l, j.n[2] / l, 0) } else set(125, 0, 0, 0, 0) } const dm = e.dome; if (dm) { set(121, ...dm.a); set(122, ...dm.b); set(123, ...dm.c); set(124, ...dm.d); if (this.sky9 !== dm.data) { this.sky9 = dm.data; g.set(dm.data, 130 * 4) } } else set(124, 0, 0, 0, 0); for (let i = 0; i < 4; i++) { const q = e.tanks?.[i], k = 288 + i * 2; if (q) { set(k, q.c[0] - this.O[0], q.top, q.c[1] - this.O[2], q.slosh); set(k + 1, q.fish, 1) } else set(k + 1, 0, 0) } const Y = this.beyond || []; set(21, e.desat, e.fade, e.under || 0, Y.length); Y.forEach((q, i) => { const k = 256 + i * 4; set(k, ...q.c0, 0); set(k + 1, q.lo[0] - this.O[0], q.lo[1], q.lo[2] - this.O[2], q.ax ? 1 : 0); set(k + 2, q.hi[0] - this.O[0], q.hi[1], q.hi[2] - this.O[2], 0); set(k + 3, ...q.c1, 0) }); set(22, ...e.sky, e.wade || 0)
    for (let i = 0; i < n; i++) { const l = L[i], k = LAMP0 + i * 4; set(k, l.p[0] - this.O[0], l.p[1], l.p[2] - this.O[2], l.i); set(k + 1, l.c[0], l.c[1], l.c[2], l.r); const [lo, hi] = reach(l); set(k + 2, lo[0] - this.O[0], lo[1], lo[2] - this.O[2], l.slot || 0); set(k + 3, hi[0] - this.O[0], hi[1], hi[2] - this.O[2], l.wait ? 0 : l.w ?? 1) }
    this.dev.queue.writeBuffer(this.gGPU, 0, g)
  }
  async photo(W, H) { // the picture just drawn, small, cut to W x H: four bytes a pixel. Read back from its own target, since a canvas cannot be read everywhere
    const r = this.r, C = this.canvas, k = Math.max(W / C.width, H / C.height), w = Math.ceil(C.width * k), h = Math.ceil(C.height * k), rt = new THREE.RenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: false }); rt.texture.colorSpace = THREE.SRGBColorSpace
    r.setRenderTarget(rt); this.qFin.render(r); r.setRenderTarget(null); const d = await r.readRenderTargetPixelsAsync(rt, 0, 0, w, h), st = Math.floor(d.length / h), o = new Uint8ClampedArray(W * H * 4), x0 = (w - W) >> 1, y0 = (h - H) >> 1; for (let y = 0; y < H; y++) o.set(d.subarray((y + y0) * st + x0 * 4, (y + y0) * st + (x0 + W) * 4), y * W * 4); rt.dispose(); return o
  }
  meter() { this.r.readRenderTargetPixelsAsync(this.lumRT, 0, 0, 16, 8).then(d => { let a = 0, w = 0; const st = d.length >> 3; for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const v = half(d, y * st + x * 4), k = 1 - Math.hypot((x - 7.5) / 9, (y - 3.5) / 5) * .6; if (isFinite(v)) { a += v * k; w += k } } if (w) this.lum = 2 ** (a / w) }).catch(() => {}).finally(() => { this.metering = false }) }
  render(dt) {
    this.preDraw?.(); this.inView(); const r = this.r, enc = this.dev.createCommandEncoder(); this.time += dt; this.frame++; const c = this.camera.position
    this.far.update(enc, [c.x + this.O[0], c.y + this.O[1], c.z + this.O[2]], dt); this.shade.update(enc, this.lamps, Math.min(this.lamps.length, this.lamps.near ?? this.t.lamps), this.O, this.frame); this.writeG(); { const k = this.lamps.findIndex(l => !l.brief); this.light.brief = k < 0 ? this.lamps.length : k } this.light.update(enc); this.dev.queue.submit([enc.finish()])
    const put = (rt, q) => { r.setRenderTarget(rt); q.render(r) }
    r.setClearColor(0x000000, 0)
    const cast = this.flash.power > 0 && this.t.shadow > 0; if (cast) { this.scene.overrideMaterial = this.shadowMat; r.setClearColor(0xffffff, 1); r.setRenderTarget(this.shadowRT); this.preShadow?.(); this.preLamp?.(this.shadowCam); this.pipe.lamp = true; r.render(this.scene, this.shadowCam); this.pipe.lamp = false; this.postShadow?.(); this.scene.overrideMaterial = null; r.setClearColor(0x000000, 0) }
    r.setRenderTarget(this.rt); this.pipe.on = true; this.scene.matrixWorldAutoUpdate = !(this.sure && cast); /* the lamp's pass has just worked out where everything is */ r.render(this.scene, this.camera); this.scene.matrixWorldAutoUpdate = true; this.pipe.on = false
    if (!this.t.glow) { if (!this.dull) { this.dull = true; for (const x of [this.b1, this.b2]) { r.setRenderTarget(x); r.clear() } } } else if (this.dull = false, this.glow) this.glow.run(this.rt, this.b1, this.b1b, this.b2, this.b2b); else { put(this.b1, this.qDown1); put(this.b1b, this.qH1); put(this.b1, this.qV1); put(this.b2, this.qDown2); put(this.b2b, this.qH2); put(this.b2, this.qV2) }
    if (this.frame % 20 === 0 && !this.metering) { put(this.lumRT, this.qLum); this.metering = true; this.meter() } put(this.out || null, this.qFin)
  }
}
