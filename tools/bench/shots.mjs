// Takes the pictures in the README again, into docs/pictures: node tools/bench/shots.mjs   (--only tram,garden for some
// of them)
import { writeFileSync, mkdirSync } from 'node:fs'
import { ROOT, B, arg, sh, site, open } from './browser.mjs'

// name: kind of room, section to search from, how far towards the middle of the room (0 to 1), turn from the way he
// arrives, tilt, flashlight, gun
const H = [5, 0, 0]

const SHOTS = {
  atrium: ['atrium', H, .1, 0, .1, 1],
  garden: ['garden', H, .35, .5, .02],
  street: ['corridor', [5, 5, 0], .1, 0, 0, 1],
  pods: ['cryo', H, .5, .8, -.12],
  diner: ['diner', H, .55, 3.14, -.1, 1],
  armoury: ['armory', H, 0, 0, -.05, 1, 'mp7'],
  viewport: ['observation', H, .5, .55, -.1]
}

const only = arg('only')?.split(',')
const out = ROOT + 'docs/pictures/'
mkdirSync(out, { recursive: true })
Object.assign(site, { dir: ROOT, tier: 'high' })
const b = await open()

try {
  await b.go('&test', '!!window.G')
  await b.ev(
    `const g=G.game; G.ui.titleScreen.classList.add('hide'); g.paused=false; g.save.safe=1; if(g.walkers) g.walkers.look=()=>{}; window.idle=()=>__T.dev.queue.onSubmittedWorkDone(); window.step=async(n,f,dt=.016)=>{for(let i=0;i<n;i++){f?.(i);g.fade=g.fadeTo=0;G.frame(dt);if(i%2)await idle();await new Promise(r=>setTimeout(r))}}; window.small=on=>{window.full??=G.renderer.scale;G.renderer.scale=on?.15:full;G.renderer.resize()}
    window.pic=async()=>{g.fade=g.fadeTo=0;G.frame(.0001);const c=G.renderer.canvas,o=new OffscreenCanvas(1600,Math.round(1600*c.height/c.width)),x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,o.width,o.height);const u=new Uint8Array(await (await o.convertToBlob({type:'image/webp',quality:.86})).arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}; await step(30)`
  )
  for (const [name, [kind, from, t = 0, turn = 0, tilt = 0, lamp = 0, gun]] of Object.entries(SHOTS)) {
    if (only && !only.includes(name)) continue
    await b.ev(
      `const g=G.game,r=await G.find('${kind}',[${from}]); small(1); g.goto(r); g.paused=false; g.lampOn=false; g.save.lamp=100; await step(40); for(let i=0;i<120&&(G.world.pending.size||G.world.finished.length||G.world.todo.length||G.world.cold.length||i<20);i++) await step(3); await step(40); ${
        gun ? `g.supplies(); g.save.gun='${gun}'` : 'g.save.gun=null'
      }`
    )
    await b.ev(
      `const g=G.game,d=G.world.rooms.get(G.world.current.id),p=[...G.player.pos],y=G.player.yaw,mx=d.origin[0]+d.size[0]/2,mz=d.origin[2]+d.size[2]/2; small(0); await step(${
        name === 'viewport' ? 420 : 90
      },()=>{G.player.pos=[p[0]+(mx-p[0])*${t},p[1],p[2]+(mz-p[2])*${t}];G.player.yaw=y+${turn};G.player.pitch=${tilt};g.lampOn=${!!lamp}})`
    )
    writeFileSync(`${out}${name}.webp`, Buffer.from(await b.ev('return pic()'), 'base64'))
    console.log(name)
  }
  console.log(await b.ev('return __T.err?.[0]||"no errors"'))
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}

await b.close()
process.exit()
