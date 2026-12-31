// node tools/bench/leak.mjs [rounds] [tier]: does anything pile up while he wanders about? The same eight rooms, round
// after round, memory counted after each.
// Every number should stay where it is from the second round on. `slots`: places for meshes on the graphics chip
// (render/picture.js), `free`: those nobody is using
import { ROOT, B, site, open, sh, wait } from './browser.mjs'

const rounds = +(process.argv[2] || 6)
const tier = process.argv[3] || 'low'
Object.assign(site, { dir: ROOT, page: '', tier })
const b = await open()

try {
  await b.send('Page.addScriptToEvaluateOnNewDocument', {
    source:
      `window.GPUB={n:0,bytes:0,t:0}; { const P=GPUDevice.prototype, c=P.createBuffer; P.createBuffer=function(d){const x=c.call(this,d); GPUB.n++; GPUB.bytes+=d.size; x.__s=d.size; return x}; const D=GPUBuffer.prototype.destroy; GPUBuffer.prototype.destroy=function(){ if(this.__s!==undefined){GPUB.n--; GPUB.bytes-=this.__s; this.__s=undefined} return D.call(this)}; const ct=P.createTexture; P.createTexture=function(d){GPUB.t++; return ct.call(this,d)}; const Dt=GPUTexture.prototype.destroy; GPUTexture.prototype.destroy=function(){GPUB.t--; return Dt.call(this)} }`
  })
  await b.go('', `!!window.erebos&&[...document.querySelectorAll('#title button')].some(x=>x.offsetParent)`)
  await wait(1500)
  await b.ev(
    `const g=window.erebos; [...document.querySelectorAll('#title button')].find(x=>x.offsetParent).click(); await new Promise(r=>setTimeout(r,2000)); g.save.safe=1; g.walkers.look=()=>{}; g.paused=false; g.fadeTo=0; const P=g.player.pos, C=g.world.current; window.START=[...P]; window.SPOTS=[]; const met=new Set(); for(let x=-88;x<=88;x+=8) for(let z=-40;z<=40;z+=8){ const q=[P[0]+x,P[1],P[2]+z], r=g.world.roomAtPos(...q); if(r&&!met.has(r.id)&&r.width*r.depth>3){ met.add(r.id); SPOTS.push(q) } } const step=SPOTS.length/8; SPOTS=Array.from({length:8},(_,i)=>SPOTS[Math.floor(i*step)]);`
  )
  await b.send('HeapProfiler.enable')
  for (let k = 0; k < rounds; k++) {
    for (let i = 0; i < 8; i++) {
      await b.ev(
        `const g=window.erebos; const q=SPOTS[${i}]; g.player.pos[0]=q[0]; g.player.pos[1]=q[1]; g.player.pos[2]=q[2]; g.paused=false; g.save.health=100; await new Promise(r=>setTimeout(r,900))`
      )
    }
    await b.ev(
      `const q=START,g=window.erebos; g.player.pos[0]=q[0]; g.player.pos[1]=q[1]; g.player.pos[2]=q[2]; await new Promise(r=>setTimeout(r,2500))`
    )
    for (let i = 0; i < 3; i++) await b.send('HeapProfiler.collectGarbage')
    console.log(k, JSON.stringify(
      await b.ev(
        `const g=window.erebos; const sizes={}; const scan=(x,n)=>{for(const k in x){const v=x[k]; const s=Array.isArray(v)?v.length:v instanceof Map||v instanceof Set?v.size:0; if(s>60) sizes[n+'.'+k]=s}}; scan(g.world,'world'); scan(g.renderer,'renderer'); scan(g.save,'save'); for(const k in g) if(g[k]&&typeof g[k]==='object'&&k!=='world'&&k!=='renderer'&&k!=='save'&&g[k].constructor!==Object&&!Array.isArray(g[k])) scan(g[k],k); return {heap:(performance.memory.usedJSHeapSize/1048576).toFixed(1),buf:GPUB.n,mb:(GPUB.bytes/1048576).toFixed(1),tex:GPUB.t,rooms:g.world.rooms.size,doors:g.world.doors.size,slots:g.renderer.picture.slots.of.length,free:g.renderer.picture.slots.free.length,making:g.renderer.wait.size,dom:document.querySelectorAll('*').length,sizes}`
      )
    ))
  }
} catch (e) {
  console.error(e.message)
}

await b.close()
process.exit()
