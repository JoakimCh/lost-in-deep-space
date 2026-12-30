// What people put over the bare metal in three hundred years. One lining to a room; a corridor keeps the same one through its whole section, so a district
// has a face. The colour of the district stays in it as a rail or a line of light. Own random stream; missing pieces are left to rooms.js (torn).
import { TILES } from './stop.js'
import { M, plank } from './geo.js'
import { Rng, hash, WIDE } from './core.js'
const { DIRT, PANEL, STEEL, TILE, LAMP, CERAMIC, TIMBER, WALLPAPER, CARPET } = M, CLEAN = { rust: .1, grow: .35 }
const OAK = [[1.35, 1.2, 1], [.85, .62, .48], [1.7, 1.45, 1.15], [1.1, .72, .5]], WASH = [[2, 2.75, 3.4], [1.25, 2.25, 2.7], [2.1, 2.5, 2.3], [1.2, 1.95, 3]]
const ROLL = [[[.62, .6, .45], 0], [[.35, .5, .42], 0], [[.62, .36, .24], 4], [[.7, .62, .44], 1], [[.44, .5, .58], 1], [[.8, .55, .24], 2], [[.7, .66, .56], 6], [[.36, .44, .3], 0], [[.6, .34, .3], 1]]
const BY = { // chances by kind of room; metal: as the yard left it
  quarters: { papered: 3, boards: 3, moulded: 1.4, metal: 2 }, lounge: { papered: 4, slats: 2, panelled: 1, moulded: 1, metal: 1 }, library: { panelled: 4, papered: 2 }, office: { papered: 2, slats: 2, moulded: 2.5, metal: 1.5 }, chapel: { slats: 3, panelled: 3, metal: 1 },
  aquarium: { moulded: 3, slats: 2 }, hearth: { papered: 1 }, clockroom: { papered: 2, panelled: 2 }, modelroom: { panelled: 2, slats: 2 }, phones: { panelled: 1 }, school: { boards: 3, papered: 1, metal: 1 }, diner: { tiled: 3, boards: 1 }, planetarium: { slats: 3, panelled: 1 }, cinema: { slats: 2, papered: 2 }, mess: { boards: 2, tiled: 2, metal: 2 },
  galley: { tiled: 4, boards: 1, metal: 1 }, lab: { moulded: 4, metal: 1 }, control: { moulded: 3, slats: 2, metal: 2 }, observation: { slats: 2, panelled: 1, metal: 1 }, station: { tiled: 3, moulded: 1 }, laundry: { tiled: 2, boards: 1, metal: 1 }, gym: { boards: 4, metal: 1 }, overlook: { slats: 3, panelled: 2 },
  pad: { moulded: 1 }, upside: { papered: 1 }, mall: { tiled: 2, slats: 1, metal: 1 }, workshop: { boards: 1, metal: 4 }
}, STREET = { habitat: { papered: 2, boards: 2, moulded: 1.4, metal: 2.4 }, command: { moulded: 3, slats: 2, metal: 2 }, science: { moulded: 4, metal: 2 }, medical: { moulded: 4, tiled: 1, metal: 1 }, farm: { boards: 4, metal: 3 } }

// The planned ship: the lining of a corridor stands in the plan (src/plan/streets.js), and these are for ships without one. A corridor tells which part of the ship one is in. Plated: dark steel bolted on in sheets, where the engines are. Poured: concrete, with the marks of its boards, where the cargo went.
const WAYS = { habitat: { papered: 3, boards: 2 }, command: { moulded: 3, slats: 2 }, medical: { tiled: 4, moulded: 1 }, farm: { boards: 3, moulded: 1 }, engineering: { plated: 1 }, cargo: { poured: 1 } }

