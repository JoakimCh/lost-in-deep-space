// What grows aboard: single plants, mushrooms and flesh, hanging vines, the tree in a great hall, and how all of it
// spreads over the floor, the walls and the ceiling of a room.
// How much grows at a spot comes from growth(x, y, z), which rooms.js makes from the condition of the section.
import { MATERIAL, BULB, curve } from './geo.js'
import { diceFor } from '../lib/chance.js'
import * as V from '../lib/vectors.js'

const { DIRT, LEAF, BARK, FLESH, GLOW } = MATERIAL

// glowBudget: how many growths in the room have a lamp so far, three at most
export function plants({ geo, dice, site, growth, glowBudget }) {
  // what is drawn until the answer is called can be burst
  const bulb = () => {
    const firstIndex = geo.indexCount
    const firstVertex = geo.vertexCount
    const was = geo.tough
    geo.tough = 1
    return (yes = true) => {
      geo.tough = was
      if (yes) geo.lit(BULB, firstIndex, firstVertex)
    }
  }
  // far: only ever seen from below, coarse on a phone. wall: mushrooms on a wall that faces +z. The stem leaves the
  // wall and bends until the cap looks up
  function plant(spot, rise, kind, far, wall) {
    geo.far = far
    const world = geo.point(spot)
    const frame = growth(...world)
    kind = kind ||
      (frame.flesh > .5
        ? dice.pick(['tendril', 'polyp', 'shroom', 'sac'])
        : dice.pick(['fern', 'fern', 'blade', 'broad', 'shroom', 'bulb']))
    const was = geo.solid
    geo.solid = false
    const hue = dice.random()
    if (kind === 'fern' || kind === 'broad' || kind === 'blade') {
      const count = kind === 'blade' ? dice.whole(9, 16) : dice.whole(6, 11)
      const tint = hue < .7 ? [.35 + hue * .5, .7, .25] : hue < .88 ? [.65, .3, .35] : [.3, .6, .75]
      for (let i = 0; i < count; i++) {
        const angle = i / count * 6.283 + dice.between(-.3, .3)
        const long = rise * dice.between(.6, 1.2)
        const dir = [Math.cos(angle), kind === 'blade' ? 2.4 : dice.between(.7, 1.6), Math.sin(angle)]
        geo.set(LEAF, tint.map(v => v * dice.between(.75, 1.2)), { rust: dice.between(0, 1) })
        if (kind === 'fern') { // midrib with paired leaflets
          let pos = spot
          let v = V.unit(dir)
          const width = far && geo.low ? 1.25 : 1
          const layers = Math.max(5, Math.min(9, Math.round(long * 16)))
          // on a phone every second pair, a bit bigger (the draws of the skipped ones are still made)
          for (let index = 1; index <= layers; index++) {
            pos = V.add(pos, V.mul(v, long / layers))
            v = V.unit(V.add(v, [0, -1.5 / layers, 0]))
            const hand = V.unit(V.cross(v, [0, 1, 0]))
            const length = long * .34 * Math.sin(index / layers * 2.6 + .35)
            if (far && geo.low && (layers - index) & 1) {
              dice.random()
              dice.random()
              continue
            }
            for (const side of [-1, 1]) {
              geo.leaf(pos, V.add(V.mul(hand, side), V.mul(v, .6)), length * width, length * .34 * width * width, .5, 2,
                1.2 * index / layers)
            }
          }
        } else {
          geo.leaf(spot, dir, long, kind === 'blade' ? long * .07 : long * .38, kind === 'blade' ? 1.1 : 1.6,
            kind === 'blade' ? 5 : 4, 1)
        }
      }
    } else if (kind === 'shroom') {
      const glow = dice.chance(.35) && glowBudget.count < 3
      const col = dice.pick([[.15, .8, .7], [.35, .9, .25], [.8, .45, .1]])
      for (let i = dice.whole(4, 9); i--;) {
        const x = spot[0] + dice.between(-.5, .5) * rise
        const z = spot[2] + dice.between(-.5, .5) * rise
        const tall = rise * dice.between(.12, .4)
        const height = tall * dice.between(.35, .75)
        const width = dice.between(-.05, .05)
        const y = wall ? spot[1] + (z - spot[2]) * 1.3 : spot[1]
        const out = spot[2] + height * .75 + tall * .22
        geo.set(BARK, [2.6, 2.4, 2], { grow: 0, rust: 0 })
        if (wall) {
          geo.tube(
            curve([[x, y, spot[2] - .02], [x + width * .3, y + tall * .08, spot[2] + (out - spot[2]) * .62], [
              x + width * .7,
              y + tall * .42,
              out - height * .06
            ], [x + width, y + tall, out]], geo.low ? 6 : 9),
            share => tall * (.1 - .035 * share) + .003,
            7
          )
        } else {
          geo.cyl([x, y - .03, z], [x + width, y + tall, z], tall * .09 + .004, tall * .06 + .003, 7, false)
        }
        const juicy = bulb()
        geo.set(glow ? GLOW : FLESH, glow
          ? col.map(v => v * .5)
          : dice.pick([[1.6, 1.1, .8], [1.3, .7, .5], [2, 1.9, 1.6]]), { grow: 0, rust: 0, variant: 1 }).lathe(
            x + width,
            y + tall - height * .3,
            wall ? out : z,
            [[height * .1, height * .1], [height * .9, 0], [height, height * .06], [height * .82, height * .34], [
              height * .45,
              height * .55
            ], [0, height * .62]],
            geo.low ? height < .06 ? 6 : 8 : 12
          )
        juicy(glow)
      }
      if (glow) {
        glowBudget.count++
        site.lamp([spot[0], spot[1] + rise * .5, spot[2]], col.map(v => v * .5), 1, 3.2)
      }
    } else if (kind === 'bulb') {
      const col = dice.pick([[.2, .9, .8], [.55, .3, 1], [.3, 1, .3]])
      const glow = glowBudget.count < 3
      for (let i = dice.whole(2, 5); i--;) {
        const high = rise * dice.between(.5, 1.3)
        const x = spot[0] + dice.between(-.3, .3) * rise
        const z = spot[2] + dice.between(-.3, .3) * rise
        const top = [x + dice.between(-.3, .3) * high, spot[1] + high * .8, z + dice.between(-.3, .3) * high]
        geo.set(BARK, [1, 1.4, .8], { grow: .3 }).tube(curve([[x, spot[1] - .03, z], [x, spot[1] + high, z], top], 7),
          share => .012 * rise * 2 * (1.2 - share * .7), 6)
        const juicy = bulb()
        geo.set(GLOW, glow ? col.map(v => v * .6) : [.08, .1, .07], { variant: 1 }).blob(...top, .05 * rise * 2,
          .075 * rise * 2, .05 * rise * 2, 9, .06)
        juicy()
        for (let index = 0; index < 4; index++) {
          geo.set(LEAF, [.4, .6, .4])
          geo.leaf([x, spot[1] + high * .25 * index, z], [dice.between(-1, 1), .8, dice.between(-1, 1)], rise * .3,
            rise * .09, 1, 3, .6)
        }
      }
      if (glow) {
        glowBudget.count++
        site.lamp([spot[0], spot[1] + rise * .8, spot[2]], col.map(v => v * .5), 1, 3.5)
      }
    } else if (kind === 'tendril') {
      for (let i = dice.whole(5, 9); i--;) {
        const angle = dice.between(0, 6.28)
        const high = rise * dice.between(.7, 1.7)
        geo.set(FLESH, [1.1, .8, .75], { grow: 0, rust: 0 }).tube(
          thinned(
            curve([[spot[0], spot[1] - .04, spot[2]], [spot[0] + Math.cos(angle) * high * .2, spot[1] + high * .5,
              spot[2] + Math.sin(angle) * high * .2], [spot[0] + Math.cos(angle) * high * .5,
              spot[1] + high * dice.between(.4, 1), spot[2] + Math.sin(angle) * high * .5], [
              spot[0] + Math.cos(angle + 1) * high * .5,
              spot[1] + high * dice.between(.3, 1.1),
              spot[2] + Math.sin(angle + 1) * high * .5
            ]], 11)
          ),
          share => .035 * rise * (1.1 - share),
          6
        )
      }
    } else if (kind === 'polyp') {
      for (let i = dice.whole(7, 16); i--;) {
        const radiusX = rise * dice.between(.05, .16)
        const angle = dice.between(0, 6.28)
        const width = rise * dice.random() * .5
        geo.set(FLESH, dice.pick([[1.5, 1.05, .8], [1.2, .7, .65], [1, .9, .5]]), { grow: 0, rust: 0 }).blob(
          spot[0] + Math.cos(angle) * width,
          spot[1] + radiusX * .4,
          spot[2] + Math.sin(angle) * width,
          radiusX,
          radiusX * dice.between(.7, 1.4),
          radiusX,
          geo.low ? 6 : 9,
          .1
        )
      }
    } else if (kind === 'sac') {
      const glow = dice.chance(.5) && glowBudget.count < 3
      const col = [.9, .3, .06]
      const juicy = bulb()
      geo.set(glow ? GLOW : FLESH, glow ? col.map(v => v * .35) : [1.2, .8, .6], { variant: 1, grow: 0 }).blob(spot[0],
        spot[1] + rise * .22, spot[2], rise * .24, rise * .32, rise * .24, 14, .12)
      juicy()
      geo.set(FLESH, [1, .7, .6], { grow: 0 })
      for (let i = 0; i < 6; i++) {
        const angle = i * 1.05 + dice.between(-.3, .3)
        geo.tube(
          curve([[spot[0] + Math.cos(angle) * rise * .8, spot[1] - .02, spot[2] + Math.sin(angle) * rise * .8], [
            spot[0] + Math.cos(angle) * rise * .35,
            spot[1] + rise * .06,
            spot[2] + Math.sin(angle) * rise * .35
          ], [spot[0] + Math.cos(angle) * rise * .2, spot[1] + rise * .35, spot[2] + Math.sin(angle) * rise * .2]], 7),
          share => rise * (.025 + .02 * share),
          6
        )
      }
      if (glow) {
        glowBudget.count++
        site.lamp([spot[0], spot[1] + rise * .6, spot[2]], col.map(v => v * .5), 1, 3.5)
      }
    }
    geo.solid = was
    geo.far = false
  }
  // stems on a phone: every second point
  const thinned = pts => geo.low && pts.length > 6 ? pts.filter((_, i) => !(i & 1) || i === pts.length - 1) : pts
  function vine(pos, len, sway) { // hanging, with leaves or flesh strands
    const frame = growth(...geo.point(pos))
    const count = Math.max(5, Math.round(len * 5))
    const pts = [pos]
    let spot = pos
    let dx = 0
    let dz = 0
    for (let i = 0; i < count; i++) {
      dx += dice.between(-.02, .02)
      dz += dice.between(-.02, .02)
      spot = [spot[0] + dx, spot[1] - len / count, spot[2] + dz]
      pts.push(spot)
    }
    const solid = geo.solid
    geo.solid = false
    if (frame.flesh > .5) {
      const thick = dice.between(.008, .03)
      geo.set(FLESH, [1.1, .85, .7], { grow: 0, rust: 0 }).tube(thinned(pts), share =>
        thick * (1.2 - share * .9 + .5 * Math.max(0, share - .85) * 6), 6)
    } else {
      geo.set(BARK, [.8, 1, .6], { grow: .8 }).tube(thinned(pts), share => .009 * (1.4 - share), geo.low ? 3 : 5)
      const tint = dice.pick([[.35, .65, .22], [.45, .6, .2], [.55, .45, .2]])
      for (let i = 1; i < pts.length; i++) {
        for (let index = dice.whole(1, 3); index--;) {
          geo.set(LEAF, tint.map(v => v * dice.between(.7, 1.25)), { rust: dice.random() })
          const length = dice.between(.05, .13)
          geo.leaf(pts[i], [dice.between(-1, 1), dice.between(-.3, .4), dice.between(-1, 1)], length, length * .7, 1.2,
            2, .4)
        }
      }
    }
    geo.solid = solid
  }
  return { plant, vine, bulb, thinned }
}

