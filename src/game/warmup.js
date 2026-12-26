// Everything that lives or flies about has a shape and a shader of its own, and both used to be made at the moment the first one came into sight: a cat round the corner stopped the
// picture for a tenth of a second on a phone. Here they are made behind the start menu, one at a time, by drawing none of them. What is left when he presses start is done in the background.
export class Warmup {
  constructor(game, later) { this.g = game; this.later = later; this.n = 0; this.on = null } // later: functions that make what is only made when needed
  before() { // just before the picture is drawn
    if (this.off) return; const R = this.g.R, every = this.g.paused ? 3 : 12; if (++this.n % every || !(R.cold.length || this.later.length)) return
    if (!R.cold.length) return this.later.shift()() // makes a herd, which then waits in R.cold for its turn
    const h = R.cold.shift(); if (h.mesh.visible) return; h.mesh.visible = true; h.g.instanceCount = 0; this.on = h
  }
  after() { if (this.on) { this.on.mesh.visible = false; this.on = null } }
}
