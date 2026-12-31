// Takes pictures to judge with your own eyes: what does this place look like, and would you believe it? See
// docs/IMPROVE.md.
//   node tools/bench/survey.mjs --rooms kitchen,mess      four views of each kind of room: from the door, from the
//     middle, and two with the flashlight
//     --walls     along the walls instead, to see furniture and what hangs there (at most eight pictures)
//     --move      standing still, setting off, walking, and after: for anything that smears, tears, flickers or lags
//     --gun mp7   with that gun in his hand (keys of GUNS in src/ship/guns.js)     --from 2,24,2   search outwards from
//       that section     --tier low|medium|high
// One sheet per room in .bench/survey/. About ten seconds a room, so four or five rooms at a time. The flashlight
// follows him with a delay: let 45 frames run before a picture.
import { writeFileSync, mkdirSync } from 'node:fs'
import { ROOT, B, arg, sh, site, open } from './browser.mjs'

const has = k => process.argv.includes('--' + k)
const out = B + 'survey/'
const rooms = arg('rooms', 'kitchen,mess,corridor,garden').split(',')
const from = arg('from')
const gun = arg('gun')
mkdirSync(out, { recursive: true })
Object.assign(site, { dir: ROOT, tier: arg('tier', 'medium') })
const b = await open()

try {
  await b.go('&test', '!!window.G')
  await b.ev(
    `const g=G.game; G.ui.titleScreen.classList.add('hide'); g.paused=false; g.save.safe=1; if(g.walkers) g.walkers.look=()=>{}; window.errs=[]; const ce=console.error; console.error=(...a)=>{errs.push(a.join(' ').slice(0,300));ce(...a)}
    window.idle=()=>__T.dev.queue.onSubmittedWorkDone(); window.pics=[]; window.step=async(n,f)=>{for(let i=0;i<n;i++){f?.(i);g.fade=g.fadeTo=0;g.eye=g.glare=(G.renderer.brightness>.045?undefined:1);G.frame(.016);if(i%2)await idle();await new Promise(r=>setTimeout(r))}}
    window.keep=name=>{g.fade=g.fadeTo=0;G.frame(.0001);const c=G.renderer.canvas,o=new OffscreenCanvas(800,Math.round(800*c.height/c.width));o.getContext('2d').drawImage(c,0,0,o.width,o.height);pics.push([name,o])}
    window.sheet=async()=>{const h=pics[0][1].height,o=new OffscreenCanvas(1600,Math.ceil(pics.length/2)*h),x=o.getContext('2d');x.font='14px sans-serif';pics.forEach(([n,p],i)=>{const X=i%2*800,Y=(i>>1)*h;x.drawImage(p,X,Y);x.fillStyle='#ff0';x.fillText(n,X+8,Y+18)});pics=[];const u=new Uint8Array(await (await o.convertToBlob()).arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}
    await step(60); window.home=${from ? `[${from}]` : "G.world.current.id.split(',').slice(0, 3).map(Number)"}`
  )
  for (const k of rooms) {
    const info = await b.ev(
      `const g=G.game,r=await G.find(${
        JSON.stringify(k)
      },home); if(!r) return 0; const f=G.renderer.scale; G.renderer.scale=.15;G.renderer.resize(); g.goto(r); g.paused=false; g.lampOn=false; g.save.lamp=100; await step(40); for(let i=0;i<120&&(G.world.pending.size||G.world.finished.length||G.world.todo.length||G.world.cold.length||i<20);i++) await step(3); await step(60); G.renderer.scale=f; G.renderer.resize(); ${
        gun ? `g.supplies(); g.save.gun=${JSON.stringify(gun)};` : 'g.arms.held=false; g.save.gun=null;'
      } await step(30)
      window.P0=[...g.player.pos]; window.Y0=g.player.yaw; const d=window.D0=G.world.rooms.get(G.world.current.id); window.stand=(x,z,yaw,pitch=0,lamp=false)=>{G.player.pos=[x,P0[1],z];G.player.yaw=yaw;G.player.pitch=pitch;g.lampOn=lamp}; return d.id+' '+d.cond+', '+d.size.map(v=>v.toFixed(0)).join('x')+' m, '+(d.tris/1000|0)+'k triangles'+(d.wet?', wet':'')`
    )
    if (!info) {
      console.log(k.padEnd(14) + 'none found')
      continue
    }
    if (has('walls')) {
      await b.ev(
        `const [W,,D]=D0.size,[x0,,z0]=D0.origin,R=2.4,L=[]; for(const [n,len,f] of [['z0',W,u=>[u,R,0]],['x1',D,u=>[W-R,u,-Math.PI/2]],['z1',W,u=>[u,D-R,Math.PI]],['x0',D,u=>[R,u,Math.PI/2]]]){const m=Math.max(1,Math.min(2,Math.round(len/4)));for(let i=0;i<m;i++){const [x,z,y]=f(len*(i+.5)/m);L.push(['wall '+n,x0+Math.min(W-.6,Math.max(.6,x)),z0+Math.min(D-.6,Math.max(.6,z)),y])}} for(const [n,x,z,y] of L){await step(45,()=>stand(x,z,y,-.12,true));keep(n)}`
      )
    } else if (has('move')) {
      await b.ev(
        `const s=Math.sin(Y0),c=Math.cos(Y0),go=(i)=>stand(P0[0]-s*i*.045,P0[2]-c*i*.045,Y0+.5); await step(200,()=>go(0));keep('still'); await step(25,i=>go(i));keep('setting off'); await step(60,i=>go(25+i));keep('walking'); await step(160,()=>go(85));keep('stopped')`
      )
    } else {
      await b.ev(
        `const mx=D0.origin[0]+D0.size[0]/2,mz=D0.origin[2]+D0.size[2]/2; for(const [n,t,y,p,l] of [['from the door',0,0,-.12,0],['middle',.5,.8,-.3,0],['back, flashlight',.55,3.14,-.2,1],['side, flashlight',.5,-1.4,-.25,1]]){await step(45,()=>stand(P0[0]+(mx-P0[0])*t,P0[2]+(mz-P0[2])*t,Y0+y,p,!!l));keep(n)}`
      )
    }
    const file = `${out}${k}${has('walls') ? '_walls' : has('move') ? '_move' : ''}.png`
    writeFileSync(file, Buffer.from(await b.ev('return sheet()'), 'base64'))
    console.log(k.padEnd(14) + info + '  ' + file.replace(B, '.bench/'))
  }
  const err = await b.ev('return [...(__T.err||[]),...errs].slice(0,5)')
  console.log(err.length ? 'ERRORS ' + err.join('\n') : 'no errors')
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}

await b.close()
process.exit()
