// Plans the ship beside the page: that takes a second on a computer and several on a phone, and the page has the
// graphics to make ready in the meantime.
// The browser keeps the finished plan, so only the first start of every build has to wait. Only the last one is kept.
import { planShip } from './planner.js'
import { BUILD } from '../build.js'
import { plain } from '../ship/sections.js'

const shelf = (mode, ask) =>
  new Promise((done, no) => {
    const opened = indexedDB.open('erebos.plan', 1)
    opened.onupgradeneeded = () => opened.result.createObjectStore('plan')
    opened.onerror = no
    opened.onsuccess = () => {
      const store = opened.result.transaction('plan', mode)
      const request = ask(store.objectStore('plan'))
      store.oncomplete = () => {
        opened.result.close()
        done(request.result)
      }
      store.onerror = store.onabort = no
    }
  })

self.onmessage = async event => {
  const now = performance.now()
  const key = BUILD.n && BUILD.n + JSON.stringify(event.data)
  let kept = null
  // private windows and full disks have none: then it is planned again
  if (key) {
    kept = await Promise.race([shelf('readonly', store => store.get('last')), new Promise(done =>
      setTimeout(done, 400)
    )]).catch(() => null)
  }
  if (kept?.name === key) {
    return self.postMessage({ plan: kept.plan, ms: performance.now() - now, kept: 1 })
  }
  const plan = plain(planShip(event.data))
  self.postMessage({ plan, ms: performance.now() - now })
  if (key) await shelf('readwrite', store => store.put({ name: key, plan }, 'last')).catch(() => 0)
  self.postMessage({ done: 1 })
}
