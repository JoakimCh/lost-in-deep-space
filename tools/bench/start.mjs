// How long from opening the page to a playable game, and how much of it the planning of the ship takes: node
// tools/bench/check.mjs says whether it starts, this says how fast.
//   node tools/bench/start.mjs
// The first start is one with nothing kept, the next two are reloads. The build gets a number, because only numbered
// builds keep the plan.
import { ROOT, B, site, open, sh } from './browser.mjs'

Object.assign(site, { dir: ROOT, extra: { '/src/build.js': 'export const BUILD = { n: 1, date: "" }' }, tier: 'low',
  page: '' })
const b = await open()

try {
  await b.send('Page.addScriptToEvaluateOnNewDocument', {
    source:
      `window.SAID=[];const l=console.log;console.log=(...a)=>{SAID.push(Math.round(performance.now())+' ms: '+a.join(' '));l(...a)};const w=setInterval(()=>{if(window.erebos&&document.querySelector('#title .btn.pri')?.disabled===false){SAID.push(Math.round(performance.now())+' ms: can be played');clearInterval(w)}},20)`
  })
  for (let i = 0; i < 3; i++) {
    if (i) {
      await b.send('Page.reload')
      await new Promise(r => setTimeout(r, 1500))
    } else {
      await b.go('', '!!window.erebos')
    }
    for (let k = 0; k < 120 && !await b.ev(`return SAID.some(t=>t.includes('can be played'))`).catch(() => 0); k++) {
      await new Promise(r => setTimeout(r, 250))
    }
    console.log((await b.ev('return SAID')).join('\n') + '\n')
  }
} catch (e) {
  console.log('FAIL', e.message.slice(0, 400))
}

await b.close()
process.exit()