const RANK = [{ metal: 5, moulded: 1 }, { metal: 2, moulded: 3, boards: 2 }, { papered: 4, boards: 3 }, { panelled: 4, slats: 2, papered: 2 }] // cabins by how well people lived there (comfort in src/plan/aboard.js): bunkroom, crew, family, officer
export function liningOf(room, sx, sz, district, col) { // null: bare metal
  const corr = room.type === 'corridor', W = corr ? room.street ? { [room.street.lining]: 1 } : (WIDE ? WAYS : STREET)[district] : room.type === 'quarters' && room.comfort !== undefined ? RANK[Math.min(3, room.comfort)] : BY[room.type]; if (!W || room.den) return null
  const r = new Rng(hash(corr ? room.street ? hash(room.street.id, 41) : hash(sx, room.cy, sz, 41) : room.seed, 111)), kind = r.weighted(W); if (kind === 'metal') return null
  const [paper, pat] = r.pick(ROLL), wood = r.pick(OAK), wash = r.pick(WASH), tile = r.pick([[.4, .62, .58], [1.05, .95, .7], [.75, .35, .24], [.45, .55, .7], [.95, .97, .95]]), line = corr ? col.map(v => .15 + v * 1.9) : null
  const tint = { papered: paper, boards: wash.map((v, i) => v * [.47, .34, .25][i]), panelled: wood.map((v, i) => v * [.47, .34, .25][i]), slats: wood.map((v, i) => v * [.42, .3, .22][i]), moulded: [1.15, 1.15, 1.1], tiled: [1, .97, .85], plated: [.4, .43, .46], poured: [.62, .6, .56] }[kind]
  const floor = kind === 'papered' ? r.pick([[CARPET, r.pick([[.8, .3, .22], [.42, .52, .4], [.8, .62, .36], [.4, .44, .6]])], [TIMBER, wood]]) : kind === 'panelled' || kind === 'slats' ? r.pick([[TIMBER, wood], [CARPET, [.5, .42, .36]]]) : kind === 'boards' ? [TIMBER, OAK[0]] : room.type === 'station' ? [TILE, TILES[room.seed % 4][0]] : null
  const flip = room.type === 'upside' // the whole room is the other way up: what was laid on the floor is on the ceiling
  return { flip, laid: floor, kind, paper, pat, wood, wash, tile, line, tint, ex: flip ? 11 : room.type === 'station' ? TILES[room.seed % 4][1] : 0, floor: flip ? [WALLPAPER, [.86, .82, .7]] : floor, timber: ['moulded', 'tiled', 'plated', 'poured'].includes(kind) ? null : wood, over: kind === 'plated' ? [STEEL, tint] : kind === 'poured' ? [WALLPAPER, tint, { ex: 11 }] : null, off: r.r(0, 9) }
}
// One bay from x0 to x1, wall face at z = T, up to the height H.
export function bay(g, r, l, x0, x1, T, H, i) { // true if its strip of light is on
  let glows = false
  if (l.flip) { g.push().move(x0 + x1, H - .1, 0).rotZ(Math.PI); const on = bay(g, r, { ...l, flip: 0 }, x0, x1, T, H - .1, i); g.pop(); return on }
  const w = x1 - x0, a = x0, b = x1, /* no slits between bays: thinner than a dot, they only flicker */ top = Math.min(H, 9), wood = l.wood; g.solid = false
  const out = v => g.low > 1 ? v * .3 : v // how far a rail stands out: its dark underside is thinner than a dot there, and shows as dashes
  const paint = (y0, y1, t) => { if (y1 - y0 > .05) g.set(PANEL, t, { rust: .3 }).press(a, y0, b, y1, T - .004, [.012, .02, .032][g.low || 0], T - .02, { zb: T - .1 }) }
  const skirt = t => g.set(TIMBER, t, CLEAN).slab(a, 0, T - .1, b, .13, T + .014, .008)
  if (l.kind === 'papered') { // a dado of wood, a rail, and paper to the picture rail
    const y = l.line ? 1.12 : .86, up = Math.min(top - .16, top > 4 ? 3.6 : 2.52); skirt(wood); g.set(TIMBER, wood, CLEAN).slab(a, .13, T - .1, b, y, T - .012, .003); if (w > .4) g.slab(x0 + .09, .23, T - .02, x1 - .09, y - .1, T + .004, .012)
    g.set(l.line ? PANEL : TIMBER, l.line || wood.map(v => v * .85), CLEAN).slab(a, y, T - .1, b, y + .055, T + out(.03), .012); g.set(WALLPAPER, l.paper, { ex: l.pat, rust: 0, grow: .5 }).quad([x0, y + .05, T - .004], [x1, y + .05, T - .004], [x1, up, T - .004], [x0, up, T - .004], [0, 0, 1], [x0 + l.off, y, x1 + l.off, y, x1 + l.off, up, x0 + l.off, up])
    g.set(TIMBER, wood, CLEAN).slab(a, up, T - .1, b, up + .045, T + out(.018), .008); paint(up + .045, H, [1.05, 1, .86])
  } else if (l.kind === 'boards') { // tongue and groove, painted often and not lately
    skirt(l.wash); const n = Math.max(1, Math.round(w / .19)), d = w / n, up = Math.min(top, 2.35), gap = g.low > 1 ? 0 : .002; /* thinner than a dot there: it breaks up into bright specks */ for (let q = 0; q < n; q++) { g.set(TIMBER, plank(r, l.wash, .88, 1.06), CLEAN).slab(x0 + q * d + gap, .13, T - .1, x0 + (q + 1) * d - gap, up, T - r.r(.002, .009) * (g.low > 1 ? .2 : 1), .006) }
    g.set(l.line ? PANEL : TIMBER, l.line || l.wash.map(v => v * .8), CLEAN).slab(a, 1.2, T - .02, b, 1.3, T + out(.022), .008); g.set(TIMBER, l.wash, CLEAN).slab(a, up, T - .1, b, up + .05, T + out(.02), .008); paint(up + .05, H, [1.05, 1, .86])
  } else if (l.kind === 'panelled') { // framed panels, floor to cornice
    skirt(wood); const up = Math.min(top - .1, big(top)); g.set(TIMBER, wood, CLEAN).slab(a, .13, T - .1, b, up, T - .016, .003); const rows = l.line ? [.13, 1.05, up] : [.13, .82, 1.0, up]; g.set(TIMBER, wood.map(v => v * .9), CLEAN); for (const x of [x0 + .045, x1 - .045]) g.slab(x - .044, .13, T - .03, x + .044, up, T, .005)
    for (let k = 0; k < rows.length; k++) { const y = Math.min(rows[k], up - .09); g.set(k === 1 && l.line ? PANEL : TIMBER, k === 1 && l.line ? l.line : wood.map(v => v * .9), CLEAN).slab(a + .085, y, T - .03, b - .085, y + .09, T + (k === 1 ? .012 : 0), .005); if (k < rows.length - 1 && rows[k + 1] - rows[k] > .3 && w > .4) g.set(TIMBER, plank(r, wood, .92, 1.1), CLEAN).slab(x0 + .14, y + .14, T - .02, x1 - .14, Math.min(rows[k + 1], up - .09) - .05, T - .004, .014) }
    g.set(TIMBER, wood, CLEAN).slab(a, up, T - .1, b, up + .1, T + out(.05), .02); paint(up + .1, H, [.9, .84, .7])
  } else if (l.kind === 'slats') { // upright battens over black cloth
    const up = Math.min(top, big(top) + .1), n = Math.max(2, Math.round(w / .115)), d = w / n; g.set(CARPET, [.16, .16, .17], { grow: .3 }).slab(a, 0, T - .1, b, up, T - .034, .003); const two = g.low > 1, solid = g.solid; if (two) g.solid = false
    for (let q = 0; q < n; q++) { const t = plank(r, wood, .85, 1.1); if (two && q % 2) { g.rng?.f(); continue } const m = two && q < n - 1 ? q + 1 : q + .5, e = m % 1 ? .033 : .068; g.set(TIMBER, t, CLEAN).slab(x0 + m * d - e, .1, T - .04, x0 + m * d + e, up, T, .004) } g.solid = solid // half as many, twice as wide, where each would be two dots wide and break up into stairs
    g.set(STEEL, [.6, .6, .6], CLEAN).slab(a, 0, T - .1, b, .1, T + .008, .006); if (l.line) g.set(PANEL, l.line, CLEAN).slab(a, 1.2, T - .03, b, 1.27, T + out(.02), .01); g.set(TIMBER, wood, CLEAN).slab(a, up, T - .1, b, up + .06, T + out(.015), .008); paint(up + .06, H, [.5, .47, .42])
  } else if (l.kind === 'moulded') { // white shells with soft corners, and a line of colour in the seam between them
    const s = [.98, .97, .92].map(v => v * r.r(.95, 1.02)), up = Math.min(top - .14, 2.62), o = { rust: .3, grow: .3, ex: 4 }; g.set(STEEL, [.4, .4, .42], CLEAN).slab(a, 0, T - .1, b, .1, T - .02, .006).slab(a, .1, T - .1, b, up + .02, T - .05, .002); g.set(CERAMIC, s, o); if (g.low > 1) g.press(x0, .11, x1, 1.1, T + .012, .04, T - .03, { zb: T - .08, k: .4 }).press(x0, 1.24, x1, up, T + .004, .04, T - .03, { zb: T - .08, k: .4 }); /* the gap is thinner than a dot there */ else g.slab(x0 + .012, .11, T - .08, x1 - .012, 1.1, T + .012, .035).slab(x0 + .012, 1.24, T - .08, x1 - .012, up, T + .004, .035)
    if (w > .8 && i % 3 === 1) g.set(CERAMIC, s.map(v => v * .86), o).slab(x0 + .2, 1.5, T - .01, x1 - .2, up - .28, T + .016, .02); g.set(LAMP, (l.line || [.75, .7, .6]).map(v => Math.min(1, v) * .3), { ex: (glows = !r.chance(l.dim)) ? 1 : 0 }).slab(a, 1.15, T - .06, b, 1.185, T - .03, .003); g.set(CERAMIC, s, o).push().move((x0 + x1) / 2, up + .1, T - .02).rotX(.62).slab(-w / 2 + .012, -.11, -.03, w / 2 - .012, .16, .02, .015).pop(); paint(up + .2, H, [1, 1, .95])
  } else if (l.kind === 'plated') { // steel sheets, one above the other, held by straps with bolts. Whoever is thin of patience has painted a line on it
    const t = plank(r, l.tint, .86, 1.12), o = { rust: .45, grow: .5 }, up = Math.min(top, 2.35), bolt = (x, y) => g.low > 1 ? g.rng?.f() : g.slab(x - .014, y - .014, T, x + .014, y + .014, T + .022, .006)
    g.set(STEEL, l.tint.map(v => v * .7), o).slab(a, 0, T - .1, b, .24, T + .02, .012); g.set(STEEL, t, o).press(a, .24, b, 1.2, T, .02, T - .02, { zb: T - .1 }).press(a, 1.2, b, up, T, .02, T - .02, { zb: T - .1 }); g.set(PANEL, l.line, { rust: .7 }).slab(a, 1.2, T - .02, b, 1.27, T + out(.006), .002)
    g.set(STEEL, l.tint.map(v => v * .8), o).slab(a, .24, T - .02, a + .09, up, T + .012, .005); for (const y of [.36, 1.08, 1.42, up - .14]) bolt(a + .045, y); g.set(STEEL, l.tint.map(v => v * .85), o).slab(a, up, T - .1, b, H, T - .015, .003)
  } else if (l.kind === 'poured') { // concrete, a sheet of formwork to each bay: a shallow joint, and the holes where the bolts went through. A plank along it takes the knocks of the trolleys
    const t = plank(r, l.tint, .93, 1.06), o = { ex: 11, rust: 0, grow: .7 }; g.set(WALLPAPER, t, o).press(a, 0, b, Math.min(top, 2.4), T - .004, .012, T - .02, { zb: T - .1 }); g.set(WALLPAPER, t.map(v => v * .92), o); if (H > 2.45) g.press(a, 2.4, b, H, T - .004, .012, T - .02, { zb: T - .1 })
    g.set(DIRT, [.35, .33, .3], { rust: 0 }); if (w > .5) for (const x of [x0 + .2, x1 - .2]) for (const y of [.5, 1.75]) if (g.low > 1) g.rng?.f(); else g.slab(x - .016, y - .016, T - .02, x + .016, y + .016, T - .002, 0)
    g.set(PANEL, l.line, { rust: .8 }).slab(a, 1.24, T - .03, b, 1.32, T + out(.001), 0); g.set(TIMBER, [.5, .38, .27], CLEAN).slab(a, .72, T - .03, b, .9, T + .035, .008)
  } else { // tiled to the shoulder
    const up = l.line ? 1.3 : 1.62; g.set(TILE, l.tile, { rust: 0, grow: .5 }).slab(a, 0, T - .1, b, up, T - .002, .003); g.set(CERAMIC, l.line || l.tile.map(v => v * .5), { rust: 0, grow: .2 }).slab(a, up, T - .1, b, up + .06, T + .014, .012); paint(up + .06, H, [1.12, 1.06, .9])
  }
  g.solid = true
  return glows
}
const big = top => top > 4 ? 3.3 : 2.62
export function boards(g, r, W, D, tint, X = W >= D, put = (p, uv) => g.quad(...p, [0, 1, 0], uv)) { // a plank floor along the longer side
  const L = X ? W : D, Q = X ? D : W, n = Math.round(Q / (g.low ? .24 : .16)), d = Q / n
  r.apart(() => { for (let i = 0; i < n; i++) for (let s = -r.r(0, 2.4); s < L;) { const e = Math.min(L, s + r.r(1.6, 3.2)), a = Math.max(0, s), o = r.r(0, 9), p = X ? [[a, (i + 1) * d], [e, (i + 1) * d], [e, i * d], [a, i * d]] : [[i * d, e], [(i + 1) * d, e], [(i + 1) * d, a], [i * d, a]]; g.set(TIMBER, plank(r, tint, .8, 1.1), { grow: .5 }); put(p.map(([x, z]) => [x, 0, z]), p.flatMap(([x, z]) => X ? [z + o, x] : [x + o, z])); s = e } })
}
// What hangs under the bare deck above, to match the walls. Where a piece has come down the steel shows.
export function ceiling(g, r, l, W, D, H, T) {
  const X = W >= D, L = X ? W : D, Q = X ? D : W, y = H - .1, gone = l.dim * .2, P = (s, t) => X ? [s, t] : [t, s], solid = g.solid, rng = g.rng; g.solid = false; g.rng = r // shapes draw from g.rng too, and how many there are depends on the power
  const bar = (s0, t0, s1, t1, y0, y1, q = .004) => { const a = P(s0, t0), b = P(s1, t1); g.slab(a[0], y0, a[1], b[0], y1, b[1], q) }, down = (s0, t0, s1, t1, h, o = 0) => { const [a, b] = [P(s0, t0), P(s1, t1)]; g.quad([a[0], h, a[1]], [b[0], h, a[1]], [b[0], h, b[1]], [a[0], h, b[1]], [0, -1, 0], X ? [t0 + o, s0, t0 + o, s1, t1 + o, s1, t1 + o, s0] : [t0 + o, s0, t1 + o, s0, t1 + o, s1, t0 + o, s1]) }
  const edge = (h, d) => { bar(T, T, L - T, T + d, y - h, H); bar(T, Q - T - d, L - T, Q - T, y - h, H); bar(T, T, T + d, Q - T, y - h, H); bar(L - T - d, T, L - T, Q - T, y - h, H) }, plaster = [.86, .82, .7]
  if (l.flip) { const [m, t] = l.laid; if (m === TIMBER) boards(g, r, W, D, t, X, (p, uv) => g.quad(...[3, 2, 1, 0].map(i => [p[i][0], y, p[i][2]]), [0, -1, 0], [3, 2, 1, 0].flatMap(i => [uv[i * 2], uv[i * 2 + 1]]))); else { g.set(m, t, { grow: .1 }); down(T, T, L - T, Q - T, y) } g.set(TIMBER, l.wood, CLEAN); for (const a of [[T, T, L - T, T + .06], [T, Q - T - .06, L - T, Q - T], [T, T, T + .06, Q - T], [L - T - .06, T, L - T, Q - T]]) bar(...a, 0, .05) }
  else if (l.kind === 'papered' || l.kind === 'panelled') {
    g.set(M.WALLPAPER, plaster, { ex: 11, rust: 0, grow: .5 }); down(T, T, L - T, Q - T, y); g.set(TIMBER, l.wood, CLEAN); edge(.05, .07)
    if (l.kind === 'panelled') { const n = Math.max(2, Math.round(L / 2)), m = Math.max(2, Math.round(Q / 2)); for (let i = 1; i < n; i++) bar(i * L / n - .055, T, i * L / n + .055, Q - T, y - .09, y + .02, .012); for (let i = 1; i < m; i++) bar(T, i * Q / m - .055, L - T, i * Q / m + .055, y - .085, y + .02, .012) }
    else { g.set(CERAMIC, [.95, .9, .78], { rust: 0, grow: .3, ex: 2 }); const c = P(L / 2, Q / 2); g.lathe(c[0], y - .035, c[1], [[0, 0], [.12, .004], [.17, .016], [.26, .012], [.3, .035]], g.low ? 20 : 32) }
  } else if (l.kind === 'boards') {
    const n = Math.round((Q - 2 * T) / (g.low ? .26 : .17)), d = (Q - 2 * T) / n, t = l.wash.map(v => v * 1.05); r.apart(() => { for (let i = 0; i < n; i++) { let a = T, b = L - T; if (r.chance(gone)) { a = r.r(T, L * .5); b = Math.min(L - T, a + r.r(1, 4)); g.set(TIMBER, plank(r, t, .84, 1.04), CLEAN); down(T, T + i * d, a, T + (i + 1) * d, y, i); a = b; b = L - T } g.set(TIMBER, plank(r, t, .84, 1.04), CLEAN); if (b - a > .05) down(a, T + i * d, b, T + (i + 1) * d, y - r.r(0, .004), i * 1.7) } })
    g.set(TIMBER, l.wash.map(v => v * .8), CLEAN); edge(.03, .05)
  } else if (l.kind === 'slats') {
    const n = Math.round((Q - 2 * T) / .2), d = (Q - 2 * T) / n; for (let i = 0; i < n; i++) if (!r.chance(gone)) { g.set(TIMBER, plank(r, l.wood, .85, 1.1), CLEAN); bar(T, T + (i + .5) * d - .022, L - T, T + (i + .5) * d + .022, y - .05, y + .03) } g.set(STEEL, [.4, .4, .4], CLEAN); for (let s = 1; s < L; s += 2) bar(s - .015, T, s + .015, Q - T, y + .03, y + .05); g.set(TIMBER, l.wood, CLEAN); edge(.06, .05)
  } else { // plates in a hung frame
    const soft = l.kind === 'moulded', a = soft ? 1.2 : .9, n = Math.max(1, Math.round((L - 2 * T) / a)), m = Math.max(1, Math.round((Q - 2 * T) / a)), u = (L - 2 * T) / n, v = (Q - 2 * T) / m
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { if (r.chance(gone * .8)) continue; const s = T + i * u, t = T + k * v, q = r.r(.93, 1.03); if (soft) { g.set(CERAMIC, [.98, .97, .92].map(w => w * q), { rust: .3, grow: .3, ex: 4 }); if (g.low > 1) { const [a, b] = [P(s, t), P(s + u, t + v)]; g.push().rotX(Math.PI / 2).press(a[0], a[1], b[0], b[1], .02 - y, .04, -.01 - y, { k: .4 }).pop() } else bar(s + .012, t + .012, s + u - .012, t + v - .012, y - .02, y + .02, .018) } else { g.set(M.WALLPAPER, plaster.map(w => w * q * 1.05), { ex: 11, rust: 0, grow: .5 }); down(s, t, s + u, t + v, y - (r.chance(l.dim * .15) ? .03 : 0)) } }
    if (!soft) { const bw = [.012, .017, .024][g.low || 0] /* wide enough to stay a line on a coarse picture */; g.set(STEEL, [1.5, 1.45, 1.35], { rust: .4, grow: .2 }); for (let i = 0; i <= n; i++) bar(T + i * u - bw, T, T + i * u + bw, Q - T, y - .012, y + .02, 0); for (let k = 0; k <= m; k++) bar(T, T + k * v - bw, L - T, T + k * v + bw, y - .011, y + .02, 0) }
  }
  g.solid = solid; g.rng = rng
}
// The lamp that belongs under it. Origin just below the ceiling, long side along x.
export function fitting(g, l, s, col) {
  const brass = [1.7, 1.25, .65], o = { rust: .15, grow: .1 }, n = g.low ? 14 : 22, glass = p => g.set(LAMP, col.map(v => v * (s ? .8 : 1.6)), { ex: s, rust: 0 }).lathe(0, 0, 0, p, n)
  if (l.kind === 'papered') { g.set(STEEL, brass, o).lathe(0, 0, 0, [[0, -.02], [.2, -.02], [.2, .02], [.17, .05]], n); glass([[0, -.12], [.07, -.115], [.14, -.085], [.18, -.03], [.18, -.015]]); g.set(STEEL, brass, o).blob(0, -.128, 0, .014, .016, .014, 8, 0) } // a shallow glass bowl
  else if (l.kind === 'panelled') { g.set(STEEL, brass, o).lathe(0, 0, 0, [[0, -.02], [.07, -.02], [.07, .02], [0, .05]], n).cyl([0, -.3, 0], [0, 0, 0], .008, .008, 6).lathe(0, 0, 0, [[0, -.33], [.055, -.33], [.055, -.29], [0, -.28]], n); glass([[0, -.55], [.06, -.54], [.105, -.49], [.12, -.43], [.105, -.37], [.055, -.32]]) } // a globe on a rod
  else if (l.kind === 'slats') { g.set(STEEL, [.35, .35, .36], o).slab(-.75, -.05, -.05, .75, .03, .05, .008); g.set(LAMP, col, { ex: s }).slab(-.73, -.055, -.032, .73, -.045, .032, .003) } // one line of light among the battens
  else if (l.kind === 'moulded') { // a shallow box with a milky cover let into it. It ages with the ceiling it hangs on; without power the cover is only old plastic, yellowed, with the bars showing
    const F = [.9, .88, .82], P = { rust: .4, grow: .7, ex: 4 }, box = (...a) => g.set(CERAMIC, F, P).slab(...a); box(-.52, -.05, -.32, .52, .03, -.25, .008); box(-.52, -.05, .25, .52, .03, .32, .008); box(-.52, -.05, -.25, -.45, .03, .25, .008); box(.45, -.05, -.25, .52, .03, .25, .008)
    if (s) g.set(LAMP, col.map(v => v * .75), { ex: s }); else g.set(CERAMIC, [.62, .59, .49], { rust: .12, grow: .3, ex: 4 }); g.slab(-.45, -.034, -.25, .45, -.02, .25, 0); for (const x of [-.15, .15]) box(x - .008, -.042, -.25, x + .008, -.03, .25, 0)
  }
  else if (l.kind === 'boards') { g.set(PANEL, [.3, .42, .36], { rust: .4 }).cyl([0, -.12, 0], [0, .05, 0], .012, .012, 6).lathe(0, 0, 0, [[.21, -.2], [.2, -.17], [.06, -.12], [0, -.11]], n).lathe(0, 0, 0, [[0, -.118], [.05, -.125], [.195, -.175], [.205, -.202]], n); g.set(LAMP, col, { ex: s }).blob(0, -.17, 0, .04, .05, .04, 12, 0) } // an enamel shade
  else { g.set(STEEL, [1.3, 1.3, 1.25], o).slab(-.6, -.03, -.15, .6, .03, .15, .01); for (const z of [-.07, .07]) g.set(LAMP, col, { ex: s }).slab(-.56, -.036, z - .05, .56, -.028, z + .05, .004) }
}
