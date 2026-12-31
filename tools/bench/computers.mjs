// The ship's computers (src/computer/), close up: presses thousands of random keys on ten machines of every kind, and
// then photographs one of each.
//   node tools/bench/computers.mjs [--size 412x800]     pictures in .bench/computers/. Less than 700 wide counts as a
//     phone. Must end with All good
import { mkdirSync, writeFileSync } from 'node:fs'
import { ROOT, B, arg, site, open } from './browser.mjs'

const [width, height] = arg('size', '1280x720').split('x').map(Number)
const OUT = B + 'computers/'
const KINDS = { ship: [50, 'green'], ring: [5, 'amber'], own: [22, 'colour'], med: [9, 'white'], grow: [77, 'green'],
  dump: [123, 'amber'], trend: [5, 'green'], chart: [31, 'colour'], desk: [8, 'amber'], books: [21, 'green'] }
const KEYS = ['up', 'down', 'left', 'right', 'enter', 'enter', 'space', 'delete', 'back', '1', '2', '3', '4', 'a', 'c',
  'd', 'g', 'l', 'r', 'w', 'y', 'n', '+', '-']

mkdirSync(OUT, { recursive: true })
Object.assign(site, { dir: ROOT, page: '', tier: 'low' })
const browser = await open()
let bad = 0

try {
  await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  await browser.go('&test&ship=new', '!!window.G')
  await browser.ev(`window.g = G.game; g.ui.titleScreen.classList.add('hide'); g.save.safe = 1; g.fade = g.fadeTo = 0
    g.ui.touch = ${width < 700}
    window.wait = ms => new Promise(done => setTimeout(done, ms))
    for (let i = 0; i < 60; i++) { G.frame(.03); await wait(15) }
    window.sit = (system, sid, hue) => {
      g.terminal({ type: 'terminal', sid, system, hue, worldPos: g.player.pos })
      return g.computer
    }`)
  const wrong = await browser.ev(`const wrong = []
    let last = 7
    const chance = () => (last = last * 16807 % 2147483647) / 2147483647
    const KEYS = ${JSON.stringify(KEYS)}
    for (const system of ${JSON.stringify(Object.keys(KINDS))}) {
      for (let sid = 1; sid < 11; sid++) {
        try {
          const computer = sit(system, sid * 7919, ['green', 'amber', 'white', 'colour'][sid % 4])
          cancelAnimationFrame(computer.frame)
          computer.tick = computer.tube.draw = () => {}
          for (let i = 0; i < 200 && g.computer === computer; i++) {
            computer.step([.016, .05, .09][i % 3])
            const buttons = computer.screen.buttons
            const key = chance() < .45 && buttons.length
              ? buttons[Math.floor(chance() * buttons.length)].key
              : KEYS[Math.floor(chance() * KEYS.length)]
            if (key !== ':EXIT' && !(key === 'back' && computer.programs.length < 2)) computer.press(key)
          }
        } catch (error) {
          wrong.push(system + ' ' + sid + ': ' + error.stack.split('\\n').slice(0, 3).join(' '))
        }
        g.computer?.leave()
      }
    }
    return wrong`)
  bad += wrong.length
  console.log('100 machines, 20000 keys,', wrong.length ? wrong.slice(0, 5).join('\n') : 'no errors')
  for (const [system, [sid, hue]] of Object.entries(KINDS)) {
    await browser.ev(`sit('${system}', ${sid}, '${hue}'); await wait(1900)`)
    const picture = await browser.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })
    writeFileSync(`${OUT}${system}.jpg`, Buffer.from((picture.result || picture).data, 'base64'))
  }
  console.log('.bench/computers/')
} catch (error) {
  bad++
  console.log('FAIL', error.message.slice(0, 600))
}

console.log(bad ? 'NOT GOOD' : 'All good')
await browser.close()
process.exit(bad ? 1 : 0)
