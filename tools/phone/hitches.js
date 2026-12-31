// node tools/phone/phone.mjs hitches: the fixed walk (tools/bench/route.mjs), or `hitches free`: 30 s in the real game
// (press start first). Every picture that came late, and what the time went to: own time of each part, without the
// parts inside it
const g = window.G?.game || window.erebos
const w = g.world
const R = g.renderer
const D = R.device
const RT = window.__route
const Q = RT ? await window.__stride(RT) : null
if (g.paused) return 'press start first'
g.save.safe = 1
g.save.health = 100
const undo = []
const poll = g.input.poll
const had = Object.hasOwn(g.input, 'poll')

if (!Q) {
  g.input.poll = function(...a) {
    return { ...poll.apply(g.input, a), x: 0, y: 1 }
  }
}

let now = {}
let stack = []
let bytes = 0
let notes = []

const put = (o, k, name, f) => {
  const was = o?.[k]
  if (typeof was !== 'function') return
  const own = Object.hasOwn(o, k)
  o[k] = function(...a) {
    if (f) f(a)
    const t = performance.now()
    const me = { in: 0 }
    stack.push(me)
    try {
      return was.apply(this, a)
    } finally {
      stack.pop()
      const d = performance.now() - t
      if (stack.length) stack.at(-1).in += d
      now[name] = (now[name] || 0) + d - me.in
    }
  }
  undo.push(() => {
    if (own) {
      o[k] = was
    } else {
      delete o[k]
    }
  })
}

put(g, 'update', 'game')

for (const k in g) {
  if (k !== 'renderer' && k !== 'ui' && g[k] && typeof g[k] === 'object') {
    for (const m of ['update', 'see', 'load', 'unload', 'drop']) {
      if (typeof g[k][m] === 'function') put(g[k], m, k + '.' + m)
    }
  }
}

for (const m of ['work', 'cull', 'trim', 'ahead', 'outer', 'add', 'build', 'place', 'finish', 'loadRoom', 'show',
  'collectLamps', 'layout', 'walls', 'others', 'send', 'take', 'enter', 'float', 'boards', 'herds'])
{
  put(w, m, 'w.' + m)
}

put(R, 'render', 'R.render')
put(R, 'preDraw', 'R.preDraw')

for (const k of ['far', 'light', 'shade', 'send', 'finish', 'numbers', 'picture']) {
  for (const m of ['update', 'upload', 'fill', 'begin', 'go', 'step', 'work', 'finish', 'run', 'add', 'write', 'shadow',
    'paint', 'look', 'ready', 'sendAhead', 'glow', 'show'])
  {
    put(R[k], m, `R.${k}.${m}`)
  }
}

put(D.queue, 'submit', 'gpu.submit')
put(D.queue, 'writeBuffer', 'gpu.writeBuffer', a => {
  bytes += a[4] ?? a[2].byteLength
})
put(D.queue, 'writeTexture', 'gpu.writeTexture', a => {
  bytes += a[1].byteLength || 0
})

for (const m of ['createBuffer', 'createTexture', 'createRenderPipeline', 'createRenderPipelineAsync',
  'createComputePipeline', 'createShaderModule'])
{
  put(D, m, 'gpu.' + m, a => {
    if (m !== 'createShaderModule') {
      notes.push(
        m.slice(6) + (a[0].size
          ? ' ' + Math.round((a[0].size.width ? a[0].size.width * a[0].size.height * 8 : a[0].size) / 1024) + ' KB'
          : ' ' + (a[0].label || ''))
      )
    }
  })
}

put(R.picture.slots, 'send', 'slots.send')

for (const q of w.workers || []) {
  const f = q.onmessage
  if (f) {
    q.onmessage = function(e) {
      const t = performance.now()
      f.call(this, e)
      now.worker = (now.worker || 0) + performance.now() - t
      notes.push('worker answered')
    }
    undo.push(() => {
      q.onmessage = f
    })
  }
}

