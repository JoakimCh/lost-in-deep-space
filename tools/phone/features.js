// What single things cost, on the phone or tablet: `node tools/phone/phone.mjs features
// glass,pods,cloud,holes,hatch,blast,bridge,shot`. phone.mjs puts WHAT (one name) in front and runs it in a fresh test
// page.
// Each is looked at from close by and drawn with and without, by turns, eight times each: the number that counts is
// `costs`, the middle one of the eight differences.
const g = G.game
const R = G.renderer
const w = G.world
const P = G.player
const out = []
let D // the room he is in
const mid = a => +[...a].sort((x, y) => x - y)[a.length >> 1].toFixed(1)
const max = a => Math.max(...a).toFixed(1)

const enter = async k => {
  const r = await goto(k, true)
  D = w.rooms.get(w.current.id)
  return r !== 'none'
}

// ms a picture, six sent off at once: waiting after each would let the chip lower its clock
const flat = async () => {
  g.fade = g.fadeTo = 0
  await idle()
  const t = performance.now()
  for (let i = 0; i < 6; i++) G.frame(.0001)
  await idle()
  return (performance.now() - t) / 6
}

const compare = async (name, without) => {
  const L = [[], []]
  for (let i = 0; i < 8; i++) {
    for (const k of i % 2 ? [1, 0] : [0, 1]) {
      without(k)
      await run(1)
      L[k].push(await flat())
    }
  }
  without(0)
  out.push(`${name}: with ${mid(L[0])}, without ${mid(L[1])}, costs ${mid(L[0].map((v, i) => v - L[1][i]))} ms`)
}

const hide = meshes => {
  const was = meshes.map(m => m.geometry.count)
  return off => meshes.forEach((m, i) => m.geometry.count = off ? 0 : was[i])
}

const face = (at, c) => { // stand there and look at c
  P.pos = [at[0], D.origin[1] + .01, at[2]]
  P.velocity = [0, 0, 0]
  const x = c[0] - at[0]
  const y = c[1] - D.origin[1] - 1.65
  const z = c[2] - at[2]
  P.yaw = Math.atan2(-x, -z)
  P.pitch = Math.atan2(y, Math.hypot(x, z))
}

const eye = () => [P.pos[0], P.pos[1] + P.height, P.pos[2]]

