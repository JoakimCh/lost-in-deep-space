// The rules of DIGGER, without its picture: a man, gold, and watchmen who want him. He runs, climbs, hangs from ropes and
// falls without harm; he cannot jump. What he can do is dig a hole beside his feet, that closes again after a while.
// When he has all the gold, ladders appear that lead out at the top.
// A level is 16 lines of 28: # brick, = steel nobody can dig, H ladder, - rope, $ gold, S ladder that appears at the end,
// r the man, g a watchman
export const ACROSS = 28
export const DOWN = 16
const RUN = 7 // fields a second
const FALL = 9.5
const DIG = .28 // seconds he stands still for it
const OPEN = 5.4 // how long a hole stays
const HELD = 2.6 // how long a watchman sits in it
const BACK = 1.2 // before one who was buried comes back

const at = (x, y) => y * ACROSS + x

const DRAWN = [
  // the first one shows what there is
  `
S                          S
S     $              $     S
S  #####H##########H#####  S
S       H----------H       S
S  $    H    $     H    $  S
#####H######H##########H####
     H      H          H    
  $  H      H     g    H  $ 
 ####H##H########H#####H### 
     H  H        H     H    
   $    H   $    H   $      
##H############H############
  H            H            
  H   $        H    r    $  
############################
============================`,
  // two towers and a rope between them
  `
             S              
 $           S            $ 
####H###     S     ###H#####
    H   -----H-----   H     
    H        H        H     
 ###H##H     H     H##H#### 
       H  $  H  $  H        
  $    H ####H#### H    $   
#####H###    H    ###H######
     H   g   H       H      
     H  -----H-----  H      
##H#####     H     #####H###
  H      $   H   $      H   
  H     ###########     H   
$ H   r                 H  $
############################`,
  // rooms one has to dig into, and out of
  `
 S                        S 
 S   $                $   S 
#########H######H###########
#        H      H          #
#   $    H  $   H      $   #
####H#########H#######H#####
    H   #   # H       H     
    H   # $ # H   g   H     
 ###H#############H######## 
    H             H         
 $  H         $   H      $  
#######H#############H######
       H   #         H      
   $   H   #  $      H  r   
############################
============================`
]

// what lies where, from its drawing
export function read(drawing) {
  const lines = drawing.replace(/^\n/, '').split('\n')
  const level = { fields: [], gold: [], guards: [], man: at(1, DOWN - 2), exits: [] }
  for (let y = 0; y < DOWN; y++) {
    for (let x = 0; x < ACROSS; x++) {
      const sign = lines[y]?.[x] || ' '
      const place = at(x, y)
      if (sign === '$') level.gold.push(place)
      if (sign === 'g') level.guards.push(place)
      if (sign === 'r') level.man = place
      if (sign === 'S') level.exits.push(place)
      level.fields.push('#=H-'.includes(sign) ? sign : ' ')
    }
  }
  return level
}

const solid = (fields, x, y) =>
  x < 0 || x >= ACROSS || y >= DOWN || y >= 0 && (fields[at(x, y)] === '#' || fields[at(x, y)] === '=')
const signAt = (fields, x, y) => y < 0 || y >= DOWN ? ' ' : fields[at(x, y)]

// does he stand, climb or hang there
export const holds = (fields, x, y) =>
  solid(fields, x, y + 1) || signAt(fields, x, y + 1) === 'H' || 'H-'.includes(signAt(fields, x, y))

const canGo = (fields, x, y, dx, dy) =>
  y + dy >= 0 && !solid(fields, x + dx, y + dy) && (dy >= 0 || signAt(fields, x, y) === 'H')

const canDig = (fields, x, y, side) =>
  signAt(fields, x + side, y + 1) === '#' && x + side >= 0 && x + side < ACROSS &&
  ' -'.includes(signAt(fields, x + side, y))

const WAYS = [[-1, 0], [1, 0], [0, -1], [0, 1]]

// where one can be next from a field. digs: also through a hole into the open space under it
export function next(fields, place, digs) {
  const x = place % ACROSS
  const y = Math.floor(place / ACROSS)
  if (!holds(fields, x, y)) return [place + ACROSS]
  const out = WAYS.filter(([dx, dy]) => canGo(fields, x, y, dx, dy)).map(([dx, dy]) => at(x + dx, y + dy))
  for (const side of digs ? [-1, 1] : []) {
    if (canDig(fields, x, y, side) && y + 2 < DOWN && !solid(fields, x + side, y + 2)) out.push(at(x + side, y + 2))
  }
  return out
}

