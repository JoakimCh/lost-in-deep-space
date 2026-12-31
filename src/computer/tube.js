// The picture tube and the case it sits in, close up. One pass lets the phosphor glow on for a moment, one draws the
// lot: the curved glass with its scan lines, the plastic round it, and the light the one throws on the other. Beside the
// case the last picture of the room shows through, darkened.
import { Pass, Uniform, sampler, pictureOf, shrink, levels } from '../lib/gpu.js'
import { LIP } from './cases.js'
import { WIDE, HIGH } from './screen.js'

// what the light of each tube looks like, and how much of it is left after a tenth of a second
const PHOSPHOR = { green: [.16, 1, .42, .22], amber: [1, .56, .1, .3], white: [.72, .88, 1, .1],
  colour: [1, 1, 1, .05] }
const ASPECT = WIDE / HIGH
const CURVE = .035
const REST = .09 // the picture does not reach the edge of the glass

const CODE = `
  const ASPECT = ${ASPECT};
  fn hash(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(12.9898, 78.233))) * 43758.547); }
  fn soft(p: vec2f) -> f32 { // even noise
    let i = floor(p);
    let f = fract(p);
    let s = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2f(1., 0.)), s.x), mix(hash(i + vec2f(0., 1.)), hash(i + 1.), s.x), s.y);
  }
  fn box(p: vec2f, half: vec2f, r: f32) -> f32 {
    let q = abs(p) - half + r;
    return length(max(q, vec2f(0.))) + min(max(q.x, q.y), 0.) - r;
  }
  // where on the picture a place on the glass is, from 0 to 1
  fn content(q: vec2f) -> vec2f {
    let s = q / vec2f(ASPECT, 1.);
    return (s * (1. + ${CURVE} * s.yx * s.yx) * (1. + ${REST})) * .5 + .5;
  }
  fn seen(at: vec2f, level: f32) -> vec3f {
    let edge = smoothstep(vec2f(-.003), vec2f(.003), at) * smoothstep(vec2f(1.003), vec2f(.997), at);
    let inside = edge.x * edge.y;
    return textureSampleLevel(picture, S, at, level).rgb * inside;
  }
  fn light(at: vec2f) -> vec3f { // the glow far round the picture
    let p = clamp(at, vec2f(.02), vec2f(.98));
    return textureSampleLevel(picture, S, p, 5.).rgb * .6 + textureSampleLevel(picture, S, p, 6.).rgb * .4;
  }
  fn tube(q: vec2f, edge: f32, line: f32) -> vec3f {
    let time = U[0].z;
    let on = U[0].w;
    let hue = U[3].rgb;
    var at = content(q);
    // it opens from a bright line in the middle when it is switched on
    at.y = (at.y - .5) / max(on * on, .004) + .5;
    // now and then a line slips sideways
    let slip = step(.996, hash(vec2f(floor(time * 9.), U[2].w))) * sin(at.y * 40. + time * 30.) * .0016;
    at.x += slip;
    let dot = 1. / vec2f(${WIDE}., ${HIGH}.);
    var c = seen(at, 0.) * .62 + (seen(at + vec2f(dot.x * .8, 0.), 0.) + seen(at - vec2f(dot.x * .8, 0.), 0.)) * .22;
    // the beam draws 240 lines. On a small window they would only make a pattern, so they fade there
    let wave = .5 + .5 * cos((at.y * 240. - .25) * 6.28318);
    let thick = clamp(dot3(c) * .55 + .35, 0., 1.);
    c *= mix(1., mix(.42 + .75 * wave, 1.06, thick * .55), line);
    if (U[3].w > .5) { // three colours beside each other
      let x = fract(q.x * U[1].z / 3.) * 3.;
      c *= mix(vec3f(1.), vec3f(step(x, 1.), step(1., x) * step(x, 2.), step(2., x)) * 1.5 + .5, line * .45);
    }
    // light that spreads in the glass
    c += seen(at, 2.) * .15 + seen(at, 3.) * .2 + light(at) * .16;
    c *= hue * 1.18;
    let band = smoothstep(.18, 0., abs(fract(at.y - time * .07) - .5));
    c *= .97 + .05 * band + .02 * sin(time * 47.);
    c += hue * (1. - on) * exp(-abs(q.y) * 60.) * 2. * on;
    // the grey of the glass itself, dust on it, and a pale window of light from the room behind him
    let far = length(q / vec2f(ASPECT, 1.));
    c *= 1. - .3 * far * far;
    var glass = vec3f(.011, .014, .013) + hue * .006 * on;
    let shine = smoothstep(.5, 0., box((q - vec2f(-.72, -.62)) * mat2x2f(1., .18, -.12, 1.), vec2f(.3, .2), .1) + .04);
    glass += vec3f(.02, .023, .024) * shine;
    let dust = smoothstep(.73, .95, soft(q * 9. + U[2].w)) * .5 + step(.9975, hash(floor(q * 210.))) * .9;
    glass += (vec3f(.012) + light(at) * hue * .07) * dust;
    return (c + glass) * smoothstep(0., -.035, edge);
  }
  fn dot3(c: vec3f) -> f32 { return max(c.r, max(c.g, c.b)); }
  fn front(q: vec2f, hole: f32, rim: f32) -> vec3f { // the plastic, wood or metal round the glass
    let seed = U[2].w;
    let grain = U[4].x;
    let size = vec2f(U[4].z, U[4].w);
    var tint = U[2].rgb;
    if (U[5].y > .5) { // wood runs along
      let ring = soft(vec2f(q.x * 1.6 + seed, q.y * 34. + soft(q * 2.5) * 7.));
      tint *= .55 + .9 * ring;
    }
    let rough = (hash(floor(q * U[1].z)) - .5) * .07 * grain + (soft(q * 90. + seed) - .5) * .12 * grain;
    // the lamp is somewhere over his left shoulder
    var lit = .25 + .15 * exp(-dot(q - vec2f(-1.1, -1.2), q - vec2f(-1.1, -1.2)) * .35);
    let out = normalize(vec2f(dpdx(rim), dpdy(rim)) + 1e-6);
    lit += smoothstep(-.035, -.004, rim) * (-out.y * .16 - out.x * .05);
    let into = normalize(vec2f(dpdx(hole), dpdy(hole)) + 1e-6);
    lit += smoothstep(.03, .004, hole) * (into.y * .12 + into.x * .04);
    // dirt in the corners, under the glass and where hands go
    let grime = soft(q * 5. + seed) * .6 + soft(q * 17. + seed) * .4;
    let deep = smoothstep(.09, 0., hole) * .5 + smoothstep(-.12, 0., rim) * .45 + .25;
    let dirty = smoothstep(.35, .85, grime * (.5 + deep)) * U[4].y;
    let uv = (q - vec2f(0., U[5].x)) / size * .5 + .5;
    let mark = textureSampleLevel(stuck, S, uv, 0.);
    var c = mix(tint, mark.rgb / max(mark.a, .001), mark.a);
    c = mix(c * (1. + rough), c * vec3f(.34, .3, .22), dirty * .7) * lit;
    // the light of the screen falls on it
    let near = light(content(clamp(q, vec2f(-ASPECT, -1.), vec2f(ASPECT, 1.)))) * U[3].rgb * U[0].w;
    c += near * (tint * .5 + .1) * exp(-hole * 7.) * .55;
    // a small lamp that says it is on
    let led = length(q - vec2f(U[5].z, U[5].w));
    c += U[3].rgb * U[0].w * (smoothstep(.018, .012, led) * 1.6 + exp(-led * 26.) * .22);
    return c;
  }
  fn all(uv: vec2f) -> vec4f {
    let p = uv * U[0].xy;
    let q = (p - U[1].xy) / U[1].z;
    let half = vec2f(ASPECT, 1.);
    let round = U[1].w > .5;
    let glass = select(box(q, half, .17), length(q) - 1.02, round);
    let hole = glass - ${LIP};
    let rim = box(q - vec2f(0., U[5].x), vec2f(U[4].z, U[4].w), .11);
    let dot = 1.2 / U[1].z;
    let line = smoothstep(1.6, 3., U[1].z / 120.);
    let front_ = front(q, max(hole, 0.), min(rim, 0.));
    let tube_ = tube(q, glass, line);
    // between case and glass: a black slope, that mirrors the picture
    let slope = clamp(glass / ${LIP}, 0., 1.);
    let inner = normalize(q + 1e-5);
    let back = light(content(q - inner * glass * 2.4)) * U[3].rgb * U[0].w;
    var ring = vec3f(.02, .021, .021) * (1. + slope * (.8 + 1.4 * max(inner.y, 0.)));
    ring += back * (1. - slope) * .3 + back * .06;
    var c = mix(tube_, ring, smoothstep(-dot, dot, glass));
    c = mix(c, front_, smoothstep(-dot, dot, hole));
    let shadow = exp(-max(rim, 0.) * 2.6);
    let room = vec4f(U[3].rgb * light(vec2f(.5)) * shadow * .025, .66 + .28 * shadow);
    let outside = smoothstep(-dot, dot, rim);
    c = c / (1. + max(vec3f(0.), c - .75) * .55);
    c = pow(max(c, vec3f(0.)), vec3f(.82)) + (hash(p + fract(U[0].z)) - .5) * .008;
    return mix(vec4f(c, 1.), room, outside);
  }
`

