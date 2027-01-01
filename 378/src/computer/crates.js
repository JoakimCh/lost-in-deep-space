// CRATES: push everything to its place. One can push but not pull, and only one crate at a time. In the end a way back is
// one key away, so nobody has to begin anew for one wrong step.
import { BRIGHT, DIM, YELLOW, GREEN, RED, WIDE } from './screen.js'
import { figure } from './digger.js'
import { keepScore } from './scores.js'

// Found by a search that goes backwards from the solved room, so every one can be done. The number: the fewest pushes.
// # wall, $ crate, . its place, * a crate in place, @ he, + he on a place
export const ROOMS = [
  [1, `
######
#@ $.#
#    #
######`],
  [12, `
   ###
   # #
   #.###
   #  .##
   #    ##
   ##  $@#
    ## $ #
     ##  #
      ####`],
  [15, `
  #####
 ##@..#
##    #
#     #
#    ##
#  $ #
# $ ##
##  #
 ####`],
  [21, `
####
#+.#
#  #####
#  ##  ###
#   # $  #
#      $ #
#       ##
#########`],
  [17, `
###
#+##
#..##
#   #
#$$$##
#    #
#    #
######`],
  [18, `
  #######
  #     #
  ### ..#
  ## $. #
  #@$  ##
  #  $##
  #   #
  #####`],
  [23, `

   #####
  ##...#
###   ##
#@$$  #
#   $##
#     #
#######`],
  [24, `
    #####
   ##...#
####    #
#       #
# $   ###
##   ##
 #$$##
 #@  #
 #####`],
  [27, `
########
#+..   ##
# #     #
#       #
# $ $ $ #
######  #
     ####`],
  [31, `
##########
#@ ...   #
#    $$$ #
# # ##  ##
######  #
     ####`],
  [24, `
   ######
  ##@...#
 ## $ . #
 #   $ ##
 #  $$ #
 #   ###
 #####`],
  [31, `
####
#+.##
# . #####
#       #
#      $##
## $  $  #
 #####   #
     #####`],
  [28, `


########
#...   ##
#.    $ #
#      ###
### $$ $@#
  ##    ##
   ######`],
  [28, `
 #####
##   #####
#...     #
##    # ##
 ##  $ ###
  ##   $@#
   ##$  ##
    #   #
    #####`],
  [33, `
 #########
 #..#    #
##.*   $ #
#@$  $   #
#######  #
      ####`],
  [33, `
  ######
  #+.. #
  # .  #
#####  #
# ##   #
#   $$ #
# $  $##
#     #
#######`],
  [30, `
  #######
###  .. #
#     .$##
#      $@#
##  ###  #
 #### #$ #
      #  #
      ####`],
  [36, `
    ######
 #### ...#
## #     #
#@$  $ .##
# $$  # #
#   #####
#####`],
  [43, `
 ########
 #+...  #
 ####  $#
    # $ ##
    ##$  #
    #   ##
    #  $ #
    #    #
    ######`],
  [34, `
      ####
      #+.#
    ###. #
   ##  . #
   # $$  #
 ###   # #
 #   $$ ##
 ##      #
  ########`],
  [33, `
######
#+.. ###
#.     ###
###   $  #
  ##  $  #
   # $ $ #
   #  # ##
   ######`]
]

const WAYS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }
const TOP = 48
const HIGH = 384

export function read(drawing) {
  const lines = drawing.replace(/^\n/, '').split('\n')
  const room = { wide: Math.max(...lines.map(line => line.length)), high: lines.length, walls: new Set(),
    places: new Set(), crates: [], man: [0, 0] }
  lines.forEach((line, y) =>
    [...line].forEach((sign, x) => {
      if (sign === '#') room.walls.add(`${x},${y}`)
      if ('.*+'.includes(sign)) room.places.add(`${x},${y}`)
      if ('$*'.includes(sign)) room.crates.push([x, y])
      if ('@+'.includes(sign)) room.man = [x, y]
    })
  )
  return room
}

