// The light field: a voxel window that scrolls with the player (toroidal, nothing is ever copied),
// path-traced a slice at a time into L1 spherical harmonics. It drives indirect light, fog, soft shadows and
// reflections.
import { LIB, LAMP0, GL_COMPUTE, BEYOND } from './lib.js'
import { computePass } from '../lib/gpu.js'
import { WIN, VOX, WIDE, CELL } from '../ship/core.js'

const VOXELS = [WIN[0] / VOX, WIN[1] / VOX, WIN[2] / VOX]
const PROBES = [96, 24, 96]

const BOUNCE = steps =>
  GL_COMPUTE + LIB + /* wgsl */ `
    struct P { a: vec4u, b: vec4u } ; // 3x4 half floats, tag, count
    @group(0) @binding(1) var vox: texture_3d<f32>;
    @group(0) @binding(2) var<storage, read_write> S: array<P>;
    @group(0) @binding(3) var o0: texture_storage_3d<rgba16float, write>;
    @group(0) @binding(4) var o1: texture_storage_3d<rgba16float, write>;
    @group(0) @binding(5) var o2: texture_storage_3d<rgba16float, write>;
    struct Q { a: vec4u, lo: vec4f, hi: vec4f } ;
    // lo, hi: a room whose lamps have just changed, lo.w: how much of its light is left, below 0 = no such room
    @group(0) @binding(6) var<uniform> UB: Q;
    fn pi(c: vec3i) -> i32 {
      let n = vec3i(96, 24, 96);
      let w = ((c % n) + n) % n;
      return (w.z * 24 + w.y) * 96 + w.x;
    }
    fn dec(p: P) -> mat3x4f {
      return mat3x4f(vec4f(unpack2x16float(p.a.x), unpack2x16float(p.a.y)),
        vec4f(unpack2x16float(p.a.z), unpack2x16float(p.a.w)),
        vec4f(unpack2x16float(p.b.x), unpack2x16float(p.b.y)));
    }
    fn tag(c: vec3i) -> u32 {
      let O = vec3i(gl(19).xyz * 2.);
      let a = c + O;
      return ((bitcast<u32>(a.x) * 73856093u) ^ (bitcast<u32>(a.y) * 19349663u) ^ (bitcast<u32>(a.z) *
        83492791u)) | 1u;
    }
    // a lamp's box reaches half a metre past its room, for the doorways: from out there, is it the wall or an opening
    // that lies on the way to the lamp?
    fn walled(p: vec3f, d: vec3f, lo: vec2f, hi: vec2f) -> bool {
      let e = max(lo + .5 - p.xz, vec2f(0.)) - max(p.xz - hi + .5, vec2f(0.));
      if (all(abs(e) < vec2f(.01))) { return false; }
      let k = abs(e) / max(abs(d.xz), vec2f(1e-4));
      let x = k.x > k.y;
      let q = p + d * min(max(k.x, k.y), 1.);
      let s = select(vec3f(0., 0., .125), vec3f(.125, 0., 0.), x);
      return textureLoad(vox, voxI(q - s), 0).a > .5 || textureLoad(vox, voxI(q + s), 0).a > .5;
    }
    @compute @workgroup_size(4, 4, 2) fn main(@builtin(global_invocation_id) gid: vec3u) {
      let U = UB.a;
      let wmin = gl(5).xyz;
      let c0 = vec3i(floor(wmin * 2. + .5));
      let cell = c0 + vec3i(i32(gid.x), i32(gid.y), i32(gid.z * U.y + U.x));
      let idx = pi(cell);
      let n = vec3i(96, 24, 96);
      let tx = ((cell % n) + n) % n;
      let org = (vec3f(cell) + .5) * .5;
      var st = S[idx];
      let tg = tag(cell);
      var prev = dec(st);
      var cnt = f32(st.b.w);
      if (st.b.z != tg) {
        prev = mat3x4f();
        cnt = 0.;
      }
      let cut = UB.lo.w >= 0.;
      // what was there before is forgotten
      if (cut) {
        let w = org + gl(19).xyz;
        let far = max(max(UB.lo.xyz - w, w - UB.hi.xyz), vec3f(0.));
        let m = max(far.x, max(far.y * 4., far.z));
        if (m < .3) { cnt = 0.; } else if (m < 3.) { cnt = min(cnt, 3.); }
      }
      // probes inside matter stay dark: that darkness is what makes creases read as creases
      if (textureLoad(vox, voxI(org), 0).a > .5) {
        textureStore(o0, tx, vec4f(0.));
        textureStore(o1, tx, vec4f(0.));
        textureStore(o2, tx, vec4f(0.));
        st = P();
        st.b.z = tg;
        S[idx] = st;
        return;
      }
      let NV = vec3i(192, 48, 192);
      let w0 = vec3i(round(wmin * 4.));
      let ip0 = vec3i(floor(org * 4.));
      let v0 = ip0 - w0;
      // a ray counts its cells from the corner of the window: no division at every step
      let b0 = ((w0 % NV) + NV) % NV;
      let nl = i32(gl(20).x);
      let time = gl(0).w;
      let O = gl(19).xyz;
      var acc = mat3x4f();
      let rays = ${steps.rays};
      let rot = f32(U.z % 64u) * .618034 + hash1(vec3f(cell)) ;
      for (var r = 0; r < rays; r++) {
        let u = (f32(r) + fract(f32(U.z) * .7548776)) / f32(rays);
        let y = 1. - 2. * u;
        let ph = 6.2831853 * fract(f32(r) * .618034 + rot);
        let s = sqrt(max(1. - y * y, 0.));
        let d = vec3f(cos(ph) * s, y, sin(ph) * s);
        var rv = v0;
        let sg = vec3i(sign(d));
        let inv = 1. / max(abs(d), vec3f(1e-5));
        var tm = (vec3f(select(vec3i(0), vec3i(1), sg > vec3i(0)) + ip0) * .25 - org) * vec3f(sg) * inv;
        let dt = .25 * inv;
        var t = 0.;
        var nn = vec3f(0.);
        var L = vec3f(0.);
        var hit = false;
        var v = vec4f(0.);
        var sky = gl(22).rgb;
        for (var i = 0; i < ${steps.march}; i++) {
          if (tm.x < tm.y && tm.x < tm.z) {
            t = tm.x;
            tm.x += dt.x;
            rv.x += sg.x;
            nn = vec3f(-f32(sg.x), 0., 0.);
          } else if (tm.y < tm.z) {
            t = tm.y;
            tm.y += dt.y;
            rv.y += sg.y;
            nn = vec3f(0., -f32(sg.y), 0.);
          } else {
            t = tm.z;
            tm.z += dt.z;
            rv.z += sg.z;
            nn = vec3f(0., 0., -f32(sg.z));
          }
          if (any(vec3u(rv) >= vec3u(NV))) {
            break;
          } // out of the window: below 0 is a very large number here
          let tc = b0 + rv;
          v = textureLoad(vox, tc - select(vec3i(0), NV, tc >= NV), 0);
          if (v.a > .5) {
            hit = true;
            break;
          }
        }
        let p = org + d * t;
        if (hit) {
          let ps = p + nn * .3;
          let q = dec(S[pi(vec3i(floor(ps * 2.)))]);
          var E = max(vec3f(dot(q[0], vec4f(1., nn * 2.)), dot(q[1], vec4f(1., nn * 2.)),
            dot(q[2], vec4f(1., nn * 2.))), vec3f(0.));
          if (cut) {
            let w = ps + O;
            if (all(w > UB.lo.xyz - .3) && all(w < UB.hi.xyz + .3)) { E *= UB.lo.w; }
          }
          for (var i = i32(U.w & 255u); i < nl; i++) {
            let k = ${LAMP0} + i * 4;
            let lo = gl(k + 2).xyz;
            let hi = gl(k + 3).xyz;
            if (any(p < lo) || any(p > hi)) { continue; }
            let l0 = gl(k);
            let l1 = gl(k + 1);
            let dl = l0.xyz - p;
            let d2 = dot(dl, dl);
            let rr = l1.w * l1.w;
            if (d2 > rr || dot(nn, dl) <= 0. || walled(p, dl, lo.xz, hi.xz)) { continue; }
            let w = 1. - d2 * d2 / (rr * rr);
            E += l1.rgb * l0.w * w * w * max(dot(nn, dl), 0.) * inverseSqrt(d2) / (d2 + .12);
          }
          let fp = gl(1);
          if (fp.w > 0. && U.w < 256u) {
            let fd = gl(2);
            let dl = fp.xyz - p;
            let d2 = dot(dl, dl);
            let l = dl * inverseSqrt(d2);
            let x = (1. - dot(-l, fd.xyz)) / (1. - fd.w);
            if (x < 1.) {
              E += vec3f(1., .93, .8) * fp.w * (exp(-x * 7.) * 2.2 + .4 * (1. - x)) * max(dot(nn, l), 0.) /
                (d2 + .35) * .5;
            }
          }
          L = min(v.rgb, vec3f(.85)) * E;
        } else {
          ${BEYOND('p')} L = sky * (.55 + .6 * d.y);
        }
        L = min(L, vec3f(6.));
        acc[0] += L.r * vec4f(1., d);
        acc[1] += L.g * vec4f(1., d);
        acc[2] += L.b * vec4f(1., d);
      }
      acc = acc * (1. / f32(rays));
      let al = max(1. / (cnt + 1.), .05);
      let res = prev * (1. - al) + acc * al;
      textureStore(o0, tx, res[0]);
      textureStore(o1, tx, res[1]);
      textureStore(o2, tx, res[2]);
      S[idx] = P(vec4u(pack2x16float(res[0].xy), pack2x16float(res[0].zw), pack2x16float(res[1].xy),
        pack2x16float(res[1].zw)), vec4u(pack2x16float(res[2].xy), pack2x16float(res[2].zw), tg,
        u32(min(cnt + 1., 60.))));
    }
  `

