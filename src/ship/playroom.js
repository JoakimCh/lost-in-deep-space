// For the smallest at school: a corner to read in, and the alphabet with the board where everybody was measured.
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { cushion } from './cushion.js'
import { text } from './signs.js'

const { STEEL, TIMBER, CERAMIC, FABRIC } = MATERIAL
const TAU = Math.PI * 2
const WOOD = [1.25, .98, .66]
const CLEAN = { rust: 0, grow: .07 }
const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const GAY = [[.75, .2, .13], [.16, .4, .52], [.85, .6, .14], [.25, .45, .22], [.55, .25, .45], [.85, .42, .18]]
const CREAM = [.98, .95, .84]
const NAMES = ['ANNA', 'IVO', 'MILA', 'TOMAS', 'JUN', 'ELSE', 'OSKAR', 'NADIA', 'PIA', 'LEV', 'RUTH', 'SAMI']

export function rabbit(geo, dice, tint) { // sits, its back at z = 0; darned more than once
  // one eye is a button
  const clean = { rust: 0, grow: .1 }
  geo.set(FABRIC, tint, clean).blob(0, .1, .09, .075, .1, .065, 14, .03).blob(0, .245, .1, .06, .058, .055, 14, .02)
  for (const side of [-1, 1]) {
    geo.tube(
      curve([[side * .03, .28, .095], [side * .045, .37, .08], [side * (side > 0 ? .1 : .05), side > 0 ? .4 : .45,
        .085]], 8),
      .017,
      8
    )
    geo.blob(side * .06, .03, .17, .03, .028, .065, 10, .02)
    geo.tube(curve([[side * .06, .16, .1], [side * .1, .11, .13], [side * .085, .06, .15]], 7), .019, 8)
  }
  geo.set(CERAMIC, [.03, .03, .03], SMOOTH)
  geo.blob(-.022, .258, .152, .007, .007, .004, 8, 0)
  geo.set(STEEL, [1.4, 1.2, .8], { rust: 0, grow: 0 }).blob(.022, .258, .152, .008, .008, .004, 8, 0)
  geo.set(FABRIC, tint.map((v, i) => v * [1.5, .8, .5][i]), clean).quad([-.03, .07, .1565], [.02, .062, .1565], [.024,
    .112, .158], [-.026, .118, .158], [0, 0, 1], [0, 0, .2, 0, .2, .2, 0, .2])
}

// leaning back with its cover to the room, foot at (x, y, z)
export function picturebook(geo, dice, x, y, z) {
  const width = dice.between(.17, .24)
  const height = dice.between(.2, .27)
  const tint = dice.pick(GAY)
  const u = dice.pick(GAY.filter(other => other !== tint))
  geo.push().move(x, y, z).rotX(-.3).rotZ(dice.between(-.04, .04))
  geo.set(CERAMIC, tint, SMOOTH).slab(-width / 2, 0, -.012, width / 2, height, 0, .001)
  const face = (place, site, z) => {
    geo.set(CERAMIC, site, SMOOTH)
    geo.quad(...place.map(point => [point[0] * width, point[1] * height, z]), [0, 0, 1])
  }
  const stripe = dice.whole(0, 3)
  face([[-.4, .1], [.4, .1], [.4, .68], [-.4, .68]], stripe === 1 ? [.05, .07, .18] : CREAM, .0008)
  if (stripe === 0) {
    face([[-.3, .12], [.3, .12], [.3, .2], [-.3, .2]], [.25, .42, .2], .0014)
    geo.set(CERAMIC, u, SMOOTH).blob(0, height * .42, .001, width * .16, height * .16, .001, 12, 0)
  } else if (stripe === 1) {
    for (let i = 0; i < 7; i++) {
      geo.set(CERAMIC, [.95, .85, .4], SMOOTH).blob(dice.between(-.34, .34) * width, dice.between(.16, .62) * height,
        .001, .005, .005, .0008, 6, 0)
    }
  } else if (stripe === 2) {
    face([[-.28, .14], [.18, .14], [.18, .38], [-.28, .38]], u, .0014)
    face([[-.34, .38], [.24, .38], [-.05, .6], [-.05, .6]], tint, .0016)
  } else {
    for (let i = 0; i < 3; i++) {
      face([[-.3 + i * .22, .14], [-.14 + i * .22, .14], [-.14 + i * .22, .3 + i * .12], [-.3 + i * .22, .3 + i * .12]],
        GAY[i * 2], .0014)
    }
  }
  face([[-.34, .78], [.3, .78], [.3, .84], [-.34, .84]], CREAM, .0008)
  face([[-.34, .88], [.05, .88], [.05, .91], [-.34, .91]], CREAM, .0008)
  geo.pop()
}

