// Does the surface shader compile? Tried on the phone's own chip in the tab that is open there, in all kinds of number
// sizes: node tools/wgsl.mjs
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const L = await import('../src/render/lib.js')
const { BRDF } = await import('../src/render/shine.js')
const { LOOKS } = await import('../src/looks/index.js')
const { given } = await import('../src/lib/gpu.js')
const { EYE } = await import('../src/lib/material.js')

const head = (h, l) =>
  `${h || l ? 'enable f16;\n' : ''}diagnostic(off, derivative_uniformity);\n${
    [EYE, given(0, L.GIVEN), given(2, L.SHEET), L.GL_DRAW, L.LIB, L.SMALL(h, l), BRDF, L.FIELD].join('\n')
  }\n`

const C = []

for (const [h, l] of [[0, 0], [1, 0], [1, 1]]) {
  const tryOut = (name, ...code) => C.push([`${name} ${h}${l}`, head(h, l) + code.join('')])
  for (const [name, { look }] of Object.entries(LOOKS)) {
    const [plain, full] = L.surfaceShaders(look, false)
    const [barePlain, bareFull] = L.surfaceShaders(look, true)
    tryOut(`${name} PLAIN`, plain)
    tryOut(`${name} FULL`, L.SIGHTS, full)
    tryOut(`${name} BARE`, barePlain)
    tryOut(`${name} BARE FULL`, L.SIGHTS, bareFull)
  }
  tryOut('HOLE', L.HOLES, L.HOLE)
}

writeFileSync('.bench/wgsl.js',
  `const d=await (await navigator.gpu.requestAdapter()).requestDevice({requiredFeatures:['shader-f16']}), R=[]; for(const [n,code] of ${
    JSON.stringify(C)
  }){ const i=(await d.createShaderModule({code}).getCompilationInfo()).messages.filter(x=>x.type==='error'); R.push(n+': '+(i.length?i[0].message.split('\\n')[0]+' @ '+code.split('\\n')[i[0].lineNum-1].slice(Math.max(0,i[0].linePos-90),i[0].linePos+60):'ok')) } d.destroy(); return R`)

console.log(execFileSync('node', ['tools/phone/phone.mjs', 'eval', '.bench/wgsl.js']).toString())