// every field one can get to, and the step before it
function spreadFrom(start, beside) {
  const before = new Map([[start, -1]])
  for (const place of before.keys()) {
    for (const other of beside(place)) if (!before.has(other)) before.set(other, place)
  }
  return before
}

// Can it be finished, whatever he does first? From every field he can get to, all gold and the way out must be within
// reach: so there is no trap he cannot leave
export function fair({ fields, gold, man, exits }) {
  const reached = [...spreadFrom(man, place => next(fields, place, true)).keys()]
  const open = [...fields]
  for (const place of exits) open[place] = 'H'
  const leadsTo = (map, goal) => {
    const back = new Map()
    for (let place = 0; place < map.length; place++) {
      if (map[place] === '#' || map[place] === '=') continue
      for (const other of next(map, place, true)) back.set(other, [...back.get(other) || [], place])
    }
    const from = spreadFrom(goal, place => back.get(place) || [])
    return reached.every(place => from.has(place))
  }
  return gold.length > 0 && exits.some(place => place < ACROSS && leadsTo(open, place)) &&
    gold.every(place => reached.includes(place) && leadsTo(fields, place))
}

// A level nobody has drawn: floors with gaps, ladders between them, ropes over some gaps, now and then a closed room.
// Often the same on both sides, as people draw such things
function invented(dice, number) {
  const fields = Array(ACROSS * DOWN).fill(' ')
  const mirror = dice.chance(.55)
  const half = mirror ? ACROSS / 2 : ACROSS
  const set = (x, y, sign) => {
    if (x < 0 || x >= ACROSS || y < 0 || y >= DOWN) return
    fields[at(x, y)] = sign
    if (mirror) fields[at(ACROSS - 1 - x, y)] = sign
  }
  const floors = dice.pick([[2, 5, 8, 11, 14], [3, 6, 9, 12, 15], [2, 5, 9, 12, 15], [3, 7, 11, 15]])
  for (const y of floors) {
    const lowest = y === floors.at(-1)
    for (let x = 0; x < half; x++) set(x, y, y < 15 && !lowest && dice.chance(.04) ? '=' : '#')
    if (lowest) {
      for (let below = y + 1; below < DOWN; below++) for (let x = 0; x < half; x++) set(x, below, '=')
      continue
    }
    for (let gaps = dice.whole(1, mirror ? 2 : 3); gaps > 0; gaps--) {
      const wide = dice.whole(2, 5)
      const from = dice.whole(1, half - wide)
      const rope = dice.chance(.6)
      for (let x = from; x < from + wide; x++) {
        set(x, y, ' ')
        if (rope && y > 1) set(x, y - 1, '-')
      }
    }
  }
  // ladders from each floor to the one below it
  floors.slice(0, -1).forEach((y, i) => {
    for (let count = dice.whole(1, mirror ? 2 : 3); count > 0; count--) {
      const x = dice.whole(0, half - 1)
      for (let step = y; step < floors[i + 1]; step++) set(x, step, 'H')
    }
  })
  if (dice.chance(.5)) { // a room without a door
    const i = dice.whole(1, floors.length - 2)
    const x = dice.whole(2, half - 6)
    for (let y = floors[i] + 1; y < floors[i + 1]; y++) for (const side of [x, x + 4]) set(side, y, '#')
  }
  const free = [] // where one can stand
  for (let y = 1; y < DOWN - 1; y++) {
    for (let x = 0; x < ACROSS; x++) {
      if (signAt(fields, x, y) === ' ' && solid(fields, x, y + 1)) free.push(at(x, y))
    }
  }
  dice.shuffle(free)
  const low = free.filter(place => place > at(0, floors.at(-2)))
  const man = low[0] ?? free[0]
  const far = (one, other) =>
    Math.abs(one % ACROSS - other % ACROSS) + Math.abs(Math.floor(one / ACROSS) - Math.floor(other / ACROSS)) * 2
  const guards = free.filter(place => far(place, man) > 14).slice(0, Math.min(4, 1 + Math.floor(number / 3)))
  const gold = free.filter(place => place !== man && !guards.includes(place)).slice(0, Math.min(11, 6 + number % 6))
  const out = dice.pick(mirror ? [0, 1, 13] : [0, 1, 13, 26])
  const exits = []
  for (let y = 0; y < floors[0]; y++) {
    exits.push(at(out, y))
    if (mirror) exits.push(at(ACROSS - 1 - out, y))
  }
  return { fields, gold, guards, man, exits }
}

