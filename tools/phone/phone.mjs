// Measures the published game on a real phone, connected with adb (cable or wifi) and unlocked. Only the game's own tab is ever touched, and there is only ever one.
//   npm run phone -- open                      opens the game in Brave on the phone, or finds the tab it is in
//   npm run phone -- info                      model, battery, heat, power saving, what its WebGPU can do
//   npm run phone -- shot [file.png]           picture of the screen
//   npm run phone -- eval file.js              runs a snippet in the tab as it is (window.erebos is the game)
//   npm run phone -- passes corridor,kitchen   graphics time per pass at full size, and the scene at half size
//   npm run phone -- shapes corridor,kitchen   what the 3D models cost: the same view drawn smaller and smaller
//   npm run phone -- pics pool,kitchen        a picture of each room, .bench/pic_<room>_<build>.png
//   npm run phone -- tour cryo,kitchen       three views of each room for judging the looks, .bench/tour/<room>_<n>.png (--views 5)
//   npm run phone -- walk                      walks the length of a corridor: pictures a second
//   npm run phone -- shader corridor           versions of the surface shader (edits.js) by turns with today's, in the same view
//   npm run phone -- route                     the fixed walk (tools/bench/route.mjs): the same rooms, animals and pictures every time. Compare settings with --gfx old,sharp:50. --live: without waiting for the workers, as in the real game
//   npm run phone -- versus "sharp:50;edge:on" --gfx old   settings one by one on that walk, each between two runs of --gfx itself, since a warm device gets slower. --steps 420: how much of the walk
//   npm run phone -- duel "edge:on" "edge:soft" --gfx old   is there a difference at all? Two settings, or two builds (two addresses), five walks each in the order A B B A, after one that is thrown away. --live: workers not waited for. About 9 minutes
//   npm run phone -- profile                   the same walk: which functions the processor spends its time in
//   npm run phone -- hitches [free]            the same walk (free: 30 s from where he stands, press start first): the late pictures and what took the time
//   npm run phone -- compile --set special   only tries whether those versions compile
//   npm run phone -- look corridor --set special the same view with each version, twice with today's (a and b differ by film grain alone)
//   npm run phone -- back                      back to the ordinary game
// Options: --dark (flashlight off), --set parts|noise|special|dirt|small|relief|mine (which versions, edits.js), --only "no fog;no moss", --rounds 5, --tier medium, --url http://localhost:5173/ (with adb reverse), --serial <device>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { route } from '../bench/route.mjs'
let args = process.argv.slice(2); const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1] }, flag = k => { const i = args.indexOf('--' + k); return i >= 0 && !!args.splice(i, 1) }
const many = args.includes('--rounds'); let tier = opt('gfx', opt('tier', 'low'))
let U = opt('url', 'https://joakimch.github.io/lost-in-deep-space/'); const only = (opt('only', '') || '').split(";").map(x => x.trim()).filter(Boolean), rounds = +opt('rounds', 3), set = opt('set', 'parts'), serial = opt('serial', ''), lamp = !flag('dark'); let [cmd = 'info', what] = args
const PORT = 9444, /* never 9333: that is the computer's test browser, which once took over a tab on the phone through this link */ here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), wait = ms => new Promise(r => setTimeout(r, ms))
const adb = (...a) => execFileSync('adb', [...(serial ? ['-s', serial] : []), ...a], { maxBuffer: 5e7 }), sh = s => adb('shell', s).toString().trim()
let others = 0 // tabs of anything else. Only counted: what they are is nobody's business here
const ours = u => u.startsWith(U) || u.startsWith('https://joakimch.github.io/lost-in-deep-space/') || /^http:\/\/localhost:\d+\//.test(u) // at any of its addresses: two builds in two folders once meant two tabs, side by side
const tabs = async () => { try { const all = (await (await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(4000) })).json()).filter(x => x.type === 'page'), mine = all.filter(x => ours(x.url)); others = all.length - mine.length; return mine } catch { return null } } // null: no answer, which is not the same as no tab
const state = () => sh('echo "heat $(dumpsys battery | grep "^  temperature" | tr -dc 0-9), battery $(dumpsys battery | grep "^  level" | tr -dc 0-9)%, power saving $(settings get global low_power)"')
const saving = () => sh('settings get global low_power'), began = saving()
let ws, id = 0; const W = new Map()
const send = (method, params = {}) => new Promise(r => { W.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
const ev = async s => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${s}})()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value }
async function connect(open) {
  adb('forward', `tcp:${PORT}`, 'localabstract:chrome_devtools_remote'); let L = await tabs(); for (let i = 0; i < 5 && !L; i++) { await wait(700); L = await tabs() }
  const alone = () => { if (L?.length > 1) throw new Error(L.length + ' tabs with the game: close all but one'); if (others && !['info', 'back', 'eval'].includes(cmd)) throw new Error(`${others} other tab${others > 1 ? 's' : ''} open in the browser: close all but the game's, or the numbers cannot be trusted`) } // owner, 2026-12-27
  alone(); if (!L && sh('pidof com.brave.browser || true')) throw new Error('the browser runs but does not answer: try again') // opening a tab blindly could make a second one
  if (!L?.length && open) { sh(`am start -a android.intent.action.VIEW -d '${U}' com.brave.browser`); for (let i = 0; i < 20 && !L?.length; i++) { await wait(1000); L = await tabs() } alone() }
  if (!L?.length) throw new Error('the game is not open on the phone (npm run phone -- open)')
  ws = new WebSocket(L[0].webSocketDebuggerUrl); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b }); ws.onclose = () => { console.log('FAIL the link to the tab broke off (page closed, or the wifi)'); process.exit(1) }; ws.onmessage = m => { const d = JSON.parse(m.data); W.get(d.id)?.(d) }
}
// the test page, with a stopwatch round every pass and the surface shader's pipelines remembered
async function test(again) {
  const tag = Date.now(); await connect(true); await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__tag=${tag};` + here('../bench/inject.js') + '\n;' + here('./swap.js') }); await send('Page.navigate', { url: `${U}?test&gfx=${tier}` })
  for (let i = 0; i < 100; i++) { await wait(300); if (await ev(`return window.__tag===${tag} && !!window.G && !!window.__T?.dev`).catch(() => 0)) break /* the new page, not the one before it */ } if (!await ev(`return window.__tag===${tag} && !!window.G`).catch(() => 0)) { ws.onclose = null; ws.close(); if (again) throw new Error('the game does not start in the tab'); return test(true) } /* a page that got stuck while loading over the wifi */ await ev(here('./page.js'))
}
// src/render/lib.js as it is in this folder, put into the published page's shader
const mine = async () => { const L = await import('../../src/render/lib.js'); return { small: [L.SMALL(0, 0), L.SMALL(1, 0), L.SMALL(1, 1)], plain: L.PLAIN, wet: L.uber(false, true), full: L.FULL } }
const go = k => ev(`return await goto('${k}', ${lamp})`)
// a dark or locked phone draws nothing, and every measurement would hang. The tool never unlocks it: that is for the owner
const shut = () => /mWakefulness=(Asleep|Dozing|Dreaming)/.test(sh('dumpsys power | grep mWakefulness=')) ? 'dark' : /\(current\).*deviceLocked=1/.test(sh('dumpsys trust')) /* of the user in front: a tablet may have a second one, locked */ || /isKeyguardShowing=true/.test(sh('dumpsys window | grep isKeyguardShowing')) ? 'locked' : ''
const watch = () => { const w = shut(); if (w) { console.log(`FAIL the phone is ${w}: unlock it and run this again`); process.exit(1) } }
try {
  if (!['info', 'help', '', undefined].includes(cmd)) { watch(); setInterval(watch, 20000).unref() }
  if (cmd === 'info') { console.log(sh('echo "$(getprop ro.product.model), Android $(getprop ro.build.version.release), $(getprop ro.board.platform) $(getprop ro.hardware.egl)"')); console.log(state()); if (await connect(false).then(() => 1, () => 0)) console.log(JSON.stringify(await ev('const a=await navigator.gpu?.requestAdapter(), g=window.erebos; return {features:[...a?.features||[]].filter(x=>/f16|time|subgroups$/.test(x)),view:[innerWidth,innerHeight,devicePixelRatio],tier:g?.R.tier,size:g?.R.size}'))) }
  else if (cmd === 'open') { await connect(true); console.log('open'); }
  else if (cmd === 'shot') { const f = what || '.bench/phone.png'; writeFileSync(f, adb('exec-out', 'screencap', '-p')); console.log(f) }
  else if (cmd === 'eval') { await connect(false); console.log(JSON.stringify(await ev(readFileSync(what, 'utf8')), null, 1)) }
  else if (cmd === 'hitches') { if (what === 'free') await connect(false); else { await test(); await ev(here('../bench/walk.js') + `;window.__route=${JSON.stringify(route())};`) } console.log([await ev(here('./hitches.js'))].flat().join('\n')) }
  else if (cmd === 'back') { await connect(false); await ev(`location.href='${U}'`); console.log('back') }
  else if (cmd === 'passes') { await test(); for (const k of (what || 'corridor').split(',')) { console.log(k, JSON.stringify(await go(k))); console.log(JSON.stringify(await ev('const f=await meas(10); size(full*.5); await run(3); const h=await meas(6); size(full); await run(2); return {full:f,halfSize:{gpu:h.gpu,by:h.by.slice(0,2)}}'))) } }
  else if (cmd === 'shapes') { // what the 3D models cost: the same view drawn smaller and smaller. What is left at a handful of dots is the triangles, whatever they look like
    await test(); for (const k of (what || 'corridor,kitchen').split(',')) { console.log(k, JSON.stringify(await go(k))); console.log(JSON.stringify(await ev(`const O=[]; for(const s of [full,full/2,full/4,full/12,full]){ size(s); await run(4); const m=await meas(9); O.push(G.R.size.join('x')+': '+m.by.slice(0,4).join(', ')+' | all '+m.gpu+', processor '+m.cpu) } return O`), null, 1)) } }
  else if (cmd === 'pics') { await test(); const n = new URL(U).pathname.split('/').filter(Boolean).pop(); for (const k of what.split(',')) { if (await go(k) === 'none') { console.log('no', k); continue } await ev('await run(45); await idle(); return 1'); await wait(200); writeFileSync(`.bench/pic_${k}_${n}.png`, adb('exec-out', 'screencap', '-p')) } }
  else if (cmd === 'tour') { // to judge how it looks: each room from where one comes in, and turned round twice
    await test(); mkdirSync('.bench/tour', { recursive: true }); for (const k of what.split(',')) { const r = await go(k).catch(e => 'none ' + e.message.slice(0, 80)); if (typeof r === 'string' && r.startsWith('none')) { console.log('no', k, r); continue } console.log(k, JSON.stringify(r)); for (let i = 0; i < +opt('views', 3); i++) { await ev(`${i ? 'G.pl.yaw+=2.1;' : ''} G.pl.pitch=${i === 1 ? -.35 : -.08}; await run(${i ? 40 : 50}); await idle(); return 1`); await wait(150); writeFileSync(`.bench/tour/${k}_${i}.png`, adb('exec-out', 'screencap', '-p')) } } }
  else if (cmd === 'walk') { await test(); console.log(JSON.stringify(await go('corridor'))); console.log(JSON.stringify(await ev(`return await walk(${lamp})`))) }
  else if (cmd === 'profile') { // where the processor's time goes during the walk, by function
    await test(); await ev(here('../bench/walk.js')); await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 1000 }); await send('Profiler.start'); const r = await ev(`return await __walk(${JSON.stringify(route())}, ${lamp})`), { profile: P } = (await send('Profiler.stop')).result
    const self = {}, N = new Map(P.nodes.map(n => [n.id, n])), up = new Map(); for (const n of P.nodes) for (const c of n.children || []) up.set(c, n.id); const name = n => n.callFrame.functionName || `(${n.callFrame.lineNumber}:${n.callFrame.columnNumber})`, total = {}, dt = P.timeDeltas
    P.samples.forEach((id, i) => { const ms = dt[i] / 1000, seen = new Set(); self[name(N.get(id))] = (self[name(N.get(id))] || 0) + ms; for (let k = id; k; k = up.get(k)) { const q = name(N.get(k)); if (!seen.has(q)) { seen.add(q); total[q] = (total[q] || 0) + ms } } })
    const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${(v / r.steps).toFixed(2)} ${k}`).join(', '); console.log(JSON.stringify(r)); console.log('ms a picture, by itself:', top(self, 40)); console.log('with what it calls:', top(total, 60))
    const map = opt('map', ''); if (map) { /* by source file: npx vite build --sourcemap hidden --outDir X, serve X, and give --map X/assets/main-....js.map */
      const { SourceMap } = await import('node:module'), M = new SourceMap(JSON.parse(readFileSync(map, 'utf8'))), of = new Map(), own = {}, all = {}
      const file = n => { const f = n.callFrame; if (!/main-/.test(f.url)) return f.url ? '(tool)' : '(browser)'; const e = M.findEntry(f.lineNumber, f.columnNumber).originalSource; return e ? e.replace(/^.*(src|node_modules)\//, '') : '(?)' }; for (const n of P.nodes) of.set(n.id, file(n))
      P.samples.forEach((id, i) => { const ms = dt[i] / 1000, nm = name(N.get(id)); if (/idle|program/.test(nm)) return; const seen = new Set(); let first = 1; for (let k = id; k; k = up.get(k)) { const f = of.get(k); if (first && f !== '(browser)') { own[f] = (own[f] || 0) + ms; first = 0 } if (!seen.has(f)) { seen.add(f); all[f] = (all[f] || 0) + ms } } })
      const place = {}; P.samples.forEach((id, i) => { const n = N.get(id), f = of.get(id); if (f[0] === '(') return; const e = M.findEntry(n.callFrame.lineNumber, n.callFrame.columnNumber), k = `${f}:${e.originalLine + 1}:${e.originalColumn + 1}`; place[k] = (place[k] || 0) + dt[i] / 1000 }); console.log('by place, itself only:', top(place, 30)); console.log('by file, itself and the browser calls it makes:', top(own, 45)); console.log('by file, with what it calls:', top(all, 45)) } }
  else if (cmd === 'versus') { // settings against --gfx, on a device that gets slower as it warms up: base, one, base, the next, base ... Each is held against the two base runs around it
    const steps = +opt('steps', 420), run = async g => { tier = g; await test(); await ev(here('../bench/walk.js')); const r = await ev(`return await __walk(${JSON.stringify(route())}, ${lamp}, ${steps})`); ws.onclose = null; ws.close(); if (r.err) throw new Error(String(r.err)); return r }, base = tier, mean = r => 1000 / r.fps
    let a = await run(base); console.log('base', a.fps, a.cpu[0]); for (const x of what.split(';')) { const r = await run(base + ',' + x), b = await run(base), m = (mean(a) + mean(b)) / 2; console.log(x.padEnd(14), 'pictures a second', String(r.fps).padStart(5), `(base ${a.fps}, ${b.fps})`, 'ms a picture', (mean(r) - m).toFixed(1).padStart(5), 'processor', (r.cpu[0] - (a.cpu[0] + b.cpu[0]) / 2).toFixed(1).padStart(5)); a = b } }
  else if (cmd === 'duel') { // one pair, enough walks to be sure. A B B A A B B A ...: a device that slowly warms up then treats both alike. Verdict by trying every way of dealing the walks to two heaps
    const S = [what, args[2]]; if (S[1] === undefined) throw new Error('duel needs two: settings ("" for --gfx as it is), or addresses'); const n = many ? rounds : 5, live = flag('live'), steps = +opt('steps', 420), base = tier, home = U, got = [[], []]; if (n < 4) console.log('fewer than 4 walks each can never be sure')
    const run = async x => { const there = /^https?:/.test(x); U = there ? x : home; tier = there || !x ? base : base + ',' + x; await test(); await ev(here('../bench/walk.js')); const r = await ev(`return await __walk(${JSON.stringify(route())}, ${lamp}, ${steps}, ${live})`); ws.onclose = null; ws.close(); if (r.err) throw new Error(String(r.err)); return { ms: 1000 / r.fps, late: r.late[1], worst: r.gap[2] } }
    await run(S[0]); console.log('first walk thrown away'); for (let i = 0; i < n * 2; i++) { const k = [0, 1, 1, 0][i % 4], q = await run(S[k]); got[k].push(q); console.log('AB'[k], (1000 / q.ms).toFixed(1).padStart(5), 'pictures a second,', String(q.late).padStart(3), 'over 50 ms, longest', q.worst, '|', state()) }
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length, chance = f => { const a = got.flat().map(f), d = Math.abs(mean(a.slice(0, n)) - mean(a.slice(n))); let all = 0, as = 0; for (let m = 0; m < 1 << 2 * n; m++) { let c = 0, x = 0, y = 0; for (let i = 0; i < 2 * n; i++) if (m >> i & 1) { c++; x += a[i] } else y += a[i]; if (c === n) { all++; if (Math.abs(x - y) / n >= d - 1e-9) as++ } } return as / all }
    for (const [t, f] of [['ms a picture', q => q.ms], ['over 50 ms', q => q.late]]) { const [a, b] = got.map(g => mean(g.map(f))), c = chance(f); console.log(t.padEnd(13), `A ${a.toFixed(1)}, B ${b.toFixed(1)}, B - A ${(b - a).toFixed(1)}:`, c < .05 ? 'a real difference' : 'no difference one can be sure of', `(by luck alone in ${(c * 100).toFixed(0)}% of cases)`) } }
  else if (cmd === 'route') { const live = flag('live'); await test(); await ev(here('../bench/walk.js')); const { rooms, going, seen, ...r } = await ev(`return await __walk(${JSON.stringify(route())}, ${lamp}, 1e9, ${live})`); console.log('in loaded rooms', JSON.stringify(rooms)); console.log('on the way     ', JSON.stringify(going)); console.log('all            ', JSON.stringify(r)) }
  else if (['shader', 'compile', 'look'].includes(cmd)) {
    await test(); if (cmd !== 'compile') console.log(JSON.stringify(await go(what || 'corridor'))); const m = await ev(`const SET='${set}', MINE=${JSON.stringify(set === 'mine' ? await mine() : null)};` + here('./edits.js') + `; __P.check=${cmd === 'compile'}; const only=${JSON.stringify(only)}; for(const k in E) if(!only.length||only.includes(k)) await __P.make(G.R.dev,k,E[k]); return __P.err`); for (const e of m) console.log('NOT TRIED', e)
    if (cmd === 'compile') { console.log('compiled:', await ev('return Object.keys(__P.made).join(", ")')); cmd = 'done' }
    else if (cmd === 'look') { const K = await ev('return Object.keys(__P.made)'), snap = async (v, f) => { await ev(`__P.v=${JSON.stringify(v)}; await run(8); await idle(); return 1`); await wait(250); writeFileSync(f, adb('exec-out', 'screencap', '-p')); console.log(f, v || 'today') }; await ev('await run(40)'); await snap(null, '.bench/look_a.png'); await snap(null, '.bench/look_b.png'); for (const [i, k] of K.entries()) await snap(k, `.bench/look_${i}.png`) }
    else {
    const r = await ev(`return await turns(${rounds})`); if (r.err) throw new Error('nothing below can be trusted: ' + r.err.slice(0, 2).join(' ')); console.log('as it is (ms, lowest, highest)', ...r.base); for (const [k, d, all] of r.O) console.log(String(d).padStart(7), k, JSON.stringify(all)) } }
  else console.log(here('./phone.mjs').split('\n').filter(l => l.startsWith('//')).join('\n'))
  if (!['info', 'shot'].includes(cmd)) console.log(state()); if (saving() !== began) console.log('POWER SAVING CHANGED DURING THIS RUN: do it again')
} catch (e) { console.log('FAIL', e.message); process.exitCode = 1 } finally { try { adb('forward', '--remove', `tcp:${PORT}`) } catch {} process.exit() }
