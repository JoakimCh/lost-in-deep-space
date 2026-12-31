// The loading machine in a workshop: ordinary magazines go in at the side, a crank winds the rounds into a drum for the
// submachine gun (deeds.js, `winder`).
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'

const { STEEL, CERAMIC } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const PAINTED = { rust: .12, grow: .03, variant: 4 }
const DARK = [.13, .14, .15]
const GREEN = [.2, .31, .25]

const shell = (geo, x, y, z, open) => {
  geo.set(CERAMIC, DARK, PAINTED).lathe(x, y, z, open
    ? [[0, 0], [.074, 0], [.08, .006], [.08, .056], [.074, .056], [.073, .012], [0, .012]]
    : [[0, 0], [.074, 0], [.08, .006], [.08, .054], [.074, .06], [.03, .062], [.026, .068], [0, .068]], 26)
}

function winder(site) {
  const { geo } = site
  const was = geo.solid
  const wasTough = geo.tough
  geo.solid = false
  geo.tough = 1
  // an iron foot
  geo.set(CERAMIC, GREEN, { rust: .3, grow: .06, variant: 4 }).slab(-.3, 0, .1, .3, .05, .62, .012).lathe(0, .05, .36, [
    [.2, 0],
    [.13, .05],
    [.1, .16],
    [.095, .5],
    [.12, .68],
    [.2, .76],
    [.21, .78],
    [0, .78]
  ], 22)
  // the table, worn bright
  geo.slab(-.4, .82, .12, .4, .875, .62, .014)
  geo.set(STEEL, [1.25, 1.26, 1.28], { rust: .06, grow: 0 }).slab(-.37, .875, .15, .37, .885, .59, .004)
  for (const [x, z] of [[-.25, .16], [.25, .16], [-.25, .56], [.25, .56]]) {
    geo.set(STEEL, [.9, .9, .9], CLEAN).cyl([x, .05, z], [x, .068, z], .017, .015, 6)
  }
  // the chuck and its three jaws
  geo.set(CERAMIC, [.16, .17, .18], PAINTED).lathe(.02, .885, .38, [[0, 0], [.125, 0], [.125, .02], [.105, .03], [0,
    .03]], 28)
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.094 + .5
    geo.set(STEEL, [1.3, 1.3, 1.32], CLEAN).push().move(.02 + Math.cos(angle) * .098, .915,
      .38 + Math.sin(angle) * .098).rotY(
        -angle
      )
      .slab(-.014, 0, -.012, .014, .05, .012, .003).pop()
  }
  // rounds, the first turns of the spiral
  shell(geo, .02, .916, .38, true)
  geo.set(CERAMIC, [.62, .45, .16], { ...CLEAN, variant: 2 }).tube(Array.from({ length: 34 }, (_, i) => {
    const angle = i * .42
    const radius = .066 - i * .00125
    return [.02 + Math.cos(angle) * radius, .944, .38 + Math.sin(angle) * radius]
  }), .0052, 5)
  // the magazine well, three of them waiting in it
  geo.set(CERAMIC, GREEN, PAINTED).slab(-.31, .885, .3, -.19, 1.12, .46, .01).slab(-.2, .95, .35, -.1, .985, .41, .005)
  geo.set(CERAMIC, DARK, PAINTED)
  for (const [z, height] of [[.335, .17], [.38, .13], [.425, .1]]) {
    geo.push().move(-.25, 1.1, z).rotZ(.06).slab(-.036, 0, -.013, .036, height, .013, .004).pop()
  }
  geo.set(CERAMIC, GREEN, PAINTED).slab(.2, .885, .27, .33, 1.13, .49, .016)
  geo.set(STEEL, [1.2, 1.2, 1.2], CLEAN).cyl([.33, 1.02, .38], [.375, 1.02, .38], .02, .02, 12)
  site.part([.385, 1.02, .38], 'spin', () => {
    geo.set(CERAMIC, [.12, .12, .13], PAINTED).tube(
      Array.from({ length: 25 }, (_, i) => [.385, 1.02 + Math.cos(i * .2618) * .135, .38 + Math.sin(i * .2618) * .135]),
      .011,
      7
    )
    for (const index of [.4, 2.494, 4.589]) {
      geo.tube([[.385, 1.02, .38], [.385, 1.02 + Math.cos(index) * .13, .38 + Math.sin(index) * .13]], .009, 6)
    }
    geo.set(STEEL, [1.3, 1.3, 1.3], CLEAN).cyl([.37, 1.02, .38], [.4, 1.02, .38], .024, .024, 12)
    geo.set(MATERIAL.TIMBER, [1.05, .62, .35], CLEAN).cyl([.385, 1.155, .38], [.47, 1.155, .38], .015, .018, 10)
  }, { axis: [1, 0, 0], name: 'crank', quiet: 1 })
  // empty ones underneath
  geo.set(CERAMIC, GREEN, PAINTED).slab(-.27, .3, .14, .27, .325, .26, .004)
  for (const [x, y] of [[-.17, .325], [.15, .325], [-.17, .394], [.15, .394], [-.17, .463]]) {
    shell(geo, x, y, .2)
  }
  geo.set(CERAMIC, [.86, .83, .72], { ...CLEAN, variant: 2 }).slab(-.19, 1.36, .02, .19, 1.6, .032, .003)
  text(geo, 'DRUM', 0, 1.52, .034, .06, [.86, .83, .72], { ink: 1 })
  text(geo, 'FIFTY', 0, 1.43, .034, .045, [.86, .83, .72], { ink: 1 })
  geo.solid = true
  geo.hit(0, .56, .36, .84, 1.12, .54)
  geo.hit(0, 1.48, .03, .4, .26, .05)
  geo.solid = was
  geo.tough = wasTough
  site.use('look', [0, 1, .5], { what: 'winder', label: 'A loading machine' })
  site.surf([.06, .89, .56])
}

Object.assign(PROPS, alone({ winder }))