const TESTS = {
  async glass() { // a window, 1.1 m away
    for (const k of ['lab', 'medbay', 'office', 'lounge']) {
      if (!await enter(k)) continue
      const all = [...w.doors.values()].filter(o => o.kind === 'pane' && o.mesh)
      const o = all.find(o => [o.ra?.id, o.rb?.id].includes(D.id))
      if (!o) continue
      const x = o.ax === 'x'
      const s = x ? Math.sign(D.origin[0] + D.size[0] / 2 - o.p[0]) : Math.sign(D.origin[2] + D.size[2] / 2 - o.p[2])
      face([o.p[0] + (x ? s * 1.1 : 0), 0, o.p[2] + (x ? 0 : s * 1.1)], [o.p[0], o.p[1] + 1.6, o.p[2]])
      await run(12)
      return compare(`window glass, ${k}`, hide(all.map(o => o.mesh)))
    }
    out.push('no window found')
  },
  async pods() {
    if (!await enter('cryo')) return out.push('no pods found')
    await run(10)
    const lids = [...w.rooms.values()].flatMap(d => d.turns.filter(t => t.v === 'glass').map(t => t.mesh))
    await compare(`lids of ${lids.length} pods`, hide(lids))
  },
  async cloud() { // what an extinguisher leaves in the air
    await enter('corridor')
    const e = eye()
    const d = P.dir()
    const at = e.map((v, i) => v + d[i] * 1.6)
    const I = g.impacts
    for (const n of [8, 25]) {
      I.fly = Array.from({ length: n }, () => ({ k: 1, p: at.map(v =>
        v + (Math.random() - .5) * 1.2
      ), u: [0, 0, 0], t: .6, T: 50, id: Math.random(), s: .55, g: .1, c: [.42, .43, .44], a: .8 }))
      await run(3)
      await compare(`cloud of ${n} puffs, 1.6 m off`, hide([I.air.mesh]))
    }
  },
  async holes() { // sixty bullet holes in the wall in front of him
    await enter('corridor')
    P.yaw += Math.PI / 2
    await run(10)
    const I = g.impacts
    const e = eye()
    const d = P.dir()
    const side = [-Math.cos(P.yaw), 0, Math.sin(P.yaw)]
    let ms = 0
    for (let i = 0; i < 60; i++) {
      const x = (i % 10 - 4.5) * .13
      const y = ((i / 10 | 0) - 2.5) * .16
      const v = [d[0] + side[0] * x, y, d[2] + side[2] * x]
      const l = Math.hypot(...v)
      const u = v.map(q => q / l)
      const t = performance.now()
      const h = I.find(e, u, 20)
      if (h) I.mark(h, h.k < 4 ? h.k : 0, .06, u)
      ms += performance.now() - t
    }
    await run(5)
    await compare(`${I.L.length} bullet holes (${(ms / 60).toFixed(1)} ms each to place)`, hide([I.scars.mesh]))
  },
  // a robot's hatch and a rat hole, from low down. Without: an ordinary plate in its place
  async hatch() {
    const CERAMIC = 15
    const did = new Set()
    for (const k of ['medbay', 'storage', 'kitchen', 'corridor', 'workshop']) {
      if (did.size > 1 || !await enter(k)) continue
      const A = D.mesh.geometry.attributes
      const M = A.mat.array
      const idx = D.mesh.geometry.index.array
      const kinds = {}
      for (let i = 0; i < idx.length; i += 3) {
        const v = idx[i]
        if (M[v * 4] === CERAMIC && M[v * 4 + 3] > 7) kinds[M[v * 4 + 3]] ??= v
      }
      for (const q in kinds) {
        const name = q > 9 && q < 12 ? 'rat hole' : 'robot hatch'
        if (did.has(name)) continue
        did.add(name)
        const v = kinds[q]
        const n = [A.normal.array[v * 4] / 127, 0, A.normal.array[v * 4 + 2] / 127]
        const p = [0, 1, 2].map(i => A.position.array[v * 3 + i] + D.origin[i])
        const spots = []
        for (let i = 0; i < M.length; i += 4) {
          if (M[i] === CERAMIC && M[i + 3] > 7) spots.push([i + 3, M[i + 3]])
        }
        P.crouch = true
        for (const far of [1.2, .6]) {
          face([p[0] + n[0] * far, 0, p[2] + n[2] * far], [p[0], D.origin[1] + .25, p[2]])
          await run(12)
          await compare(`${name}, ${far} m off, ${k}`, off => {
            for (const [i, was] of spots) M[i] = off ? 2 : was
            A.mat.touch()
          })
        }
        P.crouch = false
      }
    }
    if (!did.size) out.push('no hatch or hole found')
  },
  // two explosions fading side by side. Compare this number between builds: it says nothing by itself
  async blast() {
    await enter('corridor')
    await run(40)
    const L = []
    const still = []
    const e = eye()
    const d = P.dir()
    const batch = async () => {
      await idle()
      const t = performance.now()
      for (let i = 0; i < 8; i++) {
        g.fade = g.fadeTo = 0
        G.frame(1 / 30)
      }
      await idle()
      return (performance.now() - t) / 8
    }
    for (let k = 0; k < 8; k++) {
      for (let i = 0; i < 3; i++) still.push(await batch())
      for (const side of [-.5, .5]) {
        g.react.lamps.push({ p: [e[0] + d[0] * 3 + d[2] * side, e[1] - .6, e[2] + d[2] * 3 - d[0] * side], t: 0 })
      }
      for (let i = 0; i < 3; i++) L.push(await batch())
      await run(20)
    }
    out.push(`two blasts: ${mid(L)} ms a picture, the same place without ${mid(still)}`)
  },
  async bridge() { // the painted distance, still and on the move. Also only for comparing builds
    if (!await enter('bridge')) return out.push('no bridge found')
    await run(60)
    const L = []
    const still = []
    const p0 = [...P.pos]
    const d = P.dir()
    for (let i = 0; i < 16; i++) still.push(await flat())
    for (let k = 0; k < 24; k++) {
      await idle()
      const t = performance.now()
      for (let i = 0; i < 8; i++) {
        const x = Math.sin((k * 8 + i) * .03) * 2.5
        P.pos = [p0[0] - d[2] * x, p0[1], p0[2] + d[0] * x]
        P.velocity = [0, 0, 0]
        g.fade = g.fadeTo = 0
        G.frame(1 / 30)
      }
      await idle()
      L.push((performance.now() - t) / 8)
    }
    out.push(`bridge: standing ${mid(still)} ms a picture, moving ${mid(L)}`)
  },
  // the processor's side of one shot. The first two or three are slower: the browser has not met that code before
  async shot() {
    await enter('corridor')
    const A = g.arms
    const S = []
    if (!A.owned().includes('beretta')) A.gain('beretta')
    g.save.gun = 'beretta'
    g.save.mag.beretta = 15
    await run(60)
    for (let i = 0; i < 40; i++) {
      Object.assign(A, { act: null, cool: 0, up: 1, jab: null, next: undefined, re: 0 })
      g.save.mag.beretta = 15
      P.yaw = i * .4
      P.pitch = 0
      const t = performance.now()
      A.shoot()
      S.push(performance.now() - t)
      await run(4)
    }
    out.push(
      `one shot, processor: the first three ${S.slice(0, 3).map(v => v.toFixed(1)).join(', ')} ms; after that middle ${
        mid(S.slice(3))
      }, longest ${max(S.slice(3))}`
    )
  }
}

if (!TESTS[WHAT]) return `${WHAT}: not one of ${Object.keys(TESTS).join(', ')}`
await TESTS[WHAT]()
return out.join('\n')
