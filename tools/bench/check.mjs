// Does the real page start and run without an error? Presses start with a real click (or there is no sound), and opens
// every page of the menu, models.html, texture-lab.html and wall-lab.html.
//   node tools/bench/check.mjs
import { ROOT, B, site, open, sh, wait } from './browser.mjs'

Object.assign(site, { dir: ROOT, tier: 'low', page: '' })
const b = await open()
let bad = 0

const till = async (what, test) => {
  for (let i = 0; i < 80; i++) {
    if (await b.ev(`return !!(${test})`).catch(() => 0)) return
    await wait(250)
  }
  throw new Error('waited in vain for ' + what)
}

try {
  await b.send('Page.addScriptToEvaluateOnNewDocument', {
    source:
      `window.FAULTS=[];addEventListener('error',e=>FAULTS.push(e.message));addEventListener('unhandledrejection',e=>FAULTS.push(String(e.reason)))`
  })
  await b.go('', '!!window.erebos')
  await till('the start button', `document.querySelector('#title .btn.pri')?.disabled === false`)
  await till('a picture behind the start menu', `erebos.renderer.env.fade < .99`)
  const [x, y] = await b.ev(
    `const r = document.querySelector('#title .btn.pri').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]`
  )
  for (const type of ['mousePressed', 'mouseReleased']) {
    await b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  }
  await wait(5000)
  const now = await b.ev(
    `return { sound: erebos.audio.context?.state, played: erebos.save.played, room: erebos.world.current?.type }`
  )
  console.log('started:', JSON.stringify(now))
  if (now.sound !== 'running' || !(now.played > 1)) {
    bad = 1
    console.log('it does not run as it should')
  }
  for (const page of ['map', 'bag', 'now', 'notes', 'sketch', 'record', 'set', 'gfx', 'keys', 'dev', 'help', 'ship']) {
    await b.ev(
      page === 'ship'
        ? `erebos.menu('dev'); [...document.querySelectorAll('.panel .subs button')].find(b => b.textContent === 'Ship').click()`
        : `erebos.menu('${page}')`
    )
    await wait(250)
    if (!await b.ev(`return !!document.querySelector('.panel')`)) {
      bad = 1
      console.log('does not open:', page)
    }
    await b.ev(`document.querySelector('.panel .x')?.click()`)
    await wait(100)
  }
  // Start again with his own save, and with one from an older build that lacks a field: it may start over, but it must
  // start
  const again = async (what, change, kept) => {
    await b.ev(
      `erebos.store(); erebos.store = () => {}; const k = Object.keys(localStorage).find(k => /^erebos\\.save/.test(k)), s = JSON.parse(localStorage.getItem(k)); (${change})(s); localStorage.setItem(k, JSON.stringify(s)); window.old = 1`
    )
    await b.ev('location.reload()').catch(() => {}) /* b.go would wipe the save */
    await till('the page again', '!window.old && document.querySelector("#title .btn")')
    try {
      await till('the start button with ' + what,
        `document.querySelector('#title .btn.pri')?.disabled === false && window.erebos`)
      const says = await b.ev(`return document.querySelector('#title .btn.pri').textContent`)
      if (kept && says !== 'Continue') {
        bad = 1
        console.log(what, 'is not taken up again: the button says', says)
      }
    } catch (e) {
      bad = 1
      console.log(e.message, '|', await b.ev(`return document.querySelector('#title')?.innerText`))
    }
  }
  await again('his own save', 's => {}', true)
  await again('a save from build 318', 's => { delete s.mended }')
  await wait(1000)
  const faults = await b.ev('return FAULTS')
  if (faults.length) {
    bad = 1
    console.log(faults.length, 'errors, the first:', faults[0])
  }
  // the page for comparing models: both must be drawn, at the places a number can say
  site.page = 'models.html'
  await b.go('&a=full&b=simplest', '!!window.models')
  await till('the page for comparing models', 'window.models.state.wide > 0 && !window.models.busy')
  const wrong = await b.ev(`const { a, b, wide, err } = window.models.state
    return a !== 'full' || b !== 'simplest' || !Number.isFinite(wide) || err || FAULTS[0] || ''`)
  if (wrong) {
    bad = 1
    console.log('models.html:', wrong)
  }
  // the texture lab: its proposal is a list of changes to the shader, and must still fit
  site.page = 'texture-lab.html'
  await b.go('&system=laid', '!!window.textureLab || /could not/.test(document.getElementById("lab")?.textContent)')
  const lab = await b.ev(
    `return window.textureLab?.state.system === 'laid' ? FAULTS[0] || '' : document.getElementById('lab').textContent`
  )
  if (lab) {
    bad = 1
    console.log('texture-lab.html:', lab)
  }
  site.page = 'wall-lab.html'
  await b.go('', '!!window.wallLab || /could not/.test(document.getElementById("lab")?.textContent)')
  const wall = await b.ev(`if (!window.wallLab) return document.getElementById('lab').textContent
    for (const material of ['PANEL', 'WATER', 'SCREEN']) wallLab.set({ material, torch: true, grid: true })
    wallLab.hit([0, 1.7], false)
    await wallLab.shader('test', code => code.replace('// ---- lighting', ''))
    await wallLab.use('test')
    return wallLab.state.system === 'test' ? FAULTS[0] || '' : 'the changed shader is not in use'`)
  if (wall) {
    bad = 1
    console.log('wall-lab.html:', wall)
  }
  site.page = 'material-lab.html'
  await b.go('', '!!window.materialLab || /could not/.test(document.getElementById("lab")?.textContent)')
  const material = await b.ev(`if (!window.materialLab) return document.getElementById('lab').textContent
    for (const [material, noise] of [['metal', 'lumps'], ['metal', 'clouds'], ['paint', 'flakes'], ['paint', 'veins']]) {
      materialLab.set({ material, noise, shape: 'plate', dirt: .5, rust: .5, wear: .5, flakes: .5 })
      await materialLab.measure(2)
    }
    return FAULTS[0] || ''`)
  if (material) {
    bad = 1
    console.log('material-lab.html:', material)
  }
} catch (e) {
  bad = 1
  console.log('FAIL', e.message.slice(0, 600))
}

console.log(bad ? 'NOT GOOD' : 'All good')
await b.ev('localStorage.clear()').catch(() => {})
await b.close()
process.exit(bad)
