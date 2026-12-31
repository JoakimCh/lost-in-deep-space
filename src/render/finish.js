// From what was drawn to what he sees: the glow round bright things, how bright it is, and the finished picture with
// its colours, grain, and space behind every window.
import { Pass, Target, readBack, sampler } from '../lib/gpu.js'
import { fromHalf } from '../lib/maths.js'
import { LIB, GL_DRAW, NUMBERS } from './lib.js'

// Smoothing without extra samples: where neighbours differ, the picture is averaged along the edge, never across it.
// Takes the place of the sharpening there
const SOFT = `
  let W = vec3f(.3, .6, .1);
  let g = vec2f(dot(n1 - n2, W), dot(n3 - n4, W));
  let m = length(g);
  if (m > .035) {
    let t = vec2f(-g.y, g.x) / m / vec2f(textureDimensions(t));
    let e = (textureSampleLevel(t0, s, uv + t * .55, 0.).rgb + textureSampleLevel(t0, s, uv - t * .55, 0.).rgb) *
      .3 + (textureSampleLevel(t0, s, uv + t * 1.6, 0.).rgb + textureSampleLevel(t0, s, uv - t * 1.6, 0.).rgb) * .2;
    c = mix(c, hdr(e), smoothstep(.035, .1, m));
  }
`
  .replace(/\bt\b/g, 'k9').replace(/\bt0\b/g, 't').replace('textureDimensions(k9)', 'textureDimensions(t)')
// Edges: Calm. Less sharpening, no colour fringe, and a wider reach along the edge from a smaller difference on. Fewer
// dots blink when he turns, for a slightly softer picture
const CALM = `
  let W = vec3f(.3, .6, .1);
  let g = vec2f(dot(n1 - n2, W), dot(n3 - n4, W));
  let m = length(g);
  if (m > .025) {
    let along = vec2f(-g.y, g.x) * (.95 / m) / vec2f(textureDimensions(t));
    let e = (textureSampleLevel(t, s, uv + along, 0.).rgb + textureSampleLevel(t, s, uv - along, 0.).rgb) * .5;
    c = mix(c, hdr(e), smoothstep(.025, .085, m));
  }
`
const HDR = `fn hdr(c: vec3f) -> vec3f { return c / max(1. - max(c.r, max(c.g, c.b)), .016); }`
const DOWN = `
  fn down(t: texture_2d<f32>, s: sampler, uv: vec2f, k: f32) -> vec4f {
    let p = 1. / vec2f(textureDimensions(t));
    var c = vec3f(0.);
    for (var y = -1.5; y < 2.; y += 1.) {
      for (var x = -1.5; x < 2.; x += 1.) {
        var v = textureSampleLevel(t, s, uv + vec2f(x, y) * p * 1.6, 0.).rgb;
        if (k > .5) { v = min(hdr(v), vec3f(24.)); }
        c += v;
      }
    }
    c /= 16.;
    let l = max(c.r, max(c.g, c.b));
    return vec4f(c * mix(1., max(l - .55, 0.) / max(l, 1e-4), k), 1.);
  }
`
// how bright is it really: a handful of numbers, read back a few times a second
const METER = `
  fn meter(uv: vec2f) -> vec4f {
    var m = 0.;
    for (var y = 0; y < 4; y++) {
      for (var x = 0; x < 4; x++) {
        let c = hdr(textureSampleLevel(t, s, uv + (vec2f(f32(x), f32(y)) - 1.5) / vec2f(64., 32.), 0.).rgb);
        m += log2(dot(c, vec3f(.2126, .7152, .0722)) + .0002);
      }
    }
    return vec4f(m / 16.);
  }
`
const BLUR = `
  fn blur(t: texture_2d<f32>, s: sampler, uv: vec2f, d: vec2f) -> vec4f {
    let p = d / vec2f(textureDimensions(t));
    var c = textureSampleLevel(t, s, uv, 0.).rgb * .16;
    var w = array<f32, 5>(.15, .12, .08, .045, .025);
    for (var i = 1; i < 6; i++) {
      let o = p * f32(i) * 1.5;
      c += (textureSampleLevel(t, s, uv + o, 0.).rgb + textureSampleLevel(t, s, uv - o, 0.).rgb) * w[i - 1];
    }
    return vec4f(c, 1.);
  }
`
// red and blue drift apart towards the corners, as in a lens
const FRINGE = 'vec3f(textureSampleLevel(t, s, uv + ca, 0.).r, a.g, textureSampleLevel(t, s, uv - ca, 0.).b)'