// the two shaders, made when the first computer is used and kept
const kept = new WeakMap()

function passesOf(device, format) {
  if (!kept.has(device)) {
    kept.set(device, {
      glow: new Pass(device, { name: 'phosphor', format: 'rgba8unorm', now: true,
        given: { fade: 'uniform vec4f', now: 'texture_2d<f32>', before: 'texture_2d<f32>', S: 'sampler' },
        call: `max(textureSampleLevel(now, S, uv, 0.), textureSampleLevel(before, S, uv, 0.) * fade.x - .004)` }),
      face: new Pass(device, { name: 'picture tube', format, code: CODE, now: true,
        given: { U: 'uniform array<vec4f, 6>', picture: 'texture_2d<f32>', stuck: 'texture_2d<f32>', S: 'sampler' },
        call: 'all(uv)' })
    })
  }
  return kept.get(device)
}

export class Tube {
  constructor(device, canvas, { hue, body, stickers, size }) {
    const format = navigator.gpu.getPreferredCanvasFormat()
    Object.assign(this, { device, canvas, body, size, phosphor: PHOSPHOR[hue] || PHOSPHOR.green, on: 0 })
    this.context = canvas.getContext('webgpu')
    this.context.configure({ device, format, alphaMode: 'premultiplied' })
    this.numbers = new Uniform(device, 24)
    this.fade = new Uniform(device, 4)
    const smooth = sampler(device, { mips: true })
    this.source = pictureOf(device, new Uint8Array(WIDE * HIGH * 4), WIDE, HIGH, { mips: false })
    this.stuck = pictureOf(device, stickers, stickers.width, stickers.height)
    // two pictures that take turns: what is lit now, and what was a moment ago
    this.lit = [0, 1].map(() =>
      device.createTexture({ size: [WIDE, HIGH], format: 'rgba8unorm', mipLevelCount: Math.min(8, levels(WIDE, HIGH)),
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT })
    )
    Object.assign(this, passesOf(device, format))
    this.groups = this.lit.map((texture, i) => ({
      glow: this.glow.give({ fade: this.fade.buffer, now: this.source, before: this.lit[1 - i], S: smooth }),
      face: this.face.give({ U: this.numbers.buffer, picture: texture, stuck: this.stuck, S: smooth }),
      view: texture.createView({ baseMipLevel: 0, mipLevelCount: 1 })
    }))
    this.turn = 0
  }

