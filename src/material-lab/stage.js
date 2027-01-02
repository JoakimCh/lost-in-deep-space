// The clean room itself: a plate or a ball of one material, one lamp, and a plain grey room around it. Nothing of the
// ship is in it but the sums for light (render/shine.js) and the slow noise. There is no model: one triangle covers the
// picture, and every dot works out what it looks at. So what is timed here is the material and its light, nothing else.
import { levels, Pass, shrink, Target, Uniform, sampler } from '../lib/gpu.js'
import { BRDF, CURVE } from '../render/shine.js'
import { makeNoise } from './noise.js'
import { bake, GREY, packed, paintCode, reliefsOf, settingsCode, shaderOf } from './paint.js'

export const PLATE = [1.2, .8] // half of its width and height, in metres
const FRAME = .07 // how wide the raised frame around the plate is
const SEAM = .6 // how far from the middle the two upright seams are
export const BALL = .6366 // so that it measures 4 m around, and pictures of half a metre fit a whole number of times
const AROUND = Math.PI * 2 * BALL
export const OPENING = Math.tan(25 * Math.PI / 180) // from the middle of the picture to its upper edge
const HDR = 'rgba16float'
// From far away the plate is read from a picture of itself, made once and this coarse, in metres a dot. Stains stay
// where
// they are when one comes closer, and every material costs the same
const COARSE = .012
export const FAR = COARSE * .75
const FAR_SIZE = PLATE.map(half => Math.round(half * 2 / COARSE))

// eye: w the shape, 0 plate, 1 ball. right, above, ahead: w where the middle lies (x, y), and how wide the picture is
// for its height. lamp: w how strong. room: how bright it is, pictures around the ball, metres a picture covers,
// how many metres a dot covers where the far picture begins
const VIEW = `
  struct View { eye: vec4f, right: vec4f, above: vec4f, ahead: vec4f, lamp: vec4f, room: vec4f }
`

// What the plate is like at one of its places, and how it is packed into the far picture
const PLATE_CODE = /* wgsl */ `
  // inside: how far from its edge. shade: how much of the light gets into its corners
  struct Seen { place: Place, inside: f32, shade: f32 }
  fn plateAt(at: vec3f) -> Seen {
    let gap = vec2f(${PLATE}) - abs(at.xy);
    let inside = min(gap.x, gap.y);
    var place: Place;
    place.at = at;
    place.uv = at.xy / view.room.z;
    // the plate is not flat: a raised frame with a slanting inner side, and two seams
    let inward = select(vec2f(0., -sign(at.y)), vec2f(-sign(at.x), 0.), gap.x < gap.y);
    let slant = smoothstep(0., .003, inside - ${FRAME}) * smoothstep(.015, .012, inside - ${FRAME});
    let field = smoothstep(.012, .015, inside - ${FRAME});
    let aside = abs(at.x) - ${SEAM};
    let seam = smoothstep(.006, .002, abs(aside)) * field;
    place.normal = normalize(vec3f(inward * slant * 1.1 - vec2f(sign(at.x) * sign(aside), 0.) * seam * .9, 1.));
    let corner = max(inside - ${FRAME + .015}, 0.);
    let shade = 1. - field * .45 * exp(-corner / .018) - seam * .6;
    // hands hold on to the edges, and lean on it at about a metre above the floor, which is at its lower edge
    place.touched = exp(-abs(inside - ${FRAME}) / .012) + .7 * exp(-max(inside, 0.) / .01) +
      .3 * exp(-pow((at.y - .25) / .22, 2.)) +
      .35 * exp(-abs(inside - ${FRAME}) / .06) + .35 * field * exp(-abs(aside) / .025);
    // dirt stays in the corners, in the seams and low down
    place.sheltered = field * (exp(-corner / .03) + exp(-max(abs(aside) - .003, 0.) / .007)) +
      .45 * smoothstep(-.35, -.8, at.y);
    return Seen(place, inside, shade);
  }
  fn sized(place: ptr<function, Place>) {
    (*place).reach = max(length((*place).dx), length((*place).dy)) * view.room.z;
    (*place).blur = max((*place).reach, .0002);
  }
`
const BAKED = /* wgsl */ `
  fn baked(uv: vec2f) -> Surface {
    var place = plateAt(vec3f((uv * 2. - 1.) * vec2f(${PLATE}), 0.)).place;
    place.dx = dpdx(place.uv);
    place.dy = dpdy(place.uv);
    sized(&place);
    return paint(place);
  }
  // roots, so that what is dark or small keeps its steps in eight bits
  fn farColourOf(uv: vec2f) -> vec4f {
    let made = baked(uv);
    return vec4f(sqrt(clamp(made.colour, vec3f(0.), vec3f(1.))), made.dull);
  }
  fn farShapeOf(uv: vec2f) -> vec4f {
    let made = baked(uv);
    return vec4f(made.slope * .5 + .5, made.metal, sqrt(clamp(made.lost * 4., 0., 1.)));
  }
`