const FINAL = `
  fn fin(uv0: vec2f) -> vec4f {
    let q = uv0 - .5;
    let un = gl(21).z;
    let uv = uv0 + un * vec2f(sin(uv0.y * 9. + gl(0).w * 1.1), cos(uv0.x * 7. + gl(0).w * .9)) * .0045 *
      smoothstep(.5, .4, max(abs(q.x), abs(q.y)));
    let ca = q * dot(q, q) * .010;
    let a = textureSampleLevel(t, s, uv, 0.);
    var c = ${FRINGE};
    {
      let p = .8 / vec2f(textureDimensions(t));
      let n1 = textureSampleLevel(t, s, uv + vec2f(p.x, 0.), 0.).rgb;
      let n2 = textureSampleLevel(t, s, uv - vec2f(p.x, 0.), 0.).rgb;
      let n3 = textureSampleLevel(t, s, uv + vec2f(0., p.y), 0.).rgb;
      let n4 = textureSampleLevel(t, s, uv - vec2f(0., p.y), 0.).rgb; // crisper, never beyond what is already there
      let lo = min(a.rgb, min(min(n1, n2), min(n3, n4)));
      let hi = max(a.rgb, max(max(n1, n2), max(n3, n4)));
      c = hdr(clamp(c + (a.rgb - (n1 + n2 + n3 + n4) * .25) * .9, lo, hi));
      /*soft*/
    }
    let g12 = gl(12);
    let g13 = gl(13);
    let g14 = gl(14);
    let time = gl(0).w;
    if (a.a < .999 && g14.x > .5) {
      let e = uv * 2. - 1.;
      let d = normalize(gl(18).xyz + gl(16).xyz * e.x - gl(17).xyz * e.y);
      let cam = gl(0).xyz;
      var far = vec3f(0.);
      if (g14.y > .5) {
        var fa = vec4f(0.);
        // at either end only one painting counts, and the other may be half made: reading it cost a fifth of a picture
        // on the bridge and left black patches
        if (g13.w > 0.) {
          fa = recall(f0, s, cam - g12.xyz, d, g14.z, time);
          far = fa.rgb;
        }
        // from one painting to the next: softly where both show the same thing, in one step where one has a near edge
        // and the other what is behind it, or he sees it twice
        if (g13.w < 1.) {
          let fb = recall(f1, s, cam - g13.xyz, d, g14.z, time);
          far = fb.rgb;
          if (g13.w > 0.) {
            let same = smoothstep(.3, .1, abs(log((fa.a + .1) / (fb.a + .1))));
            far = mix(fb.rgb, fa.rgb, mix(step(.5, g13.w), g13.w, same));
          }
        }
        let g23 = gl(23);
        if (g23.w > 0.) {
          var q: vec4f;
          if (g12.w > .5) {
            q = narrow(f0, s, d, g14.z, time, g23);
          } else {
            q = narrow(f1, s, d, g14.z, time, g23);
          }
          far = mix(far, q.rgb, q.a);
        }
      }
      let fg = textureSampleLevel(fog, fs, vec3f(uv, .97), 0.);
      c = mix(far * mix(fg.a, 1., .35) + fg.rgb * .4, c, a.a);
    }
    c += textureSampleLevel(b1, s, uv, 0.).rgb * .30 + textureSampleLevel(b2, s, uv, 0.).rgb * .22;
    let g6 = gl(6);
    let vit = gl(21);
    c *= g6.z * (1. - dot(q, q) * 1.15);
    let lum = dot(c, vec3f(.2126, .7152, .0722));
    // under water, and darker still in the bilges
    c = mix(vec3f(lum), c, .92 - vit.x * .5) * mix(vec3f(1.), vec3f(.5, .95, .82) * (1. - 1.1 * dot(q, q)), un) *
      (1. - .55 * smoothstep(.7, 1., un));
    // AgX-like curve: long shoulder, muted highlights
    let x = max(c, vec3f(0.));
    c = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14);
    c = mix(c, c * c * (3. - 2. * c), .55);
    c *= mix(vec3f(.93, 1.02, 1.03), vec3f(1.03, 1., .95), smoothstep(.0, .5, lum));
    c *= 1. - vit.y;
    c = pow(clamp(c, vec3f(0.), vec3f(1.)), vec3f(1. / 2.2));
    let gr = hash2(floor(uv * vec2f(textureDimensions(t))) + fract(time * 13.7) * 61.) - .5;
    c += gr * (.012 + .03 * lum * (1. - min(lum, .8)));
    return vec4f(c, 1.);
  }
`

