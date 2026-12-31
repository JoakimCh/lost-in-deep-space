// Plays everything: goes to every kind of room, uses all there is in it, presses the buttons, fires and strikes, and
// says what went wrong. After a change that touches many files, and whenever something stored or read by name changed.
//   node tools/bench/explore.mjs          a sixth of the rooms, another one every day
//   node tools/bench/explore.mjs 3        that sixth (0 to 5)
//   node tools/bench/explore.mjs all      everything: some minutes
import { readFileSync } from 'node:fs'
import { ROOT, site, open } from './browser.mjs'
import { route } from './route.mjs'

const PARTS = 6
const wish = process.argv[2]
const parts = wish === 'all' ? [...Array(PARTS).keys()] : [+(wish ?? Math.floor(Date.now() / 864e5) % PARTS)]
Object.assign(site, { dir: ROOT, tier: 'low', page: '' })
const browser = await open()
const code = file => readFileSync(new URL(file, import.meta.url), 'utf8')
let bad = 0

try {
  for (const part of parts) {
    await browser.go('&test&ship=new', '!!window.G')
    await browser.ev(`${code('walk.js')};${code('explore.js')};G.ui.titleScreen.classList.add('hide');
      window.GUNNAMES = Object.keys((await import('/src/ship/guns.js')).GUNS); return 1`)
    const found = await browser.ev(`return await __explore(${JSON.stringify(route())}, ${part}, ${PARTS}, 100)`)
    console.log(
      `part ${part}: ${found.seen} of ${found.of} rooms, ${found.used} things used, ${found.errors.length} errors`
    )
    for (const [where, times] of found.errors) console.log(`  ${times} x ${where.slice(0, 400)}`)
    bad += found.errors.length
  }
} catch (error) {
  bad++
  console.log('FAIL', error.message.slice(0, 600))
}

await browser.close()
process.exit(bad ? 1 : 0)
