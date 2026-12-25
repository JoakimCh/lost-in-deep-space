// The column in a white room (core() in ship/odd.js) is the ship, standing on its lowest deck. Of all the lights in it two are green: one stands on the deck he is on. The other walks about.
// Never explained anywhere.
import * as THREE from 'three/webgpu'
import { M } from '../ship/geo.js'
import { DECKS } from '../ship/core.js'
import { toGeometry } from './world.js'
import { start } from './insects.js'
export class Core {
  constructor(game) { this.game = game; game.w.listeners.push((e, d) => { if (d.room?.type === 'core' && e === 'unload') this.drop() }) }
  drop() { for (const m of this.m || []) this.game.R.scene.remove(m); this.m = null }
  other(h, deck) { let y = 27 + 13 * Math.sin(h * .21) + 7 * Math.sin(h * .57 + 2) + 3 * Math.sin(h * 1.9); if (Math.abs(y - deck) < 2.2) y = deck + (y < deck ? -2.2 : 2.2); return y } // which deck, by the hour. Never quite his
  update() {
    const G = this.game, d = G.w.rooms.get(G.w.cur?.id), O = G.R.O; if (d?.room.type !== 'core') return this.m && this.drop()
    this.geo ||= (() => { const g = start(350); g.set(M.LAMP, [.08, .95, .42], { rust: 0, grow: 0, ex: 1 }).blob(0, 0, 0, .03, .03, .03, 14, 0); return toGeometry(g.finish()) })(); this.m ||= [0, 1].map(() => { const m = new THREE.Mesh(this.geo, G.R.mat); G.R.scene.add(m); return m })
    const [W, H, D] = d.size, y0 = .9, y1 = H - .84, deck = d.room.cy; [deck, this.other(G.save.hours, deck)].forEach((k, i) => { const m = this.m[i], a = G.t * .12 + i * 2.4; m.visible = d.mesh.visible; m.position.set(d.org[0] + W / 2 + Math.cos(a) * .3 - O[0], d.org[1] + y0 + (y1 - y0) * k / DECKS, d.org[2] + D / 2 + Math.sin(a) * .3 - O[2]); m.scale.setScalar(.85 + .25 * Math.sin(G.t * (i ? 1.3 : 1.05))) })
  }
}
