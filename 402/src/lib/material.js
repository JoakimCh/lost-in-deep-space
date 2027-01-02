// What a surface looks like: a shader, and how it goes into the picture. The shader is put together here, so that a
// material only says what is its own.
//
//   attributes  what every corner brings: { position: 'float32x3', ... }. `each`: those of them of which every instance
//     has one, not every corner
//   place       where the corner is, in the shape's own space (WGSL; v.position unless it moves)
//   gives       what the corners hand on to the dots: { wp: 'vec3f' }, filled in by `corner` (o.wp = wp;)
//   dot         the colour of a dot, ending in return. It can use o.spot (its place in the picture) and front (is this
//     the front of the triangle?)
//   own         a Given for group 2: what only this material has
//   sees        'front', 'both', or 'back first' for glass one sees both sides of
//   blend       see-through things: how they mix with what is behind them (BLEND). They come after everything solid and
//     leave no depth
import { compile, Pipeline } from './gpu.js'

const add = (srcFactor, dstFactor) => ({ srcFactor, dstFactor, operation: 'add' })
const KEEP = add('zero', 'one')
const OVER = add('one', 'one-minus-src-alpha')

export const BLEND = {
  over: { color: OVER, alpha: OVER }, // colours already hold how much of them there is
  air: { color: OVER, alpha: KEEP },
  tint: { color: add('dst', 'one-minus-src-alpha'), alpha: KEEP }, // multiplies what is there
  light: { color: add('one', 'one'), alpha: add('one', 'one') }
}

const TYPE = { float32x2: 'vec2f', float32x3: 'vec3f' }
const BYTES = { float32x2: 8, float32x3: 12, float32x4: 16, unorm8x4: 4, snorm8x4: 4, snorm16x4: 8 }

const members = fields =>
  Object.entries(fields).map(([name, type], i) =>
    `@location(${i}) ${name}: ${TYPE[type] || (type.startsWith('vec') || type === 'f32' ? type : 'vec4f')}`
  ).join(', ')

// The two things every material's corners need, whatever the picture: where the camera is, and where the thing stands.
// view counts from the camera (at), not from the middle of the ship: 250 m from there the rounding of the numbers is as
// much as the few millimetres between a plate and its letters, and signs flickered
export const EYE = 'struct Eye { view: mat4x4f, at: vec4f, hatch: vec4f }'
export const ME = 'struct Me { world: mat4x4f, rest: vec4f, number: vec4f }'
// A direction on the shape, turned as the thing is. Squeezed things need more than the matrix: what gets narrower gets
// steeper
const TURNED = `
  fn turned(n: vec3f) -> vec3f {
    let x = me.world[0].xyz;
    let y = me.world[1].xyz;
    let z = me.world[2].xyz;
    let d = x * (n.x / max(dot(x, x), 1e-20)) + y * (n.y / max(dot(y, y), 1e-20)) + z *
      (n.z / max(dot(z, z), 1e-20));
    return d * inverseSqrt(max(dot(d, d), 1e-20));
  }
`

export function shader(
  { given, small = false, attributes, place = 'v.position', code = [], gives = {}, corner = '',
    dot = 'return vec4f(0., 0., 0., 1.);' }
) {
  return `
    ${small ? 'enable f16;\n' : ''}diagnostic(off, derivative_uniformity);
    ${EYE}\n${ME}\n${given.map(item => item.wgsl).join('\n')} struct Corner { ${members(attributes)} }
    struct Dot {
      @builtin(position) @invariant spot: vec4f${Object.keys(gives).length ? ', ' + members(gives) : ''}
    }
    ${corner ? TURNED : ''}
    ${code.join('\n')}
    @vertex fn corners(v: Corner) -> Dot {
      var o: Dot;
      let wp = (me.world * vec4f(${place}, 1.)).xyz;
      o.spot = eye.view * vec4f(wp - eye.at.xyz, 1.);
      ${corner}
      return o;
    }
    @fragment fn dots(o: Dot${
    /\bfront\b/.test(dot) ? ', @builtin(front_facing) front: bool' : ''
  }) -> @location(0) vec4f { ${dot} }
  `
}