  // where the middle of the glass is, and half its height, in dots
  place(x, y, unit) {
    Object.assign(this, { x, y, unit })
  }

  // which dot of the picture lies under a place on the canvas, or null beside the glass
  under(x, y) {
    const across = (x - this.x) / this.unit / ASPECT
    const down = (y - this.y) / this.unit
    if (Math.abs(across) > 1 || Math.abs(down) > 1) return null
    const u = across * (1 + CURVE * down * down) * (1 + REST) * .5 + .5
    const v = down * (1 + CURVE * across * across) * (1 + REST) * .5 + .5
    return [u * WIDE, v * HIGH]
  }

  draw(screen, time, dt) {
    const { device, body, size } = this
    this.on = Math.min(1, this.on + dt * 2.2)
    this.turn = 1 - this.turn
    const group = this.groups[this.turn]
    const rows = screen.taken()
    if (rows) {
      device.queue.writeTexture({ texture: this.source, origin: [0, rows.y] }, rows.data, { bytesPerRow: WIDE * 4 }, [
        WIDE,
        rows.height
      ])
    }
    const [red, green, blue, left] = this.phosphor
    this.fade.set(left ** (dt * 10), 0, 0, 0)
    this.numbers.set(this.canvas.width, this.canvas.height, time % 1000, this.on, this.x, this.y, this.unit,
      body.round ? 1 : 0, ...body.tint, body.seed, red, green, blue, blue === 1 && red === 1 ? 1 : 0, body.grain,
      body.dirt, size.halfWide, size.halfHigh, size.shift, body.wood ? 1 : 0, size.lamp[0], size.lamp[1])
    let enc = device.createCommandEncoder()
    this.glow.run(enc, group.view, group.glow)
    device.queue.submit([enc.finish()])
    shrink(device, this.lit[this.turn])
    enc = device.createCommandEncoder()
    this.face.run(enc, this.context.getCurrentTexture().createView(), group.face)
    device.queue.submit([enc.finish()])
  }

  close() {
    this.context.unconfigure()
    for (const texture of [this.source, this.stuck, ...this.lit]) texture.destroy()
    this.numbers.buffer.destroy()
    this.fade.buffer.destroy()
  }
}