const SCENE = /* wgsl */ `
  // The room as the surface sees it: dark floor, lighter ceiling with a long light in it, a pale wall to the left. The
  // duller the surface, the softer
  fn around(dir: vec3f, dull: f32) -> vec3f {
    let soft = mix(.05, 1.1, dull);
    var light = mix(vec3f(.07, .066, .06), vec3f(.3, .31, .31), smoothstep(-.5 - dull, .7 + dull, dir.y));
    let over = dir.xz / max(dir.y, .03);
    let strip = smoothstep(.28 + soft, .28 - soft * .5, abs(over.y - .5)) *
      smoothstep(1.5 + soft, 1.5 - soft, abs(over.x)) * smoothstep(0., .25, dir.y);
    light += vec3f(1., .97, .9) * strip * mix(3.2, .9, sqrt(dull));
    light += vec3f(.34, .36, .38) * smoothstep(.55 - soft, .55 + soft, -dir.x) *
      smoothstep(.45 + soft, .45 - soft, abs(dir.y - .1));
    return light * view.room.x;
  }

  fn scene(uv: vec2f) -> vec4f {
    let eye = view.eye.xyz;
    let across = (uv.x * 2. - 1. + view.right.w) * ${OPENING} * view.ahead.w;
    let up = (1. - uv.y * 2. + view.above.w) * ${OPENING};
    let dir = normalize(view.ahead.xyz + view.right.xyz * across + view.above.xyz * up);
    let isBall = view.eye.w > .5;
    let size = view.room.z;

    // what this dot looks at. Beside the thing it is carried on a little, so that the slopes stay whole at its edge
    var at: vec3f;
    var inside: f32;
    var shade = 1.;
    var place: Place;
    var alongU = vec3f(1., 0., 0.);
    var alongV = vec3f(0., 1., 0.);
    if (isBall) {
      let nearest = dot(eye, dir);
      inside = ${BALL * BALL} - dot(eye, eye) + nearest * nearest;
      at = eye + dir * (-nearest - sqrt(max(inside, 0.)));
      place.normal = normalize(at);
      let level = max(length(at.xz), 1e-4);
      place.uv = vec2f(atan2(at.x, at.z) / ${Math.PI * 2} * view.room.y,
        asin(clamp(place.normal.y, -1., 1.)) * ${BALL} / size);
      alongU = vec3f(at.z, 0., -at.x) / level;
      alongV = cross(place.normal, alongU);
    } else {
      at = eye - dir * eye.z / min(dir.z, -1e-4);
      let seen = plateAt(at);
      place = seen.place;
      shade = seen.shade;
      inside = seen.inside;
    }
    place.at = at;
    place.dx = dpdx(place.uv);
    place.dy = dpdy(place.uv);
    if (isBall) { // behind it, where once round begins again
      place.dx.x -= round(place.dx.x / view.room.y) * view.room.y;
      place.dy.x -= round(place.dy.x / view.room.y) * view.room.y;
    }
    sized(&place);
    let cover = clamp(inside / max(fwidth(inside), 1e-6) + .5, 0., 1.);

    var light = vec3f(.010, .011, .012) * (1.3 - length(uv - .5)) * (.3 + view.room.x);
    // the lamp itself, as a small bright spot
    let toLamp = view.lamp.xyz - eye;
    let off = length(toLamp - dir * dot(toLamp, dir));
    let lampLight = vec3f(1., .94, .84) * view.lamp.w;
    let spot = lampLight * (smoothstep(.022, .016, off) * .5 + .00004 / (off * off + .0006));
    if (cover <= 0.) { return vec4f(light + spot, 1.); }

    // near it is worked out, far it is read, and between the two it is a little of both
    let distant = select(0., smoothstep(view.room.w, view.room.w / .75, place.reach), HAS_FAR && !isBall);
    var made: Surface;
    if (distant < 1.) { made = paint(place); }
    if (distant > 0.) {
      let reads = size / (2. * vec2f(${PLATE}));
      let at = place.uv * reads + .5;
      let first = textureSampleGrad(farColour, edged, at, place.dx * reads, place.dy * reads);
      let second = textureSampleGrad(farShape, edged, at, place.dx * reads, place.dy * reads);
      let pictureOfIt = Surface(first.rgb * first.rgb, first.a, second.z, 0., second.xy * 2. - 1.,
        second.w * second.w / 4., 0., 0.);
      made = instead(made, pictureOfIt, distant);
    }
    let normal = normalize(place.normal - alongU * made.slope.x - alongV * made.slope.y);
    let back = -dir;
    let squarely = max(dot(normal, back), .02);
    // unevenness too fine to be seen scatters the light instead
    let shine = min(sqrt(pow(max(made.dull * made.dull, .006), 2.) + made.lost), 1.);
    let dull = sqrt(shine);
    let straight = mix(vec3f(.04), made.colour, made.metal);
    let matt = made.colour * (1. - made.metal);
    let glance = allAround(dull, squarely);
    var thrown = matt * around(normal, 1.) + around(reflect(dir, normal), dull) * (straight * glance.x + glance.y);
    let way = view.lamp.xyz - at;
    let far = dot(way, way);
    let toward = way / sqrt(far);
    let facing = max(dot(normal, toward), 0.);
    thrown += lampLight / (far + .12) * facing * (matt + ggx(normal, back, toward, shine, straight, squarely));
    light = mix(light, thrown * shade, cover);
    return vec4f(light + select(spot, vec3f(0.), dot(toLamp, toLamp) > dot(at - eye, at - eye) && cover > .5), 1.);
  }
`

