// The section board: a steel cabinet with two leaves, meters, a main switch, four porcelain fuses (one missing while
// the section is dark) and two rows of breakers.
import { MATERIAL, curve, BLANK } from './geo.js'
import { PROPS } from './props.js'
import { cable, dangling, dialOf } from './fittings.js'
import { alone } from './modern.js'
import { text } from './signs.js'

const { STEEL, CERAMIC, PAPER, RUBBER, GLOW } = MATERIAL
const SMOOTH = { rust: 0, grow: .04, variant: 2 }
const PAINTED = { rust: .28, grow: .12, variant: 4 }
const WORN = { rust: .3, grow: .04 }
const CHROME = [1.4, 1.4, 1.38]
const BRASS = [1.5, 1.1, .5]
const SHEET = { rust: 0, grow: .03, variant: BLANK }

Object.assign(PROPS, alone({
  breaker(site) {
    const { geo, dice } = site
    const live = site.live
    const tint = dice.pick([[.46, .52, .48], [.6, .6, .55], [.42, .47, .54]])
    const BOTTOM = .7
    const tall = 2
    const depth = .22
    const dim = tint.map(v => v * .8)
    const z = .1
    geo.solid = false
    // the plate everything is screwed to
    geo.set(CERAMIC, tint, PAINTED).slab(-.5, BOTTOM, .02, .5, tall, .034, 0).slab(-.5, BOTTOM, .02, -.484, tall, depth,
      .004).slab(.484, BOTTOM, .02, .5, tall, depth, .004).slab(-.5, BOTTOM, .02, .5, BOTTOM + .016, depth, .004).slab(
        -.5,
        tall - .016,
        .02,
        .5,
        tall,
        depth,
        .004
      )
    geo.set(CERAMIC, dim, PAINTED).slab(-.47, BOTTOM + .03, z - .008, .47, tall - .03, z, 0)
    geo.set(STEEL, CHROME, WORN)
    for (const x of [-.455, .455]) {
      for (const y of [BOTTOM + .045, tall - .045]) geo.cyl([x, y, z], [x, y, z + .004], .007, .006, 8)
    }
    // meters, lamps and the main switch
    for (const x of [-.36, -.21]) {
      geo.set(CERAMIC, [.1, .1, .1], SMOOTH).cyl([x, 1.84, z], [x, 1.84, z + .022], .069, .066, 22)
      geo.push().move(x, 1.84, z + .0222)
      dialOf(geo)
      geo.pop()
    }
    for (let i = 0; i < 3; i++) {
      const x = -.085 + i * .065
      const on = live && i < 2
      geo.set(STEEL, CHROME, WORN).cyl([x, 1.84, z], [x, 1.84, z + .012], .02, .018, 14)
      geo.set(on ? GLOW : CERAMIC,
        on ? [[.1, .55, .2], [.6, .4, .08]][i] : [[.05, .16, .07], [.2, .13, .04], [.22, .04, .03]][i],
        on ? { variant: 1 } : SMOOTH).blob(x, 1.84, z + .012, .013, .013, .009, 10, 0)
    }
    geo.push().move(.28, 1.84, z)
    geo.set(CERAMIC, [.82, .66, .1], PAINTED).slab(-.1, -.085, 0, .1, .085, .012, .002)
    geo.set(CERAMIC, [.62, .07, .05], PAINTED).cyl([0, 0, .012], [0, 0, .035], .046, .042, 20)
    geo.push().rotZ(live ? 0 : -Math.PI / 2)
    geo.slab(-.017, -.062, .035, .017, .062, .062, .005)
    geo.set(CERAMIC, [.9, .88, .8], SMOOTH).slab(-.002, .02, .062, .002, .056, .0625, 0)
    geo.pop()
    text(geo, 'MAIN', 0, -.0685, .0125, .024, [.82, .66, .1], { ink: 1, pad: 0, grow: .05 })
    geo.pop()
    // four fuses in porcelain; the third is what he has to bring
    for (let i = 0; i < 4; i++) {
      const x = -.33 + i * .165
      const y = 1.57
      geo.set(CERAMIC, [.88, .86, .78], SMOOTH).slab(x - .058, y - .125, z, x + .058, y + .125, z + .018, .005)
      for (const side of [-1, 1]) {
        geo.slab(x - .045, y + side * .1 - .022, z + .018, x + .045, y + side * .1 + .022, z + .042, .005)
        geo.set(STEEL, BRASS, WORN).slab(x - .026, y + side * .072 - .006, z + .018, x - .02, y + side * .072 + .012,
          z + .05, 0)
          .slab(x + .02, y + side * .072 - .006, z + .018, x + .026, y + side * .072 + .012, z + .05, 0)
        geo.cyl([x, y + side * .1, z + .042], [x, y + side * .1, z + .046], .008, .008, 9)
        geo.set(CERAMIC, [.88, .86, .78], SMOOTH)
      }
      // the last one left a black mark
      dice.apart(() => {
        if (i !== 2 || live) {
          geo.set(CERAMIC, [.78, .74, .62], SMOOTH).cyl([x, y - .055, z + .038], [x, y + .055, z + .038], .017, .017,
            14)
          geo.set(STEEL, BRASS, WORN).cyl([x, y - .082, z + .038], [x, y - .055, z + .038], .0185, .0185, 14).cyl([x,
            y + .055, z + .038], [x, y + .082, z + .038], .0185, .0185, 14)
        } else {geo.set(CERAMIC, [.1, .08, .06], SMOOTH).sheet(8, 8, (u, v) => {
            const angle = -u * 6.2832
            const radius = v * (.024 + .008 * Math.sin(angle * 3))
            return [x + .004 + Math.cos(angle) * radius, y + .02 + Math.sin(angle) * radius * 1.5, z + .0184]
          })}
      })
    }
    // two rows of breakers with a strip of names under each
    for (const y of [1.21, .93]) {
      geo.set(CERAMIC, [.12, .12, .12], SMOOTH).slab(-.42, y - .075, z, .42, y + .075, z + .006, 0)
      for (let i = 0; i < 12; i++) {
        const x = -.385 + i * .07
        const intact = !dice.chance(.35)
        const works = live || intact
        geo.set(CERAMIC, [.2, .19, .18], SMOOTH).slab(x - .031, y - .068, z + .006, x + .031, y + .068, z + .045, .003)
        geo.set(CERAMIC, works ? [.75, .73, .66] : [.68, .1, .06], SMOOTH).slab(x - .011, y + (works ? .004 : -.032),
          z + .045, x + .011, y + (works ? .032 : -.004), z + .068, .003)
      }
      geo.set(PAPER, [1, .95, .8], SHEET).slab(-.42, y - .108, z, .42, y - .083, z + .0015, 0)
      geo.set(CERAMIC, [.1, .1, .18], SMOOTH)
      for (let i = 0; i < 12; i++) {
        if (!dice.chance(.15)) {
          geo.slab(-.41 + i * .07, y - .098, z + .0015, -.41 + i * .07 + dice.between(.02, .05), y - .0945, z + .002, 0)
        }
      }
    }
    // the loom up both sides, and where the cables leave
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = side * (.435 + i * .011)
        geo.set(RUBBER, [[.9, .25, .2], [.3, .35, .4], [1.4, 1.2, .3]][i], WORN).tube(
          curve([[side * .4, .95 + i * .02, z + .02], [x, 1.05, z + .014], [x, 1.4, z + .014], [x, 1.7, z + .014], [
            side * .36,
            1.72 + i * .012,
            z + .012
          ]], 14),
          .0045,
          5
        )
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = -.3 + i * .2
      geo.set(RUBBER, [.3, .3, .3], WORN).cyl([x, tall, .12], [x, tall + .03, .12], .03, .026, 12)
      cable(site, [x, tall + .02, .12], [-.6 + i * .4, site.height, .1], -.1, .02)
    }
    // two leaves with a folded edge; inside the left one, the drawing of what goes where
    for (const side of [-1, 1]) {
      const x = side * .5
      const angle = dice.between(1.75, 2.5)
      const width = -side * .495
      const ordered = (first,
        second) => [Math.min(width * first, width * second), Math.max(width * first, width * second)]
      site.part([x, 1.35, depth], 'door', () => {
        geo.push().move(x, BOTTOM, depth).rotY(side * angle)
        const height = tall - BOTTOM
        const box = (share, x1, y0, y1, z0, z1, bevel = 0) => {
          const [from, to] = ordered(share, x1)
          geo.slab(from, y0, z0, to, y1, z1, bevel)
        }
        geo.set(CERAMIC, tint, PAINTED)
        box(0, 1, .003, height - .003, 0, .008)
        box(0, 1, .003, .012, -.022, 0)
        box(0, 1, height - .012, height - .003, -.022, 0)
        box(0, .02, .003, height - .003, -.022, 0)
        box(.98, 1, .003, height - .003, -.022, 0)
        geo.set(CERAMIC, tint.map(v => v * .55), PAINTED)
        for (let i = 0; i < 6; i++) box(.2, .8, .13 + i * .022, .14 + i * .022, .008, .011)
        geo.set(STEEL, CHROME, WORN)
        for (const y of [.16, height - .16]) {
          geo.cyl([0, y - .04, .002], [0, y + .04, .002], .009, .009, 9)
        }
        if (side > 0) {
          geo.cyl([width * .9, height * .52, .008], [width * .9, height * .52, .022], .016, .016, 14)
          geo.slab(width * .9 - .008, height * .52 - .055, .022, width * .9 + .008, height * .52 + .01, .032, .003)
          geo.set(CERAMIC, [.85, .66, .08], SMOOTH)
          const middle = width * .5
          const y = height * .62
          for (const [amount, z1, col] of [[.075, .0088, [.05, .05, .05]], [.062, .0094, [.88, .68, .08]]]) {
            geo.set(CERAMIC, col, SMOOTH)
            const corner1 = [middle - amount, y - amount * .6, z1]
            const corner2 = [middle + amount, y - amount * .6, z1]
            const corner3 = [middle, y + amount * 1.13, z1]
            geo.quad(corner1, corner2, corner3, corner3, [0, 0, 1])
          }
          geo.set(CERAMIC, [.05, .05, .05], SMOOTH)
          for (const line of [[[.008, .045], [-.016, .006], [.0, .006], [.008, .045]], [[.0, .012], [.016, .012], [
            -.006,
            -.03
          ], [-.006, -.03]]]) {
            geo.quad(...line.map(([across, up]) => [middle + across, y + up, .0098]).reverse(), [0, 0, 1]).quad(
              ...line.map(([across, up]) => [middle + across, y + up, .0098]),
              [0, 0, 1]
            )
          }
        } else {
          const [from, to] = ordered(.14, .86)
          geo.set(PAPER, [1, .95, .82], SHEET).quad([to, .42, -.0012], [from, .42, -.0012], [from, 1.06, -.0012], [to,
            1.06, -.0012], [0, 0, -1])
          geo.set(CERAMIC, [.12, .16, .3], SMOOTH)
          const line = (x0, y0, x1, y1) => {
            const width = .0011
            x0 = from + (to - from) * x0
            x1 = from + (to - from) * x1
            y0 = .42 + .64 * y0
            y1 = .42 + .64 * y1
            geo.slab(Math.min(x0, x1) - width, Math.min(y0, y1) - width, -.0018, Math.max(x0, x1) + width,
              Math.max(y0, y1) + width, -.0013, 0)
          }
          line(.08, .9, .92, .9)
          line(.5, .9, .5, .97)
          for (let i = 0; i < 7; i++) {
            const width = .1 + i * .133
            const y = .25 + ((i * 5) % 4) * .14
            line(width, .9, width, y)
            for (const height of [0, .05]) line(width - .035, .74 + height, width + .035, .74 + height)
            line(width - .04, y, width + .04, y)
            line(width - .04, y - .06, width - .04, y)
            line(width + .04, y - .06, width + .04, y)
            line(width - .04, y - .06, width + .04, y - .06)
          }
          line(.08, .1, .55, .1)
          line(.08, .06, .4, .06)
        }
        geo.pop()
      }, { to: side * angle, open: 1, at: [side * .75, 1.35, depth + .2], name: 'leaf' })
    }
    geo.solid = true
    site.hold?.('volts', 0, 1.35, .13, 1, 1.3, .24)
    geo.hit(0, 1.35, .12, 1, 1.3, .2)
    site.use('relay', [0, 1.45, .3])
    if (dice.chance(.4)) site.surf([.2, .02, .4])
    if (!live) dangling(site, [.2, BOTTOM + .02, .15], .5, 3)
  }
}))
