// The arm that lives on a rail under the ceiling (it moves in game/railarm.js). Links point along +z from their joint.
import { MATERIAL } from './geo.js'

const { CERAMIC, STEEL, RUBBER, LAMP } = MATERIAL
const SHELL = [.9, .9, .87]
const SMOOTH = { rust: .06, grow: 0, variant: 2 }
const WORN = { rust: .15, grow: 0 }
export const LINK = [.6, .56]
export const DROP = .16
// the two arms that hold tools, longer than the one with the eye, and how far a tool reaches out of its wrist
export const ARM = [1, .95]
export const TIP = .2

// { site, geo, height, thick, width, depth, dice, runs, alongX }: the track itself, and where it runs. runs: pipes
// already there, [across, radius]
export function rail(kit) {
  // beside the big lamp, on the side of the tray
  const { geo, height: roomHeight, thick: wallThick, width: roomWidth, depth: roomDepth, dice, runs, alongX, over } =
    kit
  const long = alongX ? roomWidth : roomDepth
  const across = alongX ? roomDepth : roomWidth
  const place = (state, y, best) => alongX ? [state, y, best] : [best, y, state]
  let best = 0
  let bestRoom = -1
  for (let i = 0; i < 9; i++) {
    const along = across / 2 + (dice.random() - .5) * Math.min(2.6, across - 2 * wallThick - 1.8)
    const distance = Math.min(.5, ...runs.map(([end, radius]) => Math.abs(end - along) - radius))
    if (distance > bestRoom) {
      bestRoom = distance
      best = along
    }
  }
  if (over) {
    best = (alongX ? over[2] : over[0]) +
      (kit.job === 'surgery' ? (alongX ? kit.tray[2] - over[2] : kit.tray[0] - over[0]) * .8 : 0)
  } else if (bestRoom < .09) return null
  const near = wallThick + .35
  const end = long - wallThick - .35
  const y = Math.min(roomHeight - .24, 2.86)
  const was = geo.solid
  geo.solid = false
  geo.tough = true
  const board = (from, y0, out0, to, y1, out1, bevel) => {
    const points = place(from, y0, best + out0)
    const end = place(to, y1, best + out1)
    geo.slab(Math.min(points[0], end[0]), y0, Math.min(points[2], end[2]), Math.max(points[0], end[0]), y1,
      Math.max(points[2], end[2]), bevel)
  }
  geo.set(CERAMIC, SHELL, { rust: .4, grow: .3, variant: 4 })
  board(near, y - .03, -.045, end, y + .035, .045, .01)
  geo.set(RUBBER, [.2, .2, .2], WORN)
  board(near + .02, y - .034, -.012, end - .02, y - .028, .012, 0)
  geo.set(STEEL, [.7, .7, .72], { rust: .5 })
  for (let place = near + .15; place < end; place += Math.max(1.1, (end - near - .3) / 4)) {
    board(place - .02, y + .03, -.02, place + .02, roomHeight, .02, .003)
  }
  for (const place of [near, end]) board(place - .03, y - .07, -.06, place + .03, y + .05, .06, .01)
  geo.solid = was
  geo.tough = false
  geo.tough = false
  return { from: geo.point(place(near + .25, y, best)), to: geo.point(place(end - .25, y, best)), mend: over,
    job: kit.job, tray: kit.tray }
}

export const PIECES = [
  geo => {
    geo.set(CERAMIC, SHELL, SMOOTH).slab(-.14, -.1, -.07, .14, -.035, .07, .02)
    geo.set(RUBBER, [.2, .2, .22], WORN)
    for (const x of [-.09, .09]) geo.cyl([x, -.02, -.06], [x, -.02, .06], .022, .022, 12)
    geo.set(CERAMIC, [.16, .16, .18], SMOOTH).lathe(0, -.17, 0, [[0, 0], [.05, .004], [.062, .03], [.062, .06], [.08,
      .075], [
      0,
      .075
    ]], 22)
    geo.set(LAMP, [.4, .75, .6], { ...SMOOTH, variant: 1 }).cyl([.142, -.07, 0], [.144, -.07, 0], .008, .008, 10)
  },
  ...LINK.map((long, i) => geo => {
    const radius0 = i ? .034 : .042
    geo.set(CERAMIC, [.16, .16, .18], SMOOTH).cyl([-.045 + i * .006, 0, 0], [.045 - i * .006, 0, 0], .05 - i * .008,
      .05 - i * .008, 20)
    geo.set(CERAMIC, SHELL, SMOOTH).cyl([0, 0, .03], [0, 0, long * .5], radius0, radius0 * 1.08, 16, false).cyl([0, 0,
      long * .5], [0, 0, long - .03], radius0 * 1.08, radius0 * .82, 16, false)
    geo.set(CERAMIC, [.92, .5, .16], SMOOTH).cyl([0, 0, long * .7], [0, 0, long * .74], radius0 * 1.02, radius0 * 1.01,
      16, false)
    geo.set(RUBBER, [1, 1, 1], WORN).tube([[radius0 * .9, .01, .02], [radius0 * 1.5, .03, long * .3], [radius0 * 1.4,
      .03, long * .7], [radius0 * .8, .01, long - .02]], .006, 5)
  }),
  geo => {
    geo.set(CERAMIC, [.16, .16, .18], SMOOTH).blob(0, 0, 0, .036, .036, .036, 14, 0)
    geo.set(CERAMIC, SHELL, SMOOTH).push().move(0, 0, .02).rotX(Math.PI / 2).lathe(0, 0, 0, [[0, -.05], [.045, -.045], [
      .068,
      -.01
    ], [.074, .05], [.07, .085], [.06, .09]], 26).pop()
    geo.set(CERAMIC, [.03, .032, .036], SMOOTH).cyl([0, 0, .1], [0, 0, .108], .06, .058, 24)
    geo.set(LAMP, [.75, .72, .62], { ...SMOOTH, variant: 1 }).cyl([0, 0, .1075], [0, 0, .1105], .024, .024, 18)
    geo.set(LAMP, [.35, .7, .55], { ...SMOOTH, variant: 1 })
    for (let i = 0; i < 24; i++) {
      const near = i / 24 * 6.2832
      const nextAngle = (i + 1) / 24 * 6.2832
      const pointAt = (along, end) => [Math.cos(along) * end, Math.sin(along) * end, .1092]
      geo.quad(pointAt(near, .046), pointAt(near, .051), pointAt(nextAngle, .051), pointAt(nextAngle, .046), [0, 0, 1])
    }
    for (const side of [-1, 1]) {
      geo.set(STEEL, [1.2, 1.2, 1.25], WORN).push().move(side * .05, -.066, .06).rotX(-.2).slab(-.007, -.012, 0, .007,
        .004, .085, .003).slab(-.006, -.02, .075, .006, .004, .087, .002).pop()
    }
  }
]

