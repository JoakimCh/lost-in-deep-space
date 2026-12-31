// models.html: one model at a time, taken out of the ship. Two versions of it stand side by side in a real room, in the
// game's own light and dirt, to be looked at from all sides; and a hall full of
// each is timed by turns against the empty hall, which shows what a model costs on this very device. Everything in
// PROPS is there by itself; earlier versions come from ship/before.js
import { PROPS } from './ship/props.js'
import { BEFORE } from './ship/before.js'
import { buildRoom } from './ship/rooms.js'
import { layout } from './ship/layout.js'
import { starts } from './ship/plan.js'
import { diceFor } from './lib/chance.js'

const $ = (t, a = {}, ...c) => {
  const e = Object.assign(document.createElement(t), a)
  e.append(...c)
  return e
}

// these need a wall and a section round them
const LEVEL = { full: ['Full (computer)', 0], simple: ['Simple (phone)', 1], simplest: ['Simplest (old devices)', 2] }
const NOT = ['directory']

const CSS =
  `body{overflow:hidden}#c{touch-action:none}#mod{position:fixed;inset:auto 0 0 0;max-height:52%;overflow:auto;padding:10px max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:rgba(5,6,5,.86);color:#e8e2d0;font:15px/1.4 "Roboto Condensed",system-ui,sans-serif;touch-action:pan-y}
#mod .r{display:flex;flex-wrap:wrap;gap:8px;align-items:end}#mod label{display:grid;gap:2px;font-size:13px;color:#b5b1a2}#mod select,#mod button{font:inherit;font-size:15px;color:#e8e2d0;background:#141713;border:1px solid #5d6153;padding:9px 10px;min-height:42px;max-width:46vw}#mod button:disabled{opacity:.5}
#mod table{border-collapse:collapse;margin-top:8px;font-variant-numeric:tabular-nums}#mod td,#mod th{padding:3px 14px 3px 0;text-align:right;font-weight:400}#mod th{color:#b5b1a2;font-size:13px}#mod td:first-child,#mod th:first-child{text-align:left}#mod p{margin:8px 0 0;color:#b5b1a2;font-size:13px;max-width:70ch}
#tag span{flex:1;text-align:center;padding:0 8px}#tag{position:fixed;top:max(10px,env(safe-area-inset-top));left:0;right:0;display:flex;justify-content:space-around;pointer-events:none;color:#e8e2d0;font:15px "Roboto Condensed",system-ui,sans-serif;text-shadow:0 0 5px #000}`