const LAST = /* wgsl */ `
  ${CURVE}
  fn finished(uv: vec2f) -> vec4f {
    let c = textureSampleLevel(drawn, smoothly, uv, 0.).rgb * 1.5;
    return vec4f(pow(clamp(curve(c, dot(c, vec3f(.2126, .7152, .0722))), vec3f(0.), vec3f(1.)), vec3f(1. / 2.2)), 1.);
  }
`

export class Stage {
  constructor(device, canvas) {
    Object.assign(this, { device, canvas })
    this.context = canvas.getContext('webgpu')
    const format = navigator.gpu.getPreferredCanvasFormat()
    this.context.configure({ device, format, alphaMode: 'opaque' })
    this.view = new Uniform(device, 24)

    this.target = new Target(device, { format: HDR })
    const smoothly = sampler(device, { repeat: true })
    this.shared = { view: this.view.buffer, smoothly,
      pictured: sampler(device, { repeat: true, mips: true, sharp: 8 }) }
    this.edged = sampler(device, { mips: true, sharp: 8 }) // and does not go round
    // colour and dullness, then slope, metal and what is lost
    this.far = Object.fromEntries(
      ['farColour', 'farShape'].map(
        label => [label,
          device.createTexture({ label, size: FAR_SIZE, format: 'rgba8unorm', mipLevelCount: levels(...FAR_SIZE),
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING })]
      )
    )
    this.noises = new Map() // the blocks of slow noise made so far
    this.pictures = new Map() // the baked relief of whatever has one
    this.made = new Map() // what each material needs, with what was picked for it: { dials, passes, bakers, bound, groups }, groups for every noise
    this.last = new Pass(device, { name: 'finished picture', given: { drawn: 'texture_2d<f32>', smoothly: 'sampler' },
      format, code: LAST, call: 'finished(uv)', now: true })
    this.smoothly = smoothly
    this.showing = 'material' // or 'grey', for timing what the light alone costs
  }

