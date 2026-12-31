// The test browser, shared by bench.mjs and survey.mjs: a small server for a built game, and one Brave or Chrome window
// with one tab. Never two at once.
import { spawn, execSync } from 'node:child_process'
import http from 'node:http'
import { answer } from '../serve.mjs'
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'

export const ROOT = new URL('../..', import.meta.url).pathname
export const B = ROOT + '.bench/'

export const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i < 0 ? d : process.argv[i + 1]
}

// which copy of the game is served, which page of it, and files to answer differently (serve.mjs)
export const wait = ms => new Promise(r => setTimeout(r, ms))
export const sh = (c, cwd = ROOT) => execSync(c, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim()
export const site = { dir: ROOT, page: '', tier: 'medium', extra: {} }

export function older(ref) { // the game as it was at an earlier commit, in .bench/ref
  const to = B + 'ref'
  rmSync(to, { recursive: true, force: true })
  mkdirSync(to)
  sh(`git archive ${JSON.stringify(ref)} | tar -x -C ${to}`)
  if (existsSync(to + '/vite.config.js')) {
    throw new Error(
      'Up to build 341 the game had to be built with Vite first. Do that in .bench/ref by hand, and compare with --built'
    )
  }
  return to
}

mkdirSync(B, { recursive: true })

if (process.env.BRAVE === undefined) {
  process.env.BRAVE = ['brave-browser', 'google-chrome', 'chromium'].find(b => {
    try {
      return sh('command -v ' + b)
    } catch {
      return 0
    }
  })
}

// without a window unless asked for, so whoever sits at the computer can go on working
const SHOW = process.argv.includes('--window') || !!process.env.WINDOW
const PORT = 8123
const CDP = 9333
const O = `http://127.0.0.1:${PORT}`
// assets: built with Vite, up to build 341
const server = http.createServer((q, a) =>
  answer(q, a, existsSync(site.dir + '/assets') ? { any: site.dir } : site.dir, site.extra)
).listen(PORT, '127.0.0.1')

export async function open() {
  let said = 0
  const prof = B + 'profile'
  const ls = prof + '/Local State'
  if (existsSync(prof + '/SingletonLock') && sh(`pgrep -f 'user-data-dir=${prof.slice(0, -1)}[e]' || true`)) {
    throw new Error('A test window is already open')
  }
  mkdirSync(prof, { recursive: true })
  rmSync(prof + '/Default/Sessions', { recursive: true, force: true })
  let j = {}
  try {
    j = JSON.parse(readFileSync(ls, 'utf8'))
  } catch {}
  j.brave = { ...j.brave, p3a: { enabled: false, notice_acknowledged: true } }
  writeFileSync(ls, JSON.stringify(j))
  if (await fetch(`http://127.0.0.1:${CDP}/json/version`).then(() => 1, () => 0)) {
    throw new Error(
      `Something else already answers on port ${CDP} (a phone over adb?): it would be driven instead of the test browser`
    )
  }
  const p = spawn(process.env.BRAVE, [`--user-data-dir=${prof}`, `--remote-debugging-port=${CDP}`,
    '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio',
    ...(SHOW ? ['--start-maximized'] : ['--headless=new', '--enable-gpu', '--window-size=1920,1080']), 'about:blank'], {
    stdio: 'ignore'
  })
  const tabs = async () => (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).filter(x => x.type === 'page')
  let t
  for (let i = 0; i < 60 && !t; i++) {
    await wait(300)
    t = await tabs().then(x => x[0]).catch(() => null)
  }
  const ws = new WebSocket(t.webSocketDebuggerUrl)
  const W = new Map()
  let id = 0
  await new Promise(r => ws.onopen = r)
  ws.onmessage = m => {
    const d = JSON.parse(m.data)
    const w = W.get(d.id)
    if (w) {
      W.delete(d.id)
      d.error ? w[1](new Error(d.error.message)) : w[0](d.result)
    }
  }
  const send = (method, params = {}) =>
    new Promise((a, b) => {
      W.set(++id, [a, b])
      ws.send(JSON.stringify({ id, method, params }))
    })
  const ev = async s => {
    const r = await send('Runtime.evaluate', { expression: `(async()=>{${s}})()`, awaitPromise: true,
      returnByValue: true })
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    }
    return r.result.value
  }
  // what Brave really draws with. Software would give pictures, but worthless times
  const chip = async () => {
    const w = new WebSocket((await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json()).webSocketDebuggerUrl)
    await new Promise(r => w.onopen = r)
    const got = new Promise(r => w.onmessage = m => r(JSON.parse(m.data)))
    w.send('{"id":1,"method":"SystemInfo.getInfo"}')
    const q = (await got).result.gpu
    w.close()
    const name = q.auxAttributes.glRenderer || 'none'
    if (q.featureStatus.webgpu !== 'enabled' || /swiftshader|llvmpipe|lavapipe|disabled|none/i.test(name)) {
      throw new Error('No real graphics chip: ' + name)
    }
    console.error(`graphics: ${name}, ${SHOW ? 'in a window' : 'without a window'}`)
    return 1
  }
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 720, deviceScaleFactor: 1.25, mobile: false })
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: readFileSync(new URL('inject.js', import.meta.url), 'utf8') +
      ';{const D=self.GPUDevice?.prototype,C=D?.createShaderModule;self.badShaders=[];if(C)D.createShaderModule=function(d){const m=C.call(this,d);m.getCompilationInfo().then(i=>{for(const q of i.messages)if(q.type==="error"){badShaders.push(q.message);console.error(q.message)}});return m}}{let s=1234567;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}}'
  })
  return {
    send,
    ev,
    go: async (q, ready) => {
      await send('Storage.clearDataForOrigin', { origin: O, storageTypes: 'all' })
      await send('Page.navigate', { url: `${O}/${site.page}?q=${site.tier}${q}` })
      for (let i = 0;; i++) {
        await wait(250)
        if (await ev('return ' + ready).catch(() => 0)) break
        if (i > 160) throw new Error('The game did not start')
      }
      if ((await tabs()).length !== 1) throw new Error('More than one tab is open')
      if (!said) said = await chip()
    },
    close: async () => {
      const bad = await ev('return self.badShaders').catch(() => 0)
      if (bad?.length) {
        console.log('SHADERS THAT DO NOT COMPILE (what they draw is missing): ' + bad.slice(0, 3).join(' | '))
      }
      await send('Browser.close').catch(() => {})
      for (let i = 0; i < 40 && p.exitCode === null; i++) await wait(250)
      p.kill()
      server.close()
    }
  }
}
