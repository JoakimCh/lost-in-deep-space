// Where the ship's food was made and kept. Same kit as the rooms in odd.js.
import { MATERIAL } from './geo.js'
import { PROPS } from './props.js'
import { pipe } from './fittings.js'
import { coldRoom } from './plan.js'
import { burners, controls, flue, hang, kettle, trough } from './cook.js'
import { carcass, frozen } from './gear.js'

const { PANEL, STEEL, FABRIC, CERAMIC, LAMP, DIRT } = MATERIAL
const BRIGHT = [1.35, 1.35, 1.32]

const strip = (site, x, y, z, col, chance, alongX, range = 9) => {
  const { geo } = site
  const variant = site.lampState(chance)
  const width = alongX ? .7 : .07
  const depth = alongX ? .07 : .7
  geo.solid = false
  geo.set(STEEL, [.7, .7, .7], { rust: .4, grow: .15 }).slab(x - width - .04, y, z - depth - .04, x + width + .04,
    y + .08, z + depth + .04, .01)
  geo.set(LAMP, variant ? col : [.09, .09, .09], { variant }).slab(x - width, y - .02, z - depth, x + width, y,
    z + depth, .004)
  geo.solid = true
  if (variant) site.lamp([x, y - .15, z], col, variant, range)
}

const pot = (geo, dice, x, y, z, radius, height) =>
  geo.set(STEEL, dice.chance(.3) ? [1.9, 1, .55] : BRIGHT, { rust: .35 }).lathe(x, y, z, [[0, 0], [radius, 0], [
    radius * 1.03,
    height * .05
  ], [radius * 1.03, height], [radius * .96, height], [radius * .94, height * .1], [0, height * .08]], 18)

