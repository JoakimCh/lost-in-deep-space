// Lets the labs switch between looks (src/looks) in the same picture. A look here may also have
//   change   code => code: the finished shader changed on the spot, to try something (wall.js)
import { bakeMaterials } from '../render/bake.js'
import { LOOKS } from '../looks/index.js'

// Keeps what each look needs, so that a switch is only another set of pictures and shaders. bits: how exact the numbers in
// the shader are, 16 or 32 (SMALL in render/lib.js)
export function dressers(renderer) {
  const { surface, many, stage, tier, device } = renderer
  const usual = renderer.half ? 16 : 32
  const made = {
    now: { paints: LOOKS.now.paints, group: stage.scene.group, baked: renderer.baked,
      ways: { [usual]: { plain: surface.ways[0], full: surface.full, many: many.ways[0] } } }
  }
  const coming = new Map() // what is being made, so that nothing is made twice
  const ready = (key, bits = usual) => !!made[key]?.ways[bits]

  async function make(key, progress, bits) {
    const { paints, change, ...look } = LOOKS[key]
    const small = bits === 16
    const codes = renderer.codesOf(look, small)
    // a piece of the code without the surface shader stays as it is
    const changed = code => change && code.includes('fn uber(') ? change(code) : code
    const way = (material, code) =>
      material.way('back', { name: `${material.name}, ${key}, ${bits} bits`, code: code.map(changed), small })
    const ways = { plain: way(surface, codes.plain), full: way(surface, codes.full), many: way(many, codes.many) }
    // the same paints: the same pictures do
    let pictures = made[key] || Object.values(made).find(other => other.paints === paints)
    if (!pictures) {
      const baked = await bakeMaterials(device, tier.tex, progress, tier.close || 8, paints)
      pictures = { baked, group: renderer.dress(baked) }
    }
    await Promise.all([...renderer.wait])
    if (!Object.values(ways).every(way => way.ready)) throw new Error(`the shaders of "${key}" could not be made`)
    made[key] ||= { paints, group: pictures.group, baked: pictures.baked, ways: {} }
    made[key].ways[bits] = ways
  }

  // One after the other, or two would bake the same pictures
  let last = Promise.resolve()
  function need(key, progress, bits = usual) {
    if (ready(key, bits)) return Promise.resolve()
    const name = `${key} ${bits}`
    if (!coming.has(name)) {
      const making = last.then(() => make(key, progress, bits)).finally(() => coming.delete(name))
      last = making.catch(() => {})
      coming.set(name, making)
    }
    return coming.get(name)
  }

  return {
    made,
    ready,
    need,
    // Makes everything ready while one is already looking, so that no switch has to wait. Not on a phone or tablet: every
    // look takes as much memory again, and an old one long to make. There each is made when somebody asks for it
    async all(sizes = [usual]) {
      if (matchMedia('(pointer:coarse)').matches) return
      for (const bits of sizes) for (const key of Object.keys(LOOKS)) await need(key, undefined, bits)
    },
    use(key, bits = usual) {
      const { ways, group } = made[key]
      surface.ways[0] = ways[bits].plain
      surface.full = ways[bits].full
      many.ways[0] = ways[bits].many
      stage.scene.group = group
    }
  }
}

// what today's look is timed against: the one that is switched on, or else the next in the list
export const rival = key => key === 'now' ? Object.keys(LOOKS)[1] : key

// how much room the baked pictures take on the graphics chip, in MB
export const memory = ({ baked }) =>
  Object.values(baked).reduce((sum, texture) => {
    for (let level = 0; level < texture.mipLevelCount; level++) {
      sum += Math.max(1, texture.width >> level) * Math.max(1, texture.height >> level) * texture.depthOrArrayLayers * 4
    }
    return sum
  }, 0) / 1e6
