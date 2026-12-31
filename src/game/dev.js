// The test panel: which ship, how much of everything, jump to any kind of room, and a list of what was fun. For
// development.
import { OPT, HOME, configure, seedOf, secX, secZ } from '../ship/core.js'
import { layout, doorsOf } from '../ship/layout.js'
import { planShip } from '../plan/planner.js'
import { usePlan, plain, revive, allRooms, P as SHIP } from '../ship/sections.js'
import { blueprint } from '../blueprint/viewer.js'
import { sensed } from './sensors.js'
import { ROOMNAME, nameOf, sectionName, sectorCondition, moodOf, wetRoom, levelAt, walkersAt,
  beatOf } from '../ship/plan.js'
import { buildRoom } from '../ship/rooms.js'
import { $, folds } from './ui.js'
import { spotOf, toSpot } from './lightinfo.js'
import { GUNS } from '../ship/guns.js'

const get = k => {
  try {
    return JSON.parse(localStorage.getItem(k))
  } catch {
    return null
  }
}

const set = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {}
}

const DEV = 'erebos.dev'
const VOTES = 'erebos.votes'
let cfg = { seed: HOME, opt: {} }

// before anything is generated
export function loadConfig() {
  const P = new URLSearchParams(location.search)
  const s = get(DEV)
  const q = new URLSearchParams(location.search).get('seed')
  cfg = { seed: q || s?.seed || HOME, opt: s?.opt || {} }
  configure({ seed: seedOf(cfg.seed), opt: cfg.opt })
  planning = plan({ seed: cfg.seed === HOME ? undefined : seedOf(cfg.seed) >>> 8,
    ...['length', 'width', 'decks'].reduce((o, k) => P.get(k) ? { ...o, [k]: +P.get(k) } : o, {}) })
  return cfg
}

// done when the ship is planned. Nothing may be asked about the ship before that.
export let planning = null
export const planTime = { ms: 0 }

const plan = o =>
  new Promise(done => {
    const here = () => {
      const t = performance.now()
      const p = planShip(o)
      planTime.ms = performance.now() - t
      return plain(p)
    }
    const use = p => {
      usePlan(revive(p))
      done()
    }
    try {
      const w = new Worker(new URL('../plan/worker.js', import.meta.url), { type: 'module' })
      w.onmessage = ({ data }) => {
        if (data.done || data.kept) w.terminate()
        if (data.plan) {
          planTime.ms = data.ms
          use(data.plan)
        }
      }
      w.onerror = () => {
        w.terminate()
        use(here())
      }
      w.postMessage(o)
    } catch {
      use(here())
    }
  })

export const shipName = () => cfg.seed
export const cap = t =>
  t.charAt(0).toUpperCase() + t.slice(1).toLowerCase().replace(/\d+[a-z]\b/g, c => c.toUpperCase())
const DIAL = { water: 'Flooded decks', creatures: 'Nests and vermin', decay: 'Rust and overgrowth',
  light: 'Working lights', dens: 'Hideouts', odd: 'Strange rooms', walkers: 'What walks the ship' }
const STEPS = [[0, 'None'], [.5, 'Less'], [1, 'Normal'], [2, 'More'], [4, 'A lot']]
const A =
  'amber ashen black brass cobalt cold copper dim dusty faint far grey hollow iron late low mute old pale quiet rusted salt silent slow still sunken'
    .split(' ')
const B =
  'anchor bell crow dawn ember gull harbour heron keel lantern lark mast moth needle orchard owl raven reed river sparrow tide well wharf winter wren'
    .split(' ')

const roll = () => {
  const p = a => a[Math.random() * a.length | 0]
  return p(A) + '-' + p(B)
}

const lvl = r => levelAt(secX(r.cx), r.cy, secZ(r.cz))
// What can be jumped to: every room type, and the special ones that are not a type of their own.
const has = t => r => r.type === 'corridor' && buildRoom(r, .3, false).uses.some(u => u.t === t)

