// Names of one or two letters that say nothing. Which ones are fine stands in FINE; tools/short-names.txt lists those
// that were left over when everything got its real name. That list may only get shorter.
//   node tools/short.mjs            complains about every short name that is not on the list
//   node tools/short.mjs shrink     takes off the list what is gone from the code
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parse } from './parse.mjs'

const LIST = 'tools/short-names.txt'

// places and directions (x, y0, dz), where on a surface (u, v), counters (i, j), the time since the last picture (dt),
// section numbers (sx, sy, sz), and small words that are words
const FINE =
  /^(_+|[xyzuv][0-9]?|d[xyz]|s[xyz]|[ij]|c[xyz]|m[0-9]|\$|dt|ms|id|uv|at|to|on|up|in|is|no|go|ok|it|me|or|of|by|PI)$/

const lineOf = (code, at) => code.slice(0, at).split('\n').length

// a and b are fine where two things of a kind go into one line and out again: (a, b) => a - b
const twoInOneLine = (node, code) =>
  node.type === 'ArrowFunctionExpression' && node.params.length === 2 &&
  !code.slice(node.start, node.end).includes('\n')

function shortNames(code) {
  const found = []
  const bind = (pattern, fine) => {
    if (!pattern) return
    if (pattern.type === 'Identifier') {
      if (pattern.name.length < 3 && !FINE.test(pattern.name) && !fine?.includes(pattern.name)) found.push(pattern)
    } else if (pattern.type === 'ObjectPattern') {
      pattern.properties.forEach(property => bind(property.value || property.argument, fine))
    } else if (pattern.type === 'ArrayPattern') {
      pattern.elements.forEach(element => bind(element, fine))
    } else if (pattern.type === 'AssignmentPattern') {
      bind(pattern.left, fine)
    } else if (pattern.type === 'RestElement') bind(pattern.argument, fine)
  }
  const walk = node => {
    if (Array.isArray(node)) return node.forEach(walk)
    if (!node?.type) return
    if (node.type === 'VariableDeclarator') bind(node.id)
    if (/Function|Class/.test(node.type)) {
      bind(node.id)
      node.params?.forEach(param => bind(param, twoInOneLine(node, code) ? ['a', 'b'] : null))
    }
    if (node.type === 'CatchClause') bind(node.param)
    for (const key in node) {
      if (key !== 'type' && typeof node[key] === 'object') walk(node[key])
    }
  }
  walk(parse(code))
  return found
}

// file -> name -> how many times it may be there
const allowed = new Map()
if (existsSync(LIST)) {
  for (const line of readFileSync(LIST, 'utf8').split('\n')) {
    const [file, ...names] = line.split(' ')
    if (names.length) allowed.set(file, new Map(names.map(name => [name.split(':')[0], +name.split(':')[1] || 1])))
  }
}

const files = readdirSync('src', { recursive: true }).filter(file => file.endsWith('.js')).sort()
const left = []
let bad = 0
let total = 0

for (const file of files) {
  const code = readFileSync('src/' + file, 'utf8')
  const seen = new Map()
  const mayHave = name => allowed.get(file)?.get(name) || 0
  for (const { name, start } of shortNames(code)) {
    seen.set(name, (seen.get(name) || 0) + 1)
    if (seen.get(name) > mayHave(name)) {
      bad++
      console.log(`src/${file}:${lineOf(code, start)} ${name} says nothing: name it`)
    }
  }
  const names = [...seen].map(([name, count]) => {
    const most = Math.min(count, mayHave(name))
    total += most
    return most > 1 ? name + ':' + most : most ? name : ''
  }).filter(Boolean)
  if (names.length) left.push([file, ...names].join(' '))
}

if (process.argv[2] === 'shrink') writeFileSync(LIST, left.join('\n') + '\n')
console.log(bad ? `${bad} short names` : `No new short names (${total} old ones left)`)
process.exitCode = bad ? 1 : 0
