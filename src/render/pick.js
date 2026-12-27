// Which numbers does this device draw faster with, 16-bit or 32-bit? A Mali phone saves a third of its time with 16, an Intel laptop loses some, and nobody can tell from outside. So once per
// device, while a menu is up, the surface shader of the other kind is made too, and the same view is drawn with both by turns. The faster one is remembered and used from the next start.
// ?half=1 or ?half=0 still decides by hand
const V = 1 // raise it when the surface shader has changed so much that every device should try again
const ROUNDS = 8, CLEAR = .96 // the other one has to be at least 4% faster, and in nearly every round: single times jump about
export const picked = store => { try { return JSON.parse(store.get('erebos.pick')) } catch { return null } }
export class Pick {
  constructor(R, store) { // before the materials are made: their descriptions are remembered here
    this.R = R; this.store = store; const d = R.dev, i = d.adapterInfo || {}; this.key = [V, i.vendor, i.architecture].join(); const was = picked(store); this.need = d.features.has('shader-f16') && was?.key !== this.key; if (!this.need) return
    const code = new WeakMap(), sm = d.createShaderModule, cp = d.createRenderPipeline, ca = d.createRenderPipelineAsync; this.of = new Map()
    const copy = o => Array.isArray(o) ? o.map(copy) : o && typeof o === 'object' && !/^GPU/.test(Object.prototype.toString.call(o).slice(8)) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, copy(v)])) : o // Three uses the same description again for the next one
    const plain = q => { const c = q.fragment && code.get(q.fragment.module); return c ? { q: copy(q), c } : null }
    d.createShaderModule = function (q) { const m = sm.call(this, q); if (q.code.includes('fn uber') && !q.code.includes('fn sky9')) code.set(m, q.code); return m }
    d.createRenderPipeline = q => { const k = plain(q), p = cp.call(d, q); if (k) this.of.set(p, k); return p }
    d.createRenderPipelineAsync = async q => { const k = plain(q), p = await ca.call(d, q); if (k) this.of.set(p, k); return p }
    this.end = () => { delete d.createShaderModule; delete d.createRenderPipeline; delete d.createRenderPipelineAsync; this.need = false; this.of.clear() }
  }
  // free: may the test go on (a menu is up)? hold(on): the game stops drawing while a time is taken. Broken off, it goes on from there the next time
  async run(free, hold) {
    const R = this.R, d = R.dev, r = R.r, B = r.backend, now = R.half, alt = this.alt ||= new Map(), A = this.A ||= [], O = this.O ||= [], sleep = ms => new Promise(ok => setTimeout(ok, ms)), draw = B.draw; let other = false, over = true
    try {
      for (const [p, { q, c }] of [...this.of]) {
        if (alt.has(p)) continue; if (!free()) { over = false; return null }
        const t = c.replace(/^\s*alias [hl][f234] = .*$/gm, l => now ? l.replaceAll('f16', 'f32') : l.replaceAll('f32', 'f16')); if (t === c) throw new Error('nothing to swap')
        const module = d.createShaderModule({ code: now || /enable f16/.test(t) ? t : 'enable f16;\n' + t }); alt.set(p, await d.createRenderPipelineAsync({ ...q, fragment: { ...q.fragment, module } }))
      }
      if (!alt.size) throw new Error('no surface shader found'); await sleep(200)
      B.draw = function (o, info) { const s = other && this.get(o.pipeline), a = s && alt.get(s.pipeline); if (!a) return draw.call(this, o, info); const w = s.pipeline; s.pipeline = a; try { draw.call(this, o, info) } finally { s.pipeline = w } }
      const time = async (k, n) => { await d.queue.onSubmittedWorkDone(); other = k; const t = performance.now(); r.setRenderTarget(R.rt); R.pipe.on = true; for (let i = 0; i < n; i++) r.render(R.scene, R.camera); R.pipe.on = false; r.setRenderTarget(null); other = false; await d.queue.onSubmittedWorkDone(); return (performance.now() - t) / n }
      let n = 0; while (A.length < ROUNDS) { // the first round each time only finds out how much is drawn in a twentieth of a second
        if (!free()) { over = false; return null } hold(true); const f = A.length % 2 > 0, x = await time(f, n || 2), y = await time(!f, n || 2); hold(false); await sleep(60) // the menu goes on in between
        if (n) { A.push(f ? y : x); O.push(f ? x : y) } else n = Math.max(1, Math.min(12, Math.round(50 / Math.max(1, Math.min(x, y)))))
      }
      const med = a => [...a].sort((x, y) => x - y)[a.length >> 1], q = med(O.map((o, i) => o / A[i])), better = O.filter((o, i) => o < A[i]).length >= ROUNDS - 1, half = q < CLEAR && better ? !now : now
      const out = { key: this.key, half: +half, ms: +med(A).toFixed(1), other: +med(O).toFixed(1), was: +now }; this.store.set('erebos.pick', JSON.stringify(out)); return out
    } finally { hold(false); B.draw = draw; if (over) this.end() }
  }
}
