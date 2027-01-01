// The ship map page: plans a ship (src/plan) and shows its blueprint (viewer.js), with settings for size, number and
// what is aboard.
// The address holds the settings, so a ship can be shared as a link.
import { planShip, fit, DEFAULTS, LIMITS } from '../plan/planner.js'
import { CELL } from '../plan/cells.js'
import { ROOMS, FEATURES } from '../plan/aboard.js'
import { blueprint, node as element } from './viewer.js'

const $ = id => document.getElementById(id)
let options = fromAddress()

function fromAddress() {
  const query = new URLSearchParams(location.hash.slice(1))
  const options = { ...DEFAULTS }
  for (const key of ['seed', 'length', 'width', 'decks']) {
    if (+query.get(key)) options[key] = +query.get(key)
  }
  for (const key of ['without', 'extra']) options[key] = (query.get(key) || '').split(',').filter(Boolean)
  return fit(options)
}

const toAddress = () => {
  const query = new URLSearchParams()
  for (const key in options) {
    if (String(options[key]) !== String(DEFAULTS[key])) query.set(key, options[key])
  }
  history.replaceState(null, '', '#' + String(query).replaceAll('%2C', ','))
}

const sheet = blueprint({ mend: true, nav: [['New ship', () => {
  options.seed = 1 + Math.floor(Math.random() * 99999)
  make()
}]] })

$('sheet').append(sheet.root)

function sizes() {
  for (const key of ['length', 'width', 'decks']) {
    $(key).labels[0].querySelector('span').textContent = key === 'decks' ? options[key] : options[key] * CELL + ' m'
  }
}

function make() {
  options = fit(options)
  const plan = planShip(options)
  const left = Object.values(ROOMS).filter(item => (item.optional || 0) > plan.floor).map(item => item.name)
  $('skips').textContent = left.length ? `Too small for: ${left.join(', ')}.` : 'Large enough for everything.'
  for (const key in LIMITS) {
    ;[$(key).min, $(key).max] = LIMITS[key]
    $(key).value = options[key]
  }
  $('seed').value = options.seed
  sizes()
  for (const i of $('aboard').querySelectorAll('input')) {
    i.checked = FEATURES[i.name].extra ? options.extra.includes(i.name) : !options.without.includes(i.name)
  }
  toAddress()
  sheet.show(plan)
}

for (const [key, feature] of Object.entries(FEATURES)) {
  $('aboard').append(
    element('label', { className: 'tick' }, element('input', { type: 'checkbox', name: key }), feature.name)
  )
}
let timer = 0
const form = document.querySelector('form')
form.onsubmit = event => event.preventDefault()

form.oninput = event => {
  const target = event.target
  if (target.type === 'checkbox') {
    const feature = FEATURES[target.name]
    const list = feature.extra ? 'extra' : 'without'
    const listed = !!feature.extra === target.checked
    options[list] = options[list].filter(value => value !== target.name).concat(listed ? [target.name] : [])
  } else {
    if (!+target.value) return
    options[target.id] = +target.value
    if (target.id !== 'seed') sizes()
  }
  clearTimeout(timer)
  timer = setTimeout(make, 250)
}

addEventListener('hashchange', () => {
  options = fromAddress()
  make()
})

make()