const SPECIAL = {
  recycler: ['Water recycler', r => r.type === 'lab' && buildRoom(r, .3, false).uses.some(u => u.t === 'recycler')],
  bobble: ['Bobblehead',
    r => r.type !== 'corridor' && buildRoom(r, .3, false).items.some(i => i.t === 'bobble' && i.shut === undefined)],
  walker: ['Something that walks',
    r => r.type === 'corridor' && walkersAt(...beatOf(secX(r.cx), r.cy, secZ(r.cz))).length > 0],
  hatch: ['Robot hatch', r => r.type === 'corridor' && buildRoom(r, .3, false).hatches.length > 0],
  poster: ['Poster',
    r => ['corridor', 'lounge', 'laundry', 'office'].includes(r.type) && buildRoom(r, .3, false).prints.length > 0],
  post: ['Pneumatic post', has('post')],
  rods: ['Fishing rods', has('rods'), 2],
  den: ['Hideout', r => r.den],
  nest: ['Nest', r => r.nest],
  pump: ['Pump room', r => r.pump, 1],
  wet: ['Flooded corridor', r => r.type === 'corridor' && lvl(r) > 0, 1],
  lockout: ['Airlock to the outside', r => !!r.lock],
  deep: ['Deep water', r => r.type === 'corridor' && lvl(r) > 2, 1],
  sealed: ['Sealed room', r => r.sealed],
  sensor: ['Lamps with sensors', r =>
    r.w * r.d >= 6 && sensed(r, 4) &&
    sensed(r, buildRoom(r, .3, false).lamps.filter(l => l[7] > 7.5 && l[6] > 0).length)]
}

const want = k => SPECIAL[k]?.[1] || (r => r.type === k && !r.den)
const seen = new Set()

// the nearest one not jumped to before, searching outwards
export async function findRoom(kind, from) {
  const ok = want(kind)
  const far = r => Math.abs(secX(r.cx) - from[0]) + Math.abs(r.cy - from[1]) * .8 + Math.abs(secZ(r.cz) - from[2]) * .7
  const S = allRooms().map(r => [far(r), r]).sort((a, b) => a[0] - b[0])
  let t = performance.now()
  for (const [, r] of S) {
    if (ok(r) && !seen.has(r.id)) {
      seen.add(r.id)
      return r
    }
    if (performance.now() - t > 30) {
      await new Promise(r => setTimeout(r))
      t = performance.now()
    }
  }
  if (seen.size) {
    const n = seen.size
    for (const id of seen) {
      const [a, b, c, i] = id.split(',').map(Number)
      const r = layout(a, b, c).rooms[i]
      if (r && ok(r)) seen.delete(id)
    }
    if (seen.size < n) return findRoom(kind, from)
  }
  return null
}

const facts = g => {
  const r = g.w.cur
  const d = g.w.rooms.get(r?.id)
  if (!r) return null
  const [a, b, c] = r.id.split(',').map(Number)
  return {
    ship: cfg.seed,
    id: r.id,
    what: r.den ? 'hideout' : cap(nameOf(r) || 'corridor'),
    where: `${cap(sectionName(a, b, c))}, deck ${b}`,
    size: `${r.w * 4}x${r.d * 4} m`,
    state: [d?.cond || sectorCondition(a, b, c), moodOf(r) + ' light', d?.live && 'lights restored',
      wetRoom(r) && `${Math.round(g.w.level(d) * 100)} cm of water`, r.nest && 'nest',
      !r.nest && r.infest && 'near a nest', r.sealed && 'sealed'].filter(Boolean).join(', ')
  }
}

const report = v =>
  [`Ship ${cfg.seed}. Settings: ${Object.keys(DIAL).map(k => `${k} ${OPT[k]}`).join(', ')}.`, ...v.map(q =>
    `${q.v > 0 ? 'FUN' : 'BORING'}  ${q.what}, ${q.where} [${q.id}${
      q.ship !== cfg.seed ? ' on ' + q.ship : ''
    }] ${q.size}. ${q.state}.${q.say ? '  "' + q.say + '"' : ''}`
  )].join('\n')

let page = 'tools' // which half of the test tab is open

// The ship he is in, drawn from the very plan it is built from: to see for oneself that both agree
const shipPage = (ui, g) =>
  blueprint({ plan: SHIP, ...(g
    ? { here: () => [g.pl.p[0] / 4, g.pl.p[2] / 4, Math.round(g.pl.p[1] / 4.5), g.pl.yaw], enter: r => {
      const to = allRooms().find(q => q.plan === r.id)
      if (to) {
        ui.close()
        g.goto(to)
      }
    } }
    : {}) }).root

