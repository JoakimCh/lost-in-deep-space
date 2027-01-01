import { ICON } from './icons.js'

// Where a thumb takes hold of the walking stick: only low on the left, about as far up as a thumb rests. Everywhere
// else a swipe turns the camera. It counts where the touch began, so either may leave its area
// Upright it is low, and lower still with a weapon out, so that there is room above it for the finger that fires
// zone: { high, gun, wide } = how high, how high with a weapon out, how wide, as shares of the screen. What was changed
// in the menu (Settings, Controls) is kept for each way of holding it
const KEEP = 'erebos.stick'

const kept = () => {
  try {
    return JSON.parse(localStorage.getItem(KEEP)) || {}
  } catch {
    return {}
  }
}

let own = kept()
const way = (width, height) => height > width ? 'up' : 'side'

const usual = (width, fullHeight) => {
  const height = Math.min(.62, Math.max(240 / fullHeight, .34))
  return fullHeight > width
    ? { high: Math.max(195 / fullHeight, .27), gun: Math.max(160 / fullHeight, .21), wide: .42 }
    : { high: height, gun: height, wide: .42 }
}

export const zone = (width = innerWidth, height = innerHeight) => ({ ...usual(width, height),
  ...own[way(width, height)] })

// choice: nothing = as it was made
export const setZone = (choice, width = innerWidth, height = innerHeight) => {
  const direction = way(width, height)
  if (choice) {
    own[direction] = { ...own[direction], ...choice }
  } else {
    delete own[direction]
  }
  try {
    localStorage.setItem(KEEP, JSON.stringify(own))
  } catch {}
}

export const walks = (clientX, clientY, armed, width = innerWidth, height = innerHeight) => {
  const z = zone(width, height)
  return clientX < width * z.wide && clientY > height * (1 - (armed ? z.gun : z.high))
}