export function crates(computer) {
  const { save, audio } = computer
  // how far he has come in this life, on whatever machine
  const reached = save.warehouse ||= { at: 0, score: 0 }
  let number = Math.min(reached.at, ROOMS.length - 1)
  let room
  let pushes
  let steps // to go back
  let moved // { from, crate, time }: what slides just now
  let done
  let turned = false
  const load = () => {
    room = read(ROOMS[number][1])
    pushes = 0
    steps = []
    moved = null
    done = 0
  }
  load()
  const crateAt = (x, y) => room.crates.findIndex(crate => crate[0] === x && crate[1] === y)
  const go = ([dx, dy]) => {
    const [x, y] = room.man
    const to = [x + dx, y + dy]
    if (room.walls.has(to.join())) return
    const crate = crateAt(...to)
    if (crate >= 0) {
      const next = [to[0] + dx, to[1] + dy]
      if (room.walls.has(next.join()) || crateAt(...next) >= 0) return audio.tone(null, .04, .06, 110, 90, 'square', .1)
      room.crates[crate] = next
      pushes++
      audio.noise(null, .06, .12, 260, .9, 'lowpass', .2, .01, 160)
      if (room.places.has(next.join())) audio.beep(700)
    }
    steps.push([[x, y], crate, to])
    room.man = to
    moved = { way: [dx, dy], crate, time: 0 }
    if (room.crates.every(place => room.places.has(place.join()))) {
      done = .01
      const fewest = ROOMS[number][0]
      if (number >= reached.at) {
        reached.at = number + 1
        reached.score += pushes <= fewest ? 100 : 50 // the shortest way counts double
        keepScore('CRATES', reached.score)
      }
      ;[523, 659, 784].forEach((pitch, i) => audio.tone(null, .05, .16, pitch, pitch, 'square', .1, .005, i * .1))
    }
  }
  const back = () => {
    const step = steps.pop()
    if (!step) return
    const [from, crate, to] = step
    room.man = from
    if (crate >= 0) {
      room.crates[crate] = to
      pushes--
    }
    moved = null
  }
  const onward = () => {
    number = (number + 1) % ROOMS.length
    load()
  }
  return { quiet: true, keys: () =>
    done
      ? [['NEXT', 'enter']]
      : [['◄', 'left'], ['▲', 'up'], ['▼', 'down'], ['►', 'right'], ['UNDO', 'z'], ['ANEW', 'r']],
    draw(screen, time, dt) {
      if (done) done += dt
      if (moved && (moved.time += dt * 9) >= 1) moved = null
      screen.print(1, 0, 'CRATES', YELLOW)
      screen.print(10, 0, `ROOM ${number + 1} OF ${ROOMS.length}`)
      screen.right(39, 0, reached.score, BRIGHT)
      screen.print(1, 1, `PUSHES ${pushes}`, DIM)
      screen.right(39, 1, `CAN BE DONE IN ${ROOMS[number][0]}`, DIM)
      if (done > .5) {
        screen.middle(28, pushes <= ROOMS[number][0] ? 'THE SHORTEST WAY THERE IS' : 'EVERYTHING IN ITS PLACE', BRIGHT)
        screen.button(30, 28, 'ENTER ►', 'enter', YELLOW)
      } else {
        screen.button(1, 28, 'Z UNDO', 'z', DIM)
        screen.button(10, 28, 'R ANEW', 'r', DIM)
        if (number < reached.at) screen.button(19, 28, 'N NEXT', 'n', DIM)
        if (number) screen.button(28, 28, 'P BEFORE', 'p', DIM)
      }
      screen.flush()
      const pen = screen.wipe(0, TOP, WIDE, HIGH)
      const size = Math.min(48, Math.floor((WIDE - 24) / room.wide), Math.floor((HIGH - 16) / room.high))
      const left = Math.floor((WIDE - room.wide * size) / 2)
      const top = TOP + Math.floor((HIGH - room.high * size) / 2)
      const dot = Math.max(1, Math.floor(size / 16))
      for (const place of room.walls) {
        const [x, y] = place.split(',').map(Number)
        pen.fillStyle = screen.inks[DIM]
        pen.fillRect(left + x * size, top + y * size, size - dot, size - dot)
        pen.globalAlpha = 1
        pen.fillStyle = '#000'
        pen.fillRect(left + x * size, top + y * size + Math.floor(size / 2) - dot, size, dot)
        pen.fillRect(left + x * size + Math.floor(size * (y % 2 ? .3 : .6)), top + y * size, dot, Math.floor(size / 2))
      }
      pen.strokeStyle = screen.inks[RED]
      for (const place of room.places) {
        const [x, y] = place.split(',').map(Number)
        pen.strokeRect(left + (x + .32) * size, top + (y + .32) * size, size * .36, size * .36)
      }
      const shift = moved ? moved.time - 1 : 0
      const [dx, dy] = moved ? moved.way : [0, 0]
      room.crates.forEach(([x, y], i) => {
        const home = room.places.has(`${x},${y}`)
        const slides = moved?.crate === i ? shift : 0
        const cornerX = left + (x + dx * slides) * size + dot * 2
        const cornerY = top + (y + dy * slides) * size + dot * 2
        const wide = size - dot * 5
        pen.fillStyle = '#000'
        pen.fillRect(cornerX, cornerY, wide, wide)
        pen.strokeStyle = screen.inks[home ? GREEN : YELLOW]
        pen.lineWidth = dot * 1.5
        pen.strokeRect(cornerX, cornerY, wide, wide)
        pen.strokeRect(cornerX + dot * 3, cornerY + dot * 3, wide - dot * 6, wide - dot * 6)
        pen.beginPath()
        pen.moveTo(cornerX + dot * 3, cornerY + dot * 3)
        pen.lineTo(cornerX + wide - dot * 3, cornerY + wide - dot * 3)
        if (home) {
          pen.moveTo(cornerX + wide - dot * 3, cornerY + dot * 3)
          pen.lineTo(cornerX + dot * 3, cornerY + wide - dot * 3)
        }
        pen.stroke()
      })
      // he, seen from the side as people drew it then
      const x = left + (room.man[0] + dx * shift) * size
      const y = top + (room.man[1] + dy * shift) * size
      if (dx) turned = dx < 0
      pen.fillStyle = screen.inks[BRIGHT]
      const large = Math.floor(size / 12)
      figure(pen, moved ? moved.crate >= 0 ? 'climb' : 'run' : 'stand', x + (size - large * 11) / 2,
        y + (size - large * 12) / 2, turned, false, large)
    }, key(name) {
    if (done) return done > .3 && (name === 'enter' || name === 'space') && onward()
    if (WAYS[name]) return go(WAYS[name])
    if (name === 'z' || name === 'y' || name === 'u' || name === 'delete') back()
    if (name === 'r') load()
    if (name === 'n' && number < reached.at) onward()
    if (name === 'p' && number) {
      number--
      load()
    }
  } }
}
