// Plans the ship beside the page: that takes a second on a computer and several on a phone, and the page has the
// graphics to make ready in the meantime.
// The browser keeps the finished plan, so only the first start of every build has to wait. Only the last one is kept.
import { planShip } from './planner.js'
import { BUILD } from '../build.js'
import { plain } from '../ship/sections.js'

const shelf = (mode, f) =>
  new Promise((done, no) => {
    const o = indexedDB.open('erebos.plan', 1)
    o.onupgradeneeded = () => o.result.createObjectStore('plan')
    o.onerror = no
    o.onsuccess = () => {
      const t = o.result.transaction('plan', mode)
      const q = f(t.objectStore('plan'))
      t.oncomplete = () => {
        o.result.close()
        done(q.result)
      }
      t.onerror = t.onabort = no
    }
  })

self.onmessage = async e => {
  const t = performance.now()
  const name = BUILD.n && BUILD.n + JSON.stringify(e.data)
  let kept = null
  // private windows and full disks have none: then it is planned again
  if (name) {
    kept = await Promise.race([shelf('readonly', s => s.get('last')), new Promise(r => setTimeout(r, 400))]).catch(() =>
      null
    )
  }
  if (kept?.name === name) {
    return self.postMessage({ plan: kept.plan, ms: performance.now() - t, kept: 1 })
  }
  const plan = plain(planShip(e.data))
  self.postMessage({ plan, ms: performance.now() - t })
  if (name) await shelf('readwrite', s => s.put({ name, plan }, 'last')).catch(() => 0)
  self.postMessage({ done: 1 })
}
