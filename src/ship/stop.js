// What makes a deck a tram stop: the dotted strip along the edge, columns, a clock seen from both ends, light over the
// edge, and on the back wall the machines and the map.
// Called in the frame of the platform: the car is at z = D, the back wall at z = 0. Own stream (294), and nothing here
// depends on the power for how much is drawn.
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { dial } from './clocks.js'
import { Dice, diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, TILE, LAMP, PAPER, RUBBER } = MATERIAL
const WORN = { rust: .3, grow: .12 }
const PAINTED = { rust: .3, grow: .15, variant: 4 }
const SMOOTH = { rust: 0, grow: .05, variant: 2 }
const CREAM = [.88, .84, .7]
const PALE = [.5, .475, .39]
const INK = [.03, .03, .03]
export const TILES = [[[.9, .88, .8], 2], [[.62, .66, .62], 0], [[.86, .8, .66], 3], [[.8, .84, .84], 1]]

const quiet = (site, dice, draw) => {
  const { geo } = site
  geo.own(dice)
  draw()
  geo.back()
}

export function stop({ site, seed, height: roomHeight, on, tint, tile }, width, fullDepth, thick, z) {
  const { geo } = site
  const dice = diceFor('stop', seed)
  const mid = width / 2
  const deep = fullDepth - thick - 1.28
  const cols = [mid - 7.4, mid - 1.95, mid + 2.1, mid + 5.35]
  quiet(site, dice, () => {
    // blunt studs, to be felt through a shoe
    geo.set(CERAMIC, [.62, .47, .13], { rust: .1, grow: .06, variant: 4 }).slab(thick + .05, 0, deep,
      width - thick - .05, .006, deep + .36, .002)
    const side = .12
    const columns = Math.floor((width - 2 * thick - .3) / side)
    const rows = 3
    const x0 = .021
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const x = thick + .15 + (i + .5) * side
        const hereZ = deep + (j + .5) * .36 / rows
        const y0 = .006
        const y1 = .0125
        const hereY0 = x0 * .62
        const surfaceAt = (u, v, size, y) => [x + u * size, y, hereZ + v * size]
        geo.quad(surfaceAt(-1, 1, hereY0, y1), surfaceAt(1, 1, hereY0, y1), surfaceAt(1, -1, hereY0, y1),
          surfaceAt(-1, -1, hereY0, y1), [0, 1, 0])
        for (const [u, v] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
          const dir = [v, -u]
          const pointAt = (size, layer, y) => [x + (u + dir[0] * layer) * size, y, hereZ + (v + dir[1] * layer) * size]
          geo.quad(pointAt(x0, -1, y0), pointAt(x0, 1, y0), pointAt(hereY0, 1, y1), pointAt(hereY0, -1, y1), null)
        }
      }
    }
    for (const col of cols) {
      geo.set(STEEL, [.5, .5, .5], WORN).lathe(col, 0, z, [[.235, 0], [.235, .03], [.2, .05], [.19, .14], [.17, .16]],
        26)
      geo.set(TILE, tile, { rust: 0, grow: .2 }).cyl([col, .15, z], [col, 2.12, z], .165, .165, 26, false)
      geo.set(CERAMIC, tint, PAINTED).lathe(col, 0, z, [[.165, 1.7], [.176, 1.704], [.176, 1.876], [.165, 1.88]], 26)
      geo.set(CERAMIC, CREAM, PAINTED).lathe(col, 0, z, [[.165, 2.1], [.185, 2.11], [.185, 2.16], [.17, 2.18], [.175,
        roomHeight - .72], [
        .2,
        roomHeight - .5
      ], [.27, roomHeight - .3], [.42, roomHeight - .13], [.56, roomHeight - .05], [.56, roomHeight]], 30)
    }
    {
      const x = mid + 3.6
      const y = Math.min(2.5, roomHeight - .62)
      const radius0 = .235
      geo.set(STEEL, [.42, .42, .42], WORN).cyl([x, y + radius0, z], [x, roomHeight, z], .016, .016, 8).lathe(x,
        roomHeight - .05, z, [[.02, 0], [
        .06,
        .03
      ], [.06, .05]], 12)
      const hour = dice.whole(0, 11)
      const minute = dice.whole(0, 59)
      for (const side of [1, -1]) {
        geo.push().move(x, y, z).rotY(side * Math.PI / 2)
        geo.push().rotX(Math.PI / 2)
        geo.set(CERAMIC, [.12, .13, .13], PAINTED).lathe(0, 0, 0, [[radius0 + .035, 0], [radius0 + .035, .05], [
          radius0 + .02,
          .075
        ], [radius0 + .002, .07], [radius0, .045]], 36)
        geo.pop()
        dial(geo, new Dice(7), 0, 0, .05, radius0, hour, minute, { face: CREAM.map(v => v * 1.3) })
        geo.pop()
      }
    }
    const y = roomHeight > 3.4 ? 2.95 : roomHeight - .3
    const depth = fullDepth - thick - .8
    for (let x = 1.6, i = 0; x < width - 2.4; x += 2.45, i++) {
      const lit = on && !dice.chance(.2)
      geo.set(CERAMIC, CREAM, PAINTED).slab(x, y, depth - .11, x + 2.3, y + .07, depth + .11, .012)
      geo.set(LAMP, lit ? [1, .86, .62] : [.1, .095, .085], { variant: lit ? 1 : 0 }).slab(x + .06, y - .022,
        depth - .06, x + 2.24, y + .004, depth + .06, .01)
      geo.set(STEEL, [.5, .5, .5], WORN)
      for (const place of [.3, 2])
        geo.cyl([x + place, y + .07, depth], [x + place, roomHeight, depth], .008, .008, 6, false)
    }
    for (const x of [mid - 7.4, mid + 2.1]) {
      const depth = z - .44
      geo.set(CERAMIC, tint.map(v => v * .8), PAINTED).lathe(x, 0, depth, [[.17, 0], [.185, .02], [.19, .62], [.2, .63],
        [.2, .66], [.17, .74], [.1, .79], [0, .81]], 24)
      geo.set(RUBBER, INK, WORN).push().move(x, .69, depth - .16).rotX(.5).slab(-.1, -.045, -.03, .1, .045, -.018, .006)
        .pop()
    }
  })
  for (const col of cols) geo.hit(col, roomHeight / 2, z, .34, roomHeight, .34)
  for (const x of [mid - 7.4, mid + 2.1]) geo.hit(x, .4, z - .44, .38, .8, .38)
  if (on) {
    for (const x of [width * .22, width * .78]) site.lamp([x, 2.7, fullDepth - thick - .8], [1, .8, .52], 1, 8)
  }
  site.use('look', [mid + 3.6, 2.2, z], { what: 'stopclock', label: 'Platform clock' })
}

