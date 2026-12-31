// "Far memory": everything outside the ship (its own hull, the sky behind it) is never rendered per frame.
// A compute pass ray-marches a signed-distance world a few tiles at a time into a panorama that stores
// colour + distance. Each screen pixel then *remembers* it: a couple of texture fetches with parallax correction.
import { LIB } from './lib.js'
import { computePass } from '../lib/gpu.js'

const FAR = LIB + /* wgsl */ `
  // org.xyz abs, hemi | tile xy px, size, zoom | free, looks so far, jitter xy, or the middle of the zoomed piece
  struct FU { org: vec4f, tile: vec4f, inf: vec4f } ;
  @group(0) @binding(0) var<uniform> U: FU;
  @group(0) @binding(1) var N3: texture_3d<f32>;
  @group(0) @binding(2) var S: sampler;
  @group(0) @binding(3) var A: texture_2d_array<f32>;
  @group(0) @binding(4) var o: texture_storage_2d<rgba16float, write>;
  @group(0) @binding(5) var was: texture_2d<f32>;
  fn ns(p: vec3f) -> vec4f { return textureSampleLevel(N3, S, p / 32., 0.); }
  fn box3(p: vec3f, b: vec3f) -> f32 {
    let q = abs(p) - b;
    return length(max(q, vec3f(0.))) + min(max(q.x, max(q.y, q.z)), 0.);
  }
  fn md(x: f32, m: f32) -> f32 { return x - m * floor(x / m); }
  fn small(p: vec3f) -> vec2f {
    // the planned ship from outside: one plain wall with plates and trunks on it, now and then a housing, a mast or a rail of handholds. Nothing larger than a deck or two
    let az = abs(p.z);
    let s = select(0., 100., p.z > 0.);
    let c1 = hash2(floor(p.xy / vec2f(12., 9.)) + s);
    let c2 = hash2(floor(p.xy / vec2f(4., 4.5)) + s + 31.);
    var r = vec2f((az - 335.6 - .3 * step(.6, c1) - .22 * step(.75, c2)) * .8, 1.);
    r.x = max(r.x, max(p.y - 42., -p.y - 3.));
    let c = floor(p.x / 34.);
    let h = hash2(vec2f(c, s));
    let g = hash2(vec2f(c, s + 9.));
    let l = vec3f(md(p.x, 34.) - 17. - (g - .5) * 12., p.y - 3. - g * 34., az - 336.);
    let b = min(box3(l, vec3f(2. + 3. * h, 1.1 + g, .8 + 1.9 * h)) - .15,
      box3(l - vec3f(0., 2.2, 0.), vec3f(6. + 5. * g, .22, .55)));
    if (b < r.x) { r = vec2f(b, 2.); }
    if (h > .45) {
      let m = max(length(vec2f(l.x - 6., l.y - 1.)) - .09, az - 336. - 7. * h);
      let d = min(m, length(vec3f(l.x - 6., l.y - 1., l.z - 7. * h)) - .22);
      if (d < r.x) { r = vec2f(d, 2.); }
    }
    {
      let q = vec3f(md(p.x, 1.5) - .75, md(p.y, 13.5) - 1.1, az - 336.55);
      let d = min(length(q.yz) - .035, box3(q - vec3f(0., 0., -.25), vec3f(.03, .03, .28)));
      if (d < r.x) { r = vec2f(max(d, abs(p.y - 20.) - 21.), 2.); }
    }
    return r;
  }
  @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) gid: vec3u) {
    let px = vec2f(gid.xy) + U.tile.xy;
    let size = U.tile.z;
    let hemi = U.org.w;
    let ro = U.org.xyz;
    let zk = U.tile.w;
    let rd = octD(select((px + .5 + U.inf.zw) / size, ((px + .5) / size - .5) / max(zk, 1.) + U.inf.zw, zk > 1.),
      hemi);
    let pxa = 2.2 / size / max(zk, 1.);
    var t = .5;
    var m = vec2f(0.);
    var hit = false;
    let mx = 2600.;
    t = max((338.5 - abs(ro.z)) / max(abs(rd.z), 1e-4), .5);
    let near_ = zk > 1.;
    let N = select(165, 260, near_);
    let stp = select(.9, .55, near_);
    for (var i = 0; i < N; i++) {
      m = small(ro + rd * t);
      if (m.x < pxa * t * .6 + .004) {
        hit = true;
        break;
      }
      t += max(m.x * stp, .02);
      if (t > mx) { break; }
    }
    var c = vec3f(0.);
    let p = ro + rd * t;
    if (hit) {
      let e = max(.03, t * pxa * 1.2);
      let k = vec2f(1., -1.);
      let n = normalize(k.xyy * small(p + k.xyy * e).x + k.yyx * small(p + k.yyx * e).x + k.yxy *
        small(p + k.yxy * e).x + k.xxx * small(p + k.xxx * e).x);
      let ao = clamp(.3 + small(p + n * 4.).x / 6., .2, 1.);
      // real baked materials, dominant-axis projected, plus large-scale weathering
      let an = abs(n);
      var tv = p.xy;
      if (an.x > an.y && an.x > an.z) { tv = p.zy; } else if (an.y > an.z) { tv = p.xz; }
      let lod = clamp(log2(t * pxa * 1024. / 6.), 0., 8.);
      let big = ns(p * .045);
      let med = ns(p * .3);
      let strk = ns(vec3f(p.x * .5, p.y * .02, p.z * .5));
      let id = i32(m.y);
      var alb: vec3f;
      var em = vec3f(0.);
      let L0 = select(0, 1, id == 2);
      let a = textureSampleLevel(A, S, tv / 6., L0, lod).rgb;
      let ru = textureSampleLevel(A, S, tv / 7., 2, lod).rgb;
      let cell = floor(p.xy / vec2f(8., 4.5));
      let hc = hash2(cell + 3.);
      alb = a * mix(vec3f(.8, .78, .7), vec3f(.45, .6, .62), hc) * (.5 + .6 * hash2(floor(p.xy / vec2f(24., 18.))));
      if (id == 2) { alb = a * 1.3; }
      alb = mix(alb, ru, smoothstep(.38, .62, big.x * .5 + strk.y * .5 + (med.x - .5) * .3));
      alb *= mix(1., .35, smoothstep(.45, .7, strk.x) * (1. - an.y));
      if (id == 2) {
        // what sticks out of the hull is close enough to be looked at: plates in staggered rows, a rib now and then, rust running down from the seams, a few panes
        let sz = vec2f(4.8, 2.4);
        let row = floor(tv.y / sz.y);
        let u = vec2f(tv.x / sz.x + .37 * row, tv.y / sz.y);
        let pc = floor(u) + 60. * an.x;
        let f = fract(u);
        let e2 = min(f, 1. - f) * sz;
        let wd = t * pxa;
        let far_ = clamp(.09 / wd, 0., 1.);
        alb *= mix(1., .62 + .7 * hash2(pc + 5.), .5 + .5 * far_);
        alb = mix(alb, ru * .8, smoothstep(.5, .0, 1. - f.y) *
          smoothstep(.45, .75, ns(vec3f(tv.x * 1.6, row * 3., 4.)).x) * .6 * far_);
        alb *= 1. - .8 * far_ * (1. - smoothstep(.035, .06 + wd, min(e2.x, e2.y)));
        let rv = abs(fract(tv * 2.5) - .5) / 2.5;
        alb *= 1. + .5 * clamp(.03 / wd, 0., 1.) * (1. - smoothstep(.02, .035 + wd, length(rv))) *
          step(min(e2.x, e2.y), .2);
        let rb = abs(fract(tv.x / 14.4) - .5) * 14.4;
        alb *= 1. - .55 * (1. - smoothstep(.22, .26 + wd, rb)) + .5 *
          (1. - smoothstep(.03, .06 + wd, abs(rb - .24)));
        if (an.y < .5 && fract(row / 3.) < .1 && rb > .6) {
          let pw = abs(f - vec2f(.5, .55)) * sz - vec2f(.42, .3);
          let ed = max(pw.x, pw.y);
          let on = step(.95, hash2(pc + 31.));
          alb *= mix(1., .3, 1. - smoothstep(.06, .1 + wd, ed));
          em = mix(vec3f(1., .62, .3), vec3f(.6, .85, 1.), step(.985, hash2(pc + 31.))) * on *
            (1. - smoothstep(-.02, .03 + wd, ed)) * 1.3 * step(.06, abs(f.x - .5) * sz.x);
        }
      }
      let sd = normalize(vec3f(-.80, .52, .20 * sign(p.z)));
      var sh = 1.;
      {
        var tt = 2.;
        for (var i = 0; i < 26; i++) {
          let h = small(p + n * .6 + sd * tt).x;
          sh = min(sh, 9. * h / tt);
          tt += clamp(h, 1.5, 60.);
          if (h < .05 || tt > 700.) { break; }
        }
        sh = clamp(sh, 0., 1.);
      }
      let w = fract(p.xy / vec2f(4., 4.5));
      let wc = floor(p.xy / vec2f(4., 4.5));
      let h = hash2(wc + 13. + sign(p.z));
      if (id == 1 && an.z > .8) {
        let in_ = step(.3, w.x) * step(w.x, .7) * step(.4, w.y) * step(w.y, .65);
        let on = step(.988, h);
        em = vec3f(1., .62, .3) * in_ * on * 1.6;
        alb *= 1. - in_ * .6;
      }
      c = alb * (vec3f(.62, .7, .85) * max(dot(n, sd), 0.) * sh * 2.4 + vec3f(.016, .021, .030) * ao) + em;
    }
    if (!hit) {
      // the sky itself: the galaxy edge on, its dust, and one cloud on either side of the ship
      let wp_ = rd + (vec3f(ns(rd * 4. + 2.).x, ns(rd * 4. + 9.).y, ns(rd * 4. + 17.).z) - .5) * .30;
      let f1 = ns(wp_ * 6.).x * .5 + ns(wp_ * 13. + 5.).y * .27 + ns(wp_ * 28. + 11.).z * .15 +
        ns(wp_ * 60. + 3.).x * .08;
      let f2 = ns(wp_ * 7. + 21.).z * .5 + ns(wp_ * 15. + 8.).x * .28 + ns(wp_ * 33. + 1.).y * .22;
      let b = dot(rd, normalize(vec3f(.46, .88, .08 * sign(rd.z)))) + (f1 - .5) * .10;
      let band = exp(-b * b * 22.);
      let lane = exp(-pow((b + (f2 - .5) * .34) * 11., 2.)) * smoothstep(.30, .62, f2);
      let core = exp(-(1. - dot(rd, normalize(vec3f(-.62, .30, sign(rd.z))))) * 7.);
      c = vec3f(.0016, .0019, .0030) + mix(vec3f(.020, .021, .026), vec3f(.075, .055, .036), core) * band *
        (.45 + 1.1 * f1) * (1. - lane * .88);
      let nd = 1. - dot(rd, normalize(vec3f(.46, .10, sign(rd.z))));
      let g = exp(-nd * 16.);
      let f = smoothstep(.36, .80, f2 * .75 + g * .22);
      let hue = select(vec3f(.012, .040, .050), vec3f(.060, .013, .016), rd.z > 0.);
      c += (hue + vec3f(.03, .022, .02) * f * g) * f * g * 1.5 * smoothstep(.25, .6, f1);
    }
    var res = vec4f(min(c, vec3f(30.)), select(6e4, t, hit));
    if (U.inf.y > .5) {
      let w = textureLoad(was, vec2i(px), 0);
      let k = U.inf.y; // each new look is averaged into the ones before, gently where it is bright
      let a = w.rgb / (1. + w.rgb);
      let b = res.rgb / (1. + res.rgb);
      let m = min(mix(a, b, 1. / (k + 1.)), vec3f(.97));
      res = vec4f(m / (1. - m), w.a);
    }
    textureStore(o, vec2u(px), res);
  }
`

