import { ICON } from './ui.js'

// Where a thumb takes hold of the walking stick: only low on the left, about as far up as a thumb rests. Everywhere
// else a swipe turns the camera. It counts where the touch began, so either may leave its area
// Upright it is low, and lower still with a weapon out, so that there is room above it for the finger that fires
// zone: { h, gun, w } = how high, how high with a weapon out, how wide, as shares of the screen. What was changed in
// the menu (Settings, Controls) is kept for each way of holding it
const KEEP = 'erebos.stick'

const kept = () => {
  try {
    return JSON.parse(localStorage.getItem(KEEP)) || {}
  } catch {
    return {}
  }
}

let own = kept()
const way = (W, H) => H > W ? 'up' : 'side'

const usual = (W, H) => {
  const s = Math.min(.62, Math.max(240 / H, .34))
  return H > W ? { h: Math.max(195 / H, .27), gun: Math.max(160 / H, .21), w: .42 } : { h: s, gun: s, w: .42 }
}

export const zone = (W = innerWidth, H = innerHeight) => ({ ...usual(W, H), ...own[way(W, H)] })

// q: nothing = as it was made
export const setZone = (q, W = innerWidth, H = innerHeight) => {
  const k = way(W, H)
  if (q) {
    own[k] = { ...own[k], ...q }
  } else {
    delete own[k]
  }
  try {
    localStorage.setItem(KEEP, JSON.stringify(own))
  } catch {}
}

export const walks = (x, y, armed, W = innerWidth, H = innerHeight) => {
  const z = zone(W, H)
  return x < W * z.w && y > H * (1 - (armed ? z.gun : z.h))
}

