// Takes the pictures in the README again, into docs/pictures: npm run shots   (-- --only tram,garden for some of them, --built to skip the build)
import { writeFileSync, mkdirSync } from 'node:fs'
import { ROOT, B, arg, sh, site, open } from './browser.mjs'
// name: kind of room, section to search from, how far towards the middle of the room (0 to 1), turn from the way he arrives, tilt, flashlight, gun
const SHOTS = {
  hollow: ['bridge', [0, 25, 1], .3, .6, 0], garden: ['arbor', [0, 25, 2], 0, 0, .02], pods: ['cryo', [2, 24, 2], .5, .8, -.12], tram: ['station', [2, 24, 2]],
  diner: ['diner', [0, 25, 2], .55, 3.14, -.1, 1], armoury: ['armory', [2, 24, 2], 0, 0, -.05, 1, 'mp7'], viewport: ['observation', [0, 25, 2], .5, .55, -.1]
}, only = arg('only')?.split(','), out = ROOT + 'docs/pictures/'; mkdirSync(out, { recursive: true })
if (!process.argv.includes('--built')) sh(`npx vite build --logLevel error --outDir ${B}now --emptyOutDir`)
Object.assign(site, { dir: B + 'now', tier: 'high' }); const b = await open()
try {
  await b.go('&test', '!!window.G')
  await b.ev(`const g=G.game; G.ui.tt.classList.add('hide'); g.paused=false; g.save.safe=1; if(g.walkers) g.walkers.look=()=>{}; window.idle=()=>__T.dev.queue.onSubmittedWorkDone(); window.step=async(n,f,dt=.016)=>{for(let i=0;i<n;i++){f?.(i);g.fade=g.fadeTo=0;G.frame(dt);if(i%2)await idle();await new Promise(r=>setTimeout(r))}}; window.small=on=>{window.full??=G.R.scale;G.R.scale=on?.15:full;G.R.resize()}
    window.pic=async()=>{g.fade=g.fadeTo=0;G.frame(.0001);const c=G.R.canvas,o=new OffscreenCanvas(1600,Math.round(1600*c.height/c.width)),x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,o.width,o.height);const u=new Uint8Array(await (await o.convertToBlob({type:'image/webp',quality:.86})).arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}; await step(30)`)
  for (const [name, [kind, from, t = 0, turn = 0, tilt = 0, lamp = 0, gun]] of Object.entries(SHOTS)) {
    if (only && !only.includes(name)) continue
    await b.ev(`const g=G.game,r=await G.find('${kind}',[${from}]); small(1); g.goto(r); g.paused=false; g.lampOn=false; g.save.lamp=100; await step(40); for(let i=0;i<120&&(G.w.pending.size||G.w.finished.length||G.w.todo.length||G.w.cold.length||i<20);i++) await step(3); await step(40); ${gun ? `g.supplies(); g.save.gun='${gun}'` : 'g.save.gun=null'}`)
    if (name === 'tram') await b.ev(`const g=G.game,w=G.w,[x,y,z]=w.cur.id.split(',').map(Number); const car=[...w.rooms.values()].find(d=>d.room.type==='tram'),o=()=>w.rooms.get(w.cur.id)?.org||car.org; window.spot=()=>{G.pl.p=[o()[0]+15.4,o()[1]+.01,o()[2]+2.5];G.pl.yaw=-1.15;G.pl.pitch=.02}; G.pl.p=[car.org[0]+15.4,car.org[1]+.01,car.org[2]+2.5]; await step(40); g.ride(await G.find('station',[x+4,y,z])); for(let i=0;i<900&&!(g.trams.on?.go&&g.trams.on.s>g.trams.on.L*.38);i++) await step(1,w.cur?.type==='tram'?spot:null,.033); small(0); await step(30,spot)`)
    else await b.ev(`const g=G.game,d=G.w.rooms.get(G.w.cur.id),p=[...G.pl.p],y=G.pl.yaw,mx=d.org[0]+d.size[0]/2,mz=d.org[2]+d.size[2]/2; small(0); await step(${name === 'hollow' || name === 'viewport' ? 420 : 90},()=>{G.pl.p=[p[0]+(mx-p[0])*${t},p[1],p[2]+(mz-p[2])*${t}];G.pl.yaw=y+${turn};G.pl.pitch=${tilt};g.lampOn=${!!lamp}})`)
    writeFileSync(`${out}${name}.webp`, Buffer.from(await b.ev('return pic()'), 'base64')); console.log(name)
  }
  console.log(await b.ev('return __T.err?.[0]||"no errors"'))
} catch (e) { console.error(e.message); process.exitCode = 1 }
await b.close(); process.exit()