// The depth each cell looks at must stay the same from picture to picture: with a new one every time the whole fog
// flickered
const FOG = (wide, high, target) =>
  GL_COMPUTE + LIB + /* wgsl */ `
    @group(0) @binding(1) var vox: texture_3d<f32>;
    @group(0) @binding(2) var S: sampler;
    @group(0) @binding(3) var s0: texture_3d<f32>;
    @group(0) @binding(4) var s1: texture_3d<f32>;
    @group(0) @binding(5) var s2: texture_3d<f32>;
    @group(0) @binding(6) var N3: texture_3d<f32>;
    @group(0) @binding(7) var o: texture_storage_3d<rgba16float, write>;
    @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
      let uv = (vec2f(id.xy) + .5) / vec2f(${wide}., ${high}.);
      let e = uv * 2. - 1.;
      let cam = gl(0).xyz;
      let time = gl(0).w;
      let dir = gl(18).xyz + gl(16).xyz * e.x - gl(17).xyz * e.y;
      let dl = length(dir);
      let V = dir / dl;
      let wmin = gl(5).xyz;
      let O = gl(19).xyz;
      let dens = gl(6).x;
      let nl = i32(gl(20).y);
      let fp = gl(1);
      let fd = gl(2);
      let jet = gl(125);
      let jn = gl(126).xyz;
      var T = 1.;
      var L = vec3f(0.);
      var z0 = 0.;
      let j = ign(vec2f(id.xy));
      for (var k = 0; k < ${target}; k++) {
        let z1 = .3 * pow(150., (f32(k) + .5) / ${target}.);
        let zm = mix(z0, z1, .5);
        let p = cam + dir * zm;
        let ds = (z1 - z0) * dl;
        z0 = z1;
        let ap = p + O;
        let n = textureSampleLevel(N3, S, (ap + vec3f(time * .11, -time * .05, time * .07)) * .021, 0.).x * .65 +
          textureSampleLevel(N3, S, (ap - vec3f(time * .1, time * .06, 0.)) * .08, 0.).y * .35;
        let hy = fract(ap.y / 4.5) * 4.5;
        var steam = 0.;
        if (jet.w > 0.) {
          let rm = p - jet.xyz;
          let al = dot(V, jn);
          let r = rm + V * clamp((al * dot(rm, jn) - dot(rm, V)) / (1.04 - al * al), -ds * .5, ds * .5);
          let r2 = dot(r, r);
          if (r2 < 16.) {
            let t = max(dot(r, jn), 0.);
            let q0 = r - jn * t - vec3f(0., .3 * t * t, 0.);
            let q = q0 - V * clamp(dot(q0, V), -ds * .5 - dot(r - rm, V), ds * .5 - dot(r - rm, V));
            let w = .03 + .27 * t;
            let b = textureSampleLevel(N3, S, (ap - jn * time * 1.5 - vec3f(0., time * .35, 0.)) * .42, 0.);
            let b2 = textureSampleLevel(N3, S, (ap - jn * time * 1.9) * .6, 0.);
            steam = jet.w * (min(16., 1.1 / w) * min(1., 1.8 * w / ds) * mix(.6, .3, smoothstep(1.5, 7., zm)) *
              exp(-dot(q, q) / (w * w) * 1.6) * smoothstep(2.3, .5, t) *
              mix(.55 + smoothstep(.3, .85, b.x * .55 + b2.y * .5) * 1.1, .8, smoothstep(1.2, 7., zm) * .75) +
              .07 * exp(-r2 * .3));
          }
        }
        let D = dens * (.25 + 1.5 * smoothstep(.35, .7, n)) * (1. + 1.6 * exp(-hy * 1.6)) + steam;
        let w = p - wmin;
        var c = vec3f(0.);
        if (all(w > vec3f(.3)) && all(w < WIN - .3)) {
          let q = p / WIN;
          c = vec3f(textureSampleLevel(s0, S, q, 0.).x, textureSampleLevel(s1, S, q, 0.).x,
            textureSampleLevel(s2, S, q, 0.).x);
          for (var i = 0; i < nl; i++) {
            let b = ${LAMP0} + i * 4;
            if (any(p < gl(b + 2).xyz) || any(p > gl(b + 3).xyz)) { continue; }
            let l0 = gl(b);
            let l1 = gl(b + 1);
            let d = l0.xyz - p;
            let d2 = dot(d, d);
            let rr = l1.w * l1.w;
            if (d2 < rr) {
              let a = 1. - d2 / rr;
              c += l1.rgb * l0.w * a * a * .16 / (d2 + .35);
            }
          }
        } else {
          var sky = gl(22).rgb;
          ${BEYOND('p')} c = sky * .8;
        }
        if (fp.w > 0.) {
          let d = fp.xyz - p;
          let d2 = dot(d, d);
          let l = d * inverseSqrt(d2);
          let x = (1. - dot(-l, fd.xyz)) / (1. - fd.w);
          if (x < 1.) {
            let g = .35;
            let hg = (1. - g * g) / pow(1. + g * g - 2. * g * dot(l, V), 1.5);
            c += vec3f(1., .93, .8) * fp.w * (exp(-x * 7.) * 1.6 + .3 * (1. - x)) * .13 * hg / (d2 + 2.) *
              voxShadow(vox, S, p, fp.xyz, 5., j);
          }
        }
        c *= 1. + 1.6 * steam / max(D, 1e-5);
        let tr = exp(-D * ds);
        L += T * (1. - tr) * c;
        T *= tr;
        textureStore(o, vec3u(id.xy, u32(k)), vec4f(L, T));
      }
    }
  `

