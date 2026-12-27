// Measures the published game on a real phone, connected with adb (cable or wifi) and unlocked. Only the game's own tab is ever touched, and there is only ever one.
//   npm run phone -- open                      opens the game in Brave on the phone, or finds the tab it is in
//   npm run phone -- info                      model, battery, heat, power saving, what its WebGPU can do
//   npm run phone -- shot [file.png]           picture of the screen
//   npm run phone -- eval file.js              runs a snippet in the tab as it is (window.erebos is the game)
//   npm run phone -- passes corridor,kitchen   graphics time per pass at full size, and the scene at half size
//   npm run phone -- pics pool,kitchen        a picture of each room, .bench/pic_<room>_<build>.png
//   npm run phone -- walk                      walks the length of a corridor: pictures a second
//   npm run phone -- shader corridor           versions of the surface shader (edits.js) by turns with today's, in the same view
//   npm run phone -- hitches                   30 s of walking in the real game (press start first): the late pictures and what took the time
//   npm run phone -- compile --set special   only tries whether those versions compile
//   npm run phone -- look corridor --set special the same view with each version, twice with today's (a and b differ by film grain alone)
//   npm run phone -- back                      back to the ordinary game
// Options: --dark (flashlight off), --set parts|noise|special|dirt|small|mine (which versions, edits.js), --only "no fog;no moss", --rounds 5, --tier medium, --url http://localhost:5173/ (with adb reverse), --serial <device>
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
let args = process.argv.slice(2); const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1] }, flag = k => { const i = args.indexOf('--' + k); return i >= 0 && !!args.splice(i, 1) }
const only = (opt('only', '') || '').split(";").map(x => x.trim()).filter(Boolean), rounds = +opt('rounds', 3), set = opt('set', 'parts'), tier = opt('tier', 'low'), U = opt('url', 'https://joakimch.github.io/lost-in-deep-space/'), serial = opt('serial', ''), lamp = !flag('dark'); let [cmd = 'info', what] = args
const PORT = 9444, /* never 9333: that is the computer's test browser, which once took over a tab on the phone through this link */ here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), wait = ms => new Promise(r => setTimeout(r, ms))
const adb = (...a) => execFileSync('adb', [...(serial ? ['-s', serial] : []), ...a], { maxBuffer: 5e7 }), sh = s => adb('shell', s).toString().trim()
const tabs = async () => { try { return (await (await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(4000) })).json()).filter(x => x.type === 'page' && x.url.startsWith(U)) } catch { return [] } }
const state = () => sh('echo "heat $(dumpsys battery | grep "^  temperature" | tr -dc 0-9), battery $(dumpsys battery | grep "^  level" | tr -dc 0-9)%, power saving $(settings get global low_power)"')
const saving = () => sh('settings get global low_power'), began = saving()
let ws, id = 0; const W = new Map()
const send = (method, params = {}) => new Promise(r => { W.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
const ev = async s => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${s}})()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value }
async function connect(open) {
  adb('forward', `tcp:${PORT}`, 'localabstract:chrome_devtools_remote'); let L = await tabs()
  if (!L.length && open) { sh(`am start -a android.intent.action.VIEW -d '${U}' com.brave.browser`); for (let i = 0; i < 20 && !L.length; i++) { await wait(1000); L = await tabs() } }
  if (L.length !== 1) throw new Error(L.length ? L.length + ' tabs with the game: close all but one' : 'the game is not open on the phone (npm run phone -- open)')
  ws = new WebSocket(L[0].webSocketDebuggerUrl); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b }); ws.onclose = () => { console.log('FAIL the link to the tab broke off (page closed, or the wifi)'); process.exit(1) }; ws.onmessage = m => { const d = JSON.parse(m.data); W.get(d.id)?.(d) }
}
// the test page, with a stopwatch round every pass and the surface shader's pipelines remembered
async function test() {
  const tag = Date.now(); await connect(true); await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__tag=${tag};` + here('../bench/inject.js') + '\n;' + here('./swap.js') }); await send('Page.navigate', { url: `${U}?test&q=${tier}` })
  for (let i = 0; i < 200; i++) { await wait(300); if (await ev(`return window.__tag===${tag} && !!window.G && !!window.__T?.dev`).catch(() => 0)) break /* the new page, not the one before it */ } await ev(here('./page.js'))
}
// src/render/lib.js as it is in this folder, put into the published page's shader
const mine = async () => { const L = await import('../../src/render/lib.js'); return { small: [L.SMALL(0, 0), L.SMALL(1, 0), L.SMALL(1, 1)], plain: L.PLAIN, wet: L.uber(false, true), full: L.FULL } }
const go = k => ev(`return await goto('${k}', ${lamp})`)
// a dark or locked phone draws nothing, and every measurement would hang. The tool never unlocks it: that is for the owner
const shut = () => /mWakefulness=(Asleep|Dozing|Dreaming)/.test(sh('dumpsys power | grep mWakefulness=')) ? 'dark' : /deviceLocked=1/.test(sh('dumpsys trust')) || /isKeyguardShowing=true/.test(sh('dumpsys window | grep isKeyguardShowing')) ? 'locked' : ''
const watch = () => { const w = shut(); if (w) { console.log(`FAIL the phone is ${w}: unlock it and run this again`); process.exit(1) } }
try {
  if (!['info', 'help', '', undefined].includes(cmd)) { watch(); setInterval(watch, 20000).unref() }
  if (cmd === 'info') { console.log(sh('echo "$(getprop ro.product.model), Android $(getprop ro.build.version.release), $(getprop ro.board.platform) $(getprop ro.hardware.egl)"')); console.log(state()); if (await connect(false).then(() => 1, () => 0)) console.log(JSON.stringify(await ev('const a=await navigator.gpu?.requestAdapter(), g=window.erebos; return {features:[...a?.features||[]].filter(x=>/f16|time|subgroups$/.test(x)),view:[innerWidth,innerHeight,devicePixelRatio],tier:g?.R.tier,size:g?.R.size}'))) }
  else if (cmd === 'open') { await connect(true); console.log('open'); }
  else if (cmd === 'shot') { const f = what || '.bench/phone.png'; writeFileSync(f, adb('exec-out', 'screencap', '-p')); console.log(f) }
  else if (cmd === 'eval') { await connect(false); console.log(JSON.stringify(await ev(readFileSync(what, 'utf8')), null, 1)) }
  else if (cmd === 'hitches') { await connect(false); console.log([await ev(here('./hitches.js'))].flat().join('\n')) }
  else if (cmd === 'back') { await connect(false); await ev(`location.href='${U}'`); console.log('back') }
  else if (cmd === 'passes') { await test(); for (const k of (what || 'corridor').split(',')) { console.log(k, JSON.stringify(await go(k))); console.log(JSON.stringify(await ev('const f=await meas(10); size(full*.5); await run(3); const h=await meas(6); size(full); await run(2); return {full:f,halfSize:{gpu:h.gpu,by:h.by.slice(0,2)}}'))) } }
  else if (cmd === 'pics') { await test(); const n = new URL(U).pathname.split('/').filter(Boolean).pop(); for (const k of what.split(',')) { if (await go(k) === 'none') { console.log('no', k); continue } await ev('await run(45); await idle(); return 1'); await wait(200); writeFileSync(`.bench/pic_${k}_${n}.png`, adb('exec-out', 'screencap', '-p')) } }
  else if (cmd === 'walk') { await test(); console.log(JSON.stringify(await go('corridor'))); console.log(JSON.stringify(await ev(`return await walk(${lamp})`))) }
  else if (['shader', 'compile', 'look'].includes(cmd)) {
    await test(); if (cmd !== 'compile') console.log(JSON.stringify(await go(what || 'corridor'))); const m = await ev(`const SET='${set}', MINE=${JSON.stringify(set === 'mine' ? await mine() : null)};` + here('./edits.js') + `; __P.check=${cmd === 'compile'}; const only=${JSON.stringify(only)}; for(const k in E) if(!only.length||only.includes(k)) await __P.make(G.R.dev,k,E[k]); return __P.err`); for (const e of m) console.log('NOT TRIED', e)
    if (cmd === 'compile') { console.log('compiled:', await ev('return Object.keys(__P.made).join(", ")')); cmd = 'done' }
    else if (cmd === 'look') { const K = await ev('return Object.keys(__P.made)'), snap = async (v, f) => { await ev(`__P.v=${JSON.stringify(v)}; await run(8); await idle(); return 1`); await wait(250); writeFileSync(f, adb('exec-out', 'screencap', '-p')); console.log(f, v || 'today') }; await ev('await run(40)'); await snap(null, '.bench/look_a.png'); await snap(null, '.bench/look_b.png'); for (const [i, k] of K.entries()) await snap(k, `.bench/look_${i}.png`) }
    else {
    const r = await ev(`return await turns(${rounds})`); if (r.err) throw new Error('nothing below can be trusted: ' + r.err.slice(0, 2).join(' ')); console.log('as it is (ms, lowest, highest)', ...r.base); for (const [k, d, all] of r.O) console.log(String(d).padStart(7), k, JSON.stringify(all)) } }
  else console.log(here('./phone.mjs').split('\n').filter(l => l.startsWith('//')).join('\n'))
  if (!['info', 'shot'].includes(cmd)) console.log(state()); if (saving() !== began) console.log('POWER SAVING CHANGED DURING THIS RUN: do it again')
} catch (e) { console.log('FAIL', e.message); process.exitCode = 1 } finally { try { adb('forward', '--remove', `tcp:${PORT}`) } catch {} process.exit() }
