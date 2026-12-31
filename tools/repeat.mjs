// Is the game the same every time? Plays the walk of the speed test (bench/route.mjs) several times, each on a fresh
// page, and compares everything after every step: animals, robots, the save, the lamps; and the picture every 40 steps.
//   node tools/repeat.mjs [steps]      two runs, and a third that is held up at random, as on a slow machine. Must say
//     the same three times
// What differs first is named: look there for a clock or a Math.random (src/lib/chance.js, src/lib/clock.js).
import { readFileSync } from 'node:fs'
import { ROOT, B, sh, site, open, arg } from './bench/browser.mjs'
import { route } from './bench/route.mjs'

const steps = +process.argv[2] || 400
Object.assign(site, { dir: ROOT, page: '', tier: arg('tier', 'low') })
const b = await open()
const runs = []
const STATE =
  `(() => { const g = G.game, out = {}, num = (o, deep = 0) => { let h = 7; const add = v => { h = Math.imul(h ^ (Math.round(v * 1e4) | 0), 16777619) >>> 0 }; const go = (v, d) => { if (typeof v === 'number') add(v); else if (typeof v === 'string') for (let i = 0; i < v.length; i++) add(v.charCodeAt(i)); else if (typeof v === 'boolean') add(v ? 1 : 2); else if (v && typeof v === 'object' && d < 4) { if (Array.isArray(v) || ArrayBuffer.isView(v)) for (let i = 0; i < Math.min(v.length, 64); i++) go(v[i], d + 1); else if (v.constructor === Object || v.constructor.name === 'Dice' || d === 0) for (const k of Object.keys(v)) if (!/^(room|loaded|mesh|meshes|game|world|renderer|nature|by|at|next)$/.test(k)) go(v[k], d + 1) } }; go(o, deep); return h.toString(36) }
  ;(G.renderer.herds || []).forEach((h, i) => { if (Array.isArray(h.list) && h.list.length) out['herd ' + i + ' of ' + h.list.length] = num(h.list) }); out.robots = num(g.robots.crew); out.homes = num(g.robots.homes); out.welders = num(g.robots.weld.list); out.walkers = num(g.walkers.list); out.save = num(g.save); out.arms = num(g.robots.arms?.list?.map(a => [a.along, a.time, a.state]) || []); out.rooms = num([...g.world.rooms.keys()].join()); out.seen = num([...g.world.visible].join()); out.lamps = num(G.renderer.lamps.slice(0, 8).map(l => [l.pos, l.brightness])); return out })()`

try {
  for (let n = 0; n < 3; n++) {
    await b.go('&test&ship=new', '!!window.G')
    await b.ev(
      "G.ui.titleScreen.classList.add('hide');" + readFileSync(new URL('bench/walk.js', import.meta.url), 'utf8') +
        ';return 1'
    )
    runs.push(
      await b.ev(
        `const q = await __stride(${
          JSON.stringify(route())
        }, true), out = [], pics = [], shots = [], c = G.renderer.canvas, cv = new OffscreenCanvas(c.width, c.height), x = cv.getContext('2d', { willReadFrequently: true }); let s = 5
    for (let i = 0; i < ${steps}; i++) { await q.wait(); if (!q.step()) break; if (i % 40 === 39) { x.drawImage(c, 0, 0); /* at once: the canvas is empty after a wait */ const d = x.getImageData(0, 0, cv.width, cv.height).data; pics.push([G.renderer.frame, +G.renderer.time.toFixed(3), +G.game.elapsed.toFixed(3), G.renderer.size + '', cv.width]); let t = ''; for (let k = 0; k < d.length; k += 4) t += String.fromCharCode(d[k + 1]); shots.push(btoa(t)) } while (G.renderer.metering) await new Promise(r => setTimeout(r, 1)) /* his eyes get used to the light by what the picture measures, which comes back when the graphics chip has time */; out.push(${STATE});  if (i % 4 === 0) await G.renderer.device.queue.onSubmittedWorkDone(); if (${
          n === 2
        } && (s = s * 16807 % 2147483647) % 9 === 0) await new Promise(r => setTimeout(r, s % 90)) } q.end(); return { out, pics, shots }`
      )
    )
  }
} finally {
  await b.close()
}

let bad = 0
const [A, ...rest] = runs

rest.forEach((r, n) => {
  const first = {}
  A.out.forEach((a, i) => {
    const o = r.out[i] || {}
    for (const k of new Set([...Object.keys(a), ...Object.keys(o)])) {
      if (a[k] !== o[k]) first[k] ??= i
    }
  })
  const L = Object.entries(first).sort((a, b) => a[1] - b[1])
  let p = 0
  A.shots.forEach((v, i) => {
    const a = Buffer.from(v, 'base64')
    const b = Buffer.from(r.shots[i], 'base64')
    let m = 0
    let c = 0
    if (a.length !== b.length) m = 255
    for (let k = 0; k < a.length; k++) {
      const e = Math.abs(a[k] - b[k])
      if (e) c++
      if (e > m) m = e
    }
    if (m > 2) {
      p++
      console.log(`  picture ${i + 1}: ${(100 * c / a.length).toFixed(2)} % of it differs, at most by ${m} of 255;`,
        A.pics[i].join(' '), '|', r.pics[i].join(' '))
    } /* the graphics chip rounds one pixel in a thousand differently, by one step of 255 */
  })
  bad += L.length + p
  if (!n) console.log('in it at the end:', Object.keys(A.out.at(-1)).join(', '))
  console.log(
    `run ${n + 2}${n ? ' (held up)' : ''}: ${r.out.length} steps, ${
      L.length ? 'differs: ' + L.slice(0, 12).map(([k, i]) => `${k} from step ${i}`).join(', ') : 'the same'
    }; ${p} of ${A.pics.length} pictures differ by more than rounding`
  )
})

process.exit(bad ? 1 : 0)
