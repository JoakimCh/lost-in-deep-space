// What loose things look like: magazines, cans, tapes, spare parts. Each is drawn once and used wherever one lies.
import { GUNS, gunGeo } from './arms.js'
import { LOOK, magGeo } from '../ship/guns.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { Dice } from '../lib/chance.js'
import { toGeometry } from '../render/shape.js'

export function shapeOf(game, kind, seed = 0) {
  if (kind === 'rounds') kind = 'r_' + game.arms.kind(seed)
  if (GUNS[kind]) {
    seed %= LOOK[kind].length
    if (game.geos[kind + seed]) return game.geos[kind + seed]
  }
  if (game.geos[kind]) return game.geos[kind]
  const geo = new Geo(new Dice(5))
  geo.solid = false
  if (game.pack.shape(kind, geo)) return game.geos[kind] = toGeometry(geo.finish())
  const panel = MATERIAL.PANEL
  const steel = MATERIAL.STEEL
  const worn = { rust: .35, grow: .2 }
  if (kind === 'crowbar') {
    geo.push().move(-.15, .016, 0).rotZ(-1.571)
    gunGeo(kind, geo)
    geo.pop()
  } else if (GUNS[kind]) {
    geo.push().move(0, .02, 0).rotZ(1.5)
    gunGeo(kind, geo, seed)
    geo.pop()
  } else if (kind === 'drum') {
    geo.push().move(-.17, .03, 0).rotZ(1.571)
    magGeo('mp7', geo, 0, 1)
    geo.pop()
  } else if (kind.startsWith('r_')) {
    geo.set(panel,
      { r_colt: [.8, .62, .34], r_beretta: [.5, .66, .75], r_mac: [.62, .7, .4], r_mp7: [.95, .9, .78] }[kind], worn)
      .box(0, .03, -.02, .13, .06, .075, .005)
    geo.set(steel, [2.4, 1.7, .7], { rust: 0, grow: 0 })
    for (let i = 0; i < 6; i++) {
      geo.cyl([-.045 + i * .018, .06, -.012], [-.045 + i * .018, .078, -.012], .006, .0045, 7)
    }
    geo.push().move(-.075, .0145, .055).rotZ(1.571)
    magGeo(kind.slice(2), geo)
    geo.pop()
  } /* a box of them, open, and one magazine in front of it */ else if (kind === 'fuse') {
    geo.set(MATERIAL.CERAMIC, [1, .9, .7], worn).cyl([-.05, .025, 0], [.05, .025, 0], .024).set(steel, [2.2, 1.5, .8],
      worn).cyl([-.075, .025, 0], [-.045, .025, 0], .027).cyl([.045, .025, 0], [.075, .025, 0], .027)
  } else if (kind === 'filter') {
    geo.set(panel, [.5, .8, .75], worn).cyl([0, 0, 0], [0, .03, 0], .085, .085, 20).cyl([0, .15, 0], [0, .18, 0], .085,
      .085, 20)
    geo.set(MATERIAL.FABRIC, [1.6, 1.5, 1.3], { grow: 0 })
    for (let i = 0; i < 20; i++) {
      const angle = i * .314
      geo.box(Math.cos(angle) * .065, .09, Math.sin(angle) * .065, .014, .12, .014, .003)
    }
  } else if (kind === 'gasket') {
    const points = []
    for (let i = 0; i <= 20; i++) {
      points.push([Math.cos(i * .314) * .08, .012, Math.sin(i * .314) * .08])
    }
    geo.set(MATERIAL.RUBBER, [4, 1, .7], worn).tube(points, .012, 7)
  } else if (kind === 'coil') {
    const points = []
    for (let i = 0; i <= 70; i++) {
      points.push([i * .0025 - .09, .035 + Math.cos(i * .7) * .028, Math.sin(i * .7) * .028])
    }
    geo.set(steel, [3.6, 1.6, .7], { rust: 0, grow: 0 }).tube(points, .005, 6)
  } else if (kind === 'can') {
    geo.set(steel, [2, 1.9, 1.7], worn).lathe(0, 0, 0, [[0, 0], [.036, 0], [.038, .005], [.036, .1], [.038, .106], [
      .034,
      .106
    ], [.033, .1], [0, .1]], 18).set(MATERIAL.PAPER, [1, .6, .35], { variant: 99, grow: .2 }).cyl([0, .015, 0], [0,
      .088, 0], .0372, .0372, 18, false)
  } else if (kind === 'bottle') {
    geo.set(MATERIAL.GLOW, [.05, .1, .11], { grow: 0 }).lathe(0, 0, 0, [[0, 0], [.036, 0], [.04, .02], [.04, .15], [
      .015,
      .19
    ], [.015, .21], [0, .21]], 16).set(panel, [.4, .6, .9], worn).cyl([0, .2, 0], [0, .225, 0], .018)
  } else if (kind === 'meds') {
    geo.set(panel, [1.7, 1.7, 1.6], worn).box(0, .05, 0, .24, .1, .16, .015).set(panel, [1.6, .2, .15], worn).box(0,
      .102, 0, .1, .006, .03, .002).box(0, .102, 0, .03, .006, .1, .002)
  } else if (kind === 'battery') {
    geo.set(panel, [.35, .36, .38], worn).box(0, .05, 0, .1, .1, .07, .008).set(panel, [1.8, 1.2, .2], worn).box(0, .05,
      0, .102, .03, .072, .008).set(steel, [2.4, 1.6, .7], worn).cyl([-.025, .1, 0], [-.025, .115, 0], .01).cyl([
        .025,
        .1,
        0
      ], [.025, .115, 0], .01)
  } else if (kind === 'note') {
    geo.set(MATERIAL.PAPER, [1.3, 1.25, 1.1], { variant: 1, grow: 0, rust: 0 }).box(0, .003, 0, .17, .003, .22, .001)
      .box(.03, .006, .02, .17, .003, .22, .001)
  } else if (!['seeds', 'drum', 'tracker', 'crisp', 'choc', 'tape', 'booze', 'pills', 'seds', 'vits', 'clothes']
    .includes(kind))
  {
    geo.set(MATERIAL.CERAMIC, [2, 1.9, 1.7], { grow: 0 }).lathe(0, 0, 0, [[0, .004], [.034, .003], [.038, .012], [.04,
      .09], [
      .037,
      .092
    ], [.034, .06], [0, .058]], 18)
  }
  if (kind === 'seeds') {
    geo.set(MATERIAL.PAPER, [1.05, .98, .78], { rust: 0, grow: 0, variant: 99 }).box(0, .006, 0, .075, .01, .11, .002)
    geo.set(panel, [.35, .55, .25], { rust: 0, grow: 0 }).box(0, .0115, -.035, .062, .0012, .024, 0)
    for (let i = 0; i < 5; i++) {
      geo.set(MATERIAL.LEAF, [.5, .8, .3], { rust: 0, grow: 0 }).leaf([0, .013, .035], [Math.cos(i * .6 + .35), .05,
        -Math.sin(i * .6 + .35)], .032, .012, .05, 2, 0)
    }
  }
  if (kind === 'tracker') {
    geo.set(panel, [.3, .34, .3], { rust: .2, grow: 0 }).box(0, .03, .02, .1, .055, .17, .012).box(0, .045, -.09, .13,
      .07, .06, .014)
    geo.set(MATERIAL.LAMP, [.25, .9, .5], { rust: 0, grow: 0, variant: .5 }).box(0, .083, -.09, .1, .004, .042, .002)
    geo.set(MATERIAL.RUBBER, [.2, .2, .2], { rust: 0, grow: 0 }).cyl([0, .03, .1], [0, .03, .2], .02, .02, 12)
    geo.set(panel, [1.6, .9, .15], { rust: 0 }).box(0, .059, .03, .102, .004, .018, .001)
  }
  if (kind === 'booze') {
    const clean = { rust: 0, grow: 0 }
    geo.set(MATERIAL.CERAMIC, [.1, .16, .07], { ...clean, variant: 2 }).lathe(0, 0, 0, [[0, 0], [.036, 0], [.039, .006],
      [.039, .15], [
      .034,
      .172
    ], [.016, .2], [.0135, .215], [.0135, .262], [.017, .264], [.017, .272], [0, .272]], 20).set(MATERIAL.PAPER, [1, .9,
      .66], { ...clean, variant: 99 }).cyl([0, .05, 0], [0, .125, 0], .0396, .0396, 20, false).set(
        MATERIAL.CERAMIC,
        [.6, .16, .1],
        {
          ...clean,
          variant: 2
        }
      ).cyl([0, .082, 0], [0, .094, 0], .0399, .0399, 20, false).set(MATERIAL.TIMBER, [1.2, .9, .6], clean).cyl([0,
        .262, 0], [
        0,
        .284,
        0
      ], .0118, .0125, 10)
  }
  // a strip of tablets
  if (kind === 'seds') {
    const clean = { rust: 0, grow: 0 }
    geo.set(MATERIAL.STEEL, [2, 2, 2], clean).box(0, .003, 0, .1, .003, .052, .002)
    geo.set(MATERIAL.CERAMIC, [.5, .68, .86], { ...clean, variant: 2 })
    for (let i = 0; i < 10; i++) {
      geo.blob(-.038 + (i % 5) * .019, .005, i < 5 ? -.012 : .012, .0066, .0045, .0066, 8, 0)
    }
  }
  if (kind === 'vits') {
    const clean = { rust: 0, grow: 0 }
    geo.set(MATERIAL.CERAMIC, [.24, .13, .05], { ...clean, variant: 2 }).lathe(0, 0, 0, [[0, 0], [.027, 0], [.029,
      .003], [.029, .05], [
      .022,
      .064
    ], [0, .064]], 18).set(MATERIAL.CERAMIC, [.75, .62, .1], { ...clean, variant: 2 }).cyl([0, .062, 0], [0, .08, 0],
      .0235, .0235, 18).set(MATERIAL.PAPER, [1, .95, .7], { ...clean, variant: 99 }).cyl([0, .01, 0], [0, .042, 0],
        .0296, .0296, 18, false)
  }
  if (kind === 'pills') {
    const clean = { rust: 0, grow: 0 }
    geo.set(MATERIAL.CERAMIC, [.72, .3, .06], { ...clean, variant: 2 }).lathe(0, 0, 0, [[0, 0], [.022, 0], [.024, .003],
      [.024, .056], [
      .02,
      .062
    ], [0, .062]], 18).set(MATERIAL.CERAMIC, [.95, .94, .9], { ...clean, variant: 2 }).cyl([0, .06, 0], [0, .078, 0],
      .0245, .0235, 18).set(MATERIAL.PAPER, [1, 1, .96], { ...clean, variant: 99 }).cyl([0, .012, 0], [0, .046, 0],
        .0246, .0246, 18, false)
  }
  if (kind === 'clothes') {
    const clean = { rust: 0, grow: 0 }
    for (const [y, center, width] of [[.022, [.5, .6, .7], .3], [.062, [.85, .82, .74], .28], [.095, [.45, .3, .24],
      .2]])
    {
      geo.set(MATERIAL.FABRIC, center, clean).box(0, y, 0, width, .036, .22 - y * .3, .014)
    }
    for (let i = 0; i < geo.vertexCount * 2; i++) geo.uv[i] *= 3.5
  }
  if (kind === 'crisp') {
    const clean = { rust: 0, grow: 0 }
    geo.set(MATERIAL.PAPER, [1, .86, .55], { ...clean, variant: 99 }).box(0, .017, 0, .13, .034, .075, .004)
    geo.set(MATERIAL.CERAMIC, [.62, .14, .08], { ...clean, variant: 2 }).box(0, .017, 0, .132, .014, .077, .003)
    geo.set(MATERIAL.TIMBER, [1.5, 1.1, .7], clean).box(.068, .017, 0, .012, .024, .064, .002)
  }
  if (kind === 'choc') {
    const clean = { rust: 0, grow: 0 }
    geo.set(MATERIAL.PAPER, [.2, .3, .5], { ...clean, variant: 99 }).box(-.02, .005, 0, .1, .01, .062, .002)
    geo.set(MATERIAL.STEEL, [2.2, 2.1, 1.9], clean).box(.035, .0045, 0, .016, .009, .06, .002)
    geo.set(MATERIAL.CERAMIC, [.24, .13, .08], { ...clean, variant: 2 })
    for (const z of [-.02, 0, .02]) geo.box(.054, .0045, z, .02, .009, .0185, .002)
  }
  if (kind === 'tape') {
    geo.set(panel, [.16, .15, .15], { rust: 0, grow: .1 }).box(0, .007, 0, .1, .012, .064, .003)
    geo.set(MATERIAL.PAPER, [1.1, .75, .35], { variant: 1, grow: 0 }).box(0, .0135, -.008, .086, .001, .034, 0)
    geo.set(MATERIAL.CERAMIC, [1, .95, .85], { rust: 0, grow: 0 })
    for (const x of [-.021, .021]) {
      geo.cyl([x, .0125, -.008], [x, .0148, -.008], .0075, .0075, 10)
    }
    geo.set(panel, [.1, .1, .1], { rust: 0 }).box(0, .0135, .024, .05, .002, .012, .001)
  }
  return game.geos[GUNS[kind] ? kind + seed : kind] = toGeometry(geo.finish())
}