  // Shows this material from now on, with these settings and amounts, and this kind of slow noise. Baked and
  // compiled the
  // first time only
  take(material, values, kind) {
    const { device, shared, pictures, noises } = this
    this.material = material
    const key = shaderOf(material, values)
    if (!this.made.has(key)) {
      const dials = new Uniform(device, packed(material, values).length)
      const reliefs = reliefsOf(material)
      // two materials with the same relief, such as the cracks, share its picture
      for (const each of reliefs) if (!pictures.has(each.key)) pictures.set(each.key, bake(device, each))
      const bound = { ...shared, dials: dials.buffer,
        ...Object.fromEntries(reliefs.map(each => [`${each.key}Picture`, pictures.get(each.key)])) }
      const given = { view: 'uniform View', dials: 'uniform Settings', noise: 'texture_3d<f32>', smoothly: 'sampler',
        pictured: 'sampler', ...Object.fromEntries(reliefs.map(({ key }) => [`${key}Picture`, 'texture_2d<f32>'])) }
      const head = 'diagnostic(off, derivative_uniformity);'
      const code = paintCode(material, values)
      const codes = { material: `const HAS_FAR = true;${code}`, grey: `const HAS_FAR = false;${GREY}` }
      const bakers = Object.fromEntries(
        Object.keys(this.far).map(
          name => [name,
            new Pass(device, { name: `${material.name}, ${name}`, given, format: 'rgba8unorm', now: true, head,
              code: [VIEW, settingsCode(material), code, PLATE_CODE, BAKED].join('\n'), call: `${name}Of(uv)` })]
        )
      )
      Object.assign(bound, this.far, { edged: this.edged })
      const passes = Object.fromEntries(Object.entries(codes).map(([what, paint]) => {
        const pass = new Pass(device, { name: `${material.name}, ${what}`, format: HDR, now: true, head,
          given: { ...given, farColour: 'texture_2d<f32>', farShape: 'texture_2d<f32>', edged: 'sampler' },
          code: [VIEW, settingsCode(material), paint, PLATE_CODE, BRDF, SCENE].join('\n'), call: 'scene(uv)' })
        return [what, pass]
      }))
      this.made.set(key, { dials, passes, bakers, bound, groups: new Map() })
    }
    const { dials, passes, bakers, bound, groups } = this.made.get(key)
    if (!noises.has(kind)) noises.set(kind, makeNoise(device, kind))
    if (!groups.has(kind)) {
      const all = { ...bound, noise: noises.get(kind) }
      const every = Object.entries({ ...passes, ...bakers })
      groups.set(kind, Object.fromEntries(every.map(([what, pass]) => [what, pass.give(all)])))
    }
    Object.assign(this, { passes, bakers, groups: groups.get(kind) })
    const given = packed(material, values)
    dials.set(...given)
    const now = [key, kind, ...given].join(' ')
    this.stale ||= now !== this.baked // the far picture shows something else
    this.baked = now
  }

  bakeFar() {
    this.stale = false
    const enc = this.device.createCommandEncoder()
    for (const [name, picture] of Object.entries(this.far)) {
      this.bakers[name].run(enc, picture.createView({ baseMipLevel: 0, mipLevelCount: 1 }), this.groups[name])
    }
    this.device.queue.submit([enc.finish()])
    for (const picture of Object.values(this.far)) shrink(this.device, picture)
  }

  resize() {
    const ratio = devicePixelRatio || 1
    const [width, height] = [innerWidth, innerHeight].map(size => Math.max(1, Math.round(size * ratio)))
    if (!this.target.resize(width, height)) return
    Object.assign(this.canvas, { width, height })
    this.group = this.last.give({ drawn: this.target.view, smoothly: this.smoothly })
  }

  // target: what the eye looks at. eye, lamp: where they are. ball: or else a plate. middle: where in the picture
  // the thing stands, from the middle.
  // lampLight, room: how bright. far: how many metres a dot covers where the far picture begins
  set({ eye, target, lamp, ball, middle, lampLight, room, far = FAR }) {
    const gaze = eye.map((each, i) => target[i] - each)
    const ahead = gaze.map(each => each / Math.hypot(...gaze))
    const level = Math.hypot(ahead[0], ahead[2])
    const right = [-ahead[2] / level, 0, ahead[0] / level]
    const above = [right[1] * ahead[2] - right[2] * ahead[1], right[2] * ahead[0] - right[0] * ahead[2],
      right[0] * ahead[1] - right[1] * ahead[0]]
    const { width, height } = this.canvas
    const { size } = this.material
    const round = ball ? 2 ** Math.round(Math.log2(AROUND / size)) : 0
    this.view.set(...eye, ball ? 1 : 0, ...right, middle[0], ...above, middle[1], ...ahead, width / height, ...lamp,
      lampLight, room, round, size, far)
  }

  paint(enc) {
    if (this.stale) this.bakeFar()
    const pass = enc.beginRenderPass(this.target.pass)
    pass.setPipeline(this.passes[this.showing].pipeline.ready)
    pass.setBindGroup(0, this.groups[this.showing])
    pass.draw(3)
    pass.end()
  }

  render() {
    const enc = this.device.createCommandEncoder()
    this.paint(enc)
    this.last.run(enc, this.context.getCurrentTexture().createView(), this.group)
    this.device.queue.submit([enc.finish()])
  }

  // what timing wants to know (lab/measure.js)
  get picture() {
    return { paint: enc => this.paint(enc), slots: { send() {} } }
  }
}
