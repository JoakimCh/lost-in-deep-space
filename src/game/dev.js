// The test panel: which ship, how much of everything, jump to any kind of room, and a list of what was fun. For
// development.
import { OPT, HOME, configure, seedOf, secX, secZ } from '../ship/core.js'
import { layout, doorsOf } from '../ship/layout.js'
import { planShip } from '../plan/planner.js'
import { usePlan, plain, revive, allRooms, PLAN as SHIP } from '../ship/sections.js'
import { blueprint } from '../blueprint/viewer.js'
import { sensed } from './sensors.js'
import { ROOMNAME, nameOf, sectionName, sectorCondition, moodOf, wetRoom, levelAt, walkersAt,
  beatOf } from '../ship/plan.js'
import { buildRoom } from '../ship/rooms.js'
import { $, folds } from './ui.js'
import { spotOf, toSpot } from './lightinfo.js'
import { GUNS } from '../ship/guns.js'

const get = key => {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

const set = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

const DEV = 'erebos.dev'
const VOTES = 'erebos.votes'
let cfg = { seed: HOME, opt: {} }

// before anything is generated
export function loadConfig() {
  const query = new URLSearchParams(location.search)
  const saved = get(DEV)
  const seed = new URLSearchParams(location.search).get('seed')
  cfg = { seed: seed || saved?.seed || HOME, opt: saved?.opt || {} }
  configure({ seed: seedOf(cfg.seed), opt: cfg.opt })
  planning = plan({ seed: cfg.seed === HOME ? undefined : seedOf(cfg.seed) >>> 8,
    ...['length', 'width', 'decks'].reduce((sum, kind) => query.get(kind) ? { ...sum, [kind]: +query.get(kind) } : sum,
      {}) })
  return cfg
}

// done when the ship is planned. Nothing may be asked about the ship before that.
export let planning = null
export const planTime = { ms: 0 }

const plan = options =>
  new Promise(done => {
    const here = () => {
      const now = performance.now()
      const plan = planShip(options)
      planTime.ms = performance.now() - now
      return plain(plan)
    }
    const use = plan => {
      usePlan(revive(plan))
      done()
    }
    try {
      const worker = new Worker(new URL('../plan/worker.js', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }) => {
        if (data.done || data.kept) worker.terminate()
        if (data.plan) {
          planTime.ms = data.ms
          use(data.plan)
        }
      }
      worker.onerror = () => {
        worker.terminate()
        use(here())
      }
      worker.postMessage(options)
    } catch {
      use(here())
    }
  })

export const shipName = () => cfg.seed
export const cap = text =>
  text.charAt(0).toUpperCase() + text.slice(1).toLowerCase().replace(/\d+[a-z]\b/g, entry => entry.toUpperCase())
const DIAL = { water: 'Flooded decks', creatures: 'Nests and vermin', decay: 'Rust and overgrowth',
  light: 'Working lights', dens: 'Hideouts', odd: 'Strange rooms', walkers: 'What walks the ship' }
const STEPS = [[0, 'None'], [.5, 'Less'], [1, 'Normal'], [2, 'More'], [4, 'A lot']]
const FIRST_WORDS =
  'amber ashen black brass cobalt cold copper dim dusty faint far grey hollow iron late low mute old pale quiet rusted salt silent slow still sunken'
    .split(' ')
const SECOND_WORDS =
  'anchor bell crow dawn ember gull harbour heron keel lantern lark mast moth needle orchard owl raven reed river sparrow tide well wharf winter wren'
    .split(' ')

const roll = () => {
  const anyOf = words => words[Math.random() * words.length | 0]
  return anyOf(FIRST_WORDS) + '-' + anyOf(SECOND_WORDS)
}

const lvl = room => levelAt(secX(room.cx), room.cy, secZ(room.cz))
// What can be jumped to: every room type, and the special ones that are not a type of their own.
const has = text => room => room.type === 'corridor' && buildRoom(room, .3, false).uses.some(use => use.type === text)

const SPECIAL = {
  recycler: ['Water recycler',
    room => room.type === 'lab' && buildRoom(room, .3, false).uses.some(use => use.type === 'recycler')],
  bobble: ['Bobblehead', room =>
    room.type !== 'corridor' &&
    buildRoom(room, .3, false).items.some(item => item.kind === 'bobble' && item.shut === undefined)],
  walker: ['Something that walks',
    room => room.type === 'corridor' && walkersAt(...beatOf(secX(room.cx), room.cy, secZ(room.cz))).length > 0],
  hatch: ['Robot hatch', room => room.type === 'corridor' && buildRoom(room, .3, false).hatches.length > 0],
  poster: ['Poster',
    room =>
      ['corridor', 'lounge', 'laundry', 'office'].includes(room.type) && buildRoom(room, .3, false).prints.length > 0],
  post: ['Pneumatic post', has('post')],
  rods: ['Fishing rods', has('rods'), 2],
  den: ['Hideout', room => room.den],
  nest: ['Nest', room => room.nest],
  pump: ['Pump room', room => room.pump, 1],
  wet: ['Flooded corridor', room => room.type === 'corridor' && lvl(room) > 0, 1],
  lockout: ['Airlock to the outside', room => !!room.lock],
  deep: ['Deep water', room => room.type === 'corridor' && lvl(room) > 2, 1],
  sealed: ['Sealed room', room => room.sealed],
  sensor: ['Lamps with sensors', room =>
    room.width * room.depth >= 6 && sensed(room, 4) &&
    sensed(room, buildRoom(room, .3, false).lamps.filter(lamp => lamp[7] > 7.5 && lamp[6] > 0).length)]
}

const want = kind => SPECIAL[kind]?.[1] || (room => room.type === kind && !room.den)
const seen = new Set()

// the nearest one not jumped to before, searching outwards
export async function findRoom(kind, from) {
  const ok = want(kind)
  const far = room =>
    Math.abs(secX(room.cx) - from[0]) + Math.abs(room.cy - from[1]) * .8 + Math.abs(secZ(room.cz) - from[2]) * .7
  const rooms = allRooms().map(room => [far(room), room]).sort((a, b) => a[0] - b[0])
  let now = performance.now()
  for (const [, room] of rooms) {
    if (ok(room) && !seen.has(room.id)) {
      seen.add(room.id)
      return room
    }
    if (performance.now() - now > 30) {
      await new Promise(done => setTimeout(done))
      now = performance.now()
    }
  }
  if (seen.size) {
    const size = seen.size
    for (const id of seen) {
      const [sx, sy, sz, i] = id.split(',').map(Number)
      const room = layout(sx, sy, sz).rooms[i]
      if (room && ok(room)) seen.delete(id)
    }
    if (seen.size < size) return findRoom(kind, from)
  }
  return null
}

const facts = game => {
  const current = game.world.current
  const room = game.world.rooms.get(current?.id)
  if (!current) return null
  const [sx, sy, sz] = current.id.split(',').map(Number)
  return {
    ship: cfg.seed,
    id: current.id,
    what: current.den ? 'hideout' : cap(nameOf(current) || 'corridor'),
    where: `${cap(sectionName(sx, sy, sz))}, deck ${sy}`,
    size: `${current.width * 4}x${current.depth * 4} m`,
    state: [room?.cond || sectorCondition(sx, sy, sz), moodOf(current) + ' light', room?.live && 'lights restored',
      wetRoom(current) && `${Math.round(game.world.level(room) * 100)} cm of water`, current.nest && 'nest',
      !current.nest && current.infest && 'near a nest', current.sealed && 'sealed'].filter(
        Boolean
      ).join(', ')
  }
}

const report = votes =>
  [`Ship ${cfg.seed}. Settings: ${Object.keys(DIAL).map(key => `${key} ${OPT[key]}`).join(', ')}.`, ...votes.map(vote =>
    `${vote.fun > 0 ? 'FUN' : 'BORING'}  ${vote.what}, ${vote.where} [${vote.id}${
      vote.ship !== cfg.seed ? ' on ' + vote.ship : ''
    }] ${vote.size}. ${vote.state}.${vote.say ? '  "' + vote.say + '"' : ''}`
  )].join('\n')

let page = 'tools' // which half of the test tab is open

// The ship he is in, drawn from the very plan it is built from: to see for oneself that both agree
const shipPage = (screen, game) =>
  blueprint({ plan: SHIP, ...(game
    ? {
      here:
        () => [game.player.pos[0] / 4, game.player.pos[2] / 4, Math.round(game.player.pos[1] / 4.5), game.player.yaw],
      enter: room => {
        const to = allRooms().find(seed => seed.plan === room.id)
        if (to) {
          screen.close()
          game.goto(to)
        }
      }
    }
    : {}) }).root

export function devPanel(screen, game, close) { // game: the running game, or null on the title screen
  const halves = $('nav', { className: 'subs' },
    ...[['tools', 'Tools'], ['ship', 'Ship']].map(([key, name]) =>
      $('button', { ...(key === page ? { 'aria-current': 'page' } : {}), onclick: () => {
        page = key
        devPanel(screen, game, close)
      } }, name)
    ))
  if (page === 'ship') {
    return screen.panel('Test',
      $('div', {}, halves,
        SHIP ? shipPage(screen, game) : $('p', {}, 'The ship is still being planned. Try again in a moment.')), close)
  }
  const box = $('div', { className: 'dev' })
  const next = { seed: cfg.seed, opt: { ...cfg.opt } }
  const done = $('p', { role: 'status' })
  if (game) {
    const known = facts(game)
    const votes = get(VOTES) || []
    const node = $('p', {})
    const txt = $('textarea', { rows: 5, readOnly: true, ariaLabel: 'Your list' })
    const say = $('input', { placeholder: 'A word about why (optional)', ariaLabel: 'A word about why',
      maxLength: 200 })
    const show = () => {
      node.textContent = votes.length ? `${votes.length} noted so far.` : 'Nothing noted yet.'
      txt.value = report(votes)
      txt.classList.toggle('hide', !votes.length)
      tools.classList.toggle('hide', !votes.length)
    }
    const vote = fun => {
      votes.push({ ...known, fun, say: say.value.trim() })
      say.value = ''
      set(VOTES, votes)
      show()
    }
    const copy = $('button', { className: 'btn', onclick: async () => {
      try {
        await navigator.clipboard.writeText(txt.value)
        copy.textContent = 'Copied'
      } catch {
        txt.focus()
        txt.select()
        copy.textContent = 'Selected, copy it now'
      }
      setTimeout(() => copy.textContent = 'Copy the list', 2500)
    } }, 'Copy the list')
    const tools = $('div', { className: 'row' }, copy, $('button', { className: 'btn', onclick: () => {
      votes.length = 0
      set(VOTES, votes)
      show()
    } }, 'Clear'))
    if (known) {
      box.append($('h3', {}, 'Where you stand'), $('p', {}, `${known.what}, ${known.where}. ${cap(known.state)}.`), say,
        $('div', { className: 'row' }, $('button', { className: 'btn pri', onclick: () => vote(1) }, 'Fun'),
          $('button', { className: 'btn', onclick: () => vote(-1) }, 'Boring')), node, txt, tools)
    }
    show()
    const kinds = $('div', { className: 'chips' })
    const at = [secX(game.world.current.cx), game.world.current.cy, secZ(game.world.current.cz)]
    const status = $('p', { role: 'status' }, 'Goes to the nearest one. Press the same one again for another.')
    let busy = false
    for (const [kind, text] of [...Object.entries(SPECIAL).map(([key, v]) => [key, v[0]]),
      ...Object.entries(ROOMNAME).filter(([key]) => key !== 'corridor' && !SPECIAL[key]).map((
        [key, v]
      ) => [key, cap(v)]).sort((a, b) => a[1] < b[1] ? -1 : 1)])
    {
      kinds.append($('button', { className: 'btn', onclick: async () => {
        if (busy) return
        busy = true
        status.textContent = `Looking for: ${text}`
        const room = await findRoom(kind, at)
        busy = false
        if (!room) {
          status.textContent = `This ship has none within reach: ${text}`
          return
        }
        screen.close()
        game.goto(room)
      } }, text))
    }
    const seek = $('input', { className: 'find', placeholder: 'Find a kind of room', ariaLabel: 'Find a kind of room',
      oninput: () => {
        const seed = seek.value.trim().toLowerCase()
        for (const child of kinds.children) {
          child.classList.toggle('hide', !child.textContent.toLowerCase().includes(seed))
        }
      } })
    box.append($('h3', {}, 'Jump to'), seek, status, kinds)
    let cur = game.save.gun
    const guns = $('div', { className: 'row' })
    const arms = () =>
      guns.replaceChildren(
        ...Object.keys(GUNS).map(kind =>
          $('button', { className: 'btn', ariaPressed: cur === kind ? 'true' : null, onclick: () => {
            game.arm(kind)
            cur = kind
            arms()
          } }, GUNS[kind].name)
        )
      )
    arms()
    const spot = $('input', { ariaLabel: 'A place', placeholder: 'HERE ...' })
    const safe = $('input', { type: 'checkbox', checked: !!game.save.safe, onchange: () => {
      game.save.safe = safe.checked ? 1 : 0
      game.store()
    } })
    box.prepend($('h3', {}, 'Help'),
      $('p', {}, 'In your hand. A gun comes with full magazines and takes the place of the one of its size.'), guns,
      $('div', { className: 'row' }, $('button', { className: 'btn', onclick: event => {
        game.supplies()
        event.target.textContent = 'Supplies added'
      } }, 'Give me supplies'), $('button', { className: 'btn', onclick: event => {
        event.target.textContent = game.magazines() ? 'All guns are full' : 'You have no gun'
      } }, 'New magazines'), $('button', { className: 'btn', onclick: event => {
        game.save.cat ||= { cat: 0, meals: 3, hour: game.save.hours }
        game.save.cat.meals = Math.max(3, game.save.cat.meals)
        if (!game.cats.companion) game.cats.back = 3
        event.target.textContent = 'Walk on, it will catch up'
      } }, 'A cat that knows me'), $('button', { className: 'btn', onclick: event => {
        game.save.pee = 95
        event.target.textContent = 'Better hurry'
      } }, 'Full bladder'), $('button', { className: 'btn', onclick: event => {
        game.save.drunk = 75
        event.target.textContent = 'Hic'
      } }, 'Make me drunk'), $('button', { className: 'btn', onclick: event => {
        game.save.drunk = 0
        game.save.drinking = { habit: 90, time: 5, times: 0, know: 2 }
        event.target.textContent = 'Last drink: five hours ago'
      } }, 'Make me dependent'), $('label', {}, safe, 'Nothing can hurt me')),
      $('div', { className: 'row' },
        $('label', {}, $('input', { type: 'checkbox', checked: screen.opts.perf, onchange: event => {
          screen.opts.perf = event.target.checked
        } }), 'Show frame times'),
        $('label', {}, $('input', { type: 'checkbox', checked: game.lightInfo.on, onchange: event =>
          game.lightInfo.set(event.target.checked) }), 'Show lights')),
      $('div', { className: 'row' }, $('button', { className: 'btn', onclick: async event => {
        const text = spotOf(game).join(' ')
        spot.value = text
        try {
          await navigator.clipboard.writeText(text)
          event.target.textContent = 'Copied'
        } catch {
          spot.select()
          event.target.textContent = 'Copy it from the field'
        }
      } }, 'Copy where I am'), spot, $('button', { className: 'btn', onclick: event => {
        if (toSpot(game, spot.value)) {
          close?.()
        } else {
          event.target.textContent = 'Not a place I know'
        }
      } }, 'Go there')))
  }
  const name = $('input', { value: next.seed, ariaLabel: 'Ship name', maxLength: 40, oninput: () => {
    next.seed = name.value.trim() || HOME
    diff()
  } })
  box.append($('h3', {}, 'The ship'),
    $('p', {}, `The same name always gives the same ship. ${HOME} is the usual one. Each ship keeps its own save.`),
    $('div', { className: 'row' }, name, $('button', { className: 'btn', onclick: () => {
      name.value = next.seed = roll()
      diff()
    } }, 'Roll a new one'), $('button', { className: 'btn', onclick: () => {
      name.value = next.seed = HOME
      next.opt = {}
      draw()
      diff()
    } }, 'Back to usual')))
  const dials = $('div', { className: 'dials' })
  const draw = () => {
    dials.replaceChildren()
    for (const key in DIAL) {
      const v = next.opt[key] ?? 1
      const select = $('select', { ariaLabel: DIAL[key], onchange: () => {
        next.opt[key] = +select.value
        diff()
      } }, ...STEPS.map(([step, text]) => $('option', { value: step, selected: step === v }, text)))
      dials.append($('label', {}, DIAL[key], select))
    }
  }
  const go = $('button', { className: 'btn pri', disabled: true, onclick: () => {
    game?.store()
    set(DEV, next)
    const query = new URLSearchParams(location.search)
    query.delete('seed')
    if (location.search !== (query.size ? '?' + query : '')) {
      location.search = query
    } else {
      location.reload()
    }
  } }, 'Use these settings')
  const diff = () => {
    go.disabled = next.seed === cfg.seed && Object.keys(DIAL).every(key => (next.opt[key] ?? 1) === (cfg.opt[key] ?? 1))
    done.textContent = go.disabled ? '' : 'The page reloads and the ship is rebuilt.'
  }
  draw()
  box.append(dials, $('div', { className: 'row' }, go), done)
  folds(box, ['Help', 'Where you stand', 'Jump to', ...(game ? [] : ['The ship'])])
  box.prepend(halves)
  screen.panel('Test', box, close)
}

// Just inside a doorway, looking in.
export function standIn(room) {
  const door = doorsOf(room).find(door => door.kind !== 'vent') || doorsOf(room)[0]
  if (!door) {
    return { pos: [(room.cx + room.width / 2) * 4, room.cy * 4.5 + .01, (room.cz + room.depth / 2) * 4], yaw: 0 }
  }
  const fromHere = door.from[0] >= room.cx && door.from[0] < room.cx + room.width && door.from[2] >= room.cz &&
    door.from[2] < room.cz + room.depth
  const me = fromHere ? door.from : door.to
  const thereCell = fromHere ? door.to : door.from
  const dx = me[0] - thereCell[0]
  const dz = me[2] - thereCell[2]
  return { pos: [(me[0] + .5 - dx * .23) * 4, room.cy * 4.5 + .01, (me[2] + .5 - dz * .23) * 4],
    yaw: Math.atan2(-dx, -dz) }
}