export function devPanel(ui, g, close) { // g: the running game, or null on the title screen
  const halves = $('nav', { className: 'subs' },
    ...[['tools', 'Tools'], ['ship', 'Ship']].map(([k, n]) =>
      $('button', { ...(k === page ? { 'aria-current': 'page' } : {}), onclick: () => {
        page = k
        devPanel(ui, g, close)
      } }, n)
    ))
  if (page === 'ship') {
    return ui.panel('Test',
      $('div', {}, halves,
        SHIP ? shipPage(ui, g) : $('p', {}, 'The ship is still being planned. Try again in a moment.')), close)
  }
  const box = $('div', { className: 'dev' })
  const next = { seed: cfg.seed, opt: { ...cfg.opt } }
  const done = $('p', { role: 'status' })
  if (g) {
    const f = facts(g)
    const votes = get(VOTES) || []
    const n = $('p', {})
    const txt = $('textarea', { rows: 5, readOnly: true, ariaLabel: 'Your list' })
    const say = $('input', { placeholder: 'A word about why (optional)', ariaLabel: 'A word about why',
      maxLength: 200 })
    const show = () => {
      n.textContent = votes.length ? `${votes.length} noted so far.` : 'Nothing noted yet.'
      txt.value = report(votes)
      txt.classList.toggle('hide', !votes.length)
      tools.classList.toggle('hide', !votes.length)
    }
    const vote = v => {
      votes.push({ ...f, v, say: say.value.trim() })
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
    if (f) {
      box.append($('h3', {}, 'Where you stand'), $('p', {}, `${f.what}, ${f.where}. ${cap(f.state)}.`), say,
        $('div', { className: 'row' }, $('button', { className: 'btn pri', onclick: () => vote(1) }, 'Fun'),
          $('button', { className: 'btn', onclick: () => vote(-1) }, 'Boring')), n, txt, tools)
    }
    show()
    const kinds = $('div', { className: 'chips' })
    const at = [secX(g.w.cur.cx), g.w.cur.cy, secZ(g.w.cur.cz)]
    const st = $('p', { role: 'status' }, 'Goes to the nearest one. Press the same one again for another.')
    let busy = false
    for (const [k, t] of [...Object.entries(SPECIAL).map(([k, v]) => [k, v[0]]),
      ...Object.entries(ROOMNAME).filter(([k]) => k !== 'corridor' && !SPECIAL[k]).map(([k, v]) => [k, cap(v)]).sort((a,
        b) => a[1] < b[1] ? -1 : 1
      )])
    {
      kinds.append($('button', { className: 'btn', onclick: async () => {
        if (busy) return
        busy = true
        st.textContent = `Looking for: ${t}`
        const r = await findRoom(k, at)
        busy = false
        if (!r) {
          st.textContent = `This ship has none within reach: ${t}`
          return
        }
        ui.close()
        g.goto(r)
      } }, t))
    }
    const seek = $('input', { className: 'find', placeholder: 'Find a kind of room', ariaLabel: 'Find a kind of room',
      oninput: () => {
        const q = seek.value.trim().toLowerCase()
        for (const e of kinds.children) {
          e.classList.toggle('hide', !e.textContent.toLowerCase().includes(q))
        }
      } })
    box.append($('h3', {}, 'Jump to'), seek, st, kinds)
    let cur = g.save.gun
    const guns = $('div', { className: 'row' })
    const arms = () =>
      guns.replaceChildren(
        ...Object.keys(GUNS).map(k =>
          $('button', { className: 'btn', ariaPressed: cur === k ? 'true' : null, onclick: () => {
            g.arm(k)
            cur = k
            arms()
          } }, GUNS[k].name)
        )
      )
    arms()
    const spot = $('input', { ariaLabel: 'A place', placeholder: 'HERE ...' })
    const safe = $('input', { type: 'checkbox', checked: !!g.save.safe, onchange: () => {
      g.save.safe = safe.checked ? 1 : 0
      g.store()
    } })
    box.prepend($('h3', {}, 'Help'),
      $('p', {}, 'In your hand. A gun comes with full magazines and takes the place of the one of its size.'), guns,
      $('div', { className: 'row' }, $('button', { className: 'btn', onclick: e => {
        g.supplies()
        e.target.textContent = 'Supplies added'
      } }, 'Give me supplies'), $('button', { className: 'btn', onclick: e => {
        e.target.textContent = g.magazines() ? 'All guns are full' : 'You have no gun'
      } }, 'New magazines'), $('button', { className: 'btn', onclick: e => {
        g.save.cat ||= { c: 0, n: 3, h: g.save.hours }
        g.save.cat.n = Math.max(3, g.save.cat.n)
        if (!g.cats.me) g.cats.back = 3
        e.target.textContent = 'Walk on, it will catch up'
      } }, 'A cat that knows me'), $('button', { className: 'btn', onclick: e => {
        g.save.pee = 95
        e.target.textContent = 'Better hurry'
      } }, 'Full bladder'), $('button', { className: 'btn', onclick: e => {
        g.save.drunk = 75
        e.target.textContent = 'Hic'
      } }, 'Make me drunk'), $('button', { className: 'btn', onclick: e => {
        g.save.drunk = 0
        g.save.dr = { d: 90, t: 5, n: 0, know: 2 }
        e.target.textContent = 'Last drink: five hours ago'
      } }, 'Make me dependent'), $('label', {}, safe, 'Nothing can hurt me')),
      $('div', { className: 'row' },
        $('label', {}, $('input', { type: 'checkbox', checked: ui.opts.perf, onchange: e => {
          ui.opts.perf = e.target.checked
        } }), 'Show frame times'), $('label', {}, $('input', { type: 'checkbox', checked: g.lightInfo.on, onchange: e =>
          g.lightInfo.set(e.target.checked) }), 'Show lights')),
      $('div', { className: 'row' }, $('button', { className: 'btn', onclick: async e => {
        const t = spotOf(g).join(' ')
        spot.value = t
        try {
          await navigator.clipboard.writeText(t)
          e.target.textContent = 'Copied'
        } catch {
          spot.select()
          e.target.textContent = 'Copy it from the field'
        }
      } }, 'Copy where I am'), spot, $('button', { className: 'btn', onclick: e => {
        if (toSpot(g, spot.value)) {
          close?.()
        } else {
          e.target.textContent = 'Not a place I know'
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
    for (const k in DIAL) {
      const v = next.opt[k] ?? 1
      const s = $('select', { ariaLabel: DIAL[k], onchange: () => {
        next.opt[k] = +s.value
        diff()
      } }, ...STEPS.map(([n, t]) => $('option', { value: n, selected: n === v }, t)))
      dials.append($('label', {}, DIAL[k], s))
    }
  }
  const go = $('button', { className: 'btn pri', disabled: true, onclick: () => {
    g?.store()
    set(DEV, next)
    const q = new URLSearchParams(location.search)
    q.delete('seed')
    if (location.search !== (q.size ? '?' + q : '')) {
      location.search = q
    } else {
      location.reload()
    }
  } }, 'Use these settings')
  const diff = () => {
    go.disabled = next.seed === cfg.seed && Object.keys(DIAL).every(k => (next.opt[k] ?? 1) === (cfg.opt[k] ?? 1))
    done.textContent = go.disabled ? '' : 'The page reloads and the ship is rebuilt.'
  }
  draw()
  box.append(dials, $('div', { className: 'row' }, go), done)
  folds(box, ['Help', 'Where you stand', 'Jump to', ...(g ? [] : ['The ship'])])
  box.prepend(halves)
  ui.panel('Test', box, close)
}

// Just inside a doorway, looking in.
export function standIn(r) {
  const d = doorsOf(r).find(d => d.kind !== 'vent') || doorsOf(r)[0]
  if (!d) {
    return { p: [(r.cx + r.w / 2) * 4, r.cy * 4.5 + .01, (r.cz + r.d / 2) * 4], yaw: 0 }
  }
  const ia = d.a[0] >= r.cx && d.a[0] < r.cx + r.w && d.a[2] >= r.cz && d.a[2] < r.cz + r.d
  const me = ia ? d.a : d.b
  const ot = ia ? d.b : d.a
  const dx = me[0] - ot[0]
  const dz = me[2] - ot[2]
  return { p: [(me[0] + .5 - dx * .23) * 4, r.cy * 4.5 + .01, (me[2] + .5 - dz * .23) * 4], yaw: Math.atan2(-dx, -dz) }
}
