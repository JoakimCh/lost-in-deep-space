// The cold wall of a morgue: twelve thick doors with a latch and a card, and behind each a dark chamber with a tray on
// rollers. Some of the trays are not empty.
import { MATERIAL, BLANK } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, PAPER, FABRIC, RUBBER } = MATERIAL
const PAINTED = { rust: .22, grow: .13, variant: 4 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const WORN = { rust: .25, grow: .04 }
const CHROME = [1.4, 1.4, 1.38]
const INK = [.1, .1, .15]
const AT_X = -1.4
const PANEL_X = .7
const PANEL_Y = .64
const BOTTOM = .13
const FRONT = .5
const WIDE = .62
const HIGH = .57
const bell = (x, center, width) => Math.exp(-(((x - center) / width) ** 2))

const smooth = (from, to, v) => {
  v = Math.max(0, Math.min(1, (v - from) / (to - from)))
  return v * v * (3 - 2 * v)
}

// Somebody under a sheet, feet towards the door. z1: where the tray ends, z0: where the dark begins
const lying = (geo, y, z0, z1, dim) => {
  const toe = z1 - .1
  const from = geo.vertexCount
  geo.set(FABRIC, [1.45, 1.45, 1.38], { rust: 0, grow: .06 }).sheet(22, dim ? 12 : 30, (u, v) => {
    // up: from the knees to the hips
    const x = -.262 + .524 * u
    const z = z1 - .015 - (z1 - .015 - z0) * v
    const along = toe - z
    const leg = smooth(-.03, .05, along)
    const up = smooth(.75, 1.0, along)
    const pair = bell(x, -.08, .078) + bell(x, .08, .078)
    const one = bell(x, 0, .19)
    const feet = bell(along, .035, .075) * .085
    const height = leg *
      ((.085 + .03 * bell(along, .46, .12)) * pair * (1 - up) + .185 * one * up + feet * pair + .05 * one * (1 - up))
    return [x, y + .012 + height * (1 - smooth(.2, .262, Math.abs(x))) + .003 * Math.sin(x * 34 + z * 11) * leg, z]
  }).weave(from, 2.2, 4)
  if (dim) {
    geo.paint(from, (u, v) => {
      const bulge = 1.45 * (1 - smooth(.1, .95, v / 4))
      return [bulge, bulge, bulge * .95]
    })
  }
  geo.set(PAPER, [1, .93, .74], { rust: 0, grow: .03, variant: BLANK }).slab(.075, y + .045, z1 - .012, .125, y + .13,
    z1 - .0105, 0)
  geo.set(CERAMIC, INK, SMOOTH)
  for (let i = 0; i < 3; i++) {
    geo.slab(.083, y + .108 - i * .018, z1 - .0106, .117 - i * .006, y + .111 - i * .018, z1 - .01, 0)
  }
}

const tray = (geo, y, z0, z1) => {
  geo.set(CERAMIC, [.62, .64, .65], PAINTED).slab(-.275, y, z0, .275, y + .006, z1, 0)
  for (const x of [-.275, .267]) geo.slab(x, y, z0, x + .008, y + .032, z1, 0)
  geo.slab(-.275, y, z1 - .008, .275, y + .032, z1, 0)
  geo.set(STEEL, CHROME, WORN).tube([[-.09, y + .018, z1], [-.09, y + .018, z1 + .035], [.09, y + .018, z1 + .035], [
    .09,
    y + .018,
    z1
  ]], .007, 6)
}

Object.assign(PROPS, alone({
  drawers(site) {
    // only the two lower rows are ever left out
    const { geo, dice } = site
    const tint = dice.pick([[.74, .79, .77], [.8, .8, .74], [.68, .75, .8]])
    const dark = tint.map(v => v * .55)
    const number = dice.whole(0, 7) * 12
    const pulled = dice.chance(.24) ? dice.whole(0, 7) : -1
    const was = geo.dice
    geo.solid = false
    geo.set(CERAMIC, [.07, .07, .07], SMOOTH).slab(AT_X + .03, 0, .05, -AT_X - .03, .09, FRONT - .04, 0)
    geo.set(CERAMIC, dark, PAINTED).slab(AT_X, .09, .02, AT_X + .02, 2.2, FRONT, .003).slab(-AT_X - .02, .09, .02,
      -AT_X, 2.2, FRONT, .003).slab(AT_X, 2.18, .02, -AT_X, 2.2, FRONT, .003)
    for (let i = 0; i <= 4; i++) {
      geo.slab(AT_X + i * PANEL_X - (i ? .045 : 0), .09, FRONT - .05, AT_X + i * PANEL_X + (i < 4 ? .045 : 0),
        BOTTOM + PANEL_Y * 3, FRONT, .002)
    }
    for (let j = 0; j <= 3; j++) {
      geo.slab(AT_X, BOTTOM + j * PANEL_Y - (j ? .035 : .04), FRONT - .05, -AT_X,
        BOTTOM + j * PANEL_Y + (j < 3 ? .035 : 0), FRONT - .001, .002)
    }
    // where the machine breathes
    geo.slab(AT_X, BOTTOM + PANEL_Y * 3, FRONT - .05, -AT_X, 2.2, FRONT - .02, 0)
    geo.set(CERAMIC, [.03, .03, .03], SMOOTH)
    for (let slot = 0; slot < 4; slot++) {
      geo.slab(AT_X + .08, 2.075 + slot * .026, FRONT - .02, -AT_X - .62, 2.087 + slot * .026, FRONT - .018, 0)
    }
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 4; i++) {
        const count = j * 4 + i
        const x0 = AT_X + i * PANEL_X + .045
        const x1 = x0 + PANEL_X - .09
        const y0 = BOTTOM + j * PANEL_Y + .035
        const y1 = y0 + PANEL_Y - .07
        const cx = (x0 + x1) / 2
        const dice = diceFor('cold wall', site.seed, ...geo.spot([cx, y0, 0]))
        geo.dice = dice
        const out = count === pulled
        const full = dice.chance(out ? .6 : .34)
        const open = out || dice.chance(.07)
        const opened = dice.between(.5, 1.9)
        const z1 = out ? dice.between(1.15, 1.5) : FRONT - .04
        const card = full || dice.chance(.2)
        const no = number + count + 1
        const find = !full && dice.chance(.16)
        // the chamber, darker the further in, and black at the end
        {
          const place = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
          const from = geo.vertexCount
          geo.set(CERAMIC, dark, SMOOTH)
          for (let index = 0; index < 4; index++) {
            const [corner, to] = [place[index], place[(index + 1) % 4]]
            geo.quad([...corner, FRONT - .05], [...to, FRONT - .05], [...to, .03], [...corner, .03], null, [0, 0, 1, 0,
              1, 1, 0, 1])
          }
          geo.paint(from, (u, v) => dark.map(corner => corner * (v > .5 ? .02 : 1)))
          geo.set(CERAMIC, [.004, .004, .004], SMOOTH).quad([x0, y0, .031], [x1, y0, .031], [x1, y1, .031], [x0, y1,
            .031], [0, 0, 1])
        }
        geo.push().move(cx, y0 + .06, 0)
        for (const side of [-1, 1]) {
          geo.set(CERAMIC, [.5, .52, .52], PAINTED).slab(side * .29 - .012, -.03, .04, side * .29 + .012, -.012,
            FRONT - .06, 0)
        }
        tray(geo, 0, .05, z1)
        if (full) {
          lying(geo, .006, out ? .1 : .05, z1 - .01, !out)
        } else if (out) {
          const vertexCount = geo.vertexCount
          geo.set(FABRIC, [1.4, 1.4, 1.32], { rust: 0, grow: .06 })
          for (let sheet = 0; sheet < 3; sheet++) {
            geo.slab(-.2 + sheet * .004, .008 + sheet * .022, z1 - .42, .2 - sheet * .006, .029 + sheet * .022,
              z1 - .12, .009)
          }
          geo.weave(vertexCount, 1, 1)
        }
        geo.pop()
        if (out) {
          geo.solid = true
          geo.hit(cx, y0 + .12, (FRONT + z1) / 2, .56, .3, z1 - FRONT)
          geo.solid = false
        }
        const id = site.part([x0 - .015, y0, FRONT + .004], 'door', () => {
          geo.push().move(x0 - .015, y0 + (PANEL_Y - .07 - HIGH) / 2, FRONT + .004)
          if (open) geo.rotY(-(out ? 2.2 : opened))
          // thick, with a rubber seal behind
          geo.set(RUBBER, [.12, .12, .12], SMOOTH).slab(.012, .012, -.003, WIDE + .008 - .02, HIGH - .012, .012, 0)
          geo.set(CERAMIC, tint, PAINTED).slab(0, 0, .008, WIDE, HIGH, .052, .012)
          geo.set(CERAMIC, tint.map(v => v * 1.08), PAINTED).slab(.035, .035, .05, WIDE - .035, HIGH - .035, .058, .005)
          geo.set(CERAMIC, [.6, .62, .62], PAINTED).slab(.045, .045, -.014, WIDE - .045, HIGH - .045, -.002, .003)
          geo.set(STEEL, CHROME, WORN)
          for (const y of [.09, HIGH - .09]) {
            geo.slab(-.022, y - .045, .012, .07, y + .045, .064, .006).cyl([-.02, y - .055, .044], [-.02, y + .055,
              .044], .013, .013, 10)
          }
          // the lever
          geo.slab(WIDE - .1, HIGH / 2 - .055, .057, WIDE - .035, HIGH / 2 + .055, .068, .004).cyl([WIDE - .068,
            HIGH / 2, .066], [WIDE - .068, HIGH / 2, .098], .017, .015, 12).tube([[WIDE - .068, HIGH / 2, .092], [
              WIDE - .1,
              HIGH / 2 - .006,
              .1
            ], [WIDE - .235, HIGH / 2 - .012, .102]], .012, 8)
          geo.push().move(.2, HIGH - .115, .0585)
          geo.set(STEEL, CHROME, WORN).slab(-.078, -.038, 0, .078, .038, .003, .001)
          geo.set(CERAMIC, [.05, .05, .05], SMOOTH).slab(-.071, -.031, .0028, .071, .031, .0036, 0)
          if (card) {
            geo.set(PAPER, [1, .95, .82], { rust: 0, grow: .03, variant: BLANK }).slab(-.068, -.028, .003, .068, .028,
              .0044, 0)
            geo.set(CERAMIC, INK, SMOOTH)
            const width = dice.between(.05, .1)
            geo.slab(-.056, .008, .004, -.056 + width, .014, .0049, 0).slab(-.056, -.006, .004, -.02, -.003, .0049, 0)
              .slab(
                -.056,
                -.017,
                .004,
                .02,
                -.014,
                .0049,
                0
              )
          }
          geo.pop()
          geo.push().move(WIDE - .13, HIGH - .115, .0585)
          geo.set(CERAMIC, [.93, .92, .85], SMOOTH).cyl([0, 0, 0], [0, 0, .004], .036, .036, 20)
          text(geo, String(no), 0, 0, .0045, .034, [.93, .92, .85], { ink: 1, pad: 0, grow: .03 })
          geo.pop()
          geo.pop()
        }, { to: open ? out ? 2.2 : opened : -1.9, open, at: [cx, y0 + HIGH / 2, FRONT + .06], name: 'cold drawer' })
        if (find) open ? site.surf([cx, y0 + .1, .3]) : site.stash([cx, y0 + .1, .3], id)
        geo.dice = was
      }
    }
    site.front?.(0, FRONT, 2.6, .75)
    geo.solid = true
    geo.hit(0, 1.1, FRONT / 2, 2.8, 2.2, FRONT)
    site.use('cards', [0, 1.45, FRONT + .06], { number })
  }
}))
