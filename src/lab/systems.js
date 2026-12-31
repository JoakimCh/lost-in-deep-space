// The ways of painting the lab can switch between. Each is the present shader, or a list of changes to it (laid.js), so
// the game itself never holds a proposal. A new idea is a file beside laid.js and one more name here
import { bakeMaterials } from '../render/bake.js'
import { LAID } from './laid.js'

export const SYSTEMS = { now: { name: 'Current', says: 'As the game is: large damage is baked into the pictures.' },
  laid: LAID }

// Keeps what each system needs, so that a switch is only another set of pictures and shaders
export function dressers(renderer) {
  const { surface, many, stage, tier, device, codes } = renderer
  const made = {
    now: { plain: surface.ways[0], full: surface.full, many: many.ways[0], group: stage.scene.group,
      baked: renderer.baked }
  }
  return {
    made,
    // Only when it is asked for: a second set takes as much memory again, and an old tablet long to make
    async need(key, progress) {
      if (made[key]) return
      const system = SYSTEMS[key]
      // a piece of the code without the surface shader stays as it is
      const changed = code => code.includes('fn uber(') ? system.draw(code) : code
      const way = (material, code) =>
        material.way('back', { name: `${material.name}, ${key}`, code: code.map(changed) })
      // only the shader is changed: the same pictures do
      const baked = system.bake
        ? await bakeMaterials(device, tier.tex, progress, tier.close || 8, system.bake)
        : renderer.baked
      const ways = { plain: way(surface, codes.plain), full: way(surface, codes.full),
        many: way(many, many.options.code) }
      await Promise.all([...renderer.wait])
      if (!Object.values(ways).every(way => way.ready)) throw new Error(`the shaders of "${key}" could not be made`)
      made[key] = { ...ways, group: system.bake ? renderer.dress(baked) : made.now.group, baked }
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

// how much room the baked pictures take on the graphics chip, in MB
export const memory = ({ baked }) =>
  Object.values(baked).reduce((sum, texture) => {
    for (let level = 0; level < texture.mipLevelCount; level++) {
      sum += Math.max(1, texture.width >> level) * Math.max(1, texture.height >> level) * texture.depthOrArrayLayers * 4
    }
    return sum
  }, 0) / 1e6
