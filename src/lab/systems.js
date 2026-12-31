// Lets the labs switch between looks (src/looks) in the same picture. A look here may also have
//   change   code => code: the finished shader changed on the spot, to try something (wall.js)
import { bakeMaterials } from '../render/bake.js'
import { LOOKS } from '../looks/index.js'

// Keeps what each look needs, so that a switch is only another set of pictures and shaders
export function dressers(renderer) {
  const { surface, many, stage, tier, device } = renderer
  const made = {
    now: { paints: LOOKS.now.paints, plain: surface.ways[0], full: surface.full, many: many.ways[0],
      group: stage.scene.group, baked: renderer.baked }
  }
  return {
    made,
    // Only when it is asked for: a second set takes as much memory again, and an old tablet long to make
    async need(key, progress) {
      if (made[key]) return
      const { paints, change, ...look } = LOOKS[key]
      const codes = renderer.codesOf(look)
      // a piece of the code without the surface shader stays as it is
      const changed = code => change && code.includes('fn uber(') ? change(code) : code
      const way = (material, code) =>
        material.way('back', { name: `${material.name}, ${key}`, code: code.map(changed) })
      const ways = { plain: way(surface, codes.plain), full: way(surface, codes.full), many: way(many, codes.many) }
      // the same paints: the same pictures do
      let pictures = Object.values(made).find(other => other.paints === paints)
      if (!pictures) {
        const baked = await bakeMaterials(device, tier.tex, progress, tier.close || 8, paints)
        pictures = { baked, group: renderer.dress(baked) }
      }
      await Promise.all([...renderer.wait])
      if (!Object.values(ways).every(way => way.ready)) throw new Error(`the shaders of "${key}" could not be made`)
      made[key] = { ...ways, paints, group: pictures.group, baked: pictures.baked }
    },
    use(key) {
      const { plain, full, many: herd, group } = made[key]
      surface.ways[0] = plain
      surface.full = full
      many.ways[0] = herd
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
