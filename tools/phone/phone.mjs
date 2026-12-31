// Measures the published game on a real phone, connected with adb (cable or wifi) and unlocked. Only the game's own tab
// is ever touched, and there is only ever one.
//   node tools/phone/phone.mjs open                      opens the game in Brave on the phone, or finds the tab it is
//     in
//   node tools/phone/phone.mjs info                      model, battery, heat, power saving, what its WebGPU can do
//   node tools/phone/phone.mjs shot [file.png]           picture of the screen
//   node tools/phone/phone.mjs eval file.js              runs a snippet in the tab as it is (window.erebos is the game)
//   node tools/phone/phone.mjs try file.js               runs a snippet in a fresh test page, with goto, meas and turns
//     from page.js at hand
//   node tools/phone/phone.mjs passes corridor,kitchen   graphics time per pass at full size, and the scene at half
//     size
//   node tools/phone/phone.mjs shapes corridor,kitchen   what the 3D models cost: the same view drawn smaller and
//     smaller
//   node tools/phone/phone.mjs pics pool,kitchen        a picture of each room, .bench/pic_<room>_<build>.png
//   node tools/phone/phone.mjs shimmer cryo,kitchen    what blinks when he turns by a third of a dot:
//     .bench/shimmer/<room>_<n>.png with the view, the blinking dots in red, dark cracks in blue, and the three worst
//     spots before and after one step (--views 3)
//   node tools/phone/phone.mjs dark cryo               the same room with all lamps out, slider for dark rooms at 1, .5
//     and 0
//   node tools/phone/phone.mjs tour cryo,kitchen       three views of each room for judging the looks,
//     .bench/tour/<room>_<n>.png (--views 5)
//   node tools/phone/phone.mjs walk                      walks the length of a corridor: pictures a second
//   node tools/phone/phone.mjs shader corridor           versions of the surface shader (edits.js) by turns with
//     today's, in the same view
//   node tools/phone/phone.mjs route                     the fixed walk (tools/bench/route.mjs): the same rooms,
//     animals and pictures every time. Compare settings with --gfx old,sharp:50. --live: without waiting for the
//     workers, as in the real game
//   node tools/phone/phone.mjs versus "sharp:50;edge:on" --gfx old   settings one by one on that walk, each between two
//     runs of --gfx itself, since a warm device gets slower. --steps 420: how much of the walk
//   node tools/phone/phone.mjs duel "edge:on" "edge:soft" --gfx old   is there a difference at all? Two settings, or
//     two builds (two addresses), five walks each in the order A B B A, after one that is thrown away. --live: workers
//     not waited for. About 9 minutes
//   node tools/phone/phone.mjs features glass,cloud      what single things cost close up: glass, pods, cloud, holes,
//     hatch, blast, bridge, shot (features.js). Without names: all, about three minutes
//   node tools/phone/phone.mjs rally "a;b;c"             more than two builds or settings on the same walk by turns,
//     --rounds 5. Finds which of several changes costs what
//   node tools/phone/phone.mjs lab http://localhost:5181/ http://localhost:5182/   the standard views of the texture
//     lab in one build or two, each --rounds 3 times in the order A B B A, after one that is thrown away. For changes to
//     how surfaces are painted
//   node tools/phone/phone.mjs profile                   the same walk: which functions the processor spends its time
//     in
//   node tools/phone/phone.mjs hitches [free]            the same walk (free: 30 s from where he stands, press start
//     first): the late pictures and what took the time
//   node tools/phone/phone.mjs compile --set special   only tries whether those versions compile
//   node tools/phone/phone.mjs look corridor --set special the same view with each version, twice with today's (a and b
//     differ by film grain alone)
//   node tools/phone/phone.mjs loads 3,22,2 [http://a/ http://b/]   how long the worker takes for each room of a
//     section, one at a time, nothing else going on. With two addresses A B B A
//   node tools/phone/phone.mjs back                      back to the ordinary game
// Options: --sec 3,22,2 (the walk in another section), --dark (flashlight off), --set
// parts|noise|special|dirt|small|relief|mine (which versions, edits.js), --only "no fog;no moss", --rounds 5, --tier
// medium, --url http://localhost:5173/ (with adb reverse), --serial <device>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { route } from '../bench/route.mjs'
let args = process.argv.slice(2)

