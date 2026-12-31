// The cold wall of a morgue: twelve thick doors with a latch and a card, and behind each a dark chamber with a tray on
// rollers. Some of the trays are not empty.
import { M, BLANK } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, PAPER, FABRIC, RUBBER } = M
const L4 = { rust: .22, grow: .13, ex: 4 }
const K = { rust: 0, grow: .03, ex: 2 }
const S = { rust: .25, grow: .04 }
const CHROME = [1.4, 1.4, 1.38]
const INK = [.1, .1, .15]
const X = -1.4
const PX = .7
const PY = .64
const Y0 = .13
const F = .5
const W = .62
const H = .57
const bell = (x, m, w) => Math.exp(-(((x - m) / w) ** 2))

const ss = (a, b, v) => {
  v = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return v * v * (3 - 2 * v)
}

// Somebody under a sheet, feet towards the door. z1: where the tray ends, z0: where the dark begins
const lying = (g, y, z0, z1, dim) => {
  const toe = z1 - .1
  const from = g.n
  g.set(FABRIC, [1.45, 1.45, 1.38], { rust: 0, grow: .06 }).sheet(22, dim ? 12 : 30, (u, v) => {
    // up: from the knees to the hips
    const x = -.262 + .524 * u
    const z = z1 - .015 - (z1 - .015 - z0) * v
    const d = toe - z
    const leg = ss(-.03, .05, d)
    const up = ss(.75, 1.0, d)
    const pair = bell(x, -.08, .078) + bell(x, .08, .078)
    const one = bell(x, 0, .19)
    const feet = bell(d, .035, .075) * .085
    const h = leg *
      ((.085 + .03 * bell(d, .46, .12)) * pair * (1 - up) + .185 * one * up + feet * pair + .05 * one * (1 - up))
    return [x, y + .012 + h * (1 - ss(.2, .262, Math.abs(x))) + .003 * Math.sin(x * 34 + z * 11) * leg, z]
  }).weave(from, 2.2, 4)
  if (dim) {
    g.paint(from, (u, v) => {
      const k = 1.45 * (1 - ss(.1, .95, v / 4))
      return [k, k, k * .95]
    })
  }
  g.set(PAPER, [1, .93, .74], { rust: 0, grow: .03, ex: BLANK }).slab(.075, y + .045, z1 - .012, .125, y + .13,
    z1 - .0105, 0)
  g.set(CERAMIC, INK, K)
  for (let i = 0; i < 3; i++) {
    g.slab(.083, y + .108 - i * .018, z1 - .0106, .117 - i * .006, y + .111 - i * .018, z1 - .01, 0)
  }
}

const tray = (g, y, z0, z1) => {
  g.set(CERAMIC, [.62, .64, .65], L4).slab(-.275, y, z0, .275, y + .006, z1, 0)
  for (const x of [-.275, .267]) g.slab(x, y, z0, x + .008, y + .032, z1, 0)
  g.slab(-.275, y, z1 - .008, .275, y + .032, z1, 0)
  g.set(STEEL, CHROME, S).tube([[-.09, y + .018, z1], [-.09, y + .018, z1 + .035], [.09, y + .018, z1 + .035], [.09,
    y + .018, z1]], .007, 6)
}

