// Measures the renderer in a real Brave or Chrome, on the real graphics chip. One window, one tab, never two at once.
//   npm run bench                              the code as it is now: graphics time per room, then a walk
//   npm run bench -- --ref HEAD~1              the same for an earlier commit, side by side, and how much the pictures differ (.bench/*.png)
//   npm run bench -- --rooms kitchen,arbor*    which rooms (a star: with the flashlight)   --tier low|medium|high   --walk 0   --page v2renderer/
//   npm run bench -- --vs v2renderer/         today's renderer against the one on that page, from the same code
// Everything lands in .bench, which git ignores. The browser profile there is kept; only its old tabs are thrown away. A ref must know G.find (build 88 or later).
import { writeFileSync, mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { ROOT, B, arg, wait, sh, site, open } from './browser.mjs'
const ref = arg('ref'), tier = arg('tier', 'medium'), rooms = arg('rooms', 'corridor*,kitchen,utility,arbor').split(','), secs = +arg('walk', 10), vs = arg('vs'), page = arg('page', '')

const runs = [{ name: 'now', dir: B + 'now' }]; sh(`npx vite build --logLevel error --outDir ${B}now --emptyOutDir`)
if (ref) { const src = B + 'src'; rmSync(src, { recursive: true, force: true }); mkdirSync(src); sh(`git archive ${JSON.stringify(ref)} | tar -x -C ${src}`); symlinkSync(ROOT + 'node_modules', src + '/node_modules'); sh(`npx vite build --logLevel error --outDir ${B}ref --emptyOutDir`, src); runs.unshift({ name: 'ref', dir: B + 'ref' }) }

if (vs) { runs.length = 0; runs.push({ name: 'ref', dir: B + 'now', page: '' }, { name: 'now', dir: B + 'now', page: vs }) }
const b = await open(), out = {}
try {
  for (const r of runs) {
    Object.assign(site, { dir: r.dir, page: r.page ?? page, tier }); const o = out[r.name] = { rooms: {} }; await b.go('&test', '!!window.G')
    await b.ev(`const g=G.game; G.ui.tt.classList.add('hide'); g.paused=false; g.save.safe=1; if(g.walkers) g.walkers.look=()=>{}; window.idle=()=>__T.dev.queue.onSubmittedWorkDone(); window.run=async n=>{for(let i=0;i<n;i++){g.fade=g.fadeTo=0;G.frame(.016);if(i%2)await idle();await new Promise(r=>setTimeout(r))}}; window.size=s=>{G.R.scale=s;G.R.resize()}; window.full=G.R.scale; await run(60); window.home=[G.w.cur.cx,G.w.cur.cy,G.w.cur.cz].map((v,i)=>i===1?v:Math.floor(v/12))`)
    for (const k of rooms) {
      const lamp = k.endsWith('*'), found = await b.ev(`const g=G.game, r=await G.find(${JSON.stringify(k.replace('*', ''))},home); if(!r) return 0; size(.15); g.goto(r); g.paused=false; g.lampOn=${lamp}; g.save.lamp=100; await run(40); for(let i=0;i<150&&(G.w.pending.size||G.w.finished.length||G.w.todo.length||G.w.cold.length||i<30);i++) await run(4); await run(120); size(full); await run(8); return r.id`); if (!found) continue // settled small, measured at full size
      const m = await b.ev(`const A={},cpu=[],gpu=[]; for(let i=0;i<14;i++){ G.game.fade=G.game.fadeTo=0; __T.begin(); const t=performance.now(); G.frame(.016); cpu.push(performance.now()-t); const q=await __T.end(), c={}; gpu.push(q.span); for(const [n,ms] of q.r) c[n]=(c[n]||0)+ms; for(const n in c)(A[n]||=[]).push(c[n]) } const med=a=>+a.sort((x,y)=>x-y)[a.length>>1].toFixed(1); return {gpu:med(gpu),cpu:med(cpu),scene:Math.max(...Object.values(A).map(med)),err:G.w.workers?__T.err:['the workers are not running, rooms are built on the main thread']}`)
      const png = await b.ev(`for(let i=0;i<10;i++){ G.game.fade=G.game.fadeTo=0; G.R.time=500; G.R.frame=1000+i; G.game.t=300; if(G.game.eye!==undefined)G.game.eye=G.game.glare=1; G.frame(.0001); if(i<9) await idle() } const c=G.R.canvas,o=new OffscreenCanvas(c.width,c.height); o.getContext('2d').drawImage(c,0,0); const u=new Uint8Array(await (await o.convertToBlob()).arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192)); return btoa(s)`) // read in the same breath as it is drawn, or it is black
      writeFileSync(`${B}${r.name}_${k.replace('*', '_lamp')}.png`, Buffer.from(png, 'base64')); o.rooms[k] = { ...m, png }
    }
    if (secs) { await b.go('', `!!window.erebos&&[...document.querySelectorAll('#title button')].some(x=>x.offsetParent)`); await wait(1500)
      o.walk = await b.ev(`const g=window.erebos; [...document.querySelectorAll('#title button')].find(x=>x.offsetParent).click(); await new Promise(r=>setTimeout(r,1500)); g.save.safe=1; g.paused=false; g.fadeTo=0; const poll=g.input.poll.bind(g.input); g.input.poll=()=>({...poll(),x:0,y:1}); const f=[]; let l=performance.now(),old=null; const t1=l; await new Promise(ok=>{const F=t=>{f.push(t-l); l=t; const v=g.pl.p; if(f.length%4===0){ if(old&&Math.hypot(...v.map((x,i)=>x-old[i]))<.02) g.pl.yaw+=.35; old=[...v] } t-t1<${secs * 1000}?requestAnimationFrame(F):ok()}; requestAnimationFrame(F)}); const a=f.slice(2).sort((x,y)=>x-y),n=a.length; return {fps:+(1000*n/a.reduce((x,y)=>x+y)).toFixed(1),p95:+a[n*.95|0].toFixed(1),worst:+a[n-1].toFixed(1),size:g.R.size.join('x')}`) }
  }
  const two2 = ref || vs, [x, y] = two2 ? [out.ref, out.now] : [null, out.now], pad = (s, n) => String(s ?? '').padEnd(n); console.log(`\n${tier}, 1536x720 window${vs ? `, today's -> ${vs}` : ref ? `, ${ref} -> now` : ''}\n` + pad('room', 13) + pad('graphics ms', 18) + pad('scene ms', 16) + pad('cpu ms', 14) + (two2 ? 'picture differs by (of 255)' : ''))
  for (const k in y.rooms) { const n = y.rooms[k], o = x?.rooms[k], two = f => (o ? o[f] + ' -> ' : '') + n[f]; let diff = ''
    if (o) diff = await b.ev(`const px=async s=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(i.width>>2,i.height>>2),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return x.getImageData(0,0,c.width,c.height).data}; const p=await px(${JSON.stringify(o.png)}),q=await px(${JSON.stringify(n.png)}); if(p.length!==q.length) return 'other size'; const h=[]; let s=0; for(let i=0;i<p.length;i+=4){const d=(Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1])+Math.abs(p[i+2]-q[i+2]))/3;s+=d;h.push(d)} h.sort((a,b)=>a-b); return (s/h.length).toFixed(2)+' on average, '+h[h.length*.999|0].toFixed(0)+' at worst'`)
    console.log(pad(k, 13) + pad(two('gpu'), 18) + pad(two('scene'), 16) + pad(two('cpu'), 14) + diff + (n.err ? '  ERROR ' + n.err[0] : '')) }
  for (const r of runs) if (out[r.name].walk) { const w = out[r.name].walk; console.log(`walk, ${pad(r.name + ':', 5)} ${w.fps} fps, 95% of frames under ${w.p95} ms, worst ${w.worst} ms, picture ${w.size} at the end`) }
} catch (e) { console.error(e.message); process.exitCode = 1 }
await b.close(); process.exit()