let old = null

const iv = setInterval(() => {
  if (Q) return
  const v = g.player.pos
  if (old && Math.hypot(...v.map((x, i) => x - old[i])) < .1) {
    g.player.yaw += .7
    notes.push('turned')
  }
  old = [...v]
}, 70)

const long = []
const po = new PerformanceObserver(x => {
  for (const e of x.getEntries()) long.push([e.startTime, e.duration])
})
try {
  po.observe({ entryTypes: ['longtask'] })
} catch {}
const F = []
const t0 = performance.now()
const d0 = g.save.dist
const size0 = String(R.size)
let l = t0
let heap = performance.memory?.usedJSHeapSize || 0
let rooms = new Set(w.rooms.keys())
let at = w.current?.id
let started = false

try {
  await new Promise(ok => {
    const f = async () => {
      const t = performance.now()
      const h = performance.memory?.usedJSHeapSize || 0
      const r = [...w.rooms.keys()]
      const gap = t - l
      for (const k of r) {
        if (!rooms.has(k)) notes.push('room in ' + w.rooms.get(k).room.type)
      }
      for (const k of rooms) {
        if (!w.rooms.has(k)) notes.push('room out')
      }
      rooms = new Set(r)
      if (w.current?.id !== at) {
        at = w.current?.id
        notes.push('entered ' + w.current?.type)
      }
      if (h < heap - 3e6) notes.push(`garbage ${((heap - h) / 1e6).toFixed(0)} MB`)
      heap = h
      if (F.length || !Q || started) F.push({ t: l, gap, parts: now, bytes, notes })
      started = true
      now = {}
      bytes = 0
      notes = []
      const w0 = Q ? await Q.wait() : 0
      l = t + w0
      ;(Q ? Q.step() : t - t0 < 30000) && !document.hidden ? requestAnimationFrame(f) : ok()
    }
    requestAnimationFrame(f)
  })
} finally {
  Q?.end()
  clearInterval(iv)
  po.disconnect()
  for (const u of undo.reverse()) u()
  if (had) {
    g.input.poll = poll
  } else {
    delete g.input.poll
  }
}

const sum = p => Object.values(p).reduce((a, b) => a + b, 0)
const G = F.map(x => x.gap).sort((a, b) => a - b)

const c = n => {
  const m = {}
  for (const x of n) m[x] = (m[x] || 0) + 1
  return Object.entries(m).map(([k, v]) => v > 1 ? k + ' x' + v : k).join(', ')
}

return [
  `${(1000 * F.length / F.reduce((n, x) => n + x.gap, 0)).toFixed(1)} pictures a second, ${
    Q ? RT.metres : Math.round(g.save.dist - d0)
  } m, ${Q ? 'fingerprint ' + Q.print + ', ' : ''} size ${size0} -> ${R.size}, late (over 34 ms): ${
    G.filter(x => x > 34).length
  } of ${G.length}, over 50: ${G.filter(x => x > 50).length}`,
  `each picture on average: ${
    (() => {
      const m = {}
      for (const x of F) {
        for (const k in x.parts) m[k] = (m[k] || 0) + x.parts[k]
      }
      return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) =>
        k + ' ' + (v / F.length).toFixed(1)
      ).join(', ')
    })()
  }`,
  ...[...F].sort((a, b) => b.gap - a.gap).slice(0, 14).map(x => {
    const L = long.filter(q => q[0] < x.t + x.gap && q[0] + q[1] > x.t).map(q => Math.round(q[1]))
    return `${((x.t - t0) / 1000).toFixed(1)} s: ${x.gap.toFixed(0)} ms, script ${
      sum(x.parts).toFixed(0)
    }, long tasks [${L}], sent ${(x.bytes / 1024).toFixed(0)} KB | ${
      Object.entries(x.parts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', ')
    } | ${c(x.notes)}`
  })
]
