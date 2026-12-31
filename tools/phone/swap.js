// remembers the surface shader's pipelines, so versions of it can be swapped in just before drawing
;(() => {
  const code = new WeakMap()
  const pipes = new Map()
  const P = window.__P = { v: null, made: {}, err: [] }
  const D = GPUDevice.prototype
  const cm = D.createShaderModule
  const cp = D.createRenderPipeline
  const ca = D.createRenderPipelineAsync
  D.createShaderModule = function(d) {
    const m = cm.call(this, d)
    code.set(m, d.code)
    return m
  }
  const copy = o =>
    Array.isArray(o)
      ? o.map(copy)
      : o && typeof o === 'object' && !/^GPU/.test(Object.prototype.toString.call(o).slice(8))
      ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, copy(v)]))
      : o
  const keep = (d, p) => {
    const c = d.fragment && code.get(d.fragment.module)
    if (c && c.includes('fn uber')) pipes.set(p, { d, c })
    return p
  }
  D.createRenderPipeline = function(d) {
    return keep(copy(d), cp.call(this, d))
  }
  D.createRenderPipelineAsync = async function(d) {
    const k = copy(d)
    return keep(k, await ca.call(this, d))
  }
  const sp = GPURenderPassEncoder.prototype.setPipeline
  GPURenderPassEncoder.prototype.setPipeline = function(p) {
    const m = P.v && P.made[P.v]
    return sp.call(this, m && m.get(p) || p)
  }
  P.count = () => pipes.size
  P.code = () => [...pipes.values()].map(x => x.c)
  P.make = async (dev, name, edit) => {
    const m = new Map()
    const done = new Map()
    for (const [p, { d, c }] of [...pipes]) {
      let mod = done.get(c)
      if (!mod) {
        let t
        if (edit.vertex) {
          t = c
        } else {
          try {
            t = edit(c)
          } catch (e) {
            P.err.push(name + ': ' + e.message)
            return 0
          }
        }
        if (t === c && !edit.vertex) {
          P.err.push(name + ': nothing changed')
          return 0
        }
        mod = cm.call(dev, { code: t })
        const i = (await mod.getCompilationInfo()).messages.filter(x => x.type === 'error')
        if (i.length) {
          P.err.push(
            name + ': ' + i.slice(0, 12).map(x =>
              x.message.split('\n')[0] + ' @ ' +
              t.split('\n')[x.lineNum - 1]?.slice(Math.max(0, x.linePos - 50), x.linePos + 50)
            ).join('\n   ')
          )
          return 0
        }
        done.set(c, mod)
      }
      if (P.check) continue
      if (edit.vertex) {
        const vc = code.get(d.vertex.module)
        const vt = edit.vertex(vc)
        if (vt === vc) {
          P.err.push(name + ': nothing changed at the corners')
          return 0
        }
        m.set(p, await ca.call(dev, { ...d, vertex: { ...d.vertex, module: cm.call(dev, { code: vt }) } }))
        continue
      }
      m.set(p, await ca.call(dev, { ...d, fragment: { ...d.fragment, module: mod } }))
    }
    P.made[name] = m
    return m.size
  }
})()
