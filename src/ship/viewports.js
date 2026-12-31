// The windows in the hull, one builder per style. Which style, where and how wide stands in the blueprint
// (src/plan/windows.js); how high is worked out here.
//   port    heavy octagon with bolts and a steel shutter: engines, holds, plant       round   a porthole with a storm
//     cover on a hinge: cabins
//   smooth  the ship's own white moulding: command, wards, offices, corridors          slit    long and low, high up on
//     the wall: stores
//   bay     wide and nearly down to the floor, with a sill to sit on: where people spend their time. deck: the same
//     width above the desks of a control room
// Every style throws the dice equally often on phone and computer: only slab and cyl do, and their number depends on
// nothing but the plan
import { MATERIAL } from './geo.js'

const { STEEL, PANEL, CERAMIC, RUBBER } = MATERIAL
const SIZE = { port: [1, 1.3], round: [1.05, 1.2], smooth: [.95, 1.4], slit: [1.45, .5], bay: [.5, 2.5],
  deck: [1.05, 1.75] }

// a gallery runs round the tall halls one deck up, so no higher than that
export const opening = (style, height) => {
  const [y0, high] = SIZE[style]
  return { y0, height: Math.min(high + (height > 5 && style === 'bay' ? .8 : 0), height - .4 - y0) }
}

// once round the opening, the corners rounded
const round = (left, right, y0, y1, radius, count) => {
  const place = []
  ;[[right - radius, y1 - radius], [left + radius, y1 - radius], [left + radius, y0 + radius], [right - radius,
    y0 + radius]].forEach(([x, y], index) => {
      for (let i = 0; i <= count; i++) {
        const angle = (index + i / count) * Math.PI / 2
        const dir = [Math.cos(angle), Math.sin(angle)]
        place.push([x + dir[0] * radius, y + dir[1] * radius, dir])
      }
    })
  return place
}

// the wall between the round corners and the square hole it is built with
function corners(geo, place, left, right, y0, y1, wallThick, count) {
  const CORNERS = [[right, y1], [left, y1], [left, y0], [right, y0]]
  CORNERS.forEach((corner, index) => {
    const hub = geo.vertex([corner[0], corner[1], wallThick], [0, 0, 1], corner[0], corner[1])
    const ring = []
    for (let i = 0; i <= count; i++) {
      const pos = place[index * (count + 1) + i]
      ring.push(geo.vertex([pos[0], pos[1], wallThick], [0, 0, 1], pos[0], pos[1]))
    }
    for (let i = 0; i < count; i++) geo.tri(ring[i], hub, ring[i + 1])
  })
}

const LIP = -.004 // so far a frame reaches into the opening: level with the wall round it the two would flicker

// a moulding all the way round. prof: [how far out, how far into the room], from the wall inwards and back to the hull
function rim(geo, place, prof) {
  for (let index = 0; index + 1 < prof.length; index++) {
    const [radius0, z0] = prof[index]
    const [radius, z1] = prof[index + 1]
    const distance = Math.hypot(radius - radius0, z1 - z0)
    const normalR = (z1 - z0) / distance
    const inward = (radius0 - radius) / distance
    let walked = 0
    let last = null
    let ring = []
    for (let i = 0; i <= place.length; i++) {
      const [x, y, dir] = place[i % place.length]
      if (last) walked += Math.hypot(x - last[0], y - last[1])
      last = [x, y]
      const normal = [dir[0] * normalR, dir[1] * normalR, inward]
      ring.push([geo.vertex([x + dir[0] * radius0, y + dir[1] * radius0, z0], normal, walked, 0),
        geo.vertex([x + dir[0] * radius, y + dir[1] * radius, z1], normal, walked, distance)])
    }
    for (let i = 0; i < place.length; i++) {
      const [cornerA, cornerB] = ring[i]
      const [cornerC, cornerD] = ring[i + 1]
      geo.tri(cornerA, cornerC, cornerD)
      geo.tri(cornerA, cornerD, cornerB)
    }
  }
}

