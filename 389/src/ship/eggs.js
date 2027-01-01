// What the creatures leave.
import { MATERIAL } from './geo.js'
import { made } from './made.js'

const { CERAMIC } = MATERIAL

// ---- what the creatures leave. half: hatched, open and dry
export function eggshell(...args) {
  return made('soft', eggshell_, args)
}

function eggshell_(geo, dice, x, y, z, scale, open = true) {
  const was = geo.solid
  geo.solid = false
  const hue = dice.pick([[1.5, 1.35, 1], [1.3, 1.1, .85], [1.1, 1.05, .9]])
  const cut = open ? dice.between(.35, .6) : 1
  const prof = []
  geo.push().move(x, y, z).rotY(dice.between(0, 6)).rotX(open ? dice.between(-.5, .5) : dice.between(-.1, .1))
  for (let i = 0; i <= 8; i++) {
    const share = i / 8 * cut
    const y0 = share * Math.PI
    prof.push([Math.sin(y0) * scale * .62 * (1 + .12 * Math.cos(y0)), (1 - Math.cos(y0)) * scale * .85 - .02])
  }
  if (open) {
    for (let i = 7; i > 1; i--) prof.push([prof[i][0] * .92, prof[i][1] + .01])
  }
  geo.set(CERAMIC, hue, { rust: 0, grow: .1 }).lathe(0, 0, 0, prof, 16)
  if (open) {
    const top = prof[8]
    for (let i = 0; i < 9; i++) {
      const y0 = i * .698
      geo.set(CERAMIC, hue, { rust: 0, grow: .1 }).leaf([Math.cos(y0) * top[0] * .97, top[1] - .02,
        Math.sin(y0) * top[0] * .97], [Math.cos(y0) * .35, 1, Math.sin(y0) * .35], scale * dice.between(.15, .5),
        scale * .42, -.4, 2, 0)
    }
    geo.set(MATERIAL.FLESH, [.9, .6, .4], { rust: 0, grow: 0 }).blob(0, .02, 0, scale * .5, scale * .16, scale * .5, 10,
      .2, true)
  }
  geo.pop()
  if (open) {
    for (let i = dice.whole(2, 5); i--;) {
      const angle = dice.between(0, 6.3)
      const width = scale * dice.between(.7, 1.8)
      geo.set(CERAMIC, hue, { rust: 0, grow: .1 }).push().move(x + Math.cos(angle) * width, y + .008,
        z + Math.sin(angle) * width).rotY(angle)
      geo.box(0, 0, 0, scale * .3, .01, scale * .22, .003)
      geo.pop()
    }
  }
  geo.solid = was
}