const opt = (k, d) => {
  const i = args.indexOf('--' + k)
  return i < 0 ? d : args.splice(i, 2)[1]
}

const flag = k => {
  const i = args.indexOf('--' + k)
  return i >= 0 && !!args.splice(i, 1)
}

import { SHIMMER } from './shimmer.js'

const many = args.includes('--rounds')
let tier = opt('gfx', opt('tier', 'low'))
let U = opt('url', 'https://joakimch.github.io/lost-in-deep-space/')
const only = (opt('only', '') || '').split(';').map(x => x.trim()).filter(Boolean)
const rounds = +opt('rounds', 3)
const set = opt('set', 'parts')
const serial = opt('serial', '')
const lamp = !flag('dark')
const sec = opt('sec', '')
const way = () => sec ? route(sec.split(',').map(Number)) : route()
let [cmd = 'info', what] = args
const PORT = 9444
const /* never 9333: that is the computer's test browser, which once took over a tab on the phone through this link */ here =
  f => readFileSync(new URL(f, import.meta.url), 'utf8')
const wait = ms => new Promise(r => setTimeout(r, ms))
const adb = (...a) => execFileSync('adb', [...(serial ? ['-s', serial] : []), ...a], { maxBuffer: 5e7 })
const sh = s => adb('shell', s).toString().trim()
let others = 0 // tabs of anything else. Only counted: what they are is nobody's business here
// at any of its addresses: two builds in two folders once meant two tabs, side by side
const ours = u =>
  u.startsWith(U) || u.startsWith('https://joakimch.github.io/lost-in-deep-space/') ||
  /^http:\/\/localhost:\d+\//.test(u)

// null: no answer, which is not the same as no tab
const tabs = async () => {
  try {
    const all = (await (await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(4000) })).json())
      .filter(x => x.type === 'page')
    const mine = all.filter(x => ours(x.url))
    others = all.length - mine.length
    return mine
  } catch {
    return null
  }
}

const state = () =>
  sh(
    'echo "heat $(dumpsys battery | grep "^  temperature" | tr -dc 0-9), battery $(dumpsys battery | grep "^  level" | tr -dc 0-9)%, power saving $(settings get global low_power)"'
  )

const saving = () => sh('settings get global low_power')
const began = saving()
let ws
let id = 0
const W = new Map()

const send = (method, params = {}) =>
  new Promise(r => {
    W.set(++id, r)
    ws.send(JSON.stringify({ id, method, params }))
  })

const ev = async s => {
  const r = await send('Runtime.evaluate', { expression: `(async()=>{${s}})()`, awaitPromise: true,
    returnByValue: true })
  if (r.result?.exceptionDetails) {
    throw new Error(
      JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails).slice(0, 600)
    )
  }
  return r.result?.result?.value
}

async function connect(open) {
  adb('forward', `tcp:${PORT}`, 'localabstract:chrome_devtools_remote')
  let L = await tabs()
  for (let i = 0; i < 5 && !L; i++) {
    await wait(700)
    L = await tabs()
  }
  // owner, 2026-12-27
  const alone = () => {
    if (L?.length > 1) throw new Error(L.length + ' tabs with the game: close all but one')
    if (others && !['info', 'back', 'eval'].includes(cmd)) {
      throw new Error(
        `${others} other tab${
          others > 1 ? 's' : ''
        } open in the browser: close all but the game's, or the numbers cannot be trusted`
      )
    }
  }
  // opening a tab blindly could make a second one
  alone()
  if (!L && sh('pidof com.brave.browser || true')) {
    throw new Error('the browser runs but does not answer: try again')
  }
  if (!L?.length && open) {
    sh(`am start -a android.intent.action.VIEW -d '${U}' com.brave.browser`)
    for (let i = 0; i < 20 && !L?.length; i++) {
      await wait(1000)
      L = await tabs()
    }
    alone()
  }
  if (!L?.length) {
    throw new Error('the game is not open on the phone (node tools/phone/phone.mjs open)')
  }
  ws = new WebSocket(L[0].webSocketDebuggerUrl)
  await new Promise((a, b) => {
    ws.onopen = a
    ws.onerror = b
  })
  ws.onclose = () => {
    console.log('FAIL the link to the tab broke off (page closed, or the wifi)')
    process.exit(1)
  }
  ws.onmessage = m => {
    const d = JSON.parse(m.data)
    W.get(d.id)?.(d)
  }
}