// The tool arms: only where there is work for hands, over the table in a robot bay and in surgery. Upper arm, forearm,
// and then one tool of the pair for the job
const joint = (geo, wide, radius0) =>
  geo.set(CERAMIC, [.16, .16, .18], SMOOTH).cyl([-wide, 0, 0], [wide, 0, 0], radius0, radius0, 20)

export const LIMBS = ARM.map((long, i) => geo => {
  const radius0 = i ? .026 : .034
  joint(geo, .042 - i * .006, .042 - i * .006)
  geo.set(CERAMIC, SHELL, SMOOTH).cyl([0, 0, .025], [0, 0, long * .3], radius0, radius0 * 1.12, 16, false).cyl([0, 0,
    long * .3], [0, 0, long - .025], radius0 * 1.12, radius0 * .74, 16, false)
  geo.set(CERAMIC, [.92, .5, .16], SMOOTH).cyl([0, 0, long * .82], [0, 0, long * .85], radius0 * .9, radius0 * .88, 16,
    false)
  geo.set(RUBBER, [1, 1, 1], WORN).tube([[radius0 * .9, .01, .02], [radius0 * 1.7, .025, long * .25], [radius0 * 1.6,
    .025, long * .75], [radius0 * .8, .01, long - .02]], .005, 5)
})

// every tool sits in the same ring, so that it can be changed
const wrist = geo => {
  geo.set(CERAMIC, [.16, .16, .18], SMOOTH).blob(0, 0, 0, .029, .029, .029, 14, 0)
  geo.set(CERAMIC, SHELL, SMOOTH).cyl([0, 0, .012], [0, 0, .07], .026, .022, 18)
  geo.set(STEEL, [1.1, 1.1, 1.15], WORN).cyl([0, 0, .07], [0, 0, .078], .024, .024, 18)
}

const jaws = (geo, wide, length, width) => {
  for (const side of [-1, 1]) {
    geo.push().move(side * wide, 0, .085).rotY(-side * .1).slab(-width, -width * 1.6, 0, width, width * 1.6, length,
      .002).pop()
  }
}

export const TOOLS = {
  welder(geo) {
    wrist(geo)
    geo.set(CERAMIC, [.2, .2, .22], SMOOTH).cyl([0, 0, .078], [0, 0, .13], .017, .014, 16)
    geo.set(STEEL, [1.5, 1.05, .55], WORN).cyl([0, 0, .13], [0, 0, .185], .008, .005, 12).cyl([0, 0, .185], [0, 0, TIP],
      .0015, .0015, 6)
    geo.set(RUBBER, [.3, .3, .3], WORN).tube([[.02, .012, .03], [.04, .02, .07], [.014, .008, .12]], .004, 5)
  },
  gripper(geo) {
    wrist(geo)
    geo.set(CERAMIC, [.2, .2, .22], SMOOTH).slab(-.034, -.016, .078, .034, .016, .098, .005)
    geo.set(STEEL, [1.2, 1.2, 1.25], WORN)
    jaws(geo, .024, .1, .006)
    geo.set(RUBBER, [.2, .2, .2], WORN)
    jaws(geo, .0155, .1, .002)
  },
  scalpel(geo) {
    wrist(geo)
    geo.set(STEEL, [1.4, 1.4, 1.45], WORN).cyl([0, 0, .078], [0, 0, .15], .006, .005, 10).slab(-.001, -.007, .15, .001,
      .003, .185, .0005).slab(-.0008, -.003, .185, .0008, .002, TIP, .0004)
  },
  forceps(geo) {
    wrist(geo)
    geo.set(STEEL, [1.4, 1.4, 1.45], WORN)
    jaws(geo, .013, .112, .0022)
    geo.cyl([-.018, 0, .1], [.018, 0, .1], .004, .004, 8)
  }
}

export const JOBS = { bots: ['welder', 'gripper'], surgery: ['scalpel', 'forceps'] }