const RECALL = `
  fn stars(d: vec3f) -> vec3f {
    var c = vec3f(0.);
    for (var k = 0; k < 2; k++) {
      let s = 90. + f32(k) * 130.;
      let p = d * s;
      let i = floor(p);
      let h = hash1(i + f32(k) * 7.);
      if (h > .982) {
        let o = vec3f(hash1(i + 3.), hash1(i + 5.), hash1(i + 9.)) * .6 + .2;
        let q = normalize(i + o);
        let a = 1. - dot(q, d);
        let m = pow(hash1(i + 17.), 14.) * 5. + .05;
        c += mix(vec3f(1., .75, .55), vec3f(.7, .85, 1.), hash1(i + 23.)) * m * smoothstep(.0000022, .0000002, a) *
          1.8;
      }
    }
    return c;
  }
  fn nearStars(d: vec3f, time: f32) -> vec3f {
    // the ship makes way towards +x: stars close by slide aft, each shell further out slower, the rest stand still. The
    // shells are tubes round the ship: seen from bow or stern they would crowd together, so there most are left out
    // (keep)
    let r = max(length(d.yz), .04);
    let th = atan2(d.y, d.z) / 6.2831853 + .5;
    var c = vec3f(0.);
    for (var k = 0; k < 3; k++) {
      let P = array<f32, 3>(48., 24., 12.)[k];
      let nt = array<f32, 3>(26., 34., 46.)[k];
      let p = vec2f(d.x / r * 4. + time * P / 3600., th * nt);
      let i = floor(p);
      let q = vec3f(i.x - P * floor(i.x / P), i.y, f32(k) * 9. + 3.);
      let few = array<f32, 3>(.90, .84, .76)[k];
      let rank = (hash1(q) - few) / (1. - few);
      if (rank > 0.) {
        let o = vec2f(hash1(q + 5.), hash1(q + 11.)) * .6 + .2;
        let along = (i.x + o.x - time * P / 3600.) / 4.;
        let sr = 1. / sqrt(1. + along * along);
        let keep = smoothstep(0., .12, min(1.12, 1.3 * sr * sr * sr) - rank);
        let e = (p - i - o) * vec2f(r * r / 4., r * 6.2831853 / nt);
        let a = length(e);
        let m = array<f32, 3>(3.4, 1.7, .9)[k] * (.35 + hash1(q + 17.));
        let t = hash1(q + 23.);
        let col = mix(vec3f(1., .55, .25), mix(vec3f(1., .92, .8), vec3f(.6, .78, 1.), t), smoothstep(.12, .4, t));
        c += col * m * keep * (exp(-a * a / .0000045) * 1.4 + .05 * exp(-a / .007));
      }
    }
    return c;
  }
  fn soft(f: texture_2d<f32>, s: sampler, e: vec2f, n: vec2f) -> vec3f {
    // cubic B-spline in four taps: the panorama lies at 45 degrees to the walls, plain filtering turns every upright
    // edge into a comb
    let x = e * n - .5;
    let i = floor(x);
    let f1 = x - i;
    let f2 = f1 * f1;
    let f3 = f2 * f1;
    let w0 = (1. - f1) * (1. - f1) * (1. - f1) / 6.;
    let w1 = (4. - 6. * f2 + 3. * f3) / 6.;
    let w3 = f3 / 6.;
    let w2 = 1. - w0 - w1 - w3;
    let g0 = w0 + w1;
    let g1 = w2 + w3;
    let a = (i - .5 + w1 / g0) / n;
    let b = (i + 1.5 + w3 / g1) / n;
    return (textureSampleLevel(f, s, a, 0.).rgb * g0.x + textureSampleLevel(f, s, vec2f(b.x, a.y), 0.).rgb *
      g1.x) * g0.y + (textureSampleLevel(f, s, vec2f(a.x, b.y), 0.).rgb * g0.x +
      textureSampleLevel(f, s, b, 0.).rgb * g1.x) * g1.y;
  }
  fn narrow(f: texture_2d<f32>, s: sampler, d: vec3f, hemi: f32, time: f32, w: vec4f) -> vec4f {
    // the small piece a telescope is pointed at, and how much of it to believe. It was painted from right here
    let n = vec2f(textureDimensions(f));
    let e = (octE(d, hemi) - w.xy) * w.z + .5;
    let q = abs(e - .5);
    var c = soft(f, s, e, n);
    c += (stars(d) + nearStars(d, time)) * step(5e4,
      textureLoad(f, vec2i(clamp(e, vec2f(0.), vec2f(.999)) * n), 0).a);
    return vec4f(c, smoothstep(.5, .4, max(q.x, q.y)) * w.w);
  }
  fn recall(f: texture_2d<f32>, s: sampler, off: vec3f, d: vec3f, hemi: f32, time: f32) -> vec4f {
    // and how far away that is
    // The picture was painted from a spot "off" away from here. Follow the line of sight outwards through its stored
    // distances, in even steps across the picture, to the first thing it really meets. Where it only slips behind the
    // edge of something near, go on: that is a place the painter could not see, filled with what lies furthest back.
    if (hemi != 0. && d.z * hemi < .0) { return vec4f(0.); }
    let n = vec2f(textureDimensions(f));
    var v = d;
    let l = length(off);
    if (l > .04) {
      // octE does not mind how long its vector is, so nothing is normalized on the way
      let top = vec2i(n) - 1;
      let N = i32(clamp(l * 9., 4., 9.));
      let dv = 1. / (6. * f32(N));
      var iv = 1. / 6.;
      var deep = 0.;
      var far = 0.;
      var q = d;
      var edge = d;
      var hid = false;
      var cut = false;
      for (var i = 0; i < N; i++) {
        iv = max(iv - dv, 2e-5);
        q = off * iv + d;
        let w = textureLoad(f, min(vec2i(octE(q, hemi) * n), top), 0).a;
        deep = max(deep, w);
        let g = w * iv;
        let on = dot(q, q) > g * g;
        if (on) {
          var a = iv + dv;
          var b = iv;
          for (var k = 0; k < 3; k++) {
            let m = (a + b) * .5;
            q = off * m + d;
            let e = textureLoad(f, min(vec2i(octE(q, hemi) * n), top), 0).a * m;
            if (dot(q, q) > e * e) { b = m; } else { a = m; }
          }
          q = off * b + d;
          let r = textureLoad(f, min(vec2i(octE(q, hemi) * n), top), 0).a;
          if (length(q) / b - r < .4 + r * .12) {
            deep = -1.;
            far = 1. / b;
            break;
          }
          if (!hid) {
            edge = off * a + d;
            cut = true;
          }
        }
        hid = on;
      }
      if (deep >= 0.) {
        far = min(deep, 5e4);
        q = off / far + d;
        // what lies there is hidden from the painter by the near thing itself, and looking it up would draw that thing
        // a second time beside the real one: take what is seen just outside its edge, as in a mirror
        if (cut && textureLoad(f, min(vec2i(octE(q, hemi) * n), top), 0).a < far * .5) {
          q = edge * 2. - q;
          if (textureLoad(f, clamp(vec2i(octE(q, hemi) * n), vec2i(0), top), 0).a < far * .5) {
            q = edge;
          }
        }
      }
      let e = octE(q, hemi);
      let c = soft(f, s, e, n);
      return vec4f(c + (stars(d) + nearStars(d, time)) * step(5e4, textureLoad(f, min(vec2i(e * n), top), 0).a),
        far);
    }
    var t = textureLoad(f, vec2i(octE(v, hemi) * n), 0).a;
    for (var i = 0; i < 3; i++) {
      v = normalize(off + d * min(t, 5e4));
      t = textureLoad(f, clamp(vec2i(octE(v, hemi) * n), vec2i(0), vec2i(n) - 1), 0).a;
    }
    let e = octE(v, hemi);
    let c = soft(f, s, e, n);
    return vec4f(c + (stars(d) + nearStars(d, time)) * step(5e4, t), t);
  }
`