export function overgrowth(
  { geo, dice, site, room, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, big, cond,
    condName, density, growth, sides, crossing, inWall, taken, plant, vine, bulb, thinned }
) {
  const isLadder = room.type === 'ladder'
  function tree(x, z, height) { // a hall-sized growth: roots, trunk, canopy pressed against the ceiling
    const flesh = growth(x, 0, z).flesh > .5
    const lay = BARK
    const tint = flesh ? [2, 1.2, 1.05] : [1.7, 1.6, 1.4]
    geo.set(DIRT, [1, 1, 1], { grow: 1 }).blob(x, 0, z, Math.min(roomWidth, roomDepth) * .32, .5,
      Math.min(roomWidth, roomDepth) * .32, geo.low ? 30 : 40, .12, true)
    {
      const width = Math.min(roomWidth, roomDepth) * .32
      geo.hit(x, .11, z, width * 1.25, .22, width * 1.25)
      geo.hit(x, .21, z, width * .85, .42, width * .85)
    }
    geo.set(lay, tint, { grow: .8 })
    const round = Math.min(roomWidth, roomDepth) * .3
    dice.apart(() => {
      for (let i = Math.round(60 * density); i--;) {
        const angle = dice.between(0, 6.28)
        const radius = Math.sqrt(dice.random()) * round
        if (radius > .9) {
          plant([x + Math.cos(angle) * radius, .5 * Math.sqrt(Math.max(0, 1 - (radius / round * .92) ** 2)) - .06,
            z + Math.sin(angle) * radius], dice.between(.3, .8))
        }
      }
    })
    const top = [x + dice.between(-1, 1), height * .62, z + dice.between(-1, 1)]
    const points = curve([[x, .1, z], [x + dice.between(-.3, .3), height * .3, z + dice.between(-.3, .3)], top], 12)
    const trunkRadius = share => .5 - .22 * share + .34 * Math.exp(-share * 9)
    geo.set(lay, tint, { grow: .5 }).stem(points, trunkRadius)
    geo.solid = false
    const keep = geo.dice
    geo.dice = diceFor('growth', room.seed)
    geo.cords(points, trunkRadius, 9)
    geo.dice = keep
    geo.solid = true
    geo.hit(x, height / 3, z, .9, height * .66, .9)
    for (let i = 0; i < 9; i++) {
      const angle = i * .698 + dice.between(-.2, .2)
      const long = dice.between(1.2, Math.min(roomWidth, roomDepth) * .42)
      geo.set(lay, tint, { grow: .8 }).tube(
        curve([[x + Math.cos(angle) * .2, .7, z + Math.sin(angle) * .2], [x + Math.cos(angle) * .9, .35,
          z + Math.sin(angle) * .9], [
          x + Math.cos(angle + .2) * long * .7,
          .1,
          z + Math.sin(angle + .2) * long * .7
        ], [x + Math.cos(angle) * long, -.05, z + Math.sin(angle) * long]], 12),
        share => .2 * (1.1 - share),
        9
      )
    }
    for (let i = 0; i < 11; i++) {
      const angle = i * .571 + dice.between(-.2, .2)
      const long = dice.between(1.6, Math.min(roomWidth, roomDepth) * .42)
      const edge = [Math.min(roomWidth - .5, Math.max(.5, x + Math.cos(angle) * long)), height * dice.between(.7, .96),
        Math.min(roomDepth - .5, Math.max(.5, z + Math.sin(angle) * long))]
      const points = curve([[top[0], top[1] - .5, top[2]], [(top[0] + edge[0]) / 2, height * .74,
        (top[2] + edge[2]) / 2], edge], 9)
      geo.set(lay, tint, { grow: .8 }).tube(points, share => .16 * (1.15 - share), 8)
      dice.apart(() => {
        for (let step = 3; step < 10; step++) {
          for (let index = 0; index < (density < 1 ? 1 : 2); index++) vine(points[step], dice.between(.5, 2.6))
          if (!flesh) plant(points[step], dice.between(.4, .8), dice.pick(['fern', 'broad']), true)
        }
      })
      if (i % 4 === 0) {
        const juicy = bulb()
        geo.set(GLOW, [.12, .5, .42], { variant: 1 }).blob(edge[0], edge[1] - .3, edge[2], .13, .2, .13, 10, .1)
        juicy()
        site.lamp([edge[0], edge[1] - .5, edge[2]], [.25, .9, .75], 1, 9)
      }
    }
  }
  function grow(tries) {
    // less grows on a phone, so nothing may be decided by it: it is left out of the bounds
    const bounds = geo.bounds
    geo.bounds = null
    dice.apart(() => sprout(tries))
    geo.bounds = bounds
  }
  function sprout(tries) {
    const around = 2 * (roomWidth + roomDepth)
    // floor plants, biased to wall/floor corners
    for (let i = Math.round(roomWidth * roomDepth * 1.5 * tries * density); i--;) {
      const edge = dice.random() < .72
      const at = dice.random() * around
      let x
      let z
      if (edge) {
        const lay = wallThick + dice.between(.03, .35)
        if (at < roomWidth) {
          x = at, z = lay
        } else if (at < 2 * roomWidth) {
          x = at - roomWidth, z = roomDepth - lay
        } else if (at < 2 * roomWidth + roomDepth) {
          x = lay, z = at - 2 * roomWidth
        } else {
          x = roomWidth - lay, z = at - 2 * roomWidth - roomDepth
        }
      } else {
        x = dice.between(wallThick, roomWidth - wallThick), z = dice.between(wallThick, roomDepth - wallThick)
      }
      x = Math.max(wallThick + .02, Math.min(roomWidth - wallThick - .02, x))
      z = Math.max(wallThick + .02, Math.min(roomDepth - wallThick - .02, z))
      const frame = growth(x, 0, z)
      if (isLadder && Math.abs(x - roomWidth / 2) < .7 && Math.abs(z - roomDepth / 2) < .7) continue
      if (dice.random() * .9 > frame.growth || taken(geo.point([x, .1, z]))) continue
      if (!edge && crossing.some(spot => Math.hypot(spot[0] - x, spot[1] - z) < 1.1)) continue
      const roll = dice.random()
      geo.solid = false
      // no cushions of moss: whatever their shape, on a clean floor they look like something dropped. The moss on the
      // floor itself does it better
      if (roll < .45) {
        dice.random()
        dice.random()
        dice.random()
      } else {
        plant([x, 0, z], dice.between(.18, .3 + .45 * frame.growth))
      }
      geo.solid = true
    }
    if (room.type !== 'planetarium') {
      for (let i = Math.round(roomWidth * roomDepth * .8 * tries * density); i--;) {
        const x = dice.between(wallThick, roomWidth - wallThick)
        const z = dice.between(wallThick, roomDepth - wallThick)
        const frame = growth(x, roomHeight, z)
        if (dice.random() < frame.growth * .75 && !crossing.some(spot => Math.hypot(spot[0] - x, spot[1] - z) < .8)) {
          vine([x, roomHeight - .02, z], dice.between(.2, big ? 3.5 : 1.3))
        }
      }
    }
    for (const side of ['z0', 'z1', 'x0', 'x1']) {
      inWall(side, len => { // creepers and wall fungus
        for (let i = Math.round(len * .9 * tries * density); i--;) {
          const u = dice.between(wallThick, len - wallThick)
          if (sides[side].some(hole => Math.abs(hole.along - u) < hole.width / 2 + .3)) continue
          const frame = growth(...geo.point([u, 1.2, wallThick]))
          if (dice.random() > frame.growth) continue
          geo.solid = false
          const place = [[u, dice.chance(.7) ? 0 : roomHeight, wallThick + .02]]
          let angle = place[0][1] ? -1.57 : 1.57
          let spot = place[0]
          const rows = dice.whole(8, 20)
          for (let j = 0; j < rows; j++) {
            angle += dice.between(-.45, .45)
            spot = [spot[0] + Math.cos(angle) * .16, spot[1] + Math.sin(angle) * .16,
              wallThick + dice.between(.012, .035)]
            if (spot[1] < 0 || spot[1] > roomHeight || spot[0] < wallThick || spot[0] > len - wallThick ||
              sides[side].some(hole => Math.abs(hole.along - spot[0]) < hole.width / 2 + .1))
            {
              break
            }
            place.push(spot)
          }
          if (place.length > 3) {
            const thick = dice.between(.008, .03)
            geo.set(frame.flesh > .5 ? FLESH : BARK, [1, 1, .9], { grow: .7, rust: 0 }).tube(thinned(place), share =>
              thick * (1.15 - share), 6)
            if (frame.flesh < .5) {
              for (const pos of place) {
                if (dice.chance(.8)) {
                  geo.set(LEAF, [.35, .62, .22].map(v => v * dice.between(.7, 1.3)), { rust: dice.random() })
                  const length = dice.between(.06, .16)
                  geo.leaf(pos, [dice.between(-1, 1), dice.between(-.5, .8), .9], length, length * .8, .9, 2, .25)
                }
              }
            }
          }
          if (dice.chance(.3)) {
            const y = dice.between(.3, roomHeight - .4)
            if (!taken(geo.point([u, y, wallThick + .08]))) {
              const size = dice.between(.2, .45)
              const kind = dice.pick(['shroom', 'polyp', 'shroom'])
              geo.push().move(u, y, wallThick)
              if (kind === 'polyp') geo.rotX(1.35)
              plant([0, 0, 0], size, kind, false, kind === 'shroom')
              geo.pop()
            }
          }
          geo.solid = true
        }
      })
    }
    for (let i = Math.round(roomWidth * roomDepth * .3 * tries); i--;) {
      const x = dice.between(wallThick, roomWidth - wallThick)
      const z = dice.between(wallThick, roomDepth - wallThick)
      const frame = growth(x, roomHeight, z)
      if (cond.flesh || condName === 'green' && dice.chance(.3) ? dice.random() < frame.wet * .9 : false) {
        const long = dice.between(.05, .5)
        const thick = dice.between(.008, .03)
        geo.solid = false
        geo.set(FLESH, [.7, .8, .4], { grow: 0, rust: 0 }).tube([[x, roomHeight, z], [x, roomHeight - .03, z], [x,
          roomHeight - long * .5, z], [x, roomHeight - long * .9, z], [x, roomHeight - long, z]], share =>
          share < .1 ? thick * 2.5 : share > .9 ? thick * .3 : thick * (share > .6 ? 1 : .5), 7)
        geo.solid = true
      }
    }
  }
  return { tree, grow }
}
