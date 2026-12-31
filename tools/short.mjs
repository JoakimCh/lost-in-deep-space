// Names of one or two letters that say nothing. Which ones are fine stands in FINE.
//   node tools/short.mjs
import { readdirSync, readFileSync } from 'node:fs'
import { parse } from './parse.mjs'

// places and directions (x, y0, dz), where on a surface (u, v), counters (i, j), the time since the last picture (dt),
// section numbers (sx, sy, sz), and small words that are words. UI is what everybody calls it
const FINE =
  /^(_+|[xyzuv][0-9]?|d[xyz]|s[xyz]|[ij]|c[xyz]|m[0-9]|\$|dt|ms|id|uv|at|to|on|up|in|is|no|go|ok|it|me|or|of|by|as|PI|UI|UP|ME)$/
// in the sums with turns and matrices these are what every book calls them
const IN_MATHS = /^(w|[xyzw]{2})$/

const lineOf = (code, at) => code.slice(0, at).split('\n').length

// a and b are fine where two things of a kind go into one line and out again: (a, b) => a - b
const twoInOneLine = (node, code) =>
  node.type === 'ArrowFunctionExpression' && node.params.length === 2 &&
  !code.slice(node.start, node.end).includes('\n')

function shortNames(code, file) {
  const found = []
  const bind = (pattern, fine) => {
    if (!pattern) return
    if (pattern.type === 'Identifier') {
      if (pattern.name.length < 3 && !FINE.test(pattern.name) &&
        !(file === 'lib/maths.js' && IN_MATHS.test(pattern.name)) && !fine?.includes(pattern.name)) found.push(pattern)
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

let bad = 0

for (const file of readdirSync('src', { recursive: true }).filter(file => file.endsWith('.js'))) {
  const code = readFileSync('src/' + file, 'utf8')
  for (const { name, start } of shortNames(code, file)) {
    bad++
    console.log(`src/${file}:${lineOf(code, start)} ${name} says nothing: name it`)
  }
}

console.log(bad ? `${bad} short names` : 'No short names')
process.exitCode = bad ? 1 : 0