const PICTURE = 'texture_2d<f32>'

export class Finish {
  constructor(device, tier) {
    this.device = device
    const pass = (name, code, call) => new Pass(device, { name, given: { t: PICTURE, s: 'sampler' }, code, call })
    // The picture shrunk to a quarter and a sixteenth, each blurred sideways and downwards
    this.b1 = new Target(device)
    this.b1b = new Target(device)
    this.b2 = new Target(device)
    this.b2b = new Target(device)
    this.brightness = new Target(device, { usage: GPUTextureUsage.COPY_SRC })
    this.brightness.resize(16, 8)
    const first = pass('glow', HDR + DOWN, 'down(t, s, uv, 1.)')
    const down = pass('glow, smaller', HDR + DOWN, 'down(t, s, uv, 0.)')
    const side = pass('blur sideways', BLUR, 'blur(t, s, uv, vec2f(1., 0.))')
    const fall = pass('blur downwards', BLUR, 'blur(t, s, uv, vec2f(0., 1.))')
    this.steps = [[first, null, this.b1], [side, this.b1, this.b1b], [fall, this.b1b, this.b1], [down, this.b1,
      this.b2], [side, this.b2, this.b2b], [fall, this.b2b, this.b2]]
    this.meter = pass('how bright', HDR + METER, 'meter(uv)')
    this.format = navigator.gpu.getPreferredCanvasFormat()
    const code = tier.soft > 1
      ? FINAL.replace(FRINGE, 'a.rgb').replace('* .25) * .9, lo, hi)', '* .25) * .55, lo, hi)').replace('/*soft*/',
        CALM)
      : tier.soft
      ? FINAL.replace('/*soft*/', SOFT)
      : FINAL
    this.last = new Pass(device, { name: 'finished picture', format: this.format,
      given: { GB: NUMBERS, t: PICTURE, s: 'sampler', b1: PICTURE, b2: PICTURE, f0: PICTURE, f1: PICTURE,
        fog: 'texture_3d<f32>', fs: 'sampler' }, code: [GL_DRAW, HDR, LIB, RECALL, code].join('\n'), call: 'fin(uv)' })
  }