// the test page, with a stopwatch round every pass and the surface shader's pipelines remembered
async function test(again) {
  const tag = Date.now()
  await connect(true)
  await send('Page.enable')
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__tag=${tag};` + here('../bench/inject.js') + '\n;' + here('./swap.js')
  })
  await send('Page.navigate', {
    url:
      `${U}?test&gfx=${tier}&fresh=${tag}` /* or the browser hands out the page it kept, up to ten minutes after a new build */
  })
  for (let i = 0; i < 100; i++) {
    await wait(300)
    if (await ev(`return window.__tag===${tag} && !!window.G && !!window.__T?.dev`).catch(() => 0)) {
      break
    } /* the new page, not the one before it */
  }
  if (!await ev(`return window.__tag===${tag} && !!window.G`).catch(() => 0)) {
    ws.onclose = null
    ws.close()
    if (again) throw new Error('the game does not start in the tab')
    return test(true)
  } /* a page that got stuck while loading over the wifi */
  await ev(here('./page.js'))
}

// src/render/lib.js as it is in this folder, put into the published page's shader
const mine = async () => {
  const L = await import('../../src/render/lib.js')
  const { look } = (await import('../../src/looks/today.js')).TODAY
  const [plain, full] = L.surfaceShaders(look, false)
  return { small: [L.SMALL(0, 0), L.SMALL(1, 0), L.SMALL(1, 1)], plain, full, wet: L.uber(look, false, true) }
}

const go = k => ev(`return await goto('${k}', ${lamp})`)

// a dark or locked phone draws nothing, and every measurement would hang. The tool never unlocks it: that is for the
// owner
const shut = () =>
  /mWakefulness=(Asleep|Dozing|Dreaming)/.test(sh('dumpsys power | grep mWakefulness='))
    ? 'dark'
    : /\(current\).*deviceLocked=1/.test(
        sh('dumpsys trust')
      ) /* of the user in front: a tablet may have a second one, locked */ ||
        /isKeyguardShowing=true/.test(sh('dumpsys window | grep isKeyguardShowing'))
    ? 'locked'
    : ''

const watch = () => {
  const w = shut()
  if (w) {
    console.log(`FAIL the phone is ${w}: unlock it and run this again`)
    process.exit(1)
  }
}

try {
  if (!['info', 'help', '', undefined].includes(cmd)) {
    watch()
    setInterval(watch, 20000).unref()
  }
  if (cmd === 'info') {
    console.log(
      sh(
        'echo "$(getprop ro.product.model), Android $(getprop ro.build.version.release), $(getprop ro.board.platform) $(getprop ro.hardware.egl)"'
      )
    )
    console.log(state())
    if (await connect(false).then(() => 1, () => 0)) {
      console.log(
        JSON.stringify(
          await ev(
            'const a=await navigator.gpu?.requestAdapter(), g=window.erebos; return {features:[...a?.features||[]].filter(x=>/f16|time|subgroups$/.test(x)),view:[innerWidth,innerHeight,devicePixelRatio],tier:g?.R.tier,size:g?.R.size}'
          )
        )
      )
    }
  } else if (cmd === 'open') {
    await connect(true)
    console.log('open')
  } else if (cmd === 'shot') {
    const f = what || '.bench/phone.png'
    writeFileSync(f, adb('exec-out', 'screencap', '-p'))
    console.log(f)
  } else if (cmd === 'try') {
    const f = args.find(x => x.endsWith('.js'))
    await test()
    const r = await ev(readFileSync(f, 'utf8'))
    console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1))
    console.log(state())
  } else if (cmd === 'eval') {
    await connect(false)
    console.log(JSON.stringify(await ev(readFileSync(what, 'utf8')), null, 1))
  } else if (cmd === 'hitches') {
    if (what === 'free') {
      await connect(false)
    } else {
      await test()
      await ev(here('../bench/walk.js') + `;window.__route=${JSON.stringify(way())};`)
    }
    console.log([await ev(here('./hitches.js'))].flat().join('\n'))
  } else if (cmd === 'back') {
    await connect(false)
    await ev(`location.href='${U}'`)
    console.log('back')
  } else if (cmd === 'passes') {
    await test()
    for (const k of (what || 'corridor').split(',')) {
      console.log(k, JSON.stringify(await go(k)))
      console.log(
        JSON.stringify(
          await ev(
            'const f=await meas(10); size(full*.5); await run(3); const h=await meas(6); size(full); await run(2); return {full:f,halfSize:{gpu:h.gpu,by:h.by.slice(0,2)}}'
          )
        )
      )
    }
  } // what the 3D models cost: the same view drawn smaller and smaller. What is left at a handful of dots is the triangles, whatever they look like
  else if (cmd === 'shapes') {
    await test()
    for (const k of (what || 'corridor,kitchen').split(',')) {
      console.log(k, JSON.stringify(await go(k)))
      console.log(
        JSON.stringify(
          await ev(
            `const O=[]; for(const s of [full,full/2,full/4,full/12,full]){ size(s); await run(4); const m=await meas(9); O.push(G.renderer.size.join('x')+': '+m.by.slice(0,4).join(', ')+' | all '+m.gpu+', processor '+m.cpu) } return O`
          ),
          null,
          1
        )
      )
    }
  } else if (cmd === 'pics') {
    await test()
    const n = new URL(U).pathname.split('/').filter(Boolean).pop()
    for (const k of what.split(',')) {
      if (await go(k) === 'none') {
        console.log('no', k)
        continue
      }
      await ev('await run(45); await idle(); return 1')
      await wait(200)
      writeFileSync(`.bench/pic_${k}_${n}.png`, adb('exec-out', 'screencap', '-p'))
    }
  } // things thinner than a dot come and go with every step: a still picture hides that
  else if (cmd === 'shimmer') {
    await test()
    mkdirSync('.bench/shimmer', { recursive: true })
    for (const k of what.split(',')) {
      const r = await go(k).catch(e => 'none ' + e.message.slice(0, 80))
      if (typeof r === 'string' && r.startsWith('none')) {
        console.log('no', k, r)
        continue
      }
      for (let i = 0; i < +opt('views', 2); i++) {
        await ev(
          `G.player.yaw+=${i ? -.9 : .45}; G.player.pitch=${i % 2 ? .1 : -.08}; await run(45); await idle(); return 1`
        )
        const { u, n, black, at } = await ev(SHIMMER)
        console.log(k, i,
          n.toFixed(2) + ' in a thousand blink per step, ' + black.toFixed(2) + ' are dark cracks, worst at',
          at.join(' '))
        writeFileSync(`.bench/shimmer/${k}_${i}.png`, Buffer.from(u.split(',')[1], 'base64'))
      }
    }
  } // rooms with every lamp out, at three places of the slider for dark rooms: .bench/tour/<room>_dark<n>.png. His own setting is left alone
  else if (cmd === 'dark') {
    await test()
    mkdirSync('.bench/tour', { recursive: true })
    for (const k of what.split(',')) {
      console.log(k, JSON.stringify(await go(k)))
      for (const v of [1, .5, 0]) {
        await ev(
          `const g=G.game||window.erebos; Object.defineProperty(g.ui.opts,'dusk',{configurable:true,get:()=>${v}}); for(const d of g.world.rooms.values())for(const l of d.lampsW)l.s=0; g.lampOn=false; await run(60); g.eye=undefined; await run(40); await idle(); const E=g.renderer.env; return 'slider '+g.ui.opts.dusk+', eyes '+g.eye.toFixed(2)+', exposure '+E.exposure.toFixed(2)+', light from nowhere '+E.amb.toFixed(4)+', picture '+(g.renderer.brightness??0).toFixed(4)`
        ).then(s => console.log(' ', s))
        await wait(150)
        writeFileSync(`.bench/tour/${k}_dark${v}.png`, adb('exec-out', 'screencap', '-p'))
      }
    }
  } // to judge how it looks: each room from where one comes in, and turned round twice
  else if (cmd === 'tour') {
    await test()
    mkdirSync('.bench/tour', { recursive: true })
    for (const k of what.split(',')) {
      const r = await go(k).catch(e => 'none ' + e.message.slice(0, 80))
      if (typeof r === 'string' && r.startsWith('none')) {
        console.log('no', k, r)
        continue
      }
      console.log(k, JSON.stringify(r))
      for (let i = 0; i < +opt('views', 3); i++) {
        await ev(
          `${i ? 'G.player.yaw+=2.1;' : ''} G.player.pitch=${i === 1 ? -.35 : -.08}; await run(${
            i ? 40 : 50
          }); await idle(); return 1`
        )
        await wait(150)
        writeFileSync(`.bench/tour/${k}_${i}.png`, adb('exec-out', 'screencap', '-p'))
      }
    }
  } else if (cmd === 'walk') {
    await test()
    console.log(JSON.stringify(await go('corridor')))
    console.log(JSON.stringify(await ev(`return await walk(${lamp})`)))
  } else if (cmd === 'profile') { // where the processor's time goes during the walk, by function
    await test()
    await ev(here('../bench/walk.js'))
    await send('Profiler.enable')
    await send('Profiler.setSamplingInterval', { interval: 1000 })
    await send('Profiler.start')
    const r = await ev(`return await __walk(${JSON.stringify(way())}, ${lamp})`)
    const { profile: P } = (await send('Profiler.stop')).result
    const self = {}
    const N = new Map(P.nodes.map(n => [n.id, n]))
    const up = new Map()
    for (const n of P.nodes) {
      for (const c of n.children || []) up.set(c, n.id)
    }
    const name = n => n.callFrame.functionName || `(${n.callFrame.lineNumber}:${n.callFrame.columnNumber})`
    const total = {}
    const dt = P.timeDeltas
    P.samples.forEach((id, i) => {
      const ms = dt[i] / 1000
      const seen = new Set()
      self[name(N.get(id))] = (self[name(N.get(id))] || 0) + ms
      for (let k = id; k; k = up.get(k)) {
        const q = name(N.get(k))
        if (!seen.has(q)) {
          seen.add(q)
          total[q] = (total[q] || 0) + ms
        }
      }
    })
    const top = (o, n) =>
      Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${(v / r.steps).toFixed(2)} ${k}`)
        .join(', ')
    console.log(JSON.stringify(r))
    console.log('ms a picture, by itself:', top(self, 40))
    console.log('with what it calls:', top(total, 60))
    // by source file
    {
      const of = new Map()
      const own = {}
      const all = {}
      const file = n => {
        const f = n.callFrame.url
        return !f ? '(browser)' : f.includes('/src/') ? f.split('/src/')[1] : '(tool)'
      }
      for (const n of P.nodes) of.set(n.id, file(n))
      P.samples.forEach((id, i) => {
        const ms = dt[i] / 1000
        const nm = name(N.get(id))
        if (/idle|program/.test(nm)) return
        const seen = new Set()
        let first = 1
        for (let k = id; k; k = up.get(k)) {
          const f = of.get(k)
          if (first && f !== '(browser)') {
            own[f] = (own[f] || 0) + ms
            first = 0
          }
          if (!seen.has(f)) {
            seen.add(f)
            all[f] = (all[f] || 0) + ms
          }
        }
      })
      const place = {}
      const whole = {}
      const spot = new Map()
      for (const n of P.nodes) {
        const f = of.get(n.id)
        if (f[0] === '(') continue
        spot.set(n.id, `${f}:${n.callFrame.lineNumber + 1}:${n.callFrame.columnNumber + 1}`)
      }
      P.samples.forEach((id, i) => {
        const ms = dt[i] / 1000
        const k0 = spot.get(id)
        const seen = new Set()
        if (k0) place[k0] = (place[k0] || 0) + ms
        for (let k = id; k; k = up.get(k)) {
          const q = spot.get(k)
          if (q && !seen.has(q)) {
            seen.add(q)
            whole[q] = (whole[q] || 0) + ms
          }
        }
      })
      console.log('by place, itself only:', top(place, 30))
      console.log('by place, with what it calls:', top(whole, 110))
      console.log('by file, itself and the browser calls it makes:', top(own, 45))
      console.log('by file, with what it calls:', top(all, 45))
    }
  } // settings against --gfx, on a device that gets slower as it warms up: base, one, base, the next, base ... Each is held against the two base runs around it
  else if (cmd === 'versus') {
    const steps = +opt('steps', 420)
    const run = async g => {
      tier = g
      await test()
      await ev(here('../bench/walk.js'))
      const r = await ev(`return await __walk(${JSON.stringify(way())}, ${lamp}, ${steps})`)
      ws.onclose = null
      ws.close()
      if (r.err) throw new Error(String(r.err))
      return r
    }
    const base = tier
    const mean = r => 1000 / r.fps
    let a = await run(base)
    console.log('base', a.fps, a.cpu[0])
    for (const x of what.split(';')) {
      const r = await run(base + ',' + x)
      const b = await run(base)
      const m = (mean(a) + mean(b)) / 2
      console.log(x.padEnd(14), 'pictures a second', String(r.fps).padStart(5), `(base ${a.fps}, ${b.fps})`,
        'ms a picture', (mean(r) - m).toFixed(1).padStart(5), 'processor',
        (r.cpu[0] - (a.cpu[0] + b.cpu[0]) / 2).toFixed(1).padStart(5))
      a = b
    }
  } // one pair, enough walks to be sure. A B B A A B B A ...: a device that slowly warms up then treats both alike. Verdict by trying every way of dealing the walks to two heaps
  else if (cmd === 'duel') {
    const S = [what, args[2]]
    if (S[1] === undefined) {
      throw new Error('duel needs two: settings ("" for --gfx as it is), or addresses')
    }
    const n = many ? rounds : 5
    const live = flag('live')
    const steps = +opt('steps', 420)
    const base = tier
    const home = U
    const got = [[], []]
    if (n < 4) console.log('fewer than 4 walks each can never be sure')
    const run = async x => {
      const there = /^https?:/.test(x)
      U = there ? x : home
      tier = there || !x ? base : base + ',' + x
      await test()
      await ev(here('../bench/walk.js'))
      const r = await ev(`return await __walk(${JSON.stringify(way())}, ${lamp}, ${steps}, ${live})`)
      ws.onclose = null
      ws.close()
      if (r.err) throw new Error(String(r.err))
      return { ms: 1000 / r.fps, late: r.late[1], worst: r.gap[2], load: r.load }
    }
    await run(S[0])
    console.log('first walk thrown away')
    for (let i = 0; i < n * 2; i++) {
      const k = [0, 1, 1, 0][i % 4]
      const q = await run(S[k])
      got[k].push(q)
      console.log('AB'[k], (1000 / q.ms).toFixed(1).padStart(5), 'pictures a second,', String(q.late).padStart(3),
        'over 50 ms, longest', q.worst, '| rooms', JSON.stringify(q.load), '|', state())
    }
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length
    const chance = f => {
      const a = got.flat().map(f)
      const d = Math.abs(mean(a.slice(0, n)) - mean(a.slice(n)))
      let all = 0
      let as = 0
      for (let m = 0; m < 1 << 2 * n; m++) {
        let c = 0
        let x = 0
        let y = 0
        for (let i = 0; i < 2 * n; i++) {
          if (m >> i & 1) {
            c++
            x += a[i]
          } else {
            y += a[i]
          }
        }
        if (c === n) {
          all++
          if (Math.abs(x - y) / n >= d - 1e-9) as++
        }
      }
      return as / all
    }
    for (const [t, f] of [['ms a picture', q => q.ms], ['over 50 ms', q => q.late]]) {
      const [a, b] = got.map(g => mean(g.map(f)))
      const c = chance(f)
      console.log(t.padEnd(13), `A ${a.toFixed(1)}, B ${b.toFixed(1)}, B - A ${(b - a).toFixed(1)}:`,
        c < .05 ? 'a real difference' : 'no difference one can be sure of',
        `(by luck alone in ${(c * 100).toFixed(0)}% of cases)`)
    }
  } else if (cmd === 'lab') {
    const builds = [what || U, args[2]].filter(Boolean)
    const times = builds.map(() => [])
    await connect(true)
    const run = async build => {
      await send('Page.navigate', { url: `${build}texture-lab.html?gfx=${tier}&fresh=${Date.now()}` })
      for (let i = 0; i < 200; i++) {
        await wait(500)
        const ready = `return location.href.startsWith('${build}') && !!window.textureLab && !textureLab.busy`
        if (await ev(ready).catch(() => false)) break
      }
      return ev('await textureLab.standard(); return textureLab.state.standard')
    }
    await run(builds[0])
    console.log('first round thrown away')
    for (let i = 0; i < rounds * builds.length; i++) {
      const which = builds.length > 1 ? [0, 1, 1, 0][i % 4] : 0
      const views = await run(builds[which])
      times[which].push(views)
      console.log('AB'[which], views.map(({ ms }) => ms.toFixed(1).padStart(6)).join(''), '|', state())
    }
    const middle = numbers => [...numbers].sort((a, b) => a - b)[numbers.length >> 1]
    times[0][0].forEach(({ name }, i) =>
      console.log(name.padEnd(26), times.map(all =>
        middle(all.map(views => views[i].ms)).toFixed(1).padStart(7)
      ).join(''))
    )
  } else if (cmd === 'features') {
    for (const k of (what || 'glass,pods,cloud,holes,hatch,blast,bridge,shot').split(',')) {
      await test()
      console.log(await ev(`const WHAT=${JSON.stringify(k.trim())};` + here('./features.js')))
    }
    console.log(state())
  } // several builds (addresses) or settings on the walk, forwards and backwards. The first walk of each is thrown away: a build the browser has never seen is slower the first time
  else if (cmd === 'rally') {
    const S = what.split(';')
    const base = tier
    const home = U
    const got = S.map(() => [])
    const steps = +opt('steps', 420)
    const n = many ? rounds : 5
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length
    const run = async x => {
      const there = /^https?:/.test(x)
      U = there ? x : home
      tier = there || !x ? base : base + ',' + x
      await test()
      await ev(here('../bench/walk.js'))
      const r = await ev(`return await __walk(${JSON.stringify(way())}, ${lamp}, ${steps})`)
      ws.onclose = null
      ws.close()
      if (r.err) throw new Error(String(r.err))
      return { ms: 1000 / r.fps, late: r.late[1], cpu: r.cpu[0] }
    }
    for (const x of S) await run(x)
    for (let i = 0; i < n; i++) {
      const o = S.map((_, k) => k)
      for (const k of i % 2 ? o.reverse() : o) got[k].push(await run(S[k]))
      console.log('round', i + 1, got.map(g => g.at(-1).ms.toFixed(1)).join('  '), '|', state())
    }
    S.forEach((x, k) =>
      console.log(x.padEnd(40), 'ms a picture', mean(got[k].map(q => q.ms)).toFixed(1), 'middle', [...got[k].map(q =>
        q.ms
      )].sort((a, b) => a - b)[n >> 1].toFixed(1), 'over 50 ms', mean(got[k].map(q => q.late)).toFixed(1), 'processor',
        mean(got[k].map(q => q.cpu)).toFixed(1))
    )
  } else if (cmd === 'loads') {
    const A = args.slice(2)
    const S = A.length ? [A[0], A[1], A[1], A[0]] : [U]
    const got = {}
    const ids = (await import('../../src/ship/layout.js')).layout(...what.split(',').map(Number)).rooms.filter(r =>
      !/ladder|lift|duct/.test(r.type)
    ).map(r => r.id)
    for (const x of S) {
      U = x
      await test()
      const r = await ev(
        `const w=G.world,q=w.workers[0],old=w.receive,ids=${
          JSON.stringify(ids)
        },O=[]; for(let i=0;i<200&&(w.pending.size||w.workers.some(q=>q.busy));i++) await run(1); const one=id=>new Promise(ok=>{const t=performance.now(); w.receive=()=>ok(performance.now()-t); q.postMessage([id,w.R.t.density,'',w.R.t.low])}); try{ for(const id of ids.slice(0,12)) await one(id); for(const id of ids) O.push(+(await one(id)).toFixed(1)) } finally { w.receive=old } return O`
      )
      ws.onclose = null
      ws.close()
      ;(got[x] ??= []).push(r)
      const s = [...r].sort((a, b) => a - b)
      console.log(x, r.length + ' rooms, ms each: average', (s.reduce((a, b) => a + b) / s.length).toFixed(1),
        'half under', s[s.length >> 1], 'longest', s.slice(-3).join(' '), '|', state())
    }
    if (A.length) {
      ids.map((id, i) => [id, ...A.map(x => Math.min(...got[x].map(r => r[i])))]).sort((a, b) =>
        b[2] - b[1] - a[2] + a[1]
      ).slice(0, 6).forEach(x => console.log('most added', ...x))
    }
  } else if (cmd === 'route') {
    const live = flag('live')
    await test()
    await ev(here('../bench/walk.js'))
    const { rooms, going, seen, ...r } = await ev(
      `return await __walk(${JSON.stringify(way())}, ${lamp}, 1e9, ${live})`
    )
    console.log('in loaded rooms', JSON.stringify(rooms))
    console.log('on the way     ', JSON.stringify(going))
    console.log('all            ', JSON.stringify(r))
  } else if (['shader', 'compile', 'look'].includes(cmd)) {
    await test()
    if (cmd !== 'compile') console.log(JSON.stringify(await go(what || 'corridor')))
    const m = await ev(
      `const SET='${set}', MINE=${JSON.stringify(set === 'mine' ? await mine() : null)};` + here('./edits.js') +
        `; __P.check=${cmd === 'compile'}; const only=${
          JSON.stringify(only)
        }; for(const k in E) if(!only.length||only.includes(k)) await __P.make(G.renderer.device,k,E[k]); return __P.err`
    )
    for (const e of m) console.log('NOT TRIED', e)
    if (cmd === 'compile') {
      console.log('compiled:', await ev('return Object.keys(__P.made).join(", ")'))
      cmd = 'done'
    } else if (cmd === 'look') {
      const K = await ev('return Object.keys(__P.made)')
      const snap = async (v, f) => {
        await ev(`__P.v=${JSON.stringify(v)}; await run(8); await idle(); return 1`)
        await wait(250)
        writeFileSync(f, adb('exec-out', 'screencap', '-p'))
        console.log(f, v || 'today')
      }
      await ev('await run(40)')
      await snap(null, '.bench/look_a.png')
      await snap(null, '.bench/look_b.png')
      for (const [i, k] of K.entries()) await snap(k, `.bench/look_${i}.png`)
    } else {
      const r = await ev(`return await turns(${rounds})`)
      if (r.err) {
        throw new Error('nothing below can be trusted: ' + r.err.slice(0, 2).join(' '))
      }
      console.log('as it is (ms, lowest, highest)', ...r.base)
      for (const [k, d, all] of r.O) console.log(String(d).padStart(7), k, JSON.stringify(all))
    }
  } else {
    console.log(here('./phone.mjs').split('\n').filter(l => l.startsWith('//')).join('\n'))
  }
  if (!['info', 'shot'].includes(cmd)) console.log(state())
  if (saving() !== began) console.log('POWER SAVING CHANGED DURING THIS RUN: do it again')
} catch (e) {
  console.log('FAIL', e.message)
  process.exitCode = 1
} finally {
  try {
    adb('forward', '--remove', `tcp:${PORT}`)
  } catch {}
  process.exit()
}