const LOOKS = 9

const octE = (d, h) => {
  const z = Math.max(d[2] * h, 0)
  const s = Math.abs(d[0]) + Math.abs(d[1]) + z + 1e-5
  return [(d[0] + d[1]) / s / 2 + .5, (d[0] - d[1]) / s / 2 + .5]
}

export class FarMemory {
  constructor(device, noiseTex, arrA, size, tilesPerFrame) {
    this.device = device
    this.size = size
    this.tpf = tilesPerFrame
    const U = GPUTextureUsage
    this.T = tilesPerFrame < 1 ? 64 : 128 /* smaller pieces where one of them is already felt */
    this.nt = size / this.T
    this.due = 0
    this.tex = [0, 1].map(() =>
      device.createTexture({ size: [size, size], format: 'rgba16float', usage: U.TEXTURE_BINDING | U.STORAGE_BINDING })
    )
    this.pass = computePass(device, FAR, 'far')
    const s = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat',
      magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' })
    this.ub = Array.from({ length: 16 },
      () => device.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }))
    this.bg = this.tex.map((t, i) =>
      this.ub.map(b =>
        this.pass.bind([{ buffer: b }, noiseTex.createView(), s, arrA.createView(), t.createView(),
          this.tex[1 - i].createView()])
      )
    )
    this.looks = 0
    this.k = 0
    this.front = 0
    this.org = [null, null]
    this.next = 0
    this.blend = 1
    this.active = false
    this.hemi = 0
    this.off = 0
    this.order = [...Array(this.nt * this.nt).keys()].sort((a, b) => this.dc(a) - this.dc(b))
    this.busy = false
  }

  // centre tiles first
  dc(i) {
    const n = this.nt
    const c = (n - 1) / 2
    return Math.hypot(i % n - c, (i / n | 0) - c)
  }

  // off: added to z, so that the wall he looks out through lies where the painted hull has its wall (336)
  set(active, hemi, off = 0) {
    if (active && (!this.active || hemi !== this.hemi || off !== this.off)) {
      this.org = [null, null]
      this.next = 0
      this.busy = false
    }
    this.active = active
    this.hemi = hemi
    this.off = off
  }

  // in one picture. tpf counts pieces of 128 dots, whatever size they have here
  get pieces() {
    const n = this.tpf * (128 / this.T) ** 2
    return n < 1 ? n : Math.min(16, n)
  }

  // Through a telescope: the spare picture is spent on the small piece he looks at, so it starts soft and comes into
  // focus. aim = { d: direction, half: half the opening, as a tangent }
  peek(enc, p, dt) {
    const e = octE(this.aim.d, this.hemi)
    const half = this.aim.half * .5
    const k = Math.max(1.01, .5 / (half * 1.9))
    const W = this.win ||= { c: null, k, n: 1e9, w: 0, last: e, org: [...p] }
    const off = c => Math.max(Math.abs(e[0] - c[0]), Math.abs(e[1] - c[1]))
    const fast = off(W.last) / Math.max(dt, .001)
    W.last = e
    if (!W.c || off(W.c) > half * (W.n < this.order.length ? 1 : .55) && fast < half * 1.2) { W.next = e }
    if (W.next) {
      W.w = Math.max(0, W.w - dt * 6)
      if (W.w > 0) return
      W.c = W.next
      W.next = null
      W.k = k
      W.n = 0
      W.org = [...p]
    }
    if (W.n >= this.order.length) {
      W.w = Math.min(1, W.w + dt * 2)
      return
    }
    const back = 1 - this.front
    for (let i = 0; i < Math.min(16, Math.max(1, this.pieces * 2)) && W.n < this.order.length; i++) {
      const q = this.order[W.n++]
      this.device.queue.writeBuffer(this.ub[i], 0,
        new Float32Array([W.org[0], W.org[1], W.org[2] + this.off, this.hemi, (q % this.nt) * this.T,
          (q / this.nt | 0) * this.T, this.size, W.k, 0, 0, ...W.c]))
      this.pass.go(enc, this.bg[back][i], this.T / 8, this.T / 8)
    }
  }

  // While he walks, the picture is painted from the spot he will have reached by the time it is halfway through being
  // shown. Along the ship only
  ahead(p) {
    const w = this.vel
    const T = 1.5 * (this.order.length / this.pieces * this.beat + .4)
    const fast = Math.hypot(w[0], w[2]) > 7
    const m = fast ? 40 : 4
    const d = [w[0] * T, 0, 0]
    const l = Math.hypot(...d)
    if (l < .3) return [...p]
    const k = Math.min(1, m / l)
    return [p[0] + d[0] * k, p[1], p[2]]
  }

  update(enc, p, dt) {
    if (!this.active) {
      this.at = null
      return
    }
    {
      const a = this.at
      const w = this.vel ||= [0, 0, 0]
      const k = Math.min(1, dt * 5)
      if (dt > 0) {
        for (let i = 0; i < 3; i++) {
          const s = a ? (p[i] - a[i]) / dt : 0
          w[i] += ((Math.abs(s) > 40 ? 0 : s) - w[i]) * k
        }
        this.at = [...p]
        this.beat = (this.beat || dt) + (dt - (this.beat || dt)) * .1
      }
    }
    if (this.aim && this.hemi && this.org[this.front]) {
      this.busy = false
      this.blend = 1
      return this.peek(enc, p, dt)
    }
    if (this.win) {
      this.win = null
      this.busy = false
    }
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt * 2.5)
      if (this.blend < 1) return
    }
    const back = 1 - this.front
    const cur = this.org[this.front]
    // standing still, the picture is painted again and again from the same spot, a hair to the side each time: the
    // longer he looks, the clearer it gets
    const still = cur && Math.hypot(p[0] - cur[0], p[1] - cur[1], p[2] - cur[2]) < .6
    if (this.busy && this.k && !still) this.busy = false
    // nobody sees it: old, but near enough
    if (this.rest && cur && !(this.busy && !this.k) && Math.hypot(p[0] - cur[0], p[1] - cur[1], p[2] - cur[2]) < 6) {
      this.busy = false
      return
    }
    if (!this.busy) {
      if (still && this.looks >= LOOKS) return
      this.busy = true
      this.next = 0
      this.k = still ? this.looks : 0
      this.org[back] = still ? [...cur] : this.ahead(p)
      const q = this.k
      this.j = q ? [(q * .754878) % 1 - .5, (q * .56984) % 1 - .5] : [0, 0]
    }
    const o = this.org[back]
    this.due = Math.min(16, this.due % 1 + this.pieces)
    for (let i = 0; i < Math.floor(this.due) && this.next < this.order.length; i++) {
      const k = this.order[this.next++]
      this.device.queue.writeBuffer(this.ub[i], 0,
        new Float32Array([o[0], o[1], o[2] + this.off, this.hemi, (k % this.nt) * this.T, (k / this.nt | 0) * this.T,
          this.size, 0, 0, this.k, ...this.j]))
      this.pass.go(enc, this.bg[back][i], this.T / 8, this.T / 8)
    }
    if (this.next >= this.order.length) {
      this.busy = false
      this.looks = this.k + 1
      this.front = back
      this.blend = cur ? 0 : 1
    }
  }

  get ready() {
    return !!this.org[this.front]
  }
}
