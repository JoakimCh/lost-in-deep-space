// Our renderer against the one of the owner's other project, procedural-webgpu-voxel-engine: the same browser, window,
// chip and way of measuring.
//   node tools/bench/versus.mjs --dir ../procedural-webgpu-voxel-engine [--tier medium] [--rounds 2]
// In rooms of the same kind he stands in the middle and turns round once, 40 pictures. Flashlight off. Each at its own
// sharpness for that preset: the size of the large pass in the list below says which, and `ms for a million points`
// takes the difference away. By turns: ours, theirs,
// theirs, ours, so a chip that warms up treats them alike. The rooms are not the same rooms, so this tells which way of
// drawing is dearer, not which picture is better: look at .bench/versus.jpg too.
import { writeFileSync } from 'node:fs'
import { ROOT, B, arg, sh, site, open } from './browser.mjs'

const dir = arg('dir')
const tier = arg('tier', 'medium')
const rounds = +arg('rounds', 2)
const out = { ours: {}, theirs: {} }

const KINDS = {
  corridor: [['corridor'], ['corridor']],
  cabin: [['quarters'], ['cabin', 'family', 'crew', 'quarters']],
  lab: [['lab'], ['lab']],
  library: [['library'], ['library']],
  garden: [['garden'], ['garden']],
  'great hall': [['atrium'], ['atrium']],
  server: [['server'], ['server']],
  medbay: [['medbay'], ['medbay', 'ward', 'sickbay']]
}

if (!dir) {
  console.log('--dir: where is the other project?')
  process.exit(1)
}

const MEASURE =
  `window.idle = () => __T.dev.queue.onSubmittedWorkDone(); window.med = a => +[...a].sort((x, y) => x - y)[a.length >> 1].toFixed(2)
window.round = async (turn, draw) => { const S = [], A = {}, C = []; for (let i = 0; i < 40; i++) { turn(i); __T.begin(); const t = performance.now(); draw(); C.push(performance.now() - t); const q = await __T.end(); S.push(q.r.reduce((s, x) => s + x[1], 0)); const c = {}; for (const [n, ms] of q.r) c[n] = (c[n] || 0) + ms; for (const n in c) (A[n] ||= []).push(c[n]) } return { ms: med(S), worst: +Math.max(...S).toFixed(2), cpu: med(C), pass: Object.fromEntries(Object.entries(A).map(([n, l]) => [n, med(l)]).sort((a, b) => b[1] - a[1]).slice(0, 6)) } }
window.pic = c => { const o = Object.assign(document.createElement('canvas'), { width: 750, height: 352 }); o.getContext('2d').drawImage(c, 0, 0, 750, 352); return o.toDataURL('image/jpeg', .88) }`

const SIDES = {
  ours: {
    go: async b => {
      Object.assign(site, { dir: ROOT, tier: 'old&gfx=' + tier, page: '' })
      await b.go('&test&ship=new', '!!window.G')
      await b.ev(
        MEASURE +
          `; const g = G.game; g.ui.titleScreen.classList.add('hide'); g.paused = false; g.save.safe = 1; g.walkers.look = () => {}; window.run = async n => { for (let i = 0; i < n; i++) { g.fade = g.fadeTo = 0; G.frame(.016); if (i % 3 === 2) await idle(); await new Promise(r => setTimeout(r)) } }; await run(40)`
      )
    },
    at: (b, names, k) =>
      b.ev(
        `const g = G.game, L = G.all().filter(r => ${
          JSON.stringify(names)
        }.includes(r.type) && (r.type !== 'corridor' || r.main && r.width >= 5)); if (!L.length) return 0; const r = L[Math.floor(L.length * ${k})]; g.goto(r); for (let i = 0; i < 90 && (G.world.current?.id !== r.id || !G.world.rooms.get(r.id) || G.world.pending.size || i < 24); i++) await run(4); g.lampOn = false; G.renderer.scale = 1; G.renderer.resize(); await run(110); const y = G.player.yaw, m = await round(i => { G.player.yaw = y + i * .157; g.fade = g.fadeTo = 0 }, () => G.frame(.016)); G.player.yaw = y; await run(3); g.fade = g.fadeTo = 0; G.frame(.001); return { ...m, size: [G.renderer.canvas.width, G.renderer.canvas.height], pic: pic(G.renderer.canvas) }`
      )
  },
  theirs: { go: async b => {
    Object.assign(site, { dir, tier, page: '' })
    await b.go('', '!!(window.engine && engine.st.run)')
    await b.ev(
      MEASURE +
        `; const E = engine; E.st.tour = false; window.KIT = await import('/tools/checks/kit.js'); await KIT.settle(20)`
    )
  }, at: (b, names, k) =>
    b.ev(
      `const E = engine, { st, cam, deck } = E, L = deck.S.rooms.filter(r => ${
        JSON.stringify(names)
      }.includes(r.type) && r.w * r.h > 0); if (!L.length) return 0; const r = L[Math.floor(L.length * ${k})]; st.tour = false; await KIT.visit(r.d, r.x + (r.w >> 1), r.z + (r.h >> 1)); st.flash = false; st.scale = 1; st.paused = true; await KIT.settle(60); const y = cam.yaw, m = await round(i => { cam.yaw = y + i * .157; st.scale = 1 }, () => E.frame(1 / 60)); cam.yaw = y; for (let i = 0; i < 3; i++) { E.frame(1 / 60); await idle() } E.frame(1 / 60); return { ...m, size: [E.G.canvas.width, E.G.canvas.height], pic: pic(E.G.canvas) }`
    ) }
}