export async function start(G, gfx) {
  const g = G.game
  const w = g.w
  const R = G.R
  const wait = () => R.dev.queue.onSubmittedWorkDone()
  const Q = new URLSearchParams(location.search)
  document.head.append($('style', { textContent: CSS }))
  G.ui.tt.classList.add('hide')
  G.ui.hud.classList.add('hide')
  g.save.safe = 1
  g.save.asleep = 0
  g.paused = false
  g.lampOn = false
  g.walkers.look = () => {}
  R.t.auto = 0
  R.t.scale = R.scale
  // the biggest plain room near where he wakes
  let home = null
  const [hx, hy, hz] = starts()[0]
  for (const q of [0, 1, -1].flatMap(x => [0, 1].map(z => [hx + x, hy, z]))) {
    for (const r of layout(...q).rooms) {
      if (r.h === 1 && Math.min(r.w, r.d) >= 2 && r.w * r.d <= 24 &&
        !['corridor', 'ladder', 'cryo', 'pool', 'planetarium', 'drift', 'lift'].includes(r.type) && !r.odd &&
        (!home || r.w * r.d > home.w * home.d))
      {
        home = r
      }
    }
  }
  const names = Object.keys(PROPS).filter(k => !NOT.includes(k)).sort()
  const versions = k => [...Object.keys(LEVEL), ...Object.keys(BEFORE[k] || {})]
  const label = v => LEVEL[v]?.[0] || v
  const st = { k: names.includes(Q.get('m')) ? Q.get('m') : 'shelf', a: Q.get('a') || 'full',
    b: Q.get('b') || 'simplest', turn: .5, up: 0, far: 3.4, spin: true }
  let last = null
  let tris = {}
  let busy = false
  // one piece, the same dice every time, so only the version differs
  const piece = (c, k, v, n) => {
    const keep = [c.r, c.g.rng, c.g.low]
    c.r = c.g.rng = diceFor('model', n)
    c.g.low = LEVEL[v]?.[1] ?? 0
    const i0 = c.g.ni
    const stack = c.g.stack.length
    try {
      ;(LEVEL[v] ? PROPS[k] : BEFORE[k][v])(c, ...({ reactor: [.8], engine: [4, 1] }[k] || []))
    } catch (e) {
      st.err = `${k}: ${e.message}`
      while (c.g.stack.length > stack) c.g.pop()
    }
    ;[c.r, c.g.rng, c.g.low] = keep
    return (c.g.ni - i0) / 3
  }
  const put = show => { // the room again, with other things in it
    const d = buildRoom({ ...home, show, nest: 0, den: 0, wet: 0 }, .2, true, 1)
    d.live = w.live(home.id)
    w.finished = w.finished.filter(q => q.id !== home.id)
    w.remove(home.id)
    d.balls = []
    d.hatches = []
    w.install(d)
    return d
  }
  const pair = again => {
    st.err = ''
    tris = {}
    let wide = 0
    let high = 0
    let deep = 0
    put((c, { W, D }) =>
      [[-1, st.a], [1, st.b]].forEach(([s, v], i) => {
        const long = W >= D
        const q = (st.gap || 1.35) * s
        const n0 = c.g.n
        c.g.push().move(W / 2 + (long ? q : 0), 0, D / 2 + (long ? 0 : -q))
        if (!long) c.g.rotY(Math.PI / 2)
        c.g.push().rotY(st.turned || 0)
        tris[i] = piece(c, st.k, v, 3)
        c.g.pop()
        c.g.pop()
        const P = c.g.pos
        const x = long ? 0 : 2
        const o = long ? D / 2 : W / 2
        const m = long ? W / 2 + q : D / 2 - q
        for (let n = n0; n < c.g.n; n++) {
          wide = Math.max(wide, Math.abs(P[n * 3 + x] - m))
          deep = Math.max(deep, P[n * 3 + 2 - x] - o)
          high = Math.max(high, P[n * 3 + 1])
        }
      })
    )
    // side by side, as far apart as they are wide
    const gap = Math.max(.45, Math.min(3.2, wide + .2))
    if (!again && Math.abs(gap - (st.gap || 1.35)) > .04) {
      st.gap = gap
      return pair(true)
    }
    st.wide = gap * 2.1
    st.high = high
    st.deep = deep
    tag()
  }
  const mid = () => {
    const d = w.rooms.get(home.id)
    return [d.org[0] + d.size[0] / 2, d.org[1], d.org[2] + d.size[2] / 2]
  }
  // the panel covers the lower part of the picture: what is looked at belongs in the middle of the rest, all of it
  const free = () => 1 - Math.min(.7, box.offsetHeight / innerHeight)
  const tan = () => Math.tan(R.camera.fov * Math.PI / 360)
  const fit = () => {
    const t = tan()
    st.up = 0
    st.far = Math.max(1.2,
      Math.min(9,
        st.deep * .8 + .2 + Math.max(st.wide / 2 / (t * innerWidth / innerHeight), st.high * .6 / (t * free()))))
  }
  const look = () => {
    const m = mid()
    const d = w.rooms.get(home.id)
    const long = d.size[0] >= d.size[2]
    const a = st.turn + (long ? 0 : Math.PI / 2)
    const lim = i => d.size[i] / 2 - .5
    const x = Math.max(-lim(0), Math.min(lim(0), Math.sin(a) * st.far))
    const z = Math.max(-lim(2), Math.min(lim(2), Math.cos(a) * st.far))
    g.pl.p = [m[0] + x, m[1], m[2] + z]
    g.pl.v = [0, 0, 0]
    g.pl.yaw = a
    g.pl.pitch = Math.max(-1.3,
      Math.min(1.2,
        st.up + (st.aim ?? Math.atan2(st.high / 2 - g.pl.h, Math.hypot(x, z)) - Math.atan((1 - free()) * tan()))))
  }
  const step = dt => {
    g.fade = g.fadeTo = 0
    g.paused = false
    G.frame(dt)
  }
  const loop = t => {
    requestAnimationFrame(loop)
    if (busy || document.hidden) return
    const dt = Math.min(.05, (t - (last || t)) / 1000 || .016)
    last = t
    if (st.spin) st.turn = Math.sin(t / 5200) * .75
    look()
    step(dt)
  }

  // ---- what it costs
  const N = 30
  const field = v => (c, { W, D }) => {
    if (!v) return
    const nx = Math.max(2, Math.round(Math.sqrt(N * W / D)))
    const nz = Math.ceil(N / nx)
    let n = 0
    for (let z = 0; z < nz; z++) {
      for (let x = 0; x < nx && n < N; x++, n++) {
        c.g.push().move(W * (x + .5) / nx, 0, .3 + (D - .6) * (z + .5) / nz)
        piece(c, st.k, v, 3)
        c.g.pop()
      }
    }
  }
  const time = async n => {
    const a = []
    for (let i = 0; i < n; i++) {
      await wait()
      const t = performance.now()
      step(.016)
      await wait()
      a.push(performance.now() - t)
    }
    return a.sort((x, y) => x - y)[a.length >> 1]
  }
  const size = s => {
    R.scale = s
    R.resize()
  }
  // by turns, three times over, so that a device that gets warm and slow does so for all of them. Once at full size,
  // once with almost no dots: what is left then is the triangles
  const measure = async () => {
    busy = true
    go.disabled = true
    const full = R.scale
    const V = [null, st.a, st.b]
    const T = V.map(() => [[], []])
    const n = []
    const far = [st.turn, st.up, st.far]
    Object.assign(st, { turn: 0, up: 0, aim: -.16, far: 99, spin: false })
    try {
      for (let k = 0; k < 3; k++) {
        for (const i of k % 2 ? [2, 1, 0] : [0, 1, 2]) {
          out.textContent = `Measuring, ${k * 3 + (k % 2 ? 2 - i : i) + 1} of 9 ...`
          n[i] = put(field(V[i])).geo?.idx.length / 3 || w.rooms.get(home.id).tris
          look()
          for (let q = 0; q < 14; q++) {
            step(.016)
            if (q % 3 === 0) await wait()
          }
          await new Promise(r => setTimeout(r))
          T[i][0].push(await time(17))
          size(.08)
          await time(4)
          T[i][1].push(await time(17))
          size(full)
          await time(2)
        }
      }
      const m = a => [...a].sort((x, y) => x - y)[1]
      const base = T[0].map(m)
      const spread = Math.max(...T.flat().map(a => m(a.map(v => Math.abs(v - m(a))))))
      const row = (name, i) =>
        $('tr', {}, $('td', {}, name),
          ...[Math.round((n[i] - n[0]) / N).toLocaleString('en'), (m(T[i][0]) - base[0]).toFixed(1),
            (m(T[i][1]) - base[1]).toFixed(1)].map(x => $('td', {}, x)))
      st.result = { k: st.k, n: N, empty: base, a: [st.a, n[1] - n[0], m(T[1][0]) - base[0], m(T[1][1]) - base[1]],
        b: [st.b, n[2] - n[0], m(T[2][0]) - base[0], m(T[2][1]) - base[1]], spread }
      out.replaceChildren(
        $('table', {}, $('tr', {}, ...['', 'triangles each', `ms for ${N}`, 'of that, triangles'].map(x =>
          $('th', {}, x)
        )), row('Left: ' + label(st.a), 1), row('Right: ' + label(st.b), 2)),
        $('p', {},
          `The empty room takes ${base[0].toFixed(1)} ms. Differences under ${
            Math.max(.3, spread * 2).toFixed(1)
          } ms mean nothing.`)
      )
    } catch (e) {
      out.textContent = 'It stopped: ' + e.message
    } finally {
      size(full)
      ;[st.turn, st.up, st.far] = far
      delete st.aim
      pair()
      busy = false
      go.disabled = false
    }
  }

  // ---- the page
  const sel = (n, list, v, f) => {
    const s = $('select', { onchange: () => f(s.value) },
      ...list.map(([k, t]) => $('option', { value: k, textContent: t, selected: k === v })))
    return $('label', {}, n, s)
  }
  const out = $('div')
  const go = $('button', { textContent: 'Measure', onclick: measure })
  const box = $('div', { id: 'mod' })
  const tags = $('div', { id: 'tag' })
  const row = $('div', { className: 'r' })
  const tag = () =>
    tags.replaceChildren(
      ...[st.a, st.b].map((v, i) =>
        $('span', {}, `${label(v)}, ${Math.round(tris[i] || 0).toLocaleString('en')} triangles`)
      )
    )
  const again = () => {
    const L = versions(st.k)
    if (!L.includes(st.a)) st.a = 'full'
    if (!L.includes(st.b)) st.b = 'simplest'
    history.replaceState(null, '', '?' + new URLSearchParams({ ...Object.fromEntries(Q), m: st.k, a: st.a, b: st.b }))
    draw()
    pair()
    fit()
    out.textContent = st.err ? 'It cannot stand by itself. ' + st.err : ''
  }
  const draw = () => {
    const V = versions(st.k).map(v => [v, label(v)])
    const turn = d => {
      st.k = names[(names.indexOf(st.k) + d + names.length) % names.length]
      again()
    }
    row.replaceChildren($('button', { textContent: '‹', ariaLabel: 'The one before', onclick: () => turn(-1) }),
      sel('Model', names.map(k => [k, k]), st.k, v => {
        st.k = v
        again()
      }), $('button', { textContent: '›', ariaLabel: 'The next one', onclick: () => turn(1) }),
      sel('Left', V, st.a, v => {
        st.a = v
        again()
      }), sel('Right', V, st.b, v => {
        st.b = v
        again()
      }), $('button', { textContent: 'Turn round', onclick: () => {
        st.turned = ((st.turned || 0) + Math.PI / 2) % 6.2832
        pair()
      } }), $('button', { textContent: 'Lamp', onclick: () => {
        g.lampOn = !g.lampOn
        g.save.lamp = 100
      } }), go)
  }
  box.append(row, out)
  document.body.append(tags, box)
  addEventListener('resize', () => setTimeout(fit, 50))
  const P = new Map()
  const cv = document.getElementById('c')
  let pinch = 0
  cv.onpointerdown = e => {
    P.set(e.pointerId, [e.clientX, e.clientY])
    st.spin = false
    pinch = 0
  }
  cv.onpointerup = cv.onpointercancel = e => {
    P.delete(e.pointerId)
    pinch = 0
  }
  addEventListener('pointermove', e => {
    const q = P.get(e.pointerId)
    if (!q) return
    if (P.size === 1) {
      st.turn -= (e.clientX - q[0]) * .008
      st.up = Math.max(-.9, Math.min(.9, st.up + (e.clientY - q[1]) * .004))
    }
    P.set(e.pointerId, [e.clientX, e.clientY])
    if (P.size === 2) {
      const [a, b] = [...P.values()]
      const l = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (pinch) st.far = Math.max(.9, Math.min(9, st.far * pinch / l))
      pinch = l
    }
  })
  cv.addEventListener('wheel', e => {
    st.spin = false
    st.far = Math.max(.9, Math.min(9, st.far * (1 + e.deltaY * .001)))
  }, { passive: true })
  window.models = { st, names, again, measure, piece, get busy() {
    return busy
  }, step: () => {
    look()
    step(.016)
  } }
  // there
  g.goto(home)
  for (let i = 0; i < 300 && !(w.rooms.has(home.id) && w.cur?.id === home.id && i > 20); i++) {
    step(.016)
    await new Promise(r => setTimeout(r, 8))
  }
  for (const o of w.doors.values()) {
    if (o.leaf && (o.ra?.id === home.id || o.rb?.id === home.id)) o.target = o.t = 0
  }
  again()
  requestAnimationFrame(loop)
}
