// The materials of the lab in the picture (looks/finishes.js): one way of drawing for each, beside the ordinary one. A mesh
// knows which of its triangles belong to whom (finishRuns in ship/geo.js). Runs go on over small gaps, so every way throws
// away the corners that are not its own.
import { Given, levels, sampler } from '../lib/gpu.js'
import { bake, reliefsOf } from '../material-lab/paint.js'
import { finishCode, LAB_FINISHES, lookOf } from '../looks/finishes.js'
import { FACE, FINISHED, FINISHES, PLAIN_CERAMIC } from '../ship/geo.js'
import { FIELD, finishedShader, GL_DRAW, LIB, SMALL } from './lib.js'
import { BRDF } from './shine.js'
import { WANTED } from './shape.js'

const finishes = Object.keys(FINISHED).map(name => LAB_FINISHES[name])
const reliefs = [
  ...new Map(finishes.flatMap(({ material }) => reliefsOf(material)).map(each => [each.key, each])).values()
]
const LAYER = Object.fromEntries(reliefs.map(({ key }, i) => [key, i]))

const GIVEN = { reliefs: 'texture_2d_array<f32>', pictured: 'sampler', noise: 'texture_3d<f32>', smoothly: 'sampler' }

// the number of a corner's finish, 0 the ordinary way
const WHOSE = /* wgsl */ `
  const FINISH_OF = array<i32, ${FINISHES.length}>(${FINISHES.join(', ')});
  fn finishOf(mat: vec4f) -> i32 {
    let id = clamp(i32(mat.x * 255. + .5), 0, ${FINISHES.length - 1});
    if (id == 15 && mat.w * 255. > ${PLAIN_CERAMIC}.5) { return 0; }
    return FINISH_OF[id];
  }
`
// behind everything, where nothing is drawn
const onlyMine = number => `if (finishOf(v.mat) != ${number}) { o.spot = vec4f(0., 0., 2., 1.); }`

export function addFinishes(renderer, base) {
  const { device, surface, tier, half } = renderer
  WANTED.faces = true
  const own = renderer.finishGiven = new Given(device, 2, GIVEN)
  const plain = surface.options
  surface.ways = [surface.way('back', { code: [...plain.code, WHOSE], corner: plain.corner + onlyMine(0) })]
  surface.finishes = finishes.map((finish, i) =>
    surface.way('back', {
      name: `surface, ${Object.keys(FINISHED)[i]}`,
      own,
      attributes: { ...base.attributes, face: 'snorm16x4' },
      gives: { ...base.gives, face: 'vec4f' },
      code: [GL_DRAW, LIB, SMALL(half, half), BRDF, FIELD, WHOSE, 'var<private> face: vec4f;',
        finishCode(finish, LAYER), finishedShader((_, bare) => lookOf(finish)(bare), tier.bare)],
      corner: `${base.corner} o.face = v.face * ${FACE}.; ${onlyMine(i + 1)}`,
      dot: `face = o.face; ${base.dot}`
    })
  )
}

// Bakes the reliefs and hands them over
export function giveFinishes({ device, tier, noise, surface, finishGiven }) {
  const across = tier.tex
  const texture = device.createTexture({ label: 'reliefs', size: [across, across, reliefs.length], format: 'rgba8unorm',
    mipLevelCount: levels(across, across), usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
  for (const each of reliefs) {
    const baked = bake(device, each, across)
    const enc = device.createCommandEncoder()
    for (let level = 0; level < texture.mipLevelCount; level++) {
      const size = across >> level
      enc.copyTextureToTexture({ texture: baked, mipLevel: level }, { texture, mipLevel: level,
        origin: [0, 0, LAYER[each.key]] }, [size, size])
    }
    device.queue.submit([enc.finish()])
    baked.destroy()
  }
  const own = finishGiven.with({ reliefs: texture, noise, smoothly: sampler(device, { repeat: true }),
    pictured: sampler(device, { repeat: true, mips: true, sharp: tier.aniso[0] }) })
  for (const way of surface.finishes) way.own = own
}