export class Input {
  constructor(screen, canvas, player) {
    this.x = this.y = 0
    this.run = false
    this.keys = {}
    this.events = {}
    this.enabled = false
    this.sens = 1
    const look = (movementX, movementY, scale) => {
      if (!this.enabled) return
      if (player.fine) scale *= player.fine
      player.yaw -= movementX * scale
      player.pitch = Math.max(-1.52, Math.min(1.52, player.pitch - movementY * scale))
    }
    const fire = name => this.enabled && this.events[name]?.()
    const MAP = { KeyE: 'use', KeyF: 'lamp', Tab: 'bag', KeyI: 'bag', KeyM: 'map', KeyG: 'full', KeyR: 'reload',
      KeyQ: 'gun', KeyT: 'track', Space: 'jump' }
    const hold = v => {
      this.events.fire?.(this.enabled && v)
    }
    this.hold = hold
    addEventListener('keydown', event => {
      if (event.code === 'Tab' || event.code === 'Space' && this.enabled) event.preventDefault()
      if (event.repeat) return
      this.keys[event.code] = 1
      if (event.code === 'Escape' || (event.code === 'Tab' || event.code === 'KeyI') && !this.enabled) {
        this.events.esc?.()
      } else if (MAP[event.code]) fire(MAP[event.code])
      if (event.code === 'KeyC') player.crouch = !player.crouch
    })
    addEventListener('keyup', event => {
      this.keys[event.code] = 0
    })
    addEventListener('blur', () => {
      this.keys = {}
    })
    if (!screen.touch) {
      canvas.addEventListener('click', () => {
        if (!this.enabled) return
        if (document.pointerLockElement !== canvas) {
          this.lock(canvas)
        } else if (!this.armed?.()) fire('use')
      })
      canvas.addEventListener('mousedown', event => {
        if (event.button === 0 && document.pointerLockElement === canvas) hold(true)
      })
      canvas.addEventListener('mousedown', event => {
        if (event.button === 2 && document.pointerLockElement === canvas) fire('aim')
      })
      canvas.addEventListener('contextmenu', event => event.preventDefault())
      addEventListener('mouseup', event => {
        if (event.button === 0) hold(false)
      })
      addEventListener('wheel', event => {
        if (document.pointerLockElement === canvas && !this.locking) {
          this.locking = 1
          setTimeout(() => {
            this.locking = 0
          }, 250)
          if (this.armed?.() !== undefined) fire('gun')
        }
      }, { passive: true })
      addEventListener('mousemove', event => {
        if (document.pointerLockElement === canvas) {
          look(event.movementX, event.movementY, .0021 * this.sens)
        } else if (event.buttons & 1 && event.target === canvas) look(event.movementX, event.movementY, .004)
      })
    } else {
      const lookArea = screen.look
      const nub = screen.nub
      const table = new Map()
      this.touchMove = null
      // The first finger outside the stick turns the camera. With a weapon out, one more finger there fires for as long
      // as it is down
      // steer: the camera is turned from the weapon button
      const has = what => [...table.values()].some(touch => touch[what])
      const shots = () => hold(has('shot') ? 2 : false)
      let steer = 0
      lookArea.addEventListener('pointerdown', event => {
        lookArea.setPointerCapture(event.pointerId)
        const left = !has('left') && walks(event.clientX, event.clientY, !!this.armed?.())
        const shot = !left && (steer || has('look')) && !!this.armed?.()
        table.set(event.pointerId, { left, shot, look: !left && !shot, x: event.clientX, y: event.clientY,
          sx: event.clientX, sy: event.clientY, time: performance.now(), moved: 0 })
        if (shot) {
          shots()
          try {
            localStorage.setItem('erebos.fired', 1)
          } catch {}
        }
        if (left) {
          nub.style.display = 'block'
          nub.style.left = event.clientX + 'px'
          nub.style.top = event.clientY + 'px'
          nub.firstChild.style.transform = ''
        }
      })
      lookArea.addEventListener('pointermove', event => {
        const touch = table.get(event.pointerId)
        if (!touch) return
        const dx = event.clientX - touch.x
        const dy = event.clientY - touch.y
        touch.x = event.clientX
        touch.y = event.clientY
        touch.moved += Math.abs(dx) + Math.abs(dy)
        if (touch.left) {
          let stickX = (touch.x - touch.sx) / 50
          let stickY = (touch.sy - touch.y) / 50
          const distance = Math.hypot(stickX, stickY)
          this.run = distance > 1.45
          if (distance > 1) {
            stickX /= distance
            stickY /= distance
          }
          this.touchMove = [stickX, stickY]
          nub.firstChild.style.transform = `translate(${stickX * 40}px,${-stickY * 40}px)`
        } else if (touch.look) look(dx, dy, .0052 * this.sens)
      })
      const lifted = event => {
        const touch = table.get(event.pointerId)
        if (!touch) return
        table.delete(event.pointerId)
        if (touch.left) {
          this.touchMove = null
          this.run = false
          nub.style.display = 'none'
        } else if (touch.shot) {
          shots()
        } else if (event.type === 'pointerup' && touch.moved < 8 && performance.now() - touch.time < 260) fire('use')
      }
      lookArea.addEventListener('pointerup', lifted)
      lookArea.addEventListener('pointercancel', lifted)
      // act: at the first touch. With a second function the button knows two things: `tap` when it was short, `long`
      // while it is held (true, then false)
      const btn = (id, label, icon, act, long, drag) => {
        const element = document.createElement('button')
        element.id = id
        element.ariaLabel = label
        element.innerHTML = icon
        screen.act.append(element)
        if (!long) {
          element.addEventListener('pointerdown', event => {
            event.preventDefault()
            act()
          })
          return
        }
        let who = null
        let timer = 0
        let on = 0
        let x
        let y
        element.addEventListener('contextmenu', event => event.preventDefault())
        element.addEventListener('pointerdown', event => {
          event.preventDefault()
          if (who !== null) return
          who = event.pointerId
          x = event.clientX
          y = event.clientY
          on = 0
          element.setPointerCapture(who)
          if (drag) steer = 1
          timer = setTimeout(() => {
            on = this.enabled && long(true) !== false ? 1 : 0
          }, 260)
        })
        element.addEventListener('pointermove', event => {
          if (!drag || event.pointerId !== who) return
          look(event.clientX - x, event.clientY - y, .0052 * this.sens)
          x = event.clientX
          y = event.clientY
        })
        for (const name of ['pointerup', 'pointercancel']) {
          element.addEventListener(name, event => {
            if (event.pointerId !== who) return
            who = null
            clearTimeout(timer)
            if (drag) steer = 0
            if (on) {
              long(false)
            } else if (name === 'pointerup') act()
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
          screen.say(
            'Turn with one finger. A second one, above the stick, strikes or fires for as long as you hold it.'
          )
        }
      }, v => this.events.raise?.(v), true)
      let stood = 0
      const button = [() => {
        if (stood) {
          stood = 0
          if (!player.swim) return
        }
        fire('jump')
      }, v => {
        if (v && !stood && this.enabled) player.crouch = true
      }]
      btn('b-jump', 'Jump. Hold to crouch', ICON.jump + ICON.duck, button[0], button[1])
      screen.act.querySelector('#b-jump').addEventListener('pointerdown', () => {
        stood = player.crouch && this.enabled ? 1 : 0
        if (stood) player.crouch = false
      })
      screen.ammoBox.addEventListener('pointerdown', () => fire('reload'))
    }
  }

  lock(canvas) {
    try {
      const promise = canvas.requestPointerLock?.()
      promise?.catch?.(() => {})
    } catch {}
  }

  poll() {
    const keys = this.keys
    if (!this.enabled) {
      this.x = this.y = 0
      return this
    }
    if (this.touchMove) {
      this.x = this.touchMove[0]
      this.y = this.touchMove[1]
    } else {
      this.x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0)
      this.y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
      const distance = Math.hypot(this.x, this.y)
      if (distance > 1) {
        this.x /= distance
        this.y /= distance
      }
      this.run = !!(keys.ShiftLeft || keys.ShiftRight)
    }
    return this
  }
}