const b = await open()
const pics = []
await b.send('Page.addScriptToEvaluateOnNewDocument', {
  source: `try { localStorage.setItem('deck-quality', '${tier}') } catch {}`
})

try {
  for (const side of ['ours', 'theirs', 'theirs', 'ours'].slice(0, rounds * 2)) {
    const S = SIDES[side]
    await S.go(b)
    for (const [kind, names] of Object.entries(KINDS)) {
      for (const k of [.2, .6]) {
        const m = await S.at(b, names[side === 'ours' ? 0 : 1], k).catch(
          e => (console.log(side, kind, e.message.slice(0, 200)), 0)
        )
        if (!m) continue
        if (k < .3 && !pics.some(p => p[0] === side && p[1] === kind)) {
          pics.push([side, kind, m.pic])
        }
        delete m.pic
        ;(out[side][kind] ||= []).push(m)
      }
    }
  }
  const mean = (L, f) => L?.length ? (L.reduce((s, m) => s + f(m), 0) / L.length) : NaN
  const p = (v, n) => String(Number.isFinite(v) ? v.toFixed(1) : '-').padEnd(n)
  console.log(
    `\n${tier}, ${JSON.stringify(Object.values(out.ours)[0]?.[0]?.size)} ours, ${
      JSON.stringify(Object.values(out.theirs)[0]?.[0]?.size)
    } theirs. Graphics ms, turning round\n${'room'.padEnd(13)}ours   theirs   worst ours / theirs   cpu ours / theirs`
  )
  for (const k in KINDS) {
    const a = out.ours[k]
    const c = out.theirs[k]
    console.log(
      k.padEnd(13) + p(mean(a, m => m.ms), 7) + p(mean(c, m => m.ms), 9) + p(mean(a, m => m.worst), 7) + '/ ' +
        p(mean(c, m => m.worst), 13) + p(mean(a, m => m.cpu), 6) + '/ ' + p(mean(c, m => m.cpu), 6)
    )
  }
  for (const s of ['ours', 'theirs']) {
    const T = {}
    let n = 0
    for (const L of Object.values(out[s])) {
      for (const m of L) {
        n++
        for (const q in m.pass) T[q] = (T[q] || 0) + m.pass[q]
      }
    }
    const big = Object.keys(T).filter(q => q.startsWith('R ')).sort((x, y) => T[y] - T[x])[0]
    const [w, h] = big.slice(2).split('x').map(Number)
    console.log(`${s}: the large pass takes ${(T[big] / n / w / h * 1e6).toFixed(1)} ms for a million points`)
    console.log(s + ':', Object.entries(T).map(([q, v]) => [q, v / n]).sort((x, y) =>
      y[1] - x[1]
    ).slice(0, 7).map(([q, v]) => `${q} ${v.toFixed(2)}`).join(' | '))
  }
  writeFileSync(B + 'versus.json', JSON.stringify(out))
  const kinds = Object.keys(KINDS)
  const url = await b.ev(
    `const P = ${JSON.stringify(pics)}, K = ${
      JSON.stringify(kinds)
    }, c = Object.assign(document.createElement('canvas'), { width: 1500, height: 352 * K.length }), x = c.getContext('2d'); for (const [s, k, u] of P) { const i = new Image(); i.src = u; await i.decode(); const X = s === 'ours' ? 0 : 750, Y = K.indexOf(k) * 352; x.drawImage(i, X, Y); x.fillStyle = '#000a'; x.fillRect(X, Y, 190, 26); x.fillStyle = '#fff'; x.font = '15px sans-serif'; x.fillText(s.toUpperCase() + '  ' + k, X + 8, Y + 18) } return c.toDataURL('image/jpeg', .88)`
  )
  writeFileSync(B + 'versus.jpg', Buffer.from(url.split(',')[1], 'base64'))
  console.log('.bench/versus.jpg')
} catch (e) {
  console.log('FAIL', e.message.slice(0, 600))
  process.exitCode = 1
}

await b.close()
process.exit()