  // target: the scene as drawn. with: { GB, f0, f1, fog }
  resize(target, given) {
    const [width, height] = [target.texture.width, target.texture.height]
    const smoothSampler = sampler(this.device)
    for (const x of [this.b1, this.b1b]) x.resize(width >> 2, height >> 2)
    for (const x of [this.b2, this.b2b]) x.resize(width >> 4, height >> 4)
    this.groups = this.steps.map(([part, from]) => part.give({ t: (from || target).view, s: smoothSampler }))
    this.meterGroup = this.meter.give({ t: target.view, s: smoothSampler })
    this.lastGroup = this.last.give({ ...given, t: target.view, s: smoothSampler, fs: smoothSampler, b1: this.b1.view,
      b2: this.b2.view })
    this.dark = false
  }

  glow(enc, on) {
    if (on) {
      this.dark = false
      this.steps.forEach(([part, , to], i) => part.run(enc, to.view, this.groups[i]))
    } else if (!this.dark) {
      this.dark = true
      for (const x of [this.b1, this.b2]) enc.beginRenderPass(x.pass).end()
    }
  }

  show(enc, view) {
    this.last.run(enc, view, this.lastGroup)
  }
  // How bright is it, on the whole and most of all in the middle?
  measure(enc) {
    this.meter.run(enc, this.brightness.view, this.meterGroup)
  }

  async measured() {
    const halves = new Uint16Array((await readBack(this.device, this.brightness.texture, 8)).buffer)
    let sum = 0
    let width = 0
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 16; x++) {
        const v = fromHalf(halves[(y * 16 + x) * 4])
        const scale = 1 - Math.hypot((x - 7.5) / 9, (y - 3.5) / 5) * .6
        if (isFinite(v)) {
          sum += v * scale
          width += scale
        }
      }
    }
    return width ? 2 ** (sum / width) : undefined
  }

  // The picture just drawn, small, cut to `fullWidth` x `fullHeight`: four bytes a dot. Painted once more for it, since
  // a canvas cannot be read everywhere
  async photo(canvas, fullWidth, fullHeight) {
    const scale = Math.max(fullWidth / canvas.width, fullHeight / canvas.height)
    const width = Math.ceil(canvas.width * scale)
    const height = Math.ceil(canvas.height * scale)
    const target = new Target(this.device, { format: 'rgba8unorm-srgb', usage: GPUTextureUsage.COPY_SRC })
    const enc = this.device.createCommandEncoder()
    target.resize(width, height)
    this.last.run(enc, target.view, this.lastGroup, this.small ||= this.last.make(target.format, true))
    this.device.queue.submit([enc.finish()])
    const pixels = await readBack(this.device, target.texture)
    const dots = new Uint8ClampedArray(fullWidth * fullHeight * 4)
    const x0 = (width - fullWidth) >> 1
    const y0 = (height - fullHeight) >> 1
    for (let y = 0; y < fullHeight; y++) {
      dots.set(pixels.subarray(((y + y0) * width + x0) * 4, ((y + y0) * width + x0 + fullWidth) * 4), y * fullWidth * 4)
    }
    target.texture.destroy()
    return dots
  }
}