// number: 1 is the first. After those that were drawn come invented ones, others on every machine
export function levelOf(number, diceFrom) {
  if (number <= DRAWN.length) return read(DRAWN[number - 1])
  for (let attempt = 0; attempt < 400; attempt++) {
    const level = invented(diceFrom(number, attempt), number)
    if (level.guards.length && fair(level)) return level
  }
  return read(DRAWN[number % DRAWN.length])
}

export class Dig {
  constructor(level, number, dice) {
    this.dice = dice
    this.fields = [...level.fields]
    this.exits = level.exits
    this.gold = new Set(level.gold)
    this.holes = new Map() // field -> seconds it has been open
    this.man = this.somebody(level.man)
    this.guards = level.guards.map(place => ({ ...this.somebody(place), gold: false, held: 0, out: -1, away: 0 }))
    this.pace = Math.min(5.2, 3.5 + number * .16)
    this.digging = 0
    this.events = [] // what the picture and the loudspeaker should know: 'gold', 'dig', 'held', 'buried', 'open'
    this.state = 'runs' // 'dead', 'done'
    this.changed = true
  }

  somebody(place) {
    return { x: place % ACROSS, y: Math.floor(place / ACROSS), dx: 0, dy: 0, share: 0, face: 1, falls: false, steps: 0 }
  }

  placeOf(one) {
    return [one.x + one.dx * one.share, one.y + one.dy * one.share]
  }

  // is somebody carried there: by a floor, a ladder, a rope, or the head of a watchman in his hole
  carried(one) {
    return holds(this.fields, one.x, one.y) ||
      this.guards.some(guard => guard !== one && guard.held > 0 && guard.x === one.x && guard.y === one.y + 1)
  }

  dig(side) {
    const { man, fields } = this
    if (this.state !== 'runs' || this.digging > 0) return
    // while he runs, from the field he is nearest to
    const near = man.share > .5 && !man.dy
    const x = near ? man.x + man.dx : man.x
    if (man.falls || man.dy || !holds(fields, x, man.y) || !canDig(fields, x, man.y, side)) return
    if (this.gold.has(at(x + side, man.y)) ||
      this.guards.some(guard => guard.x === x + side && guard.y === man.y)) return
    Object.assign(man, { x, dx: 0, dy: 0, share: 0, face: side })
    const place = at(x + side, man.y + 1)
    fields[place] = ' '
    this.holes.set(place, 0)
    this.digging = DIG
    this.changed = true
    this.events.push('dig')
  }

  // one walks on. choose: asked for a direction whenever he has reached a field
  move(one, dt, pace, choose) {
    let left = dt
    while (left > 1e-6) {
      if (!one.dx && !one.dy) {
        one.falls = !this.carried(one)
        const [dx, dy] = one.falls ? [0, 1] : choose(one) || [0, 0]
        if (!dx && !dy) return
        if (!one.falls && !canGo(this.fields, one.x, one.y, dx, dy)) return
        Object.assign(one, { dx, dy })
        if (dx) one.face = dx
      }
      const speed = one.falls ? Math.max(FALL, pace) : pace
      const rest = (1 - one.share) / speed
      const used = Math.min(left, rest)
      one.share += used * speed
      one.steps += used * speed
      left -= used
      if (one.share > .9999) {
        Object.assign(one, { x: one.x + one.dx, y: one.y + one.dy, dx: 0, dy: 0, share: 0 })
        if (this.arrived(one)) return
      }
    }
  }

  // gives true when he stops there
  arrived(one) {
    const place = at(one.x, one.y)
    if (one === this.man) {
      if (this.gold.delete(place)) {
        this.events.push('gold')
        this.look()
      }
      if (one.y === 0 && this.left === 0) this.state = 'done'
      return this.state !== 'runs'
    }
    if (place !== one.out) one.out = one.out >= 0 && one.y * ACROSS + one.x === one.out - ACROSS ? one.out : -1
    if (this.holes.has(place) && one.out !== place) {
      one.held = HELD
      if (one.gold) { // he lets go of what he carried
        one.gold = false
        this.gold.add(place - ACROSS)
      }
      this.events.push('held')
      return true
    }
    if (!one.gold && this.gold.has(place) && this.dice.chance(.6)) {
      one.gold = true
      this.gold.delete(place)
    } else if (one.gold && !this.gold.has(place) && this.fields[place] === ' ' &&
      solid(this.fields, one.x, one.y + 1) &&
      this.dice.chance(.06))
    {
      one.gold = false
      this.gold.add(place)
    }
    return false
  }

  get left() { // gold that is not his yet
    return this.gold.size + this.guards.filter(guard => guard.gold).length
  }