// Beside the car: every stop on this deck from bow to stern, and the ship from the side with a dot where this one lies.
// Quads and signs only, so it throws no dice.
export function lineboard(geo, x, { line, tint, deck, at }) {
  const RED = [.62, .15, .08]
  const TINTS = [[.14, .34, .42], [.72, .5, .1], [.25, .42, .22]]
  const face = (x0, y0, x1, y1, z, tint) =>
    geo.set(CERAMIC, tint, SMOOTH).quad([x + x0, y0, z], [x + x1, y0, z], [x + x1, y1, z], [x + x0, y1, z], [
      0,
      0,
      1
    ])
  const disc = (u, y, radius, z, ink) => {
    geo.set(CERAMIC, ink, SMOOTH)
    geo.sheet(18, 1,
      (x0,
        v) => [x + u + Math.cos(x0 * 6.2832) * radius * (1.001 - v), y + Math.sin(x0 * 6.2832) * radius * (1.001 - v),
        z])
  }
  const say = (str, u, y, width, z = .0562) =>
    text(geo, str, x + u + str.length * width * .26, y, z, width, PALE, { ink: 1, pad: 0, grow: .08 })
  geo.set(CERAMIC, tint.map(v => Math.min(.7, v * .6 + .06)), PAINTED).slab(x - .75, .95, 0, x + .75, 1.95, .05, .012)
  text(geo, ' ', x, 1.45, .0545, .92, PALE, { ink: 1, width: 1.42, pad: 0, grow: .08 })
  text(geo, ' ', x, 1.855, .0552, .11, RED, { width: 1.42, pad: 0, grow: .08 })
  text(geo, 'EREBOS TRANSIT', x - .3, 1.855, .0558, .08, RED, { ink: 0, pad: 0, grow: .08 })
  text(geo, 'DECK ' + deck, x + .52, 1.855, .0558, .08, RED, { ink: 0, pad: 0, grow: .08 })
  const count = line.length
  const y = i => 1.715 - i * Math.min(.088, .67 / Math.max(1, count - 1))
  const lineX = -.62
  face(lineX - .011, y(count - 1), lineX + .011, y(0), .0555, RED)
  line.forEach(([str, me], i) => {
    if (!me) face(lineX, y(i) - .003, lineX + .075, y(i) + .003, .0553, TINTS[i % 3])
    disc(lineX, y(i), me ? .033 : .021, .056, INK)
    disc(lineX, y(i), me ? .024 : .013, .0566, me ? RED : [1, .97, .88])
    if (me) {
      face(lineX + .06, y(i) - .037, lineX + .09 + str.length * .0312 + .03, y(i) + .037, .0556, INK)
      text(geo, str, x + lineX + .09 + str.length * .0156, y(i), .0562, .06, INK, { ink: 0, pad: 0, grow: 0 })
    } else {
      say(str, lineX + .09, y(i), .052)
    }
  })
  const xAt = u => .1 + u * .54
  const yAt = v => 1.3 + v * .16
  const holes = [[0, .12], [.06, 0], [.9, .1], [1, .42], [.93, .78], [.7, 1], [.08, 1], [0, .85]]
  const points = holes.map(([u, v]) => [x + xAt(u), yAt(v)])
  geo.set(CERAMIC, INK, SMOOTH)
  points.forEach((x0, i) => {
    const y0 = points[(i + 1) % points.length]
    const distance = Math.hypot(y0[0] - x0[0], y0[1] - x0[1])
    const acrossX = (y0[1] - x0[1]) / distance * .0028
    const acrossY = (y0[0] - x0[0]) / distance * .0028
    geo.quad([x0[0] + acrossX, x0[1] - acrossY, .0555], [y0[0] + acrossX, y0[1] - acrossY, .0555], [y0[0] - acrossX,
      y0[1] + acrossY, .0555], [x0[0] - acrossX, x0[1] + acrossY, .0555], [0, 0, 1])
  })
  face(xAt(.02), yAt(at[1]) - .003, xAt(.96), yAt(at[1]) + .003, .0556, RED)
  disc(xAt(at[0]), yAt(at[1]), .017, .0561, INK)
  disc(xAt(at[0]), yAt(at[1]), .011, .0566, RED)
  say('STERN', .1, 1.24, .034)
  say('BOW', .588, 1.24, .034)
  say('YOU ARE HERE', .19, 1.54, .045)
  face(xAt(at[0]) - .002, yAt(at[1]) + .018, xAt(at[0]) + .002, 1.51, .0556, INK)
}

