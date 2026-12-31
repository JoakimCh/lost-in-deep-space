// Sets up a scene in the test page and photographs it. For looking at one thing closely, and for before and after.
//   node tools/bench/scene.mjs scene.js [--ref HEAD] [--tier medium]     writes .bench/scene.jpg (and scene_ref.jpg for
//     the older version)
// scene.js is the inside of an async function in the page. What it may use:
//   G, g (the game), D (the room he is in)      await G.find('medbay', [5, 0, 0])   a room of that kind, or nothing
//   await go(room)     await run(seconds)       face([x, y, z], [x, y, z])           stand there, look at that
//   await snap('words')                         a picture, three to a row            await snap('words', .3)   only the
//     middle third
//   whatever it returns is printed. Example:
//     const r = await G.find('medbay', [5, 0, 0]); await go(r); await run(1); snap('medbay'); return D.uses.length
import { readFileSync, writeFileSync } from 'node:fs'
import { ROOT, B, older, arg, site, open, sh } from './browser.mjs'

const file = process.argv[2]
const ref = arg('ref')
const tier = arg('tier', 'medium')
const scene = readFileSync(file, 'utf8')
const runs = [['now', ROOT, 'scene.jpg']]
if (ref) {
  runs.unshift(['ref', process.argv.includes('--built') ? B + 'ref' : older(ref), 'scene_ref.jpg'])
}

const SETUP =
  `const g = window.g = G.game; g.ui.titleScreen.classList.add('hide'); g.save.safe = 1; g.walkers.look = () => {}; g.walkers.list.length = 0; g.paused = false; g.lampOn = true
window.run = async (s, step = .016) => { for (let t = 0, j = 0; t < s; t += step, j++) { g.fade = g.fadeTo = 0; G.frame(step); if (j % 3 === 2) await G.renderer.device.queue.onSubmittedWorkDone(); await new Promise(r => setTimeout(r, 1)) } }
await run(.3); await new Promise(r => setTimeout(r, 1500))
window.go = async r => { g.goto(r); for (let k = 0; k < 150 && (G.world.current?.id !== r.id || !G.world.rooms.get(r.id) || k < 20); k++) await run(.064); window.D = G.world.rooms.get(r.id); if (G.world.current?.id !== r.id) throw new Error('did not get to ' + r.id); await run(.6) }
window.face = (at, to) => { G.player.pos = [at[0], D.origin[1] + .01, at[2]]; G.player.velocity = [0, 0, 0]; const e = [at[0], D.origin[1] + 1.65, at[2]]; G.player.yaw = Math.atan2(e[0] - to[0], e[2] - to[2]); G.player.pitch = Math.atan2(to[1] - e[1], Math.hypot(to[0] - e[0], to[2] - e[2])) }
window.sheet = Object.assign(document.createElement('canvas'), { width: 1500, height: 316 * 8 }); window.shots = 0
window.snap = (words, part = 1) => { G.frame(.0001); const x = sheet.getContext('2d'), c = G.renderer.canvas, W = c.width, H = c.height, X = shots % 3 * 500, Y = (shots / 3 | 0) * 316; x.drawImage(c, W * (1 - part) / 2, H * (1 - part) / 2, W * part, H * part, X, Y, 500, 316); x.fillStyle = '#000a'; x.font = '15px sans-serif'; const t = NAME + words; x.fillRect(X, Y, x.measureText(t).width + 16, 26); x.fillStyle = '#fff'; x.fillText(t, X + 8, Y + 18); shots++ }`

const b = await open()
let bad = 0

try {
  for (const [name, from, out] of runs) {
    Object.assign(site, { dir: from, tier: 'old&gfx=' + tier, page: '' })
    await b.go('&test&ship=new', '!!window.G')
    await b.ev(`window.NAME = ${JSON.stringify(ref ? name === 'ref' ? 'BEFORE  ' : 'AFTER  ' : '')}; ${SETUP}`)
    const said = await b.ev(scene)
    if (said !== undefined) {
      console.log(name + ':', typeof said === 'string' ? said : JSON.stringify(said))
    }
    const pic = await b.ev(
      `const h = Math.ceil(shots / 3) * 316 || 1, c = Object.assign(document.createElement('canvas'), { width: 1500, height: h }); c.getContext('2d').drawImage(sheet, 0, 0); return shots ? c.toDataURL('image/jpeg', .9) : ''`
    )
    if (pic) {
      writeFileSync(B + out, Buffer.from(pic.split(',')[1], 'base64'))
      console.log('.bench/' + out)
    }
  }
} catch (e) {
  bad = 1
  console.log('FAIL', e.message.slice(0, 900))
}

await b.close()
process.exit(bad)