  look() { // is that all? Then the way out appears
    if (this.left || !this.exits.length || this.fields[this.exits[0]] === 'H') return
    for (const place of this.exits) this.fields[place] = 'H'
    this.changed = true
    this.events.push('open')
  }

  // the shortest way to him, as if there were no holes. If there is none, towards the nearest place to him
  chase(guard) {
    const { man, fields } = this
    if (guard.out >= 0 && at(guard.x, guard.y) === guard.out - ACROSS) { // just climbed out: off to the side
      const side = Math.sign(man.x - guard.x) || 1
      return [side, -side].map(dx => [dx, 0]).find(([dx]) => canGo(fields, guard.x, guard.y, dx, 0))
    }
    const whole = this.holes.size ? [...fields] : fields
    for (const place of this.holes.keys()) whole[place] = '#'
    const start = at(guard.x, guard.y)
    const before = spreadFrom(start, place => next(whole, place, false))
    let goal = at(man.x, man.y)
    if (!before.has(goal)) {
      let least = Infinity
      for (const place of before.keys()) {
        const far = Math.abs(Math.floor(place / ACROSS) - man.y) * 2 + Math.abs(place % ACROSS - man.x)
        if (far < least) [least, goal] = [far, place]
      }
    }
    while (before.get(goal) !== start && before.get(goal) >= 0) goal = before.get(goal)
    if (goal === start) return null
    const way = [goal % ACROSS - guard.x, Math.floor(goal / ACROSS) - guard.y]
    const taken = this.guards.some(other =>
      other !== guard && !other.away && other.x + other.dx === guard.x + way[0] &&
      other.y + other.dy === guard.y + way[1]
    )
    return taken ? null : way
  }

  // wish: 'left', 'right', 'up', 'down' or nothing
  step(dt, wish) {
    if (this.state !== 'runs') return
    const { man, fields } = this
    const way = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[wish]
    // to turn round on the way he need not first arrive
    if (way && man.share && !man.falls && way[0] === -man.dx && way[1] === -man.dy) {
      Object.assign(man, { x: man.x + man.dx, y: man.y + man.dy, dx: way[0], dy: way[1], share: 1 - man.share })
      if (way[0]) man.face = way[0]
    }
    this.digging -= dt
    if (this.digging <= 0) this.move(man, dt, RUN, () => way)
    for (const guard of this.guards) {
      if (guard.away > 0) {
        if ((guard.away -= dt) <= 0) this.returns(guard)
        continue
      }
      if (guard.held > 0) {
        guard.held -= dt
        if (guard.held <= 0) { // up and out
          guard.held = 0
          guard.out = at(guard.x, guard.y)
          Object.assign(guard, { y: guard.y - 1, dx: 0, dy: 0, share: 0 })
        }
        continue
      }
      this.walk(guard, dt)
    }
    for (const [place, time] of this.holes) {
      if (time + dt < OPEN) {
        this.holes.set(place, time + dt)
        continue
      }
      this.holes.delete(place)
      fields[place] = '#'
      this.changed = true
      if (at(Math.round(this.placeOf(man)[0]), Math.round(this.placeOf(man)[1])) === place) this.state = 'dead'
      for (const guard of this.guards) {
        if (at(guard.x, guard.y) !== place || guard.away > 0) continue
        Object.assign(guard, { held: 0, away: BACK, gold: false })
        this.events.push('buried')
      }
    }
    const [x, y] = this.placeOf(man)
    if (this.guards.some(guard => {
      const [guardX, guardY] = this.placeOf(guard)
      return guard.away <= 0 && Math.abs(guardX - x) < .55 && Math.abs(guardY - y) < .6
    })) this.state = 'dead'
    this.look()
  }

  walk(guard, dt) {
    const out = guard.out // the hole he has left still lies open under him, and does not take him again
    const under = out >= 0 && at(guard.x, guard.y) === out - ACROSS
    const was = under ? this.fields[out] : null
    if (under) this.fields[out] = '#'
    this.move(guard, dt, this.pace, one => this.chase(one))
    if (under && this.holes.has(out)) this.fields[out] = was
  }

  returns(guard) { // from the top, where there is space
    const free = []
    for (let x = 0; x < ACROSS; x++) if (this.fields[at(x, 1)] === ' ' && Math.abs(x - this.man.x) > 4) free.push(x)
    Object.assign(guard, this.somebody(at(this.dice.pick(free.length ? free : [0]), 1)), { away: 0, out: -1 })
  }
}

export { DRAWN }