Object.assign(PROPS, alone({
  nookbooks(site) {
    const { geo, dice } = site
    const paint = dice.pick([[.42, .56, .5], [.72, .5, .28], [.5, .55, .62]])
    geo.solid = false
    // the shelf: three steps, every book showing its face
    geo.set(TIMBER, WOOD, CLEAN)
    for (const x of [-1.12, -.02]) {
      geo.sheet(2, 2, (u, v) => [x, v * .95, .03 + (1 - u) * (.4 - v * .2)]).sheet(2, 2,
        (u, v) => [x + .02, v * .95, .03 + u * (.4 - v * .2)]).quad([x, 0, .43], [x + .02, 0, .43], [x + .02, .95, .23],
          [x, .95, .23], null, [0, 0, .02, 0, .02, 1, 0, 1]).quad([x, .95, .23], [x + .02, .95, .23], [x + .02, .95,
          .03], [x, .95, .03], [0, 1, 0])
    }
    geo.slab(-1.1, .02, .02, -.02, .93, .035, 0)
    for (let j = 0; j < 3; j++) {
      const y = .1 + j * .29
      const z = .4 - j * .062
      geo.set(TIMBER, WOOD, CLEAN).slab(-1.1, y - .012, z - .16, -.02, y, z, .002)
      geo.set(CERAMIC, paint, { rust: .05, grow: .08, variant: 4 }).slab(-1.1, y - .03, z, -.02, y + .05, z + .012,
        .003)
      for (let i = 0; i < 4; i++) {
        if (dice.chance(.84)) picturebook(geo, dice, -.97 + i * .27 + dice.between(-.015, .015), y, z - .035)
      }
    }
    // a round rug, plaited in rings
    {
      const startX = .5
      const farZ = .98
      const radius = .72
      const from = geo.vertexCount
      const tint = dice.pick(GAY)
      const tint2 = dice.pick(GAY.filter(other => other !== tint))
      geo.set(FABRIC, tint, { rust: .1, grow: .2 }).sheet(40, 9,
        (u,
          v) => [startX + Math.cos(u * TAU) * radius * v, .017 + .003 * Math.sin(v * 9 * Math.PI),
          farZ + Math.sin(u * TAU) * radius * v])
      geo.paint(from, (u, v) => {
        const stripe = Math.round(v * 9) % 3
        return (stripe === 0 ? tint : stripe === 1 ? tint2 : CREAM).map(corner => corner * .62)
      })
      geo.laid(from, 5)
    }
    const seat = (x, z, width, tint, yaw, tilt = 0) => {
      geo.push().move(x, .014, z).rotY(yaw).rotX(tilt)
      geo.set(FABRIC, tint, { rust: .08, grow: .12 })
      cushion(geo, dice, width, .16, width, { round: .07, crown: .035, sag: .05, piping: tint.map(v => v * .6),
        split: .15 })
      geo.pop()
    }
    const tint = dice.shuffle([...GAY])
    seat(.42, .62, .56, tint[0].map(v => v * .8), dice.between(-.3, .3))
    seat(.98, .95, .5, tint[1].map(v => v * .8), dice.between(-.6, .6))
    geo.push().move(1.0, .22, .03).rotX(1.36)
    geo.set(FABRIC, tint[2].map(v => v * .8), CLEAN)
    cushion(geo, dice, .5, .13, .42, { round: .06, crown: .03, sag: .03 })
    geo.pop()
    geo.push().move(.4, .15, .52).rotY(dice.between(-.3, .5))
    rabbit(geo, dice, dice.pick([[.72, .62, .48], [.5, .5, .52], [.62, .46, .32]]))
    geo.pop()
    if (dice.chance(.8)) {
      geo.push().move(.92, .185, .98).rotY(dice.between(-.6, .6)).rotX(-Math.PI / 2 + .3)
      picturebook(geo, dice, 0, -.1, .02)
      geo.pop()
    }
    // planets on threads, under a hoop
    {
      const startX = .55
      const farZ = .85
      const farY = Math.min(site.height - .75, 2.25)
      const radius = .3
      geo.set(TIMBER, WOOD, CLEAN).tube(
        Array.from({ length: 25 },
          (_, i) => [startX + Math.cos(i / 24 * TAU) * radius, farY, farZ + Math.sin(i / 24 * TAU) * radius]),
        .007,
        6
      )
      const line = (from, to) => geo.set(FABRIC, [.8, .78, .7], CLEAN).tube([from, to], .0016, 3)
      for (let i = 0; i < 3; i++) {
        const angle = i * TAU / 3
        line([startX + Math.cos(angle) * radius, farY, farZ + Math.sin(angle) * radius], [startX, farY + .28, farZ])
      }
      line([startX, farY + .28, farZ], [startX, site.height, farZ])
      const place = [[.075, [.95, .7, .2]], [.03, [.6, .42, .3]], [.04, [.2, .42, .6]], [.035, [.7, .3, .18]], [.06, [
        .75,
        .6,
        .42
      ]], [.05, [.82, .74, .5]]]
      for (const [step, [size, color]] of place.entries()) {
        const angle = step * TAU / 5
        const distance = step ? radius : 0
        const x = startX + Math.cos(angle) * distance
        const z = farZ + Math.sin(angle) * distance
        const y = farY - (step ? dice.between(.12, .32) : .05)
        line([x, farY + (step ? 0 : .28), z], [x, y + size, z])
        geo.set(CERAMIC, color, SMOOTH).blob(x, y, z, size, size, size, 16, .01)
        if (step === 5) {
          geo.push().move(x, y, z).rotX(.4).tube(
            Array.from({ length: 19 }, (_, i) => [Math.cos(i / 18 * TAU) * .085, 0, Math.sin(i / 18 * TAU) * .085]),
            .006,
            5
          ).pop()
        }
      }
    }
    site.front?.(.45, .5, 1.5, 1.2)
    geo.solid = true
    geo.hit(-.56, .47, .22, 1.14, .95, .42)
    geo.hit(.42, .08, .62, .5, .14, .5)
    site.surf([.98, .2, .8])
    site.use('look', [-.56, .7, .4], { what: 'picturebooks', label: 'Picture books' })
    site.use('look', [.4, .35, .6], { what: 'rabbit', label: 'A rabbit' })
  },
  letters(site) { // flat on the wall
    const { geo, dice } = site
    geo.solid = false
    const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const lay = dice.whole(0, 5)
    for (let i = 0; i < 26; i++) {
      if (dice.chance(.05)) continue
      const x = -1.2 + (i % 13) * .168
      const y = i < 13 ? 2.02 : 1.79
      const tint = GAY[(i * 5 + lay) % 6].map(v => v * .8)
      geo.push().move(x, y, .008).rotZ(dice.between(-.03, .03) + (dice.chance(.05) ? .5 : 0))
      geo.set(CERAMIC, CREAM, SMOOTH).slab(-.074, -.098, -.004, .074, .098, 0, 0)
      text(geo, ALPHABET[i], 0, .012, .0012, .135, tint, { ink: 2, pad: .22 })
      geo.pop()
    }
    {
      const count = 10
      for (let i = 0; i < count; i++) {
        const x = -1.12 + i * .2
        text(geo, String(i), x, 1.56, .004, .09, CREAM, { ink: 1, pad: .35 })
        geo.set(CERAMIC, GAY[(i + lay) % 6], SMOOTH)
        for (let bead = 0; bead < i; bead++) {
          geo.push().move(x - .036 + (bead % 3) * .036, 1.488 - Math.floor(bead / 3) * .034, .002).rotX(Math.PI / 2)
            .cyl([0, 0, 0], [0, .003, 0], .012, .012, 8).pop()
        }
      }
    }
    // the measuring board: from the floor up, a name at every line
    geo.push().move(0, 0, .035)
    {
      const wide = 1.18
      const width = .115
      geo.set(TIMBER, WOOD, CLEAN).slab(wide - width, .02, -.035, wide + width, 1.98, .02, .004)
      geo.set(CERAMIC, [.12, .1, .08], SMOOTH)
      for (let i = 5; i < 39; i++) {
        const y = i * .05
        const length = i % 2 ? .025 : i % 10 ? .04 : .07
        geo.quad([wide - width + .006, y - .0012, .0206], [wide - width + .006 + length, y - .0012, .0206], [
          wide - width + .006 + length,
          y + .0012,
          .0206
        ], [wide - width + .006, y + .0012, .0206], [0, 0, 1])
      }
      for (let i = 1; i < 4; i++) {
        text(geo, String(i * 50), wide - .058, i * .5 + .018, .021, .024, WOOD.map(v => v * .55), { ink: 1, pad: .1 })
      }
      let y = .78
      const who = dice.shuffle([...NAMES]).slice(0, 5)
      while (y < 1.78) {
        const str = dice.pick(who)
        const tint = dice.pick([[.4, .08, .05], [.06, .12, .32], [.08, .08, .08]])
        geo.set(CERAMIC, tint, SMOOTH).quad([wide - .02, y - .0015, .0208], [wide + width - .004, y - .0015, .0208], [
          wide + width - .004,
          y + .0015,
          .0208
        ], [wide - .02, y + .0015, .0208], [0, 0, 1])
        text(geo, str, wide + .045, y + .015, .021, .022, WOOD.map(v => v * .55), { ink: 1, pad: .1 })
        y += dice.between(.034, .1)
      }
    }
    geo.pop()
    geo.solid = true
    geo.hit(0, 1.75, .01, 2.5, .72, .02)
    geo.hit(1.18, 1, .012, .24, 1.96, .024)
    site.use('look', [-.3, 1.75, .1], { what: 'alphabet', label: 'The alphabet' })
    site.use('look', [1.18, 1.25, .1], { what: 'heights', label: 'A measuring board' })
  }
}))
