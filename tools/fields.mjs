// Fields that are read from a thing nobody ever gives them to (use.normal, where every use is made with a number): the
// answer is undefined, and JavaScript says nothing. An automatic renaming broke some 25 things that way in build 344.
//   node tools/fields.mjs [commit]           what is new since the last push, or since that commit
//   node tools/fields.mjs fine use.normal    looked at, and it is right: written down in tools/fields-fine.txt
// It goes by names: an owner is the word before the dot (use, aim, lamp), or the class for `this`. A field is given to
// an owner by use.number = 1, const use = { number }, { use: { number } } or Object.assign(use, { number }). Much is
// given in ways this does not see, so only what a change brings is listed: none to three for an ordinary one. Each is a
// mistake, a thing with a wrong name (a shower called room: room.hot), or fine.
// What it cannot see: a field that is given to something else of the same name, and whatever is looked up as thing[key].
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parse } from './parse.mjs'

const LIST = 'tools/fields-fine.txt'
// what lists, texts, numbers, the page and the chip have by themselves
const OWN = new Set(
  [[], '', 0, new Map(), new Set(), new Float32Array(), () => 0, Promise.resolve(), /a/, new Date()].flatMap(thing => {
    const names = []
    for (let kind = thing; kind != null; kind = Object.getPrototypeOf(kind)) {
      names.push(...Object.getOwnPropertyNames(kind))
    }
    return names
  }).concat(
    'x y z w matches addEventListener removeEventListener classList style dataset parentElement firstChild append remove querySelector querySelectorAll textContent getContext getBoundingClientRect setPointerCapture preventDefault stopPropagation connect disconnect frequency gain createBuffer createTexture createView createBindGroup writeBuffer writeTexture submit finish'
      .split(' ')
  )
)

const ownerOf = node =>
  node?.type === 'Identifier'
    ? node.name
    : node?.type === 'ChainExpression'
    ? ownerOf(node.expression)
    : node?.type === 'MemberExpression'
    ? node.computed ? ownerOf(node.object) : node.property.name
    : null

// sources: [file, code]. Returns { read: Map owner.field -> first place, given: Set owner.field, owners: Set }
function look(sources) {
  const read = new Map()
  const given = new Set()
  const owners = new Set()
  for (const [file, code] of sources) {
    // what a class gives itself, whoever holds one by the name of its class has too: Game, game
    const set = (owner, field) => {
      given.add(`${owner}.${field}`)
      const name = / (\w+)$/.exec(owner || '')?.[1]
      if (name) given.add(`${name[0].toLowerCase()}${name.slice(1)}.${field}`)
    }
    const give = (owner, value) => {
      if (value?.type === 'ObjectExpression') {
        for (const part of value.properties) if (part.key && !part.computed) set(owner, part.key.name)
      } else if (value?.type === 'LogicalExpression') {
        give(owner, value.left)
        give(owner, value.right)
      } else if (value?.type === 'ConditionalExpression') {
        give(owner, value.consequent)
        give(owner, value.alternate)
      }
    }
    const walk = (node, parent, key, home) => {
      if (Array.isArray(node)) return node.forEach(one => walk(one, parent, key, home))
      if (!node?.type) return
      const owner = thing => thing?.type === 'ThisExpression' ? home : ownerOf(thing)
      const reads = (thing, field, start) => {
        const name = owner(thing)
        if (!name) return
        owners.add(name)
        if (!read.has(`${name}.${field}`)) {
          read.set(`${name}.${field}`, `${file}:${code.slice(0, start).split('\n').length}`)
        }
      }
      if (/^Class/.test(node.type) && node.id) home = `${file.split('/').pop()} ${node.id.name}`
      if (/^(Method|Property)Definition$/.test(node.type) && !node.computed) set(home, node.key.name)
      if (node.type === 'MemberExpression' && !node.computed) {
        if (parent.type === 'AssignmentExpression' && key === 'left') {
          set(owner(node.object), node.property.name)
        } else {
          reads(node.object, node.property.name, node.property.start)
        }
      }
      if (node.type === 'VariableDeclarator') {
        if (node.id.type === 'Identifier') give(node.id.name, node.init)
        if (node.id.type === 'ObjectPattern') {
          for (const part of node.id.properties) {
            if (part.key && !part.computed) reads(node.init, part.key.name, part.start)
          }
        }
      }
      if (node.type === 'AssignmentExpression') give(owner(node.left), node.right)
      if (node.type === 'Property' && parent.type === 'ObjectExpression' && !node.computed)
        give(node.key.name, node.value)
      if (node.type === 'CallExpression' && node.callee.property?.name === 'assign') {
        for (const more of node.arguments.slice(1)) give(owner(node.arguments[0]), more)
      }
      for (const name in node) if (name !== 'type' && typeof node[name] === 'object') walk(node[name], node, name, home)
    }
    walk(parse(code), {}, '', null)
  }
  return { read, given, owners }
}

const git = (...words) =>
  execFileSync('git', words, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })
const known = existsSync(LIST) ? readFileSync(LIST, 'utf8').split('\n').filter(Boolean) : []

const adding = process.argv[2] === 'fine' ? process.argv.slice(3) : null
const since = !adding && process.argv[2] || 'origin/main'
let before = null
try {
  const files = git('ls-tree', '-r', '--name-only', since, 'src').split('\n').filter(file => file.endsWith('.js'))
  before = look(files.map(file => [file, git('show', `${since}:${file}`)]))
} catch {
  console.log(`There is no ${since} to compare with: nothing was looked at`)
  process.exit()
}
if (adding) { // what has been pushed since is known anyway, and leaves the list
  writeFileSync(LIST, [...new Set([...known, ...adding])].filter(pair =>
    !before.read.has(pair)
  ).sort().join('\n') + '\n')
  process.exit()
}
const now = look(
  readdirSync('src', { recursive: true }).filter(file => file.endsWith('.js')).map(
    file => [`src/${file}`, readFileSync(`src/${file}`, 'utf8')]
  )
)

const fine = new Set(known)
let bad = 0
for (const [pair, place] of now.read) {
  const at = pair.lastIndexOf('.')
  // an owner nobody had heard of before is new code, and says nothing
  if (now.given.has(pair) || before.read.has(pair) || fine.has(pair) || OWN.has(pair.slice(at + 1)) ||
    !before.owners.has(pair.slice(0, at)))
  {
    continue
  }
  bad++
  console.log(`${place} ${pair} is read, and never given`)
}
console.log(bad
  ? `${bad} fields nobody gives. A mistake, or a thing with a wrong name? If it is right: node tools/fields.mjs fine ...`
  : 'No new fields that nobody gives')
process.exitCode = bad ? 1 : 0