export class Input {
  constructor(ui, canvas, pl) {
    this.x = this.y = 0
    this.run = false
    this.keys = {}
    this.ev = {}
    this.enabled = false
    this.sens = 1
    const look = (dx, dy, k) => {
      if (!this.enabled) return
      if (pl.fine) k *= pl.fine
      pl.yaw -= dx * k
      pl.pitch = Math.max(-1.52, Math.min(1.52, pl.pitch - dy * k))
    }
    const fire = n => this.enabled && this.ev[n]?.()
    const MAP = { KeyE: 'use', KeyF: 'lamp', Tab: 'bag', KeyI: 'bag', KeyM: 'map', KeyG: 'full', KeyR: 'reload',
      KeyQ: 'gun', KeyT: 'track', Space: 'jump' }
    const hold = v => {
      this.ev.fire?.(this.enabled && v)
    }
    this.hold = hold
    addEventListener('keydown', e => {
      if (e.code === 'Tab' || e.code === 'Space' && this.enabled) e.preventDefault()
      if (e.repeat) return
      this.keys[e.code] = 1
      if (e.code === 'Escape' || (e.code === 'Tab' || e.code === 'KeyI') && !this.enabled) {
        this.ev.esc?.()
      } else if (MAP[e.code]) fire(MAP[e.code])
      if (e.code === 'KeyC') pl.crouch = !pl.crouch
    })
    addEventListener('keyup', e => {
      this.keys[e.code] = 0
    })
    addEventListener('blur', () => {
      this.keys = {}
    })
    if (!ui.touch) {
      canvas.addEventListener('click', () => {
        if (!this.enabled) return
        if (document.pointerLockElement !== canvas) {
          this.lock(canvas)
        } else if (!this.armed?.()) fire('use')
      })
      canvas.addEventListener('mousedown', e => {
        if (e.button === 0 && document.pointerLockElement === canvas) hold(true)
      })
      canvas.addEventListener('mousedown', e => {
        if (e.button === 2 && document.pointerLockElement === canvas) fire('aim')
      })
      canvas.addEventListener('contextmenu', e => e.preventDefault())
      addEventListener('mouseup', e => {
        if (e.button === 0) hold(false)
      })
      addEventListener('wheel', e => {
        if (document.pointerLockElement === canvas && !this.wh) {
          this.wh = 1
          setTimeout(() => {
            this.wh = 0
          }, 250)
          if (this.armed?.() !== undefined) fire('gun')
        }
      }, { passive: true })
      addEventListener('mousemove', e => {
        if (document.pointerLockElement === canvas) {
          look(e.movementX, e.movementY, .0021 * this.sens)
        } else if (e.buttons & 1 && e.target === canvas) look(e.movementX, e.movementY, .004)
      })
    } else {
      const L = ui.look
      const nub = ui.nub
      const T = new Map()
      this.tm = null
      // The first finger outside the stick turns the camera. With a weapon out, one more finger there fires for as long
      // as it is down
      // steer: the camera is turned from the weapon button
      const has = k => [...T.values()].some(t => t[k])
      const shots = () => hold(has('shot') ? 2 : false)
      let steer = 0
      L.addEventListener('pointerdown', e => {
        L.setPointerCapture(e.pointerId)
        const left = !has('left') && walks(e.clientX, e.clientY, !!this.armed?.())
        const shot = !left && (steer || has('look')) && !!this.armed?.()
        T.set(e.pointerId, { left, shot, look: !left && !shot, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY,
          t: performance.now(), m: 0 })
        if (shot) {
          shots()
          try {
            localStorage.setItem('erebos.fired', 1)
          } catch {}
        }
        if (left) {
          nub.style.display = 'block'
          nub.style.left = e.clientX + 'px'
          nub.style.top = e.clientY + 'px'
          nub.firstChild.style.transform = ''
        }
      })
      L.addEventListener('pointermove', e => {
        const t = T.get(e.pointerId)
        if (!t) return
        const dx = e.clientX - t.x
        const dy = e.clientY - t.y
        t.x = e.clientX
        t.y = e.clientY
        t.m += Math.abs(dx) + Math.abs(dy)
        if (t.left) {
          let a = (t.x - t.sx) / 50
          let b = (t.sy - t.y) / 50
          const l = Math.hypot(a, b)
          this.run = l > 1.45
          if (l > 1) {
            a /= l
            b /= l
          }
          this.tm = [a, b]
          nub.firstChild.style.transform = `translate(${a * 40}px,${-b * 40}px)`
        } else if (t.look) look(dx, dy, .0052 * this.sens)
      })
      const up = e => {
        const t = T.get(e.pointerId)
        if (!t) return
        T.delete(e.pointerId)
        if (t.left) {
          this.tm = null
          this.run = false
          nub.style.display = 'none'
        } else if (t.shot) {
          shots()
        } else if (e.type === 'pointerup' && t.m < 8 && performance.now() - t.t < 260) fire('use')
      }
      L.addEventListener('pointerup', up)
      L.addEventListener('pointercancel', up)
      // f: at the first touch. With a second function the button knows two things: `tap` when it was short, `long`
      // while it is held (true, then false)
      const btn = (id, label, icon, f, long, drag) => {
        const b = document.createElement('button')
        b.id = id
        b.ariaLabel = label
        b.innerHTML = icon
        ui.act.append(b)
        if (!long) {
          b.addEventListener('pointerdown', e => {
            e.preventDefault()
            f()
          })
          return
        }
        let who = null
        let timer = 0
        let on = 0
        let x
        let y
        b.addEventListener('contextmenu', e => e.preventDefault())
        b.addEventListener('pointerdown', e => {
          e.preventDefault()
          if (who !== null) return
          who = e.pointerId
          x = e.clientX
          y = e.clientY
          on = 0
          b.setPointerCapture(who)
          if (drag) steer = 1
          timer = setTimeout(() => {
            on = this.enabled && long(true) !== false ? 1 : 0
          }, 260)
        })
        b.addEventListener('pointermove', e => {
          if (!drag || e.pointerId !== who) return
          look(e.clientX - x, e.clientY - y, .0052 * this.sens)
          x = e.clientX
          y = e.clientY
        })
        for (const n of ['pointerup', 'pointercancel']) {
          b.addEventListener(n, e => {
            if (e.pointerId !== who) return
            who = null
            clearTimeout(timer)
            if (drag) steer = 0
            if (on) {
              long(false)
            } else if (n === 'pointerup') f()
            on = 0
          })
        }
      }
      btn('b-use', 'Use', ICON.hand, () => fire('use'))
      btn('b-lamp', 'Lamp', ICON.lamp, () => fire('lamp'))
      btn('b-gun', 'Draw or put away the weapon. Hold to aim', ICON.gun, () => {
        fire('gun')
        let done
        try {
          done = localStorage.getItem('erebos.fired')
        } catch {}
        if (!done && this.enabled && this.armed?.()) {
          ui.say('Turn with one finger. A second one, above the stick, strikes or fires for as long as you hold it.')
        }
      }, v => this.ev.raise?.(v), true)
      let stood = 0
      const b = [() => {
        if (stood) {
          stood = 0
          if (!pl.swim) return
        }
        fire('jump')
      }, v => {
        if (v && !stood && this.enabled) pl.crouch = true
      }]
      btn('b-jump', 'Jump. Hold to crouch', ICON.jump + ICON.duck, b[0], b[1])
      ui.act.querySelector('#b-jump').addEventListener('pointerdown', () => {
        stood = pl.crouch && this.enabled ? 1 : 0
        if (stood) pl.crouch = false
      })
      ui.am.addEventListener('pointerdown', () => fire('reload'))
    }
  }

  lock(c) {
    try {
      const p = c.requestPointerLock?.()
      p?.catch?.(() => {})
    } catch {}
  }

  poll() {
    const k = this.keys
    if (!this.enabled) {
      this.x = this.y = 0
      return this
    }
    if (this.tm) {
      this.x = this.tm[0]
      this.y = this.tm[1]
    } else {
      this.x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0)
      this.y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0)
      const l = Math.hypot(this.x, this.y)
      if (l > 1) {
        this.x /= l
        this.y /= l
      }
      this.run = !!(k.ShiftLeft || k.ShiftRight)
    }
    return this
  }
}