Object.assign(PROPS, alone({
  drawers(c) {
    // only the two lower rows are ever left out
    const { g, r } = c
    const t = r.pick([[.74, .79, .77], [.8, .8, .74], [.68, .75, .8]])
    const dark = t.map(v => v * .55)
    const n0 = r.i(0, 7) * 12
    const pulled = r.chance(.24) ? r.i(0, 7) : -1
    const was = g.rng
    g.solid = false
    g.set(CERAMIC, [.07, .07, .07], K).slab(X + .03, 0, .05, -X - .03, .09, F - .04, 0)
    g.set(CERAMIC, dark, L4).slab(X, .09, .02, X + .02, 2.2, F, .003).slab(-X - .02, .09, .02, -X, 2.2, F, .003).slab(X,
      2.18, .02, -X, 2.2, F, .003)
    for (let i = 0; i <= 4; i++) {
      g.slab(X + i * PX - (i ? .045 : 0), .09, F - .05, X + i * PX + (i < 4 ? .045 : 0), Y0 + PY * 3, F, .002)
    }
    for (let j = 0; j <= 3; j++) {
      g.slab(X, Y0 + j * PY - (j ? .035 : .04), F - .05, -X, Y0 + j * PY + (j < 3 ? .035 : 0), F - .001, .002)
    }
    // where the machine breathes
    g.slab(X, Y0 + PY * 3, F - .05, -X, 2.2, F - .02, 0)
    g.set(CERAMIC, [.03, .03, .03], K)
    for (let k = 0; k < 4; k++) {
      g.slab(X + .08, 2.075 + k * .026, F - .02, -X - .62, 2.087 + k * .026, F - .018, 0)
    }
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 4; i++) {
        const n = j * 4 + i
        const x0 = X + i * PX + .045
        const x1 = x0 + PX - .09
        const y0 = Y0 + j * PY + .035
        const y1 = y0 + PY - .07
        const cx = (x0 + x1) / 2
        const q = diceFor('cold wall', c.seed, ...g.spot([cx, y0, 0]))
        g.rng = q
        const out = n === pulled
        const full = q.chance(out ? .6 : .34)
        const open = out || q.chance(.07)
        const a = q.r(.5, 1.9)
        const z1 = out ? q.r(1.15, 1.5) : F - .04
        const card = full || q.chance(.2)
        const no = n0 + n + 1
        const find = !full && q.chance(.16)
        // the chamber, darker the further in, and black at the end
        {
          const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
          const from = g.n
          g.set(CERAMIC, dark, K)
          for (let k = 0; k < 4; k++) {
            const [a, b] = [P[k], P[(k + 1) % 4]]
            g.quad([...a, F - .05], [...b, F - .05], [...b, .03], [...a, .03], null, [0, 0, 1, 0, 1, 1, 0, 1])
          }
          g.paint(from, (u, v) => dark.map(q => q * (v > .5 ? .02 : 1)))
          g.set(CERAMIC, [.004, .004, .004], K).quad([x0, y0, .031], [x1, y0, .031], [x1, y1, .031], [x0, y1, .031], [0,
            0, 1])
        }
        g.push().move(cx, y0 + .06, 0)
        for (const s of [-1, 1]) {
          g.set(CERAMIC, [.5, .52, .52], L4).slab(s * .29 - .012, -.03, .04, s * .29 + .012, -.012, F - .06, 0)
        }
        tray(g, 0, .05, z1)
        if (full) {
          lying(g, .006, out ? .1 : .05, z1 - .01, !out)
        } else if (out) {
          const f = g.n
          g.set(FABRIC, [1.4, 1.4, 1.32], { rust: 0, grow: .06 })
          for (let k = 0; k < 3; k++) {
            g.slab(-.2 + k * .004, .008 + k * .022, z1 - .42, .2 - k * .006, .029 + k * .022, z1 - .12, .009)
          }
          g.weave(f, 1, 1)
        }
        g.pop()
        if (out) {
          g.solid = true
          g.hit(cx, y0 + .12, (F + z1) / 2, .56, .3, z1 - F)
          g.solid = false
        }
        const id = c.part([x0 - .015, y0, F + .004], 'door', () => {
          g.push().move(x0 - .015, y0 + (PY - .07 - H) / 2, F + .004)
          if (open) g.rotY(-(out ? 2.2 : a))
          // thick, with a rubber seal behind
          g.set(RUBBER, [.12, .12, .12], K).slab(.012, .012, -.003, W + .008 - .02, H - .012, .012, 0)
          g.set(CERAMIC, t, L4).slab(0, 0, .008, W, H, .052, .012)
          g.set(CERAMIC, t.map(v => v * 1.08), L4).slab(.035, .035, .05, W - .035, H - .035, .058, .005)
          g.set(CERAMIC, [.6, .62, .62], L4).slab(.045, .045, -.014, W - .045, H - .045, -.002, .003)
          g.set(STEEL, CHROME, S)
          for (const y of [.09, H - .09]) {
            g.slab(-.022, y - .045, .012, .07, y + .045, .064, .006).cyl([-.02, y - .055, .044], [-.02, y + .055, .044],
              .013, .013, 10)
          }
          // the lever
          g.slab(W - .1, H / 2 - .055, .057, W - .035, H / 2 + .055, .068, .004).cyl([W - .068, H / 2, .066], [W - .068,
            H / 2, .098], .017, .015, 12).tube([[W - .068, H / 2, .092], [W - .1, H / 2 - .006, .1], [W - .235,
              H / 2 - .012, .102]], .012, 8)
          g.push().move(.2, H - .115, .0585)
          g.set(STEEL, CHROME, S).slab(-.078, -.038, 0, .078, .038, .003, .001)
          g.set(CERAMIC, [.05, .05, .05], K).slab(-.071, -.031, .0028, .071, .031, .0036, 0)
          if (card) {
            g.set(PAPER, [1, .95, .82], { rust: 0, grow: .03, ex: BLANK }).slab(-.068, -.028, .003, .068, .028, .0044,
              0)
            g.set(CERAMIC, INK, K)
            const w = q.r(.05, .1)
            g.slab(-.056, .008, .004, -.056 + w, .014, .0049, 0).slab(-.056, -.006, .004, -.02, -.003, .0049, 0).slab(
              -.056,
              -.017,
              .004,
              .02,
              -.014,
              .0049,
              0
            )
          }
          g.pop()
          g.push().move(W - .13, H - .115, .0585)
          g.set(CERAMIC, [.93, .92, .85], K).cyl([0, 0, 0], [0, 0, .004], .036, .036, 20)
          text(g, String(no), 0, 0, .0045, .034, [.93, .92, .85], { ink: 1, pad: 0, grow: .03 })
          g.pop()
          g.pop()
        }, { to: open ? out ? 2.2 : a : -1.9, open, at: [cx, y0 + H / 2, F + .06], name: 'cold drawer' })
        if (find) open ? c.surf([cx, y0 + .1, .3]) : c.stash([cx, y0 + .1, .3], id)
        g.rng = was
      }
    }
    c.front?.(0, F, 2.6, .75)
    g.solid = true
    g.hit(0, 1.1, F / 2, 2.8, 2.2, F)
    c.use('cards', [0, 1.45, F + .06], { n: n0 })
  }
}))