// One way of drawing: a pipeline, and which lists of the shape go into it
export class Way {
  // into: { device, format, depth, samples }
  constructor(into,
    { name, text, given, attributes, each = [], cull = 'back', blend, colour = true, solid = true, now })
  {
    this.lists = Object.keys(attributes)
    this.formats = Object.values(attributes)
    const { device } = into
    const module = compile(device, text, name)
    const buffers = this.lists.map((name, i) => ({ arrayStride: BYTES[attributes[name]],
      stepMode: each.includes(name) ? 'instance' : 'vertex',
      attributes: [{ shaderLocation: i, offset: 0, format: attributes[name] }] })
    )
    this.pipeline = new Pipeline(device, {
      label: name,
      layout: device.createPipelineLayout({ bindGroupLayouts: given.map(item => item.layout) }),
      vertex: { module, buffers },
      primitive: { cullMode: cull },
      multisample: { count: into.samples },
      fragment: { module, targets: [{ format: into.format, blend, writeMask: colour ? GPUColorWrite.ALL : 0 }] },
      depthStencil: { format: into.depth, depthCompare: 'less-equal', depthWriteEnabled: solid }
    }, now)
  }

  get ready() {
    return this.pipeline.ready
  }

  check(geometry) { // a list of the wrong kind draws rubbish without a word
    this.lists.forEach((name, i) => {
      const attribute = geometry.attributes[name]
      if (!attribute || attribute.array.BYTES_PER_ELEMENT * attribute.size !== BYTES[this.formats[i]]) {
        throw new Error(`a shape without the right ${name} for ${this.pipeline.label || 'this material'}`)
      }
    })
  }
}

const only = (fields, names) => Object.fromEntries(names.map(name => [name, fields[name]]))

// `stage` is what the picture is made of, the same for all its materials: { scene, lamp }, each { device, format,
// depth, samples, given: [group 0, group 1] }
export class Material {
  constructor(stage, options) {
    // own: what it is given in group 2
    const { name, attributes, each, sees = 'front', blend, placed = ['position'] } = options
    this.name = name
    this.stage = stage
    this.options = options
    this.solid = !blend
    this.both = sees !== 'front'
    this.own = null
    // placed: the lists that `place` needs, all there is to depth and shadow
    const bare = only(attributes, placed)
    const lamp = stage.lamp
    this.lamp = new Way(lamp, { name: name + ', shadow', given: lamp.given, attributes: bare, each, cull: 'none',
      text: shader({ ...options, given: lamp.given, small: false, attributes: bare, code: options.moving,
        gives: { wp: 'vec3f' }, corner: 'o.wp = wp;', dot: 'return vec4f(length(o.wp - eye.at.xyz), 0., 0., 1.);' }) })
    this.ways = (sees === 'back first' ? ['front', 'back'] : [sees === 'both' ? 'none' : 'back']).map(cull =>
      this.way(cull, options)
    )
  }

  // Another way of drawing the same thing: what is different is in `more`
  way(cull, more = {}) {
    const all = { ...this.options, ...more }
    const { scene } = this.stage
    const given = all.own ? [...scene.given, all.own] : scene.given
    return new Way(scene, { ...all, given, cull, blend: BLEND[all.blend], solid: this.solid,
      text: shader({ ...all, given }) })
  }

  // Only its depth, before anything is painted
  depthWay() {
    const { placed = ['position'], attributes, moving } = this.options
    const given = this.stage.scene.given
    const bare = only(attributes, placed)
    return new Way(this.stage.scene, { name: this.name + ', depth', given, attributes: bare, each: this.options.each,
      colour: false,
      text: shader({ ...this.options, small: false, given, attributes: bare, code: moving, gives: {}, corner: '',
        dot: undefined }) })
  }
}
