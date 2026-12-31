// The loading machine in a workshop: ordinary magazines go in at the side, a crank winds the rounds into a drum for the
// submachine gun (deeds.js, `winder`).
import { M } from './geo.js'
import { text } from './signs.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'

const { STEEL, CERAMIC } = M
const NO = { rust: 0, grow: 0 }
const SH = { rust: .12, grow: .03, ex: 4 }
const DARK = [.13, .14, .15]
const GREEN = [.2, .31, .25]

const shell = (g, x, y, z, open) => {
  g.set(CERAMIC, DARK, SH).lathe(x, y, z, open
    ? [[0, 0], [.074, 0], [.08, .006], [.08, .056], [.074, .056], [.073, .012], [0, .012]]
    : [[0, 0], [.074, 0], [.08, .006], [.08, .054], [.074, .06], [.03, .062], [.026, .068], [0, .068]], 26)
}

function winder(c) {
  const { g } = c
  const was = g.solid
  const soft = g.tough
  g.solid = false
  g.tough = 1
  // an iron foot
  g.set(CERAMIC, GREEN, { rust: .3, grow: .06, ex: 4 }).slab(-.3, 0, .1, .3, .05, .62, .012).lathe(0, .05, .36, [[.2,
    0], [.13, .05], [.1, .16], [.095, .5], [.12, .68], [.2, .76], [.21, .78], [0, .78]], 22)
  // the table, worn bright
  g.slab(-.4, .82, .12, .4, .875, .62, .014)
  g.set(STEEL, [1.25, 1.26, 1.28], { rust: .06, grow: 0 }).slab(-.37, .875, .15, .37, .885, .59, .004)
  for (const [x, z] of [[-.25, .16], [.25, .16], [-.25, .56], [.25, .56]]) {
    g.set(STEEL, [.9, .9, .9], NO).cyl([x, .05, z], [x, .068, z], .017, .015, 6)
  }
  // the chuck and its three jaws
  g.set(CERAMIC, [.16, .17, .18], SH).lathe(.02, .885, .38, [[0, 0], [.125, 0], [.125, .02], [.105, .03], [0, .03]], 28)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + .5
    g.set(STEEL, [1.3, 1.3, 1.32], NO).push().move(.02 + Math.cos(a) * .098, .915, .38 + Math.sin(a) * .098).rotY(-a)
      .slab(-.014, 0, -.012, .014, .05, .012, .003).pop()
  }
  // rounds, the first turns of the spiral
  shell(g, .02, .916, .38, true)
  g.set(CERAMIC, [.62, .45, .16], { ...NO, ex: 2 }).tube(Array.from({ length: 34 }, (_, i) => {
    const a = i * .42
    const q = .066 - i * .00125
    return [.02 + Math.cos(a) * q, .944, .38 + Math.sin(a) * q]
  }), .0052, 5)
  // the magazine well, three of them waiting in it
  g.set(CERAMIC, GREEN, SH).slab(-.31, .885, .3, -.19, 1.12, .46, .01).slab(-.2, .95, .35, -.1, .985, .41, .005)
  g.set(CERAMIC, DARK, SH)
  for (const [z, h] of [[.335, .17], [.38, .13], [.425, .1]]) {
    g.push().move(-.25, 1.1, z).rotZ(.06).slab(-.036, 0, -.013, .036, h, .013, .004).pop()
  }
  g.set(CERAMIC, GREEN, SH).slab(.2, .885, .27, .33, 1.13, .49, .016)
  g.set(STEEL, [1.2, 1.2, 1.2], NO).cyl([.33, 1.02, .38], [.375, 1.02, .38], .02, .02, 12)
  c.part([.385, 1.02, .38], 'spin', () => {
    g.set(CERAMIC, [.12, .12, .13], SH).tube(
      Array.from({ length: 25 }, (_, i) => [.385, 1.02 + Math.cos(i * .2618) * .135, .38 + Math.sin(i * .2618) * .135]),
      .011,
      7
    )
    for (const a of [.4, 2.494, 4.589]) {
      g.tube([[.385, 1.02, .38], [.385, 1.02 + Math.cos(a) * .13, .38 + Math.sin(a) * .13]], .009, 6)
    }
    g.set(STEEL, [1.3, 1.3, 1.3], NO).cyl([.37, 1.02, .38], [.4, 1.02, .38], .024, .024, 12)
    g.set(M.TIMBER, [1.05, .62, .35], NO).cyl([.385, 1.155, .38], [.47, 1.155, .38], .015, .018, 10)
  }, { ax: [1, 0, 0], name: 'crank', quiet: 1 })
  // empty ones underneath
  g.set(CERAMIC, GREEN, SH).slab(-.27, .3, .14, .27, .325, .26, .004)
  for (const [x, y] of [[-.17, .325], [.15, .325], [-.17, .394], [.15, .394], [-.17, .463]]) {
    shell(g, x, y, .2)
  }
  g.set(CERAMIC, [.86, .83, .72], { ...NO, ex: 2 }).slab(-.19, 1.36, .02, .19, 1.6, .032, .003)
  text(g, 'DRUM', 0, 1.52, .034, .06, [.86, .83, .72], { ink: 1 })
  text(g, 'FIFTY', 0, 1.43, .034, .045, [.86, .83, .72], { ink: 1 })
  g.solid = true
  g.hit(0, .56, .36, .84, 1.12, .54)
  g.hit(0, 1.48, .03, .4, .26, .05)
  g.solid = was
  g.tough = soft
  c.use('look', [0, 1, .5], { what: 'winder', label: 'A loading machine' })
  c.surf([.06, .89, .56])
}

Object.assign(PROPS, alone({ winder }))
