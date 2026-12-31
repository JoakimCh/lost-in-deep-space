// The ship map page: plans a ship (src/plan) and shows its blueprint (viewer.js), with settings for size, number and
// what is aboard.
// The address holds the settings, so a ship can be shared as a link.
import { planShip, fit, DEFAULTS, LIMITS, CELL } from '../plan/planner.js'
import { ROOMS, FEATURES } from '../plan/aboard.js'
import { blueprint, el } from './viewer.js'

const $ = id => document.getElementById(id)
let options = fromAddress()

function fromAddress() {
  const q = new URLSearchParams(location.hash.slice(1))
  const o = { ...DEFAULTS }
  for (const k of ['seed', 'length', 'width', 'decks']) {
    if (+q.get(k)) o[k] = +q.get(k)
  }
  for (const k of ['without', 'extra']) o[k] = (q.get(k) || '').split(',').filter(Boolean)
  return fit(o)
}

const toAddress = () => {
  const q = new URLSearchParams()
  for (const k in options) {
    if (String(options[k]) !== String(DEFAULTS[k])) q.set(k, options[k])
  }
  history.replaceState(null, '', '#' + String(q).replaceAll('%2C', ','))
}

const sheet = blueprint({ mend: true, nav: [['New ship', () => {
  options.seed = 1 + Math.floor(Math.random() * 99999)
  make()
}]] })

$('sheet').append(sheet.root)

function sizes() {
  for (const k of ['length', 'width', 'decks']) {
    $(k).labels[0].querySelector('span').textContent = k === 'decks' ? options[k] : options[k] * CELL + ' m'
  }
}

function make() {
  options = fit(options)
  const P = planShip(options)
  const left = Object.values(ROOMS).filter(t => (t.optional || 0) > P.floor).map(t => t.name)
  $('skips').textContent = left.length ? `Too small for: ${left.join(', ')}.` : 'Large enough for everything.'
  for (const k in LIMITS) {
    ;[$(k).min, $(k).max] = LIMITS[k]
    $(k).value = options[k]
  }
  $('seed').value = options.seed
  sizes()
  for (const i of $('aboard').querySelectorAll('input')) {
    i.checked = FEATURES[i.name].extra ? options.extra.includes(i.name) : !options.without.includes(i.name)
  }
  toAddress()
  sheet.show(P)
}

for (const [k, f] of Object.entries(FEATURES)) {
  $('aboard').append(el('label', { className: 'tick' }, el('input', { type: 'checkbox', name: k }), f.name))
}
let timer = 0
const form = document.querySelector('form')
form.onsubmit = e => e.preventDefault()

form.oninput = e => {
  const i = e.target
  if (i.type === 'checkbox') {
    const f = FEATURES[i.name]
    const list = f.extra ? 'extra' : 'without'
    const listed = !!f.extra === i.checked
    options[list] = options[list].filter(k => k !== i.name).concat(listed ? [i.name] : [])
  } else {
    if (!+i.value) return
    options[i.id] = +i.value
    if (i.id !== 'seed') sizes()
  }
  clearTimeout(timer)
  timer = setTimeout(make, 250)
}

addEventListener('hashchange', () => {
  options = fromAddress()
  make()
})

make()
