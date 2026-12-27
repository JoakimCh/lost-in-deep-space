// Everything that lives or flies about has a shape and a shader of its own, and both used to be made at the moment the first one came into sight: a cat round the corner stopped the
// picture for a tenth of a second on a phone. Here they are made behind the start menu, by drawing none of them, one kind after the other and in the background (softly in renderer.js). What is left when he presses start is done in the background.
export class Warmup {
  constructor(game, later) { this.g = game; this.later = later; this.n = 0; this.on = [] } // later: functions that make what is only made when needed. main.js runs them while it waits for the first rooms
  show(h) { if (!h.mesh.visible) { h.mesh.visible = true; h.g.instanceCount = 0; this.on.push(h) } }
  before() { // just before the picture is drawn
    if (this.off) return; const C = this.g.R.cold; if (!this.n++) { if (!this.g.R.soft) { for (const h of C) this.show(h); C.length = 0 } return } // the first picture: all at once if the browser knows these shaders already (main.js), otherwise only the room he is in
    if (this.n % (this.g.paused ? 3 : 12) || !(C.length || this.later.length)) return; if (C.length) this.show(C.shift()); else this.later.shift()()
  }
  after() { for (const h of this.on) h.mesh.visible = false; this.on.length = 0 }
}