// in the frame of the wall itself, u along it
export function backwall({ site, seed, on, tint, free, names, here }, fullWidth, thick) {
  const { geo } = site
  const dice = diceFor('stop walls', seed)
  const used = []
  const spot = (share, y) => {
    for (let index = 0; index < 60; index++) {
      const u = dice.between(share + .5, fullWidth - share - .5)
      if (free(u, share + .25, y) && !used.some(([x0, y0]) => Math.abs(x0 - u) < y0 + share + .3)) {
        used.push([u, share])
        return u
      }
    }
  }
  const mapX = spot(1.5, 2.5)
  const machineX = spot(.95, 2.1)
  const timetableX = spot(.5, 2.3)
  quiet(site, dice, () => {
    geo.push().move(0, 0, thick)
    // the line with its stops, and what crosses it
    if (mapX) {
      const y0 = 1.02
      const y1 = 2.02
      geo.push().move(mapX, 0, 0)
      geo.set(STEEL, [.5, .5, .5], WORN).slab(-1.46, y0 - .04, 0, 1.46, y1 + .04, .035, .008)
      geo.set(CERAMIC, CREAM, PAINTED).slab(-1.42, y0, .03, 1.42, y1, .0415, .003)
      text(geo, ' ', 0, (y0 + y1) / 2, .0422, y1 - y0, PALE, { ink: 1, width: 2.84, pad: 0 })
      const face = (x0, z0, x1, y0, y1, color, layer) => {
        const distance = Math.hypot(x1 - x0, y0 - z0)
        const farX = (y0 - z0) / distance * y1
        const farY = (x1 - x0) / distance * y1
        const farZ = .0425 + layer * .0006
        geo.set(CERAMIC, color, SMOOTH).quad([x0 + farX, z0 - farY, farZ], [x1 + farX, y0 - farY, farZ], [
          x1 - farX,
          y0 + farY,
          farZ
        ], [x0 - farX, z0 + farY, farZ], [0, 0, 1])
      }
      const height = 1.5
      const nameCount = names.length
      const xAt = i => -1.22 + i * 2.44 / (nameCount - 1)
      const TINTS = [[.14, .34, .42], [.72, .5, .1], [.25, .42, .22]]
      for (let i = 0; i < nameCount - 1; i++) {
        const x = (xAt(i) + xAt(i + 1)) / 2 + dice.between(-.03, .03)
        const side = dice.chance(.5) ? 1 : -1
        const point = TINTS[i % 3]
        face(x, height - .4 * side, x, height + .2 * side, .007, point, 0)
        face(x, height + .2 * side, x + .09, height + .3 * side, .007, point, 0)
        face(x + .09, height + .3 * side, x + .09, height + .38 * side, .007, point, 0)
      }
      face(-1.36, height, 1.36, height, .014, [.62, .15, .08], 1)
      names.forEach((name, i) => {
        const me = i === here
        geo.set(CERAMIC, INK, SMOOTH).cyl([xAt(i), height, .043], [xAt(i), height, .0455], me ? .036 : .024,
          me ? .036 : .024, 16)
        geo.set(CERAMIC, me ? [.62, .15, .08] : [1, .97, .88], SMOOTH).cyl([xAt(i), height, .0455], [xAt(i), height,
          .0465], me ? .026 : .015, me ? .026 : .015, 16)
        if (name) text(geo, name, xAt(i), height + (i % 2 ? .085 : -.085), .0475, .04, PALE, { ink: 1, pad: 0 })
      })
      text(geo, 'EREBOS TRANSIT', -.98, y1 - .09, .0475, .075, PALE, { ink: 1, pad: 0 })
      geo.pop()
    }
    // two machines: a white housing, a small window, coins, a tray
    if (machineX) {
      for (const side of [-1, 1]) {
        const backTint = tint.map(v => Math.min(.8, v * .7 + .1))
        const lit = on && dice.chance(.6)
        geo.push().move(machineX + side * .47, 0, 0)
        geo.set(CERAMIC, [.86, .85, .8], PAINTED).slab(-.38, .1, 0, .38, 1.86, .4, .035)
        geo.set(STEEL, [.3, .3, .3], WORN).slab(-.35, 0, .02, .35, .11, .36, .004)
        geo.set(CERAMIC, backTint, PAINTED).slab(-.385, 1.66, .02, .385, 1.875, .425, .03)
        text(geo, ' ', 0, 1.768, .4258, .15, backTint, { lamp: 1, ink: on ? 2 : 0, width: .7, pad: 0 })
        text(geo, 'TICKETS', 0, 1.765, .4265, .11, backTint, { lamp: 1, ink: on ? 2 : 0, pad: 0 })
        geo.set(CERAMIC, [.05, .055, .055], SMOOTH).slab(-.29, 1.3, .395, .1, 1.58, .404, .006)
        geo.set(MATERIAL.SCREEN, lit ? [1, 1, 1] : [.5, .5, .5], { variant: lit ? 3 : 0, rust: 0, grow: 0 }).quad([-.27,
          1.32, .4045], [.08, 1.32, .4045], [.08, 1.56, .4045], [-.27, 1.56, .4045], [0, 0, 1], [0, 0, 1, 0, 1, 1, 0,
          1])
        geo.set(STEEL, [1.3, 1.3, 1.25], WORN).slab(.16, 1.28, .395, .3, 1.58, .406, .004).slab(-.3, .72, .395, .3, .98,
          .41, .006)
        geo.set(CERAMIC, [.02, .02, .02], SMOOTH).slab(.2, 1.5, .4, .26, 1.506, .408, 0).slab(-.24, .76, .4, .24, .94,
          .412, .012)
        for (let i = 0; i < 12; i++) {
          geo.set(CERAMIC, i % 6 ? CREAM : backTint, SMOOTH).slab(-.27 + i % 6 * .064, 1.2 - (i / 6 | 0) * .064, .395,
            -.225 + i % 6 * .064, 1.244 - (i / 6 | 0) * .064, .409, .004)
        }
        geo.set(CERAMIC, INK, SMOOTH).cyl([.23, 1.15, .39], [.23, 1.15, .403], .03, .03, 14)
        if (dice.chance(.6)) {
          geo.set(PAPER, [1, .94, .78], { rust: 0, grow: 0, variant: 99 }).push().move(dice.between(-.12, .12), .775,
            .418).rotX(-.5)
            .box(0, 0, 0, .06, .1, .001, 0).pop()
        }
        geo.pop()
      }
    }
    if (timetableX) {
      geo.push().move(timetableX, 1.5, 0)
      geo.set(STEEL, [.7, .68, .62], WORN).slab(-.44, -.58, 0, .44, .58, .03, .008)
      geo.set(PAPER, [1, .95, .8], { rust: 0, grow: 0, variant: 99 }).slab(-.4, -.54, .028, .4, .54, .032, 0)
      text(geo, 'WEEKDAYS', 0, .46, .0325, .07, [1, .95, .8], { ink: 1, pad: 0 })
      const beat = dice.whole(5, 14)
      for (let column = 0; column < 4; column++) {
        for (let i = 0; i < 17; i++) {
          const minutes = 300 + (column * 17 + i) * beat + column * 40
          text(geo, String(minutes / 60 | 0).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0'),
            -.29 + column * .195, .36 - i * .052, .0325, .032, [1, .95, .8], { ink: 1, pad: 0 })
        }
      }
      geo.pop()
    }
    geo.pop()
  })
  if (mapX) {
    geo.hit(mapX, 1.52, thick + .02, 2.9, 1.1, .04)
    site.use('look', [mapX, 1.5, thick + .1], { what: 'linemap', label: 'Line map' })
  }
  if (machineX) {
    geo.hit(machineX, .95, thick + .2, 1.76, 1.9, .42)
    site.use('look', [machineX, 1.3, thick + .45], { what: 'tickets', label: 'Ticket machines' })
  }
  if (timetableX) geo.hit(timetableX, 1.5, thick + .02, .9, 1.2, .04)
}