export function viewport({ geo, thick: wallThick, height: roomHeight, tint, accent, surf }, hole) {
  const breadth = hole.along - hole.width / 2
  const wide = hole.along + hole.width / 2
  const y0 = hole.y0
  const y1 = y0 + hole.height
  const worn = { rust: .6 }
  const segments = geo.low > 1 ? 3 : geo.low ? 4 : 8
  const style = hole.port
  const big = style === 'bay' || style === 'deck'
  geo.hit(hole.along, roomHeight / 2, wallThick / 2, hole.width, roomHeight, wallThick)
  geo.set(PANEL, tint, worn).slab(breadth, 0, 0, wide, y0, wallThick, .02).slab(breadth, y1, 0, wide, roomHeight,
    wallThick, .02)
  if (style === 'port') {
    const [left, right, low, high] = [breadth - LIP, wide + LIP, y0 - LIP, y1 + LIP]
    geo.set(PANEL, accent, { rust: .7 }).slab(breadth - .1, y0 - .1, 0, wide + .1, low, wallThick + .1, .02).slab(
      breadth - .1,
      high,
      0,
      wide + .1,
      y1 + .1,
      wallThick + .06,
      .02
    ).slab(breadth - .1, y0, 0, left, y1, wallThick + .06, .02).slab(right, y0, 0, wide + .1, y1, wallThick + .06, .02)
    for (const [x, width] of [[breadth, 1], [wide, -1]]) {
      for (const [y, height] of [[y0, 1], [y1, -1]]) {
        geo.push().move(x + width * .06, y + height * .06, wallThick / 2).rotZ(width * height * -Math.PI / 4)
        geo.box(0, 0, 0, .34, .12, wallThick, .01)
        geo.pop()
        geo.set(STEEL, [1, 1, 1], worn).cyl([x + width * -.05, y - height * .05, wallThick + .05], [x + width * -.05,
          y - height * .05, wallThick + .075], .022, .018, 8)
        geo.set(PANEL, accent, { rust: .7 })
      }
    }
    for (let i = 1, count = Math.round(hole.width / 1.4); i < count; i++) {
      const x = breadth + i * hole.width / count
      geo.set(STEEL, [.9, .88, .85], worn).slab(x - .04, y0, .02, x + .04, y1, wallThick, .01)
    }
    if (hole.shut) {
      for (let y = y1 - hole.shut * hole.height; y < y1; y += .1) {
        geo.set(STEEL, [.7, .7, .68], { rust: .9 }).slab(breadth, y, .06, wide, y + .092, .1, .01)
      }
    }
    return surf([hole.along + .3, y0 + .01, wallThick * .6])
  }
  const height = style === 'round' ? hole.width / 2 : style === 'slit' ? hole.height / 2 : big ? .22 : .3
  const points = round(breadth, wide, y0, y1, height, style === 'round' ? segments * 2 : segments)
  const count = style === 'round' ? segments * 2 : segments
  geo.set(PANEL, tint, worn)
  corners(geo, points, breadth, wide, y0, y1, wallThick, count)
  // a turned steel ring with eight bolts, and the cover that is swung shut when dust is about
  if (style === 'round') {
    geo.set(STEEL, [1.15, 1.1, 1], { rust: .55 })
    rim(geo, points, [[.15, wallThick], [.15, wallThick + .035], [.12, wallThick + .055], [.03, wallThick + .055], [LIP,
      wallThick + .03], [LIP, 0]])
    geo.set(RUBBER, [.2, .2, .2], { rust: 0 })
    rim(geo, points, [[0, .07], [-.025, .06], [-.025, .02]])
    for (let i = 0; i < 8; i++) {
      const angle = (i + .5) * Math.PI / 4
      const x = hole.along + Math.cos(angle) * (height + .085)
      const y = y0 + height + Math.sin(angle) * (height + .085)
      geo.set(STEEL, [.85, .85, .85], { rust: .8 }).cyl([x, y, wallThick + .05], [x, y, wallThick + .072], .02, .017, 6)
    }
    const turn = hole.shut > .5 ? .5 : 2.75
    geo.push().move(breadth - .17, y0 + height, wallThick + .09).rotY(-turn)
    geo.set(STEEL, [.95, .93, .9], { rust: .75 }).cyl([height + .17, 0, -.012], [height + .17, 0, .014], height + .05,
      height + .02, 28).cyl([
        height + .17,
        0,
        .01
      ], [height + .17, 0, .035], .05, .04, 10).cyl([0, -.12, 0], [0, .12, 0], .022, .022, 8).slab(-.01, -.05, -.012,
        .2, .05, .012, .004)
    geo.pop()
    return surf([hole.along, y0 + .02, wallThick * .5])
  }
  if (style === 'slit') {
    geo.set(PANEL, accent, { rust: .7 })
    rim(geo, points, [[.09, wallThick], [.08, wallThick + .04], [.015, wallThick + .04], [LIP, wallThick + .02], [LIP,
      0]])
    for (const side of [-1, 1]) {
      geo.set(STEEL, [.9, .88, .85], worn).slab(hole.along + side * hole.width / 6 - .025, y0, .03,
        hole.along + side * hole.width / 6 + .025, y1, wallThick - .02, .008)
    }
    return
  }
  const white = [.95, .95, .92]
  const painted = { rust: .35, grow: .35, variant: 4 }
  if (style === 'smooth') {
    geo.set(CERAMIC, white, painted)
    rim(geo, points, [[.17, wallThick], [.15, wallThick + .03], [.09, wallThick + .05], [.03, wallThick + .035], [LIP,
      wallThick * .6], [LIP, 0]])
    geo.set(RUBBER, [.18, .18, .18], { rust: 0 })
    rim(geo, points, [[0, .09], [-.02, .08], [-.02, .03]])
    for (let i = 1, count = Math.round(hole.width / 1.6); i < count; i++) {
      const x = breadth + i * hole.width / count
      geo.set(CERAMIC, white, painted).slab(x - .03, y0, .03, x + .03, y1, wallThick * .7, .012)
    }
    if (hole.shut) {
      geo.set(PANEL, [.85, .86, .85], { rust: .5 }).slab(breadth, y1 - hole.shut * hole.height, .1, wide, y1, .13, .006)
    }
    return surf([hole.along + .3, y0 + .03, wallThick * .6])
  }
  const wood = style === 'bay'
  const bars = Math.max(1, Math.round(hole.width / 2.1))
  geo.set(wood ? STEEL : CERAMIC, wood ? [.9, .88, .85] : white, wood ? { rust: .6 } : painted)
  rim(geo, points, [[.12, wallThick], [.12, wallThick + .07], [.02, wallThick + .07], [LIP, wallThick + .04], [LIP, 0]])
  for (let i = 1; i < bars; i++) {
    const x = breadth + i * hole.width / bars
    geo.slab(x - .035, y0, .02, x + .035, y1, wallThick + .03, .012)
  }
  // the sill, on brackets
  if (wood) {
    geo.set(MATERIAL.TIMBER, [.9, .8, .7], { grow: .3 }).slab(breadth - .1, y0 - .06, wallThick - .02, wide + .1, y0,
      wallThick + .36, .015)
    for (let i = 0; i <= bars; i++) {
      const x = breadth + .1 + i * (hole.width - .2) / bars
      geo.set(STEEL, [.8, .8, .78], { rust: .7 }).slab(x - .025, y0 - .34, wallThick, x + .025, y0 - .06,
        wallThick + .3, .006)
    }
    geo.hit(hole.along, y0 / 2, wallThick + .18, hole.width + .2, y0, .36)
  }
  if (hole.shut) {
    geo.set(STEEL, [1, .98, .93], { rust: .5 }).slab(breadth, y1 - hole.shut * hole.height * .5, .08, wide, y1, .11,
      .006)
  }
  for (let i = 0; i < bars; i++) surf([breadth + (i + .5) * hole.width / bars, y0 + .005, wallThick + .12])
}
