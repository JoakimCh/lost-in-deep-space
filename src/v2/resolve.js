// Puts a finished picture together from the small, shifted one just drawn and the finished one before it.

import { MOVERS } from './movers.js'
const alive = 'fn alive(a: f32) -> bool { return a > .25 && a < .75; }\n' // creatures, screens, mirrors: marked by renderer.js, they change without moving
const CODE = alive + /* wgsl */`
struct U { cam: vec4f, r: vec4f, u: vec4f, f: vec4f, cam1: vec4f, r1: vec4f, u1: vec4f, f1: vec4f, size: vec4f, j: vec4f, z: vec4f, shift: vec4f }; // now and before: eye, right, up, ahead | drawn and finished size | shift now and before | near, far, start over, how many moved | how far the origin moved, and whether a lamp jumped
@group(0) @binding(0) var<uniform> G: U; @group(0) @binding(1) var c: texture_2d<f32>; @group(0) @binding(2) var dep: texture_depth_2d; @group(0) @binding(3) var old: texture_2d<f32>; @group(0) @binding(4) var S: sampler; @group(0) @binding(5) var dep1: texture_depth_2d; @group(0) @binding(6) var c1: texture_2d<f32>; @group(0) @binding(8) var S1: sampler;
struct Mover { i0: vec4f, i1: vec4f, i2: vec4f, b0: vec4f, b1: vec4f, b2: vec4f, lo: vec4f, hi: vec4f, at: vec4f }; @group(0) @binding(7) var<uniform> MV: array<Mover, ${MOVERS}>; // see movers.js
fn far(d: f32) -> f32 { return G.z.x * G.z.y / (G.z.y - d * (G.z.y - G.z.x)); }
fn lit(v: vec3f) -> vec3f { let c = clamp(v, vec3f(0.), vec3f(.98)); return c / (1. - max(c.r, max(c.g, c.b))); } // the picture is stored squeezed
fn ycc(v: vec3f) -> vec3f { return vec3f(dot(v, vec3f(.25, .5, .25)), (v.r - v.b) * .5, dot(v, vec3f(-.25, .5, -.25))); }
fn rgb(v: vec3f) -> vec3f { let t = v.x - v.z; return vec3f(t + v.y, v.x + v.z, t - v.y); }
fn past(uv: vec2f) -> vec4f { // cubic, in five taps: a plain read would go a little softer with every step he takes
  let n = G.size.zw; let p = uv * n; let i = floor(p - .5) + .5; let f = p - i; let w0 = f * (-.5 + f * (1. - .5 * f)); let w1 = 1. + f * f * (-2.5 + 1.5 * f); let w2 = f * (.5 + f * (2. - 1.5 * f)); let w3 = f * f * (-.5 + .5 * f);
  let w12 = w1 + w2; let a = (i - 1.) / n; let b = (i + w2 / w12) / n; let e = (i + 2.) / n;
  var s = textureSampleLevel(old, S, b, 0.) * w12.x * w12.y; var w = w12.x * w12.y; s += textureSampleLevel(old, S, vec2f(a.x, b.y), 0.) * w0.x * w12.y; w += w0.x * w12.y; s += textureSampleLevel(old, S, vec2f(e.x, b.y), 0.) * w3.x * w12.y; w += w3.x * w12.y;
  s += textureSampleLevel(old, S, vec2f(b.x, a.y), 0.) * w12.x * w0.y; w += w12.x * w0.y; s += textureSampleLevel(old, S, vec2f(b.x, e.y), 0.) * w12.x * w3.y; w += w12.x * w3.y; return max(s / w, vec4f(0.));
}
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4. - 1., f32(i >> 1u) * 4. - 1., 0., 1.); }
@fragment fn main(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let out = G.size.zw; let uv = at.xy / out; let k = out / G.size.xy;
  let P = uv * G.size.xy + G.j.xy; let ic = vec2i(floor(P)); let top = vec2i(G.size.xy) - 1; var sum = vec4f(0.); var w = 0.; var best = 0.; var m1 = vec4f(0.); var m2 = vec4f(0.); var d = 1.; var live = false;
  for (var y = -1; y < 2; y++) { for (var x = -1; x < 2; x++) {
    let q = clamp(ic + vec2i(x, y), vec2i(0), top); let v = textureLoad(c, q, 0); let li = alive(v.a); live = live || li; let s = vec4f(ycc(v.rgb), select(v.a, 1., li)); let e = (vec2f(ic + vec2i(x, y)) + .5 - P) * k; let g = exp(-3. * dot(e, e)); sum += s * g; w += g; best = max(best, g); m1 += s; m2 += s * s;
  } }
  let now = sum / max(w, 1e-4); m1 /= 9.; let sd = sqrt(max(m2 / 9. - m1 * m1, vec4f(0.)));
  let near4 = textureGather(dep, S1, P / G.size.xy); d = min(min(near4.x, near4.y), min(near4.z, near4.w)); // the nearest: an edge moves with what is in front
  let z = far(d); let e = vec2f(uv.x * 2. - 1., 1. - uv.y * 2.); let at0 = vec4f(G.cam.xyz + (G.f.xyz + G.r.xyz * e.x + G.u.xyz * e.y) * z, 1.); var at1 = at0.xyz; var led = false; var by = false;
  for (var i = 0; i < i32(G.z.w); i++) { let w = MV[i].at; if (uv.x < w.x || uv.y < w.y || uv.x > w.z || uv.y > w.w) { continue; } by = true; let l = vec3f(dot(MV[i].i0, at0), dot(MV[i].i1, at0), dot(MV[i].i2, at0)); if (all(l > MV[i].lo.xyz) && all(l < MV[i].hi.xyz)) { at1 = vec3f(dot(MV[i].b0, at0), dot(MV[i].b1, at0), dot(MV[i].b2, at0)); led = true; break; } } // on something that moved: where was this point of it?
  let p = at1 + G.shift.xyz - G.cam1.xyz; let z1 = dot(p, G.f1.xyz); var uv1 = vec2f(dot(p, G.r1.xyz), -dot(p, G.u1.xyz)) / max(z1, .01) * .5 + .5;
  // was the same surface there a moment ago? Then what was found out about it holds, also the thin lines that fall between the pixels drawn this time. If not, something moved: nothing old may shine through
  let q1 = uv1 + G.j.zw / G.size.xy; let was = textureGather(dep1, S1, q1); let hits = dot(vec4f(1.), select(vec4f(0.), vec4f(1.), abs(vec4f(far(was.x), far(was.y), far(was.z), far(was.w)) - z1) < vec4f(.02 + z1 * .04)));
  let a1 = textureGather(3, c1, S1, q1); live = live || any((a1 > vec4f(.25)) & (a1 < vec4f(.75)));
  let gone = by && any(vec4f(far(was.x), far(was.y), far(was.z), far(was.w)) < vec4f(z1 * .96 - .02)); // something in front of it has just left
  let go = saturate(length((uv1 - uv) * out) * 2.); var t = select(select(1., select(mix(.15, 1., go), 1., gone), hits > .5), mix(.08, .25, go), hits > 3.5); var moved = hits < .5;
  if (moved && !by && !live && all(vec4f(far(was.x), far(was.y), far(was.z), far(was.w)) > vec4f(z1))) { t = .25; moved = false; } // nearer than anything seen here last time, and nothing here moves: a thread or an edge that fell between the pixels then
  // at an edge, and on the move, only what fits
  var h: vec4f; if (length((uv1 - uv) * out) < .02) { h = textureLoad(old, vec2i(at.xy), 0); } else { h = past(uv1); } h = vec4f(ycc(h.rgb), h.a);
  if (live) { t = select(1., .35, led && hits > .5); } // legs swing on their own, but the body they hang on is followed
  if (G.shift.w > .5 && hits > .5 && !live) { // the same spot in another light, a shot or a lamp that flickers: what is known about it is still true, only brighter or darker
    let px = .8 / G.size.xy; let l0 = lit((textureSampleLevel(c1, S, q1 + px, 0.) + textureSampleLevel(c1, S, q1 - px, 0.) + textureSampleLevel(c1, S, q1 + vec2f(px.x, -px.y), 0.) + textureSampleLevel(c1, S, q1 + vec2f(-px.x, px.y), 0.)).rgb * .25);
    let gain = clamp((lit(rgb(m1.xyz)) + .0005) / (l0 + .0005), vec3f(.02), vec3f(50.)); let lg = abs(log2(gain)); let on = smoothstep(.8, 1.4, max(lg.r, max(lg.g, lg.b)));
    if (on > 0.) { let c2 = lit(rgb(h.xyz)) * mix(vec3f(1.), gain, on); h = vec4f(ycc(c2 / (1. + max(c2.r, max(c2.g, c2.b)))), h.a); }
  }
  let mv = length((uv1 - uv) * out); let gam = mix(1.75, 1.25, saturate(mv * .5)); let c1 = clamp(h, min(m1 - sd * gam, now), max(m1 + sd * gam, now));
  let calm = !by && !live && !moved && G.shift.w < .5; // nothing moves here and no lamp jumped: standing still, a bright thread that is missing this time only fell between the pixels
  t = max(t, smoothstep(.3, .9, abs(h.x - c1.x) / (m1.x + .01)) * select(1., go, calm)); let kept = mix(h, c1, t); // light may change too, and things may turn on the spot: far from what is seen now is never kept
  var al = .012 + .13 * best; if (moved) { al = max(al, .5); } if (G.z.z > .5 || any(uv1 < vec2f(0.)) || any(uv1 > vec2f(1.)) || z1 < .02) { al = 1.; }
  let r = mix(kept, now, al); return vec4f(clamp(rgb(r.xyz), vec3f(0.), vec3f(.99)), clamp(r.w, 0., 1.));
}`
export class Resolve {
  constructor(device) { this.device = device; const module = device.createShaderModule({ code: CODE, label: 'resolve' }); this.pipe = device.createRenderPipeline({ label: 'resolve', layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'main', targets: [{ format: 'rgba16float' }] } }); this.S = device.createSampler({ magFilter: 'linear', minFilter: 'linear' }); this.S1 = device.createSampler({ magFilter: 'nearest', minFilter: 'nearest' }); this.ub = device.createBuffer({ size: 192, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }); this.i = 0; this.mb = device.createBuffer({ size: MOVERS * 144, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }); this.u = new Float32Array(48); this.bg = [] }
  size(w, h) { const U = GPUTextureUsage; this.tex?.forEach(t => t.destroy()); this.n = [w, h]; this.bg = []; return this.tex = [0, 1].map(() => this.device.createTexture({ size: [w, h], format: 'rgba16float', usage: U.TEXTURE_BINDING | U.RENDER_ATTACHMENT | U.COPY_SRC })) }
  go(col, dep, col1, dep1, { movers, light, view: v, last: l, j, j1, size, near, far, cut }) { // returns which of the two now holds the picture
    const i = this.i = 1 - this.i, u = this.u, sq = a => { const k = 1 / (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); return a.map(x => x * k) }
    u.set(v.p, 0); u.set(v.r, 4); u.set(v.u, 8); u.set(v.f, 12); u.set(l.p, 16); u.set([...v.O.map((x, a) => x - l.O[a]), light ? 1 : 0], 44); u.set(sq(l.r), 20); u.set(sq(l.u), 24); u.set(l.f, 28); u.set([...size, ...this.n], 32); u.set([...j, ...j1], 36); u.set([near, far, cut ? 1 : 0, movers.n], 40); if (movers.n) this.device.queue.writeBuffer(this.mb, 0, movers.data); this.device.queue.writeBuffer(this.ub, 0, u)
    let b = this.bg[i]; if (!b || b.col !== col || b.dep !== dep || b.dep1 !== dep1 || b.col1 !== col1) b = this.bg[i] = { col, dep, dep1, col1, to: this.tex[i].createView(), g: this.device.createBindGroup({ layout: this.pipe.getBindGroupLayout(0), entries: [{ buffer: this.ub }, col.createView(), dep.createView(), this.tex[1 - i].createView(), this.S, dep1.createView(), col1.createView(), { buffer: this.mb }, this.S1].map((resource, binding) => ({ binding, resource })) }) }
    const enc = this.device.createCommandEncoder(); const p = enc.beginRenderPass({ label: 'resolve', colorAttachments: [{ view: b.to, loadOp: 'clear', storeOp: 'store' }] }); p.setPipeline(this.pipe); p.setBindGroup(0, b.g); p.draw(3); p.end(); this.device.queue.submit([enc.finish()]); return i
  }
}
