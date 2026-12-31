// runs in the test page on the phone: going places and measuring
const g = G.game
G.ui.tt.classList.add('hide')
g.paused = false
g.save.safe = 1
g.walkers.look = () => {}
g.walkers.list.length = 0
const med = a => +[...a].sort((x, y) => x - y)[a.length >> 1].toFixed(1)
const busy = () => G.w.pending.size || G.w.finished.length || G.w.todo.length || G.w.cold.length || G.w.going
window.idle = () => __T.dev.queue.onSubmittedWorkDone()

window.size = s => {
  G.R.scale = s
  G.R.resize()
}

window.full = G.R.scale

window.run = async n => {
  for (let i = 0; i < n; i++) {
    g.fade = g.fadeTo = 0
    G.frame(.016)
    if (i % 2) await idle()
    await new Promise(r => setTimeout(r))
  }
}

// always the same part of the ship, wherever the saved game is
await run(20)
const home = [0, 25, 2]

// in the room, or for a corridor at one end of the longest one near, looking along it. Always the same place in the
// same ship
window.at = s => {
  const d = window.LONG
  const a = window.AX
  const p = [d.org[0] + d.size[0] / 2, d.org[1], d.org[2] + d.size[2] / 2]
  p[a] = d.org[a] + s
  G.pl.p = p
  G.pl.v = [0, 0, 0]
  G.pl.yaw = a ? Math.PI : -Math.PI / 2
  G.pl.pitch = 0
}

window.goto = async (k, lamp) => {
  const r = await G.find(k, home)
  if (!r) return 'none'
  size(full * .4)
  g.goto(r)
  g.paused = false
  for (let i = 0; i < 70 && (G.w.cur?.id !== r.id || busy() || i < 12); i++) await run(3)
  if (k === 'corridor') {
    LONG = [...G.w.rooms.values()].filter(d =>
      d.room.type === 'corridor'
    ).sort((a, b) => Math.max(b.size[0], b.size[2]) - Math.max(a.size[0], a.size[2]) || (a.id < b.id ? -1 : 1))[0]
    AX = LONG.size[0] > LONG.size[2] ? 0 : 2
    at(2.5)
  }
  g.lampOn = lamp
  g.save.lamp = 100
  size(full)
  for (let i = 0; i < 25 && (busy() || i < 10); i++) await run(3)
  return { room: G.w.cur?.id, metres: k === 'corridor' ? Math.round(LONG.size[AX]) : undefined, size: G.R.size,
    tris: G.w.tris, lamps: G.R.lamps.near }
}

window.meas = async n => {
  const A = {}
  const cpu = []
  const gpu = []
  for (let i = 0; i < n; i++) {
    g.fade = g.fadeTo = 0
    await idle()
    __T.begin()
    const t = performance.now()
    G.frame(.016)
    cpu.push(performance.now() - t)
    const q = await __T.end()
    const c = {}
    gpu.push(q.span)
    for (const [k, ms] of q.r) c[k] = (c[k] || 0) + ms
    for (const k in c) (A[k] ||= []).push(c[k])
  }
  return { gpu: med(gpu), cpu: med(cpu),
    by: Object.entries(A).map(([k, v]) => [k, med(v)]).sort((a, b) => b[1] - a[1]).slice(0, 9).map(x => x.join(' ')) }
}

window.walk = async lamp => {
  const F = []
  const L = LONG.size[AX]
  let l = performance.now()
  let s = 2.5
  await new Promise(ok => {
    const f = () => {
      const t = performance.now()
      const dt = Math.min(.05, (t - l) / 1000)
      s += dt * 2.4
      at(s)
      g.fade = g.fadeTo = 0
      g.lampOn = lamp
      const c = performance.now()
      G.frame(dt)
      F.push([t - l, performance.now() - c])
      l = t
      s < L - 2.5 && !document.hidden ? requestAnimationFrame(f) : ok()
    }
    requestAnimationFrame(f)
  })
  F.shift()
  const p = (k, q) => +F.map(x => x[k]).sort((a, b) => a - b)[Math.min(F.length - 1, F.length * q | 0)].toFixed(1)
  return { fps: +(1000 * F.length / F.reduce((n, x) => n + x[0], 0)).toFixed(1), gap: [p(0, .5), p(0, .95), p(0, 1)],
    cpu: [p(1, .5), p(1, .95), p(1, 1)], size: G.R.size, err: __T.err }
}

// every version by turns with today's shader, forwards and backwards, so heat and clock hit all of them alike
// Flat out: eight pictures sent off without waiting, and the time until the last is done. Waiting for each one lets the
// graphics chip fall asleep in between and lower its clock, and then a cheaper
// shader could come out dearer (2026-12-27). So these are milliseconds for the whole picture, not only the scene
window.turns = async rounds => {
  const scene = async () => {
    g.fade = g.fadeTo = 0
    await idle()
    const t = performance.now()
    for (let i = 0; i < 8; i++) G.frame(.0001)
    await idle()
    return (performance.now() - t) / 8
  }
  const O = {}
  const B = []
  const S = window.SWITCH || {}
  const K = [...Object.keys(__P.made), ...Object.keys(S)]
  const use = k => {
    for (const n in S) S[n](n === k)
    __P.v = S[k] ? null : k
  }
  for (let r = 0; r < rounds; r++) {
    for (const k of r % 2 ? [...K].reverse() : K) {
      use(null)
      await run(1)
      const b = await scene()
      use(k)
      await run(1)
      const v = await scene()
      ;(O[k] ||= []).push(v - b)
      B.push(b)
    }
  }
  use(null)
  return { base: [med(B), +Math.min(...B).toFixed(1), +Math.max(...B).toFixed(1)],
    O: Object.entries(O).map(([k, a]) => [k, med(a), a.map(x => +x.toFixed(1))]).sort((a, b) => a[1] - b[1]),
    err: __T.err }
}

return 1
