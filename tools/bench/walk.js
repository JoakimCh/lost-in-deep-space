// runs in the test page, on the computer or the phone: the walk of route.mjs, the same every time. Every step is a
// thirtieth of a second in the game however long it really takes, chance starts from the
// number of the step, and the workers are waited for (outside the stopwatch), so the same rooms, robots and rats are
// there in the same picture. `print` is a fingerprint of all that: two runs of one build agree
window.__stride = async (route, lamp = true, dt = 1 / 30) => {
  const g = window.G?.game || window.erebos
  const w = g.world
  const R = g.renderer
  const P = route.P
  const luck = Math.random
  const S = []
  const RATE = 3.2 * dt
  let seed = 0
  const chance = () => {
    seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
  let at = [...route.start]
  let yaw = 0
  const turn = a => {
    const d = ((a - yaw) % 6.28318 + 9.42477) % 6.28318 - 3.14159
    return d
  }
  const add = o => S.push({ p: [...at], yaw, ...o })
  const face = a => {
    while (Math.abs(turn(a)) > .02) {
      yaw += Math.max(-3.4 * dt, Math.min(3.4 * dt, turn(a)))
      add()
    }
  }
  {
    const q = P.find(x => Math.hypot(x.p[0] - at[0], x.p[1] - at[1]) > .1).p
    yaw = Math.atan2(at[0] - q[0], at[1] - q[1])
  }
  for (const q of P) {
    const d = [q.p[0] - at[0], q.p[1] - at[1]]
    const l = Math.hypot(...d)
    if (l > .05) {
      if (q.door) add({ door: q.door })
      face(Math.atan2(-d[0], -d[1]))
      const n = Math.ceil(l / RATE)
      const a = [...at]
      for (let i = 1; i <= n; i++) {
        at = [a[0] + d[0] * i / n, a[1] + d[1] * i / n]
        add()
      }
    }
    if (q.look) {
      for (let i = 0, k = Math.round(1.6 / dt); i < k; i++) {
        yaw += 6.28318 / k
        add({ still: 1 })
      }
    }
  }
  let asked = 0
  let sent = 0
  let back = 0
  for (const q of w.workers || []) {
    const post = q.postMessage
    q.postMessage = function(m, ...a) {
      if (!m.fence) asked++
      return post.call(this, m, ...a)
    }
  }
  w.onFence = n => {
    if (n === sent) back++
  }
  const fence = () => {
    if (asked) {
      asked = 0
      sent++
      back = 0
      for (const q of w.workers) q.postMessage({ fence: sent })
    }
    return sent && back < w.workers.length
  }
  const busy = () => fence() || w.pending.size || (w.workers || []).some(q => q.busy) || g.sheets?.wait?.size
  const wait = async () => {
    const t = performance.now()
    while (busy() && performance.now() - t < 4000) await new Promise(r => setTimeout(r, 1))
    w.finished.sort((a, b) => a.id < b.id ? -1 : 1) /* whichever worker was first */
    return performance.now() - t
  }
  g.save.safe = 1
  g.save.health = 100
  g.save.lamp = 100
  g.lampOn = lamp
  g.paused = false
  g.fade = g.fadeTo = 0
  if (g.walkers) {
    g.walkers.look = () => {}
    g.walkers.list.length = 0
  }
  if (g.input) g.input.enabled = false
  const put = s => {
    g.player.pos = [s.p[0], route.y, s.p[1]]
    g.player.velocity = [0, 0, 0]
    g.player.yaw = s.yaw
    g.player.pitch = 0
    if (s.door) {
      const o = w.doors.get(s.door)
      if (o?.leaf) o.target = 1
    }
  }
  const run = () => G.frame(dt)
  // the start: everything near thrown away and made again, in the same order each time
  await wait()
  w.finished.length = w.cold.length = 0
  w.going = null
  w.tick = w.step = 0
  R.frame = 1000
  R.time = 500
  for (const d of [...w.rooms.keys()]) w.remove(d)
  for (const h of R.herds || []) {
    if (Array.isArray(h.list)) h.list = []
  }
  put(S[0])
  Math.random = chance /* builds before 337 */
  G.again?.(0)
  g.elapsed = 0
  g.eye = g.glare = R.brightness = undefined
  for (let i = 0; i < 60; i++) {
    seed = 7e6 + i
    await wait()
    g.player.pos = [S[0].p[0], route.y, S[0].p[1]]
    put(S[0])
    run()
    if (i % 3 === 0) await R.device.queue.onSubmittedWorkDone()
    while (R.metering) await new Promise(r => setTimeout(r, 1))
  }
  while (w.cold.length || w.going || w.todo.length || w.finished.length) {
    await wait()
    put(S[0])
    run()
    while (R.metering) await new Promise(r => setTimeout(r, 1))
  }
  let n = 0
  let print = 0
  let still = 0
  const mix = v => {
    print = Math.imul(print ^ (Math.round(v * 50) | 0), 16777619) >>> 0
  }
  const seen = []
  return {
    length: S.length,
    wait,
    get still() {
      return still
    },
    get print() {
      return print.toString(36)
    },
    seen,
    end() {
      Math.random = luck
    },
    step() {
      const s = S[n]
      if (!s) return false
      still = s.still || 0
      seed = n * 7919
      put(s)
      g.save.hours = 5 + n * 1e-5
      run()
      n++
      const a = [w.tris || 0, w.rooms.size]
      for (const h of R.herds || []) {
        for (const q of (Array.isArray(h.list) ? h.list : [])) {
          if (q?.pos) a.push(q.pos[0] + q.pos[2])
        }
      }
      a.forEach(mix)
      if (n % 50 === 0) seen.push(print.toString(36).slice(-4))
      return true
    }
  }
}

// live: the workers are not waited for, as in the real game, where they take turns with everything else on the same
// processor. Then no two runs are quite alike
window.__walk = async (route, lamp, max = 1e9, live = false) => {
  const q = await window.__stride(route, lamp)
  const I = window.__arrive(route)
  const G0 = []
  const C = []
  const K = []
  let l = 0
  await window.__T?.dev.queue.onSubmittedWorkDone()
  try {
    await new Promise((ok, no) => {
      const f = async () => {
        try {
          const t = performance.now()
          if (l) G0.push(t - l)
          const w = live ? 0 : await q.wait()
          const c = performance.now()
          if (document.hidden || C.length >= max || !q.step()) return ok()
          C.push(performance.now() - c)
          K.push(q.still)
          l = t + w
          requestAnimationFrame(f)
        } catch (e) {
          no(e)
        }
      }
      requestAnimationFrame(f)
    })
  } finally {
    q.end()
    I.end()
  }
  const p = (A, k) => {
    const a = [...A].sort((x, y) => x - y)
    return +a[Math.min(a.length - 1, a.length * k | 0)].toFixed(1)
  }
  const sum = G0.reduce((a, b) => a + b, 0)
  const g = window.G.game
  // two different things: turning round in a room where all is loaded (rooms), and going somewhere, with new places put
  // in on the way (going)
  const part = v => {
    const a = G0.filter((_, i) => K[i] === v)
    const c = C.filter((_, i) => K[i] === v)
    return a.length
      ? { fps: +(1000 * a.length / a.reduce((x, y) => x + y, 0)).toFixed(1), gap: [p(a, .5), p(a, .95), p(a, 1)],
        cpu: [p(c, .5), p(c, .95), p(c, 1)], late: a.filter(x => x > 50).length }
      : null
  }
  return {
    rooms: part(1),
    going: part(0),
    fps: +(1000 * G0.length / sum).toFixed(1),
    steps: G0.length,
    gap: [p(G0, .5), p(G0, .95), p(G0, 1)],
    cpu: [p(C, .5), p(C, .95), p(C, 1)],
    late: [G0.filter(x => x > 34).length, G0.filter(x => x > 50).length],
    size: g.renderer.size,
    gfx: String(g.renderer.gfx || ''),
    print: q.print,
    load: I.sum(),
    seen: q.seen.join(' '),
    err: window.__T?.err
  }
}

// how long every room takes from being asked for until it stands there (ms), and how many metres he still had to go to
// it (0: he was at its wall)
window.__arrive = route => {
  const w = (window.G?.game || window.erebos).world
  const pl = (window.G?.game || window.erebos).player
  const T = new Map()
  const L = []
  const old = (w.workers || []).map(q => {
    const f = q.postMessage
    q.postMessage = function(m, ...a) {
      if (Array.isArray(m)) T.set(m[0], performance.now())
      return f.call(this, m, ...a)
    }
    return [q, f]
  })
  const put = w.install
  w.install = function(d) {
    const o = put.call(this, d)
    const t = T.get(d.id)
    if (t) {
      T.delete(d.id)
      const B = this.bounds(d)
      const gap = i => Math.max(B[i] - pl.pos[i], pl.pos[i] - B[i + 3], 0)
      L.push([performance.now() - t, Math.hypot(gap(0), gap(2)), d.id])
    }
    return o
  }
  return { end() {
    for (const [q, f] of old) q.postMessage = f
    w.install = put
  }, sum() {
    const a = L.map(x => x[0]).sort((x, y) => x - y)
    const m = L.map(x => x[1]).sort((x, y) => x - y)
    const p = k => Math.round(a[Math.min(a.length - 1, a.length * k | 0)] || 0)
    return { rooms: L.length, ms: [p(.5), p(.95), p(1)], nearest: +(m[0] ?? 99).toFixed(1) }
  } }
}
