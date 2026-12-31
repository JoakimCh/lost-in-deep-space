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

// paints: one piece for each layer (looks/today.js)
const PASS1 = paints =>
  NOISE + /* wgsl */ `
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
    ${paints.map((code, layer) => `if (L == ${layer}) {\n${code}}`).join(' else ')}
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
// paints: what is painted on each, a look's own (src/looks)
export async function bakeMaterials(device, size, onProgress, close, paints) {
  const mips = Math.log2(size) - 1
  const usage = GPUTextureUsage
  const makeTexture = () =>
    device.createTexture({ size: [size, size, LAYERS], format: 'rgba8unorm', mipLevelCount: mips,
      usage: usage.TEXTURE_BINDING | usage.STORAGE_BINDING | usage.COPY_SRC })
  const textureA = makeTexture()
  const textureB = makeTexture()
  const heightMap = device.createTexture({ size: [size, size], format: 'rgba16float',
    usage: usage.TEXTURE_BINDING | usage.STORAGE_BINDING })
  const pass1 = computePass(device, PASS1(paints))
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
