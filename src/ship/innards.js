// What a missing wall panel shows, and the little plate beside a door that knows whether it will open (its light: game/doorlights.js).
import { M, curve } from './geo.js'
const { PANEL, STEEL, RUBBER, LAMP, GLOW, CERAMIC } = M, LIT = ex => ({ rust: 0, grow: 0, ex }), TAU = Math.PI * 2

// Own dice (r). Everything lies between the back of the wall (T - .13) and its face
export function innards(c, r, x0, x1, y0, y1, T, live, cond) {
  const { g } = c, was = [g.rng, g.solid, c.r]; g.rng = c.r = r; g.solid = false; const k = r.f(), pw = r.f(), on = live || pw < { kept: .85, worn: .5, green: .4, foul: .25 }[cond], w = x1 - x0, h = y1 - y0
  if (k < .42) { // blocks that slide into a rack, most of them still thinking
    const n = Math.max(2, Math.round(w / .17)), m = Math.max(2, Math.round(h / .22)), a = w / n, b = h / m; g.set(PANEL, [.16, .24, .2], { rust: .2, grow: .4 }).slab(x0 + .01, y0 + .01, T - .125, x1 - .01, y1 - .01, T - .115, 0)
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = r.f(), t = r.f(), d = r.r(.05, .062), s = r.i(2, 250), e = r.f(), X = x0 + (i + .5) * a, Y = y0 + (j + .5) * b; if (q < .16) { g.set(STEEL, [1.4, 1.1, .6], LIT(0)).slab(X - a * .3, Y - .03, T - .115, X + a * .3, Y + .03, T - .108, 0); continue }
      g.set(CERAMIC, t < .62 ? [.8, .81, .79] : t < .85 ? [.13, .14, .15] : [.85, .42, .1], { rust: .3, grow: .4, ex: 4 }).slab(X - a * .44, Y - b * .43, T - .115, X + a * .44, Y + b * .43, T - .115 + d, .006); g.set(RUBBER, [.12, .12, .12], LIT(0)).slab(X - a * .3, Y - b * .3, T - .115 + d, X + a * .3, Y - b * .22, T - .112 + d, 0)
      const lit = on && e < .8; g.set(lit ? LAMP : RUBBER, lit ? [[.4, 1, .55], [1, .62, .2], [.9, .95, 1]][s % 3].map(v => v * .7) : [.15, .15, .15], LIT(lit ? s : 0)).slab(X - a * .3, Y + b * .26, T - .115 + d, X - a * .3 + (s & 1 ? .016 : .05), Y + b * .26 + .011, T - .112 + d, 0) }
  } else if (k < .76) { // light, led about in glass threads. Some have come loose, and shine at the ends
    const C = [[[.95, .45, .1], [.95, .75, .3]], [[.25, .85, .6], [.8, .95, .9]], [[.9, .25, .3], [.95, .6, .5]]][r.i(0, 2)], ya = y0 + h * r.r(.3, .7), yb = y0 + h * r.r(.25, .75), N = 13; for (let i = 0; i < N; i++) { const u = (i / (N - 1) - .5), z = T - r.r(.05, .11), s = r.r(.05, .2), t = C[i & 1], P = [[x0 + .01, ya + u * h * .55, z], [x0 + w * .3, ya + u * .07 - s * .3, z + .01], [x0 + w * .65, yb + u * .07 - s * .5, z + .01], [x1 - .01, yb + u * h * .6, z]]; g.set(on ? GLOW : CERAMIC, on ? t : [.4, .42, .42], on ? LIT(1) : LIT(2)); g.tube(curve(P, 9), .0035, 4) }
    for (const q of [.3, .65]) g.set(CERAMIC, [.12, .12, .13], LIT(2)).slab(x0 + w * q - .02, (q < .5 ? ya : yb) - .075 - .06, T - .115, x0 + w * q + .02, (q < .5 ? ya : yb) + .045, T - .025, .008)
    for (let i = 0; i < 5; i++) { const x = x0 + w * r.r(.3, .7), y = (ya + yb) / 2, L = r.r(.25, .55) * Math.min(1.3, h), e = [x + r.r(-.16, .16), Math.max(.06, y - L), T + r.r(.06, .2)]; g.set(on ? GLOW : CERAMIC, on ? C[i & 1].map(v => v * .7) : [.4, .42, .42], LIT(on ? 1 : 2)).tube(curve([[x, y, T - .06], [x + .02, y + .03, T + .02], [(x + e[0]) / 2, (y + e[1]) / 2, T + .08], e], 8), .003, 4); g.set(on ? LAMP : CERAMIC, on ? C[i & 1] : [.4, .42, .42], LIT(on ? 1 : 2)).blob(...e, .0065, .0065, .0065, 6, 0) }
  } else { // the cold side of something
    const n = w > .9 ? 3 : 2; for (let i = 0; i < n; i++) { const x = x0 + w * (i + .5) / n, R = .046, z = T - .068, m = y0 + h * r.r(.35, .65), q = r.f(); g.set(CERAMIC, [.86, .88, .88], { rust: .35, grow: .4, ex: 4 }).cyl([x, y0, z], [x, m - .13, z], R, R, 16, false).cyl([x, m + .13, z], [x, y1, z], R, R, 16, false); g.set(on ? GLOW : RUBBER, on ? [.2, .52, .5] : [.05, .07, .07], LIT(on ? 1 : 0)).cyl([x, m - .13, z], [x, m + .13, z], R * .8, R * .8, 16, false); g.set(STEEL, [1.3, 1.32, 1.35], { rust: .3, grow: .3 }); for (const y of [m - .14, m + .14, y0 + h * .12, y1 - h * .12]) g.cyl([x, y - .016, z], [x, y + .016, z], R * 1.28, R * 1.28, 16); for (let j = 0; j < 3; j++) g.cyl([x + Math.cos(j * TAU / 3 + .5) * R, m - .13, z + Math.sin(j * TAU / 3 + .5) * R], [x + Math.cos(j * TAU / 3 + .5) * R, m + .13, z + Math.sin(j * TAU / 3 + .5) * R], .004, .004, 5, false); g.set(CERAMIC, q < .5 ? [.9, .45, .08] : [.15, .4, .5], LIT(2)).cyl([x, y0 + h * .2, z], [x, y0 + h * .2 + .05, z], R * 1.03, R * 1.03, 16, false) }
  } [g.rng, g.solid, c.r] = was
}
// On the frame of a door, z towards whoever is about to press it. Returns where its light belongs
export function doorPlate(g, x, z, key) {
  const was = g.solid; g.solid = false; g.tough = true; g.set(CERAMIC, [.9, .9, .87], { rust: .4, grow: .4, ex: 4 }).slab(x - .062, 1.1, z, x + .062, 1.36, z + .022, .008); g.set(CERAMIC, [.03, .032, .036], LIT(2)).slab(x - .048, 1.125, z + .02, x + .048, 1.335, z + .025, .003); g.solid = was; g.tough = false
  const p = g.pt([x, 1.23, z + .027]), e = g.pt([x, 1.23, z + 1.027]); return { p, n: [e[0] - p[0], e[2] - p[2]], key }
}
// Beside the door, on the side the handle is. A rocker he can press (game/parts.js, kind 'switch')
export function lightSwitch(c, x, z) {
  const { g } = c, was = g.solid; g.solid = false; g.tough = true; g.set(CERAMIC, [.92, .91, .86], { rust: .3, grow: .4, ex: 4 }).slab(x - .038, 1.17, z, x + .038, 1.29, z + .012, .004); g.set(CERAMIC, [.98, .97, .92], LIT(2)).push().move(x, 1.23, z + .012).rotX(.12).slab(-.017, -.034, -.004, .017, .034, .009, .003).pop(); g.set(LAMP, [.3, .5, .36], LIT(1)).slab(x - .004, 1.276, z + .011, x + .004, 1.28, z + .0135, 0); g.solid = was; g.tough = false; c.part([x, 1.23, z + .02], 'switch')
}
