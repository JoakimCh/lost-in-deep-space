// Do the three labs start and draw without an error? texture-lab.html, wall-lab.html and material-lab.html.
//   node tools/bench/labs.mjs
import { ROOT, site, open } from './browser.mjs'

Object.assign(site, { dir: ROOT, tier: 'low', page: '' })
const b = await open()
let bad = 0

try {
  await b.send('Page.addScriptToEvaluateOnNewDocument', {
    source:
      `window.FAULTS=[];addEventListener('error',e=>FAULTS.push(e.message));addEventListener('unhandledrejection',e=>FAULTS.push(String(e.reason)))`
  })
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
      materialLab.set({ material, noise, shape: 'plate',  rust: .5, wear: .5, flakes: .5 })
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
await b.close()
process.exit(bad)
