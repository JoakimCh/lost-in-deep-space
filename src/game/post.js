// The pneumatic post. Every deck once sent its letters through brass pipes in the walls, and there is still air in them. He can put a slip of paper in a
// capsule and let it go. Hours later, while he stands near any station, something comes back: mostly his own words returned, or a letter that lost its way
// a long time ago, and sometimes neither. save.post = { out: [[what, hour]], n: come back, last: hour, dead: letters read, sent: { what: times } }
import * as THREE from 'three/webgpu'
import { capsule } from '../ship/post.js'
import { Geo } from '../ship/geo.js'
import { Rng } from '../ship/core.js'
import { toGeometry } from './world.js'
import { sectionName, nameOf } from '../ship/plan.js'
import { cap } from './dev.js'
const WAIT = 5, DEAD = 14 // ship hours before an answer, and between lost letters
const SLIPS = {
  any: ['Is anybody there?', 'Three words, and you read them over twice.'], here: [null, 'It feels strange to have an address.'], thanks: ['Thank you.', 'You do not know who for. It seemed due.'], where: ['Where did everybody go?', 'You fold it before you can think better of it.'], good: ['Good morning.', 'It may well be, somewhere along the pipe.']
}
const BACK = { // what comes of each. A line in quotes is written on something. In order, then only lost letters
  any: ['Your own slip. It has been stamped at four stations: NOT KNOWN HERE. NOT KNOWN HERE. NOT KNOWN HERE. TRY FORWARD.', 'Your own slip, unfolded and folded again along another line. Nothing is written on it.', 'A clean slip of paper. In the middle, in pencil, one small full stop. As if somebody had begun.'],
  here: ['Your slip, with a stamp across it: ADDRESS NOTED.', 'A printed card. “Your station has been inactive for a long time. Service has been resumed.” The date has been left blank.', 'Your slip. Somebody has corrected the spelling of the section.'],
  thanks: ['An empty capsule. It is warm on one side, the way a thing is that has been held.', 'Three sweets in yellow paper. They have not gone hard.', 'Your slip. Under your words the same words, in another hand.'],
  where: ['Your slip, stamped: QUESTIONS ARE ANSWERED ON THURSDAYS.', 'Your slip. Somebody has underlined the word “everybody”.', 'A pressed flower. Nothing else. You turn the capsule upside down to be sure.'],
  good: ['Your slip, stamped: RECEIVED WITH PLEASURE. You remind yourself that a stamp does not mean anything.', '“Good night,” it says, on the back of a laundry list. That is the right answer to the wrong half of the day.', 'A tea bag, dry and wrapped in a page of an old timetable.']
}
const GIFT = { thanks: { 1: 'can' }, good: { 2: 'bottle' } }, ODD = { any: 2, here: 2, thanks: 2, where: 1, good: 1 } // from this answer on it counts as a sign of somebody
const LOST = [ // letters that went round and round
  ['Dear Ode, by the time this reaches you I will have walked over and told you myself. Laugh when I come in as if you had not read it.', 'Halvard, deck 14', 61], ['To the laundry. The blue one was not mine. I have grown fond of it. Please consider the matter closed.', 'Cabin 9', 112],
  ['To whom it may concern: it does not seem to concern anybody. I shall go on writing every week all the same.', 'Station 31', 148], ['Papa. I am sending you the tooth. Put it under your own pillow and tell me what happens.', 'Ines, six years old', 87],
  ['Knight to f3. I know you have been waiting. The pipe took this one through the kitchens, by the smell of it.', 'Teodor', 93], ['Knight to f3 noted. I moved my bishop in the spring. Did you not get it? Teodor? I will leave the board standing.', 'Wen', 95],
  ['Send no more oranges. We are thankful, but there is no more floor.', 'Mess hall, deck 22', 120], ['I heard you singing through the pipe. You must have left the hatch open. Please leave the hatch open.', 'no name', 131],
  ['This is a test of the line. This is a test of the line. Lunch was good. This is a test of the line.', 'Post office, forward', 12], ['I have put your name down for the window on the ninth. You need not talk to me. We could just both be there.', 'M., Records', 104],
  ['Whoever finds this: the third pipe from the left sings in F when the pumps start. I have never been able to tell anybody without sounding mad.', 'Post office, night watch', 139], ['Enclosed: one button. You lost it on the stairs, and you were in such a good mood that I did not like to run after you.', 'Somebody on deck 17', 76],
  ['We were eleven in the post office when I started. Now I sort the letters, carry them to the other end of the room, and open them there.', 'Post office, the last of us', 163]
]
export class Post {
  constructor(game) {
    this.g = game; game.save.post ||= { out: [], n: 0, last: game.save.hours, dead: 0, sent: {} }; const g = new Geo(new Rng(3)); g.solid = false; g.dirt = 0; capsule(g, 0, 0, 0); this.m = new THREE.Mesh(toGeometry(g.finish()), game.R.mat); this.m.visible = false; game.R.scene.add(this.m); this.near = 0; this.in = null; this.here = null
  }
  due() { const p = this.g.save.post, h = this.g.save.hours, i = p.out.findIndex(o => h - o[1] > WAIT); return i >= 0 ? i : p.dead < LOST.length && h - p.last > DEAD ? -2 : -1 }
  update(dt) { // something arrives only while he is close enough to hear it
    const g = this.g, P = g.pl.p, A = g.audio; if (this.here) { const w = this.here.w, O = g.R.O; this.m.position.set(w[0] - O[0], w[1] - O[1], w[2] - O[2]); if (!g.w.rooms.has(this.here.id)) { this.here = null; this.m.visible = false } }
    if (this.in) { const q = this.in; q.t += dt; if (q.t > q.k * .22 && q.t < 2.5) { q.k++; const a = 1 - q.t / 2.6; A.noise([q.w[0] + a * 7, q.w[1] + 1.6, q.w[2] + a * 5], .1 + .2 * (1 - a), .09, 1500 + Math.random() * 900, 2.2, 'bandpass', .6, .004); A.tone([q.w[0] + a * 7, q.w[1] + 1.6, q.w[2]], .06, .2, 300 + 160 * (1 - a), 340 + 160 * (1 - a), 'triangle', .6, .05) } if (q.t > 2.7) { this.in = null; this.here = q; this.m.rotation.set(0, q.f, 1.35); this.m.visible = true; A.clunk(q.w); A.noise(q.w, .3, .5, 3300, .8, 'bandpass', .5, .02, 900); g.ui.say('Something drops into the basket.', 4) } return }
    if (this.here || (this.near -= dt) > 0) return; this.near = 1; const i = this.due(); if (i === -1) return; let b = null; for (const r of g.w.collidersNear(P)) for (const u of r.uses) if (u.t === 'post' && Math.hypot(u.w[0] - P[0], u.w[1] - P[1] - 1, u.w[2] - P[2]) < 7) b = u
    if (!b) { this.stood = 0; return } if ((this.stood = (this.stood || 0) + 1) < 4) return; this.stood = 0; this.in = { id: b.room.id, w: [b.w[0], b.w[1] - .47, b.w[2]], f: b.face ?? 0, t: 0, k: 0, u: b }
  }
  target(u) {
    const g = this.g; if (this.in?.u === u) return { label: 'The pipe', sub: 'Something is coming', f: () => {} }; if (this.here?.u === u) return { label: 'Open the capsule', f: () => this.open() }
    return { label: 'Pneumatic post', sub: g.save.post.out.length ? 'Nothing in the basket' : '', f: () => this.write(u) }
  }
  open() {
    const g = this.g, s = g.save, p = s.post, i = this.due(), say = (t, q) => g.ui.say(t, q); this.here = null; this.m.visible = false; g.audio.pick(); p.n++
    if (i >= 0) { const [k] = p.out.splice(i, 1)[0], n = p.back?.[k] || 0; (p.back ||= {})[k] = n + 1; if (n < BACK[k].length) { if (n >= ODD[k]) s.hints++; const it = GIFT[k]?.[n]; if (it) g.give(it); g.store(); return say(BACK[k][n], 11) } if (p.dead >= LOST.length) return say('Your own slip, soft with travelling.', 5) }
    const L = LOST[p.dead++]; p.last = s.hours; if (!L) return say('An empty capsule. The felt is worn through.', 5); s.notes.push({ text: L[0], who: L[1], year: L[2] }); say(`A letter that has been under way since year ${L[2]}.\n“${L[0]}”\n${L[1]}`, 14); g.store()
  }
  write(u) {
    const g = this.g, s = g.save, p = s.post; if (p.out.length > 1) return g.ui.say('The rack is empty. Your capsules are still out there somewhere, going round.', 6)
    const r = u.room.room, at = `I am in ${cap(sectionName(...r.id.split(',').slice(0, 3).map(Number)))}, deck ${r.cy}.`, box = document.createElement('div'); let pick; box.className = 'row'; g.freeze(); for (const [k, [t]] of Object.entries(SLIPS)) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t || at; b.onclick = () => { pick = k; g.ui.close() }; box.append(b) }
    g.ui.panel('A slip of paper, a pencil on a string', box, () => { g.resume(); if (!pick) return; const A = g.audio, w = u.w, up = [w[0], w[1] + 1.5, w[2]]; p.out.push([pick, s.hours]); p.sent[pick] = (p.sent[pick] || 0) + 1; A.clunk(w); setTimeout(() => { A.noise(w, .4, .7, 900, .8, 'bandpass', .6, .02, 4200); for (let i = 0; i < 14; i++) setTimeout(() => A.noise([up[0] + i * .9, up[1] + i * .3, up[2]], .26 * (1 - i / 15), .08, 1500 + Math.random() * 900, 2.2, 'bandpass', .7, .004), 250 + i * (120 + i * 5)) }, 380); g.ui.say(p.n || p.out.length > 1 ? SLIPS[pick][1] : 'It takes the capsule out of your fingers. You listen to it rattle away through the walls, for longer than you would have thought.', 8); g.store() })
  }
}