export class LightField {
  constructor(device, gBuf, noiseTex, options) {
    this.device = device
    this.options = options
    const usage = GPUTextureUsage
    this.vox = device.createTexture({ size: VOXELS, dimension: '3d', format: 'rgba8unorm',
      usage: usage.TEXTURE_BINDING | usage.COPY_DST })
    this.harmonics = [0, 1, 2].map(() =>
      device.createTexture({ size: PROBES, dimension: '3d', format: 'rgba16float',
        usage: usage.TEXTURE_BINDING | usage.STORAGE_BINDING })
    )
    const fog = options.fog
    this.size = fog
    this.fog = device.createTexture({ size: fog, dimension: '3d', format: 'rgba16float',
      usage: usage.TEXTURE_BINDING | usage.STORAGE_BINDING })
    this.state = device.createBuffer({ size: PROBES[0] * PROBES[1] * PROBES[2] * 32, usage: GPUBufferUsage.STORAGE })
    this.cuts = []
    this.ubs = Array.from({ length: 8 },
      () => device.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }))
    this.bounce = computePass(device, BOUNCE({ rays: options.rays, march: 72 }), 'gi')
    this.fogp = computePass(device, FOG(...fog), 'fog')
    const sampler = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat',
      magFilter: 'linear', minFilter: 'linear' })
    this.giBindings = this.ubs.map(buffer =>
      this.bounce.bind([{ buffer: gBuf }, this.vox.createView(), { buffer: this.state },
        ...this.harmonics.map(harmonic => harmonic.createView()), { buffer }])
    )
    this.fogBinding = this.fogp.bind([{ buffer: gBuf }, this.vox.createView(), sampler,
      ...this.harmonics.map(harmonic => harmonic.createView()), noiseTex.createView(), this.fog.createView()])
    this.min = null
    this.frame = 0
    this.slice = 0
    this.warm = 0
  }

  // ---- voxel window, in absolute voxel units
  recenter(eyeX, eyeY, eyeZ, rooms) {
    const step = 16
    const least = [Math.floor((eyeX - WIN[0] / 2) / 4 + .5) * step, Math.round((eyeY - WIN[1] / 2 + 1.5) / 1.5) * 6,
      Math.floor((eyeZ - WIN[2] / 2) / 4 + .5) * step]
    const min = this.min
    if (min && min[0] === least[0] && min[1] === least[1] && min[2] === least[2]) return false
    rooms = [...rooms] // walked once per strip below, so not a one-shot iterator
    this.min = least
    const boxes = []
    let cur = [...least, least[0] + VOXELS[0], least[1] + VOXELS[1], least[2] + VOXELS[2]]
    if (!min || [0, 1, 2].some(axis => Math.abs(least[axis] - min[axis]) >= VOXELS[axis])) {
      boxes.push(cur)
    } else {
      for (let index = 0; index < 3; index++) {
        const shift = least[index] - min[index]
        if (!shift) continue
        const strip = cur.slice()
        if (shift > 0) {
          strip[index] = cur[index + 3] - shift
          cur[index + 3] = strip[index]
        } else {
          strip[index + 3] = cur[index] - shift
          cur[index] = strip[index + 3]
        }
        boxes.push(strip)
      }
    }
    const all = boxes[0] === cur
    for (const box of boxes) this.fill(box, rooms)
    if (all) this.warm = 24 // everything is new
    return boxes
  }

  // on the tram there is only the car: the ship beside its dock must not darken what goes past outside. null:
  // everything back
  solo(loaded, rooms) {
    this.alone = loaded
    if (!this.min) return
    const min = this.min
    this.fill([...min, min[0] + VOXELS[0], min[1] + VOXELS[1], min[2] + VOXELS[2]], rooms)
    this.warm = 24
  }

  // a new piece of the window is put together here and sent once: an upload for every room in it took far longer than
  // the copying
  fill(box, rooms) {
    const size = [box[3] - box[0], box[4] - box[1], box[5] - box[2]]
    const data = this.blank(box, size)
    for (const room of rooms) {
      const part = this.part(room, box)
      if (part) this.copy(room, part, data, box, size)
    }
    this.upload(box, data, size)
  }

  blank(buffer, size) { // unloaded ship is solid black, outer space is empty
    const uint32Array = new Uint32Array(size[0] * size[1] * size[2])
    for (let z = 0; z < size[2]; z++) {
      const cellZ = z + buffer[2]
      if (this.alone || cellZ < 0 || cellZ >= WIDE * CELL / VOX) continue
      uint32Array.fill(0xff000000, z * size[1] * size[0], (z + 1) * size[1] * size[0])
    }
    return uint32Array
  }

  part(room, clip) { // the piece of a room that lies inside a box, or null
    if (this.alone && this.alone !== room) return null
    const cell = room.cell ||= room.origin.map(v => Math.round(v / VOX))
    const dims = room.dims
    const box = [0, 0, 0, 0, 0, 0]
    for (let index = 0; index < 3; index++) {
      box[index] = Math.max(clip[index], cell[index])
      box[index + 3] = Math.min(clip[index + 3], cell[index] + dims[index])
      if (box[index + 3] <= box[index]) return null
    }
    return box
  }

  copy(room, part, target, box, size) { // that piece, row by row, into `target`, which covers `box` and has `size` cells
    const cell = room.cell
    const dims = room.dims
    const vox4 = room.vox4 ||= new Uint32Array(room.vox.buffer, room.vox.byteOffset, room.vox.length >> 2)
    const wide = part[3] - part[0]
    for (let z = part[2]; z < part[5]; z++) {
      for (let y = part[1]; y < part[4]; y++) {
        let source = ((z - cell[2]) * dims[1] + y - cell[1]) * dims[0] + part[0] - cell[0]
        let to = ((z - box[2]) * size[1] + y - box[1]) * size[0] + part[0] - box[0]
        for (const rowEnd = source + wide; source < rowEnd;) target[to++] = vox4[source++]
      }
    }
  }

  writeRoom(room, near = true) { // near: seen right now, so its light may cost extra for a few frames
    const min = this.min
    if (!min) return
    const part = this.part(room, [...min, min[0] + VOXELS[0], min[1] + VOXELS[1], min[2] + VOXELS[2]])
    if (!part) return
    const size = [part[3] - part[0], part[4] - part[1], part[5] - part[2]]
    const uint32Array = new Uint32Array(size[0] * size[1] * size[2])
    this.copy(room, part, uint32Array, part, size)
    this.upload(part, uint32Array, size)
    if (near) this.warm = Math.max(this.warm, 6)
  }

  door(box, solid) { // stamp a door leaf (absolute metres)
    const cells = box.map((v, i) => i < 3 ? Math.floor(v / VOX + .01) : Math.ceil(v / VOX - .01))
    const min = this.min
    if (!min) return
    for (let index = 0; index < 3; index++) {
      cells[index] = Math.max(cells[index], min[index])
      cells[index + 3] = Math.min(cells[index + 3], min[index] + VOXELS[index])
      if (cells[index + 3] <= cells[index]) return
    }
    const size = [cells[3] - cells[0], cells[4] - cells[1], cells[5] - cells[2]]
    const data = new Uint8Array(size[0] * size[1] * size[2] * 4)
    if (solid) {
      for (let i = 0; i < data.length; i += 4) {
        data[i] = data[i + 1] = data[i + 2] = 60
        data[i + 3] = 255
      }
    }
    this.upload(cells, data, size)
  }

  upload(box, data, size) { // split at the toroidal seams
    this.changed?.(box)
    const wrapped = (v, voxel) => ((v % voxel) + voxel) % voxel
    const seg = axis => {
      const out = []
      let from = box[axis]
      while (from < box[axis + 3]) {
        const to = wrapped(from, VOXELS[axis])
        const length = Math.min(box[axis + 3] - from, VOXELS[axis] - to)
        out.push([from - box[axis], to, length])
        from += length
      }
      return out
    }
    for (const x of seg(0)) {
      for (const y of seg(1)) {
        for (const z of seg(2)) {
          this.device.queue.writeTexture({ texture: this.vox, origin: [x[1], y[1], z[1]] }, data, {
            offset: ((z[0] * size[1] + y[0]) * size[0] + x[0]) * 4,
            bytesPerRow: size[0] * 4,
            rowsPerImage: size[1]
          }, [x[2], y[2], z[2]])
        }
      }
    }
  }

  // Lamps in a room went out or came on: left = how much light there is now against before. The average there is thrown
  // away and the room worked out afresh in a few pictures, or it would go dark over seconds
  cut(id, min, max, left) {
    const cut = this.cuts.find(cut => cut.id === id && cut.n === undefined)
    left = Math.min(1, left)
    if (cut) {
      cut.left *= left
    } else {
      this.cuts.push({ id, min, max, left })
    }
  }

  // `nobeam`: his flashlight is off or on its way out, and gives nothing to the average
  // `brief`: how many lights at the front of the list last only a moment (a shot, a blast). What bounces is averaged
  // over many pictures, so they would pile up in there and leave the room glowing for seconds
  update(enc) {
    const innerSlices = this.options.slices
    const quick = Math.max(this.options.warm, Math.ceil(innerSlices / 8))
    const count = Math.min(8, this.cuts.length ? quick : this.warm > 0 ? this.options.warm : 1)
    if (this.warm > 0) this.warm--
    for (let i = 0; i < count; i++) { // interleaved z-slices
      const cut = this.cuts[0]
      const slices = cut ? cut.slices ??= innerSlices : innerSlices
      // a reset that has begun keeps its number of slices, or changing the setting meanwhile leaves layers out
      const step = (this.slice * 7) % slices
      const arrayBuffer = new ArrayBuffer(48)
      new Uint32Array(arrayBuffer).set([step, slices, Math.floor(this.slice / slices),
        (this.brief || 0) + (this.nobeam ? 256 : 0)])
      const frame = new Float32Array(arrayBuffer)
      frame[7] = -1
      if (cut) {
        cut.n = (cut.n ?? slices) - 1
        frame.set([...cut.min, cut.left, ...cut.max], 4)
        if (!cut.n) {
          this.cuts.shift()
          this.warm = Math.max(this.warm, Math.ceil(innerSlices * 3 / this.options.warm))
        }
      } /* every layer once */
      this.device.queue.writeBuffer(this.ubs[i], 0, arrayBuffer)
      this.slice++
      this.bounce.go(enc, this.giBindings[i], PROBES[0] / 4, PROBES[1] / 4, Math.ceil(PROBES[2] / slices / 2))
    }
    this.fogp.go(enc, this.fogBinding, Math.ceil(this.size[0] / 8), Math.ceil(this.size[1] / 8))
    this.frame++
  }
}