export const FOOD = {
  // feeds a few hundred: a range down the middle under its hood, pans where the cook left them
  kitchen(kit) {
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight } = kit
    const alongX = roomWidth >= roomDepth
    const long = alongX ? roomWidth : roomDepth
    const across = alongX ? roomDepth : roomWidth
    const count = Math.min(4, Math.floor((long - 3.4) / 1.2))
    const len = count * 1.2
    let i = 0
    if (across >= 8 && count > 0) {
      geo.push().move(roomWidth / 2, 0, roomDepth / 2)
      if (!alongX) geo.rotY(Math.PI / 2)
      const left = -len / 2
      const right = len / 2
      geo.set(STEEL, BRIGHT, { rust: .45, grow: .15 }).slab(left, .1, -.62, right, .9, .62, .02)
      geo.set(STEEL, [.35, .35, .35], { grow: .15 }).slab(left + .05, 0, -.55, right - .05, .1, .55, .01)
      geo.hit(0, .45, 0, len, .9, 1.24)
      for (let index = 0; index < count; index++) {
        for (const side of [-1, 1]) {
          const x = left + .6 + index * 1.2
          geo.push()
          if (side < 0) geo.rotY(Math.PI)
          const u = side < 0 ? -x : x
          burners(site, u)
          geo.solid = false
          for (const x of [-.27, .27]) {
            if (dice.chance(.4)) {
              pot(geo, dice, u + x, .952, .305, dice.pick([.11, .15, .17]), dice.pick([.07, .16, .28]))
            }
          }
          geo.solid = true
          if (index % 2 === 0) site.use('stove', [u, .98, .5])
          geo.pop()
        }
      }
      flue(site, left, right)
      const y = Math.min(roomHeight - .55, 2.25)
      geo.set(STEEL, [1.1, 1.1, 1.08], { rust: .55, grow: .15 }).slab(left - .1, y, -.75, right + .1, y + .12, .75, .02)
        .slab(
          left + .15,
          y + .12,
          -.4,
          right - .15,
          y + .4,
          .4,
          .03
        )
      pipe(site, [[0, y + .4, 0], [0, roomHeight, 0]], .2, [.8, .8, .8])
      geo.solid = false
      for (const index of [-.68, .68]) {
        geo.set(STEEL, BRIGHT, { rust: .3, grow: .15 }).cyl([left, y - .1, index], [right, y - .1, index], .012, .012,
          8)
        for (let x = left + .2; x < right - .1; x += .27) {
          if (dice.chance(.6)) hang(site, x, y - .1, index)
        }
      }
      geo.solid = true
      geo.pop()
      site.surf([roomWidth / 2 + (alongX ? right - .15 : 0), .91, roomDepth / 2 + (alongX ? 0 : right - .15)])
    }
    kit.each(() => {
      const which = i++ % 6
      // steel sinks, deep enough to bathe a child
      if (which === 0) {
        PROPS.galley(site)
        site.surf([.35, .9, .3])
      } else if (which === 1) {
        trough(site)
        geo.hit(0, .45, .36, 2.6, .9, .7)
        site.use('water', [-.6, 1.05, .5])
        site.surf([.95, .912, .4])
      } else if (which === 2 || which === 5) { // stacked ovens and a kettle the size of a man
        geo.set(STEEL, [1.2, 1.2, 1.18], { rust: .5, grow: .15 }).slab(-1.25, .08, .02, .05, 1.9, .12, .01).slab(-1.25,
          .08, .04, -1.17, 1.9, .85, .015).slab(-.2, .08, .04, .05, 1.9, .85, .015).slab(-1.2, .08, .04, -.18, .18, .85,
            .01).slab(-1.2, .92, .04, -.18, 1.02, .85, .01).slab(-1.2, 1.76, .04, -.18, 1.9, .85, .01)
        {
          const was = geo.solid
          geo.solid = false
          geo.set(STEEL, [.9, .9, .9], { rust: .6, grow: .15 })
          for (const y of [.44, .7, 1.28, 1.54]) {
            for (let index = 0; index < 9; index++) {
              geo.cyl([-1.12 + index * .11, y, .16], [-1.12 + index * .11, y, .8], .004, .004, 4, false)
            }
            geo.slab(-1.17, y - .006, .78, -.2, y + .006, .79, 0)
          }
          geo.set(STEEL, [.5, .45, .4], { rust: .8, grow: .15 }).slab(-1.05, .446, .25, -.4, .49, .7, .01)
          geo.solid = was
        }
        geo.hit(-.6, 1, .43, 1.3, 1.9, .84)
        for (const y of [.18, 1.02]) {
          site.stash([-.45, y + .3, .6], site.part([-.68, y, .86], 'door', () => {
            geo.set(STEEL, [1.05, 1.05, 1.02], { rust: .4, grow: .1 }).slab(-1.17, y, .85, -.2, y + .74, .888, .008)
            geo.set(STEEL, BRIGHT, { rust: .3, grow: .1 }).slab(-1.03, y + .12, .888, -.34, y + .55, .894, .003)
            geo.set(CERAMIC, [.03, .03, .035], { rust: 0, grow: .05 }).slab(-1, y + .15, .894, -.37, y + .52, .897,
              .001)
            geo.set(STEEL, BRIGHT, { rust: .2, grow: .1 }).cyl([-1.08, y + .645, .945], [-.29, y + .645, .945], .013,
              .013, 10)
            for (const index of [-1.02, -.35]) {
              geo.cyl([index, y + .645, .888], [index, y + .645, .945], .009, .009, 8)
            }
          }, { axis: [1, 0, 0], to: 1.42, at: [-.68, y + .45, .92], name: 'oven' }))
        }
        controls(site, -.075, .22, 1.06, .85)
        kettle(site, .78, .5)
        pipe(site, [[.31, .5, .3], [.31, .5, .12], [.31, roomHeight, .12]], .03)
        geo.hit(.78, .5, .5, 1.1, 1, .85)
      } else if (which === 3) {
        PROPS.shelf(site)
      } else { // plates, hundreds of them
        geo.set(STEEL, [1.15, 1.15, 1.12], { rust: .5, grow: .15 })
        for (const y of [.12, .7, 1.28, 1.86]) geo.slab(-1.2, y, .04, 1.2, y + .03, .5, .006)
        for (const x of [-1.18, 1.18]) {
          for (const z of [.07, .47]) geo.slab(x - .02, 0, z - .02, x + .02, 2, z + .02, .004)
        }
        geo.hit(0, 1, .28, 2.4, 2, .48)
        geo.solid = false
        for (const y of [.15, .73, 1.31]) {
          for (let x = -1; x < 1.1; x += .29) {
            const plates = dice.whole(0, 9)
            if (plates > 1) {
              geo.set(CERAMIC, [1.45, 1.42, 1.3], { rust: .05, grow: .3 }).lathe(x, y, .27, [[.05, 0], [.12,
                .012 * plates], [
                .125,
                .013 * plates + .01
              ], [0, .013 * plates]], 14)
            }
          }
        }
        geo.solid = true
        site.surf([.6, .74, .4])
      }
    })
    for (let x = 2; x < roomWidth; x += 4) {
      for (let z = 2; z < roomDepth; z += 4) strip(site, x, roomHeight - .1, z, [.85, .95, 1], .75, alongX)
    }
  },
  freezer(kit) { // still cold, or not: a century of holding out against a century of warm pipes
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, room } = kit
    const cold = coldRoom(room)
    const alongX = roomWidth >= roomDepth
    const long = alongX ? roomWidth : roomDepth
    const across = alongX ? roomDepth : roomWidth
    const ice = [1.75, 1.95, 2.1]
    const clean = { rust: 0, grow: 0 }
    let i = 0
    kit.each(() => {
      const which = i++ % 3
      if (which === 0) { // the unit, choked with its own ice
        geo.set(PANEL, [1, 1.05, 1.1], { rust: .3, grow: .15 }).slab(-1.1, 1.75, .02, 1.1, 2.6, .6, .03)
        geo.set(STEEL, [.2, .2, .2], { occlusion: .5, grow: .15 }).cyl([-.5, 2.17, .6], [-.5, 2.17, .605], .3, .3, 24)
          .cyl([.5, 2.17, .6], [.5, 2.17, .605], .3, .3, 24)
        geo.set(STEEL, [1, 1, 1], { rust: .3, grow: .15 })
        for (const x of [-.5, .5]) {
          for (let index = 0; index < 5; index++) {
            geo.cyl([x, 2.17, .61], [x + Math.cos(index * 1.257) * .27, 2.17 + Math.sin(index * 1.257) * .27, .61], .03,
              .06, 6)
          }
        }
        pipe(site, [[1, 2.6, .3], [1, roomHeight, .3]], .05)
        if (cold) {
          geo.solid = false
          geo.set(CERAMIC, ice, clean)
          for (let index = 0; index < 14; index++) {
            const x = dice.between(-1, 1)
            const height = dice.between(.1, .55)
            geo.cyl([x, 1.78, dice.between(.1, .55)], [x, 1.78 - height, .35], dice.between(.02, .06), .003, 7, false)
          }
          geo.solid = true
        }
        geo.push().move(-.2, 0, 0)
        PROPS.crates(site)
        geo.pop()
        site.surf([-1.1, .02, 1.1])
      } else {
        geo.set(STEEL, [1, 1, 1], { rust: cold ? .2 : .9, grow: .15 })
        for (const y of [.15, .75, 1.35, 1.95]) geo.slab(-1.3, y, .04, 1.3, y + .03, .55, .006)
        for (const x of [-1.28, 0, 1.28]) {
          for (const z of [.07, .52]) geo.slab(x - .02, 0, z - .02, x + .02, 2.1, z + .02, .004)
        }
        geo.hit(0, 1, .3, 2.6, 2.1, .54)
        for (const y of [.18, .78, 1.38]) {
          for (let x = -1.1; x < 1.15; x += .37) {
            if (dice.chance(cold ? .85 : .5)) {
              const height = dice.between(.18, .42)
              const width = dice.between(.12, .17)
              const top = frozen(geo, dice, x, y, width, height, cold)
              if (cold && dice.chance(.6)) {
                geo.solid = false
                geo.set(CERAMIC, ice, clean).blob(x, y + top, .29, width * .85, .02, .15, 11, .15)
                geo.solid = true
              }
            }
          }
        }
        site.surf([-.55, .8, .5])
        site.surf([.55, 1.4, .5])
      }
    })
    if (across >= 8 || long >= 8) { // hooks on a rail
      geo.push().move(roomWidth / 2, 0, roomDepth / 2)
      if (!alongX) geo.rotY(Math.PI / 2)
      const count = Math.floor((long - 3) / .8)
      const coatHook = dice.whole(0, count - 1)
      geo.set(STEEL, [.8, .8, .8], { rust: .4, grow: .15 }).slab(-long / 2 + .6, roomHeight - .3, -.04, long / 2 - .6,
        roomHeight - .2, .04, .008)
      for (let index = 0; index < count; index++) {
        const x = (index - (count - 1) / 2) * .8
        const y = roomHeight - .35
        geo.solid = false
        geo.set(STEEL, BRIGHT, { rust: .3, grow: .15 }).cyl([x, roomHeight - .3, 0], [x, y - .3, 0], .01, .01, 6)
        const turn = dice.between(-.3, .3)
        if (index === coatHook) {
          const coatColor = [.3, .34, .45]
          const profile = [[.27, -1.32], [.255, -1.1], [.215, -.85], [.225, -.6], [.24, -.46], [.2, -.37], [.08, -.31],
            [.07, -.27]]
          geo.set(STEEL, BRIGHT, { rust: .2, grow: .15 }).tube([[x - .2, y - .42, 0], [x, y - .3, 0], [x + .2, y - .42,
            0]], .008, 5)
          geo.set(FABRIC, coatColor, clean).push().move(x, y, 0).basis([1, 0, 0], [0, 1, 0], [0, 0, .5]).lathe(0, 0, 0,
            profile, 20).pop()
          for (const side of [-1, 1]) {
            geo.tube([[x + side * .17, y - .42, 0], [x + side * .25, y - .5, 0], [x + side * .3, y - .8, .02], [
              x + side * .29,
              y - 1.05,
              .04
            ]], which => .072 - which * .014, 10)
          }
          geo.set(FABRIC, coatColor.map(v => v * .55), clean).slab(x - .012, y - 1.3, .1, x + .012, y - .4, .128, .004)
          for (const side of [-1, 1]) {
            geo.push().move(x + side * .05, y - .37, .085).rotZ(side * .5).slab(-.03, -.09, 0, .03, .03, .02, .006)
              .pop().slab(
                x + side * .13 - .05,
                y - .98,
                .105,
                x + side * .13 + .05,
                y - .94,
                .125,
                .004
              )
          }
          geo.set(CERAMIC, [1.2, 1, .7], clean)
          for (let height = 0; height < 4; height++) {
            geo.blob(x + .035, y - .55 - height * .16, .125, .011, .011, .006, 8, 0)
          }
          geo.solid = true
          site.use('look', [x, y - .7, .2], { what: 'coat', label: 'A coat on a hook' })
        } else if (dice.chance(.62)) {
          geo.push().move(x, y - .28, 0).rotY(dice.between(0, 6.28))
          carcass(geo, dice, cold ? [1.2, 1.14, 1.02] : [.9, .55, .4], cold, clean)
          geo.pop()
          geo.solid = true
          geo.hit(x, y - .9, 0, .3, 1.2, .26)
        }
        geo.solid = true
      }
      geo.pop()
    }
    // rime drifted up against the foot of the walls
    geo.solid = false
    if (cold) {
      geo.set(CERAMIC, ice, clean)
      for (const [len, flip, put] of [[roomWidth, 1, (turn, distance) => [turn, wallThick + distance]], [roomWidth, 0,
        (turn, distance) => [turn, roomDepth - wallThick - distance]], [roomDepth, 0,
        (turn, distance) => [wallThick + distance, turn]], [roomDepth, 1,
        (turn, distance) => [roomWidth - wallThick - distance, turn]]])
      {
        for (let index = wallThick + .1; index < len - wallThick - .6;) {
          const width = Math.min(dice.between(.7, 2.2), len - wallThick - index)
          const from = index
          const wide = dice.between(.14, .42)
          const height = dice.between(.03, .11)
          const phase = dice.between(0, 9)
          const [middleX, middleZ] = put(index + width / 2, .2)
          index += width + (dice.chance(.4) ? dice.between(.2, 1.6) : -.15)
          if ((kit.crossing || []).some(corner => Math.hypot(corner[0] - middleX, corner[1] - middleZ) < 1 + width / 2))
            continue
          geo.sheet(Math.ceil(width * 11), 5, (u, v) => {
            const share = flip ? 1 - u : u
            const swell = Math.max(0, Math.sin(share * Math.PI)) ** .6 *
              (.75 + .25 * Math.sin(share * width * 9 + phase) * Math.sin(share * width * 23 + phase * 2))
            const [x, z] = put(from + share * width, v * wide * swell)
            return [x, .004 + height * swell * (1 - v) ** 1.7, z]
          })
        }
      }
      for (let index = 0; index < roomWidth * roomDepth * .7; index++) {
        const x = dice.between(wallThick, roomWidth - wallThick)
        const z = dice.between(wallThick, roomDepth - wallThick)
        geo.cyl([x, roomHeight, z], [x, roomHeight - dice.between(.04, .3), z], dice.between(.008, .03), .002, 6, false)
      }
    } else {
      geo.set(DIRT, [.5, .4, .3], clean)
      for (let index = 0; index < roomWidth * roomDepth * .3; index++) {
        geo.blob(dice.between(wallThick, roomWidth - wallThick), 0, dice.between(wallThick, roomDepth - wallThick),
          dice.between(.1, .4), .012, dice.between(.1, .4), 9, .3, true)
      }
    }
    geo.solid = true
    for (let index = 0; index < Math.ceil(long / 4); index++) {
      const u = (index + .5) * long / Math.ceil(long / 4)
      strip(site, alongX ? u : roomWidth / 2 + .6, roomHeight - .1, alongX ? roomDepth / 2 + .6 : u,
        cold ? [.6, .85, 1] : [.8, .7, .4], cold ? 1.6 : .3, alongX)
    }
  }
}
