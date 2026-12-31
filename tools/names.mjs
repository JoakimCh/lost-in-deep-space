// Names that are used where they are not known (a forgotten import): the game stops when it gets there.
// node tools/names.mjs
// And names that are made and never used, or that hide the game, the world and the like.
// And a class that puts a value where one of its own functions is (this.dry = ... beside dry() {}): calling it then
// stops everything after it. That kept empty guns silent and in his hand until build 298.
// And a name written twice in one record or class ({ s: side, ..., s: 1 }): the last one wins without a word. Six
// descriptions in lore.js had been lost that way (build 300).
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { parse } from './parse.mjs'

const KNOWN = new Set(
  ('indexedDB window document navigator location localStorage sessionStorage performance requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval fetch console URL URLSearchParams Blob File Image ImageData Worker self postMessage onmessage OffscreenCanvas createImageBitmap AudioContext OfflineAudioContext webkitAudioContext GPUBufferUsage GPUTexture GPUBuffer GPUColorWrite GPUTextureUsage GPUShaderStage GPUMapMode devicePixelRatio innerWidth innerHeight addEventListener removeEventListener matchMedia screen history getComputedStyle Event CustomEvent MouseEvent KeyboardEvent PointerEvent HTMLElement Node ResizeObserver structuredClone queueMicrotask crypto btoa atob TextEncoder TextDecoder arguments undefined NaN Infinity alert confirm prompt open close process')
    .split(' ').concat(Object.getOwnPropertyNames(globalThis))
)

// Taking one of these names a second time hides the real thing: a diary page called `game` stopped the game
const WHOLE = new Set(['game', 'world', 'renderer', 'build', 'site', 'save'])

// Goes through a file with the names that are valid at each place: `scope` is a Map of them, `scope.up` the one around it
function check(tree, say) {
  const names = (pattern, found = []) => {
    if (pattern?.type === 'Identifier') {
      found.push(pattern)
    } else if (pattern?.type === 'ObjectPattern') {
      // { side, ...rest }: side is only there to be left out of the rest
      const last = pattern.properties.at(-1)
      if (last?.type === 'RestElement') pattern.properties.forEach(one => one.value && (one.value.leftOut = 1))
      pattern.properties.forEach(property => names(property.value || property.argument, found))
    } else if (pattern?.type === 'ArrayPattern') {
      pattern.elements.forEach(element => names(element, found))
    } else if (pattern?.type === 'AssignmentPattern') {
      names(pattern.left, found)
    } else if (pattern?.type === 'RestElement') names(pattern.argument, found)
    return found
  }
  const inside = up => Object.assign(new Map(), { up })
  const add = (scope, pattern, kind) => {
    for (const { name, start, leftOut } of names(pattern)) {
      if (kind !== 'given') {
        for (let around = scope.up; around; around = around.up) {
          if (WHOLE.has(name) && around.get(name)?.kind === 'given')
            say(start, `${name} hides the ${name} it was given`)
        }
      }
      scope.set(name, { start, kind: leftOut ? 'left out' : kind, uses: 0 })
    }
  }
  const declare = (scope, body) => {
    for (let node of body) {
      if (/^Export(Named|Default)/.test(node.type)) node = node.declaration && { ...node.declaration, given: 1 }
      if (!node) continue
      const kind = node.given ? 'exported' : 'own'
      if (node.type === 'VariableDeclaration') node.declarations.forEach(one => add(scope, one.id, kind))
      if (/^(Function|Class)Declaration$/.test(node.type)) add(scope, node.id, kind)
      if (node.type === 'ImportDeclaration') node.specifiers.forEach(one => add(scope, one.local, kind))
    }
  }
  const leave = scope => {
    for (const [name, { start, kind, uses }] of scope) {
      if (kind === 'own' && !uses && name[0] !== '_') say(start, `${name} is never used`)
    }
  }
  const walk = (node, scope, up, key) => {
    if (Array.isArray(node)) return node.forEach(one => walk(one, scope, up, key))
    if (!node?.type) return
    const { type } = node
    if (/^Import|^ExportSpecifier/.test(type)) return
    if (type === 'ExportNamedDeclaration') {
      for (const { local } of node.specifiers) if (!node.source && scope.has(local.name)) scope.get(local.name).uses++
    }
    if (type === 'Identifier') {
      if (up.type === 'MemberExpression' && key === 'property' && !up.computed ||
        /Property|MethodDefinition/.test(up.type) && key === 'key' && !up.computed ||
        /Labeled|Break|Continue|Meta/.test(up.type))
      {
        return
      }
      if (up.type === 'VariableDeclarator' && key === 'id' || /Function|Class|Catch/.test(up.type) && key !== 'body' &&
          key !== 'superClass') return
      let around = scope
      while (around && !around.has(node.name)) around = around.up
      if (around) around.get(node.name).uses++
      else if (!KNOWN.has(node.name)) say(node.start, `${node.name} is not known here`)
      return
    }
    if (/Pattern|RestElement/.test(type) && !up.assigns) { // names being made; only what they fall back on is used
      const parts = type === 'ObjectPattern' ? node.properties : type === 'ArrayPattern' ? node.elements : []
      for (const part of parts) {
        if (part?.computed) walk(part.key, scope, part, '')
        walk(part?.type === 'Property' ? part.value : part, scope, { type: 'Catch' }, 'param')
      }
      if (type === 'AssignmentPattern') {
        walk(node.left, scope, { type: 'Catch' }, 'param')
        walk(node.right, scope, node, 'right')
      }
      return
    }
    let own = scope
    if (/Function/.test(type)) {
      own = inside(scope)
      if (type === 'FunctionExpression' && node.id) add(own, node.id, 'called')
      node.params.forEach(param => add(own, param, 'given'))
      if (node.body.type === 'BlockStatement') {
        declare(own, node.body.body)
        walk(node.params, own, { type: 'Catch' }, 'param')
        walk(node.body.body, own, node.body, 'body')
        return leave(own)
      }
      walk(node.params, own, { type: 'Catch' }, 'param')
      return walk(node.body, own, { type: 'Arrow' }, 'body')
    }
    if (type === 'Program' || type === 'BlockStatement' || type === 'StaticBlock') {
      declare(own = inside(scope), node.body)
    } else if (type === 'SwitchStatement') {
      declare(own = inside(scope), node.cases.flatMap(one => one.consequent))
    } else if (/^For/.test(type)) {
      declare(own = inside(scope), [node.init || node.left].filter(Boolean))
    } else if (type === 'CatchClause') {
      own = inside(scope)
      add(own, node.param, 'caught')
    }
    // [a, b] = [b, a] looks like names being made, but uses those there are
    const around = type === 'AssignmentExpression' || /^For(In|Of)/.test(type) ? { type, assigns: 1 } : up.assigns &&
        /Pattern|Property|RestElement/.test(type)
      ? { ...node, assigns: 1 }
      : node
    for (const part in node) {
      if (part !== 'type' && typeof node[part] === 'object') walk(node[part], own, around, part)
    }
    if (own !== scope) leave(own)
  }
  walk(tree, null, {}, '')
}

let bad = 0

for (const f of readdirSync('src', { recursive: true }).filter(f => f.endsWith('.js') && !f.startsWith('v2'))) {
  const src = readFileSync('src/' + f, 'utf8')
  const line = at => src.slice(0, at).split('\n').length
  const say = (at, what) => {
    bad++
    console.log(`src/${f}:${line(at)} ${what}`)
  }
  check(parse(src), say)
  const over = (n, own) => {
    if (Array.isArray(n)) return n.forEach(q => over(q, own))
    if (!n?.type) return
    if (n.type === 'ClassBody') {
      own = new Set(
        n.body.filter(m => m.type === 'MethodDefinition' && m.kind === 'method' && !m.static).map(m => m.key.name)
      )
    }
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' &&
      n.left.object.type === 'ThisExpression' && !n.left.computed && own?.has(n.left.property.name))
    {
      bad++
      console.log(
        `src/${f}:${
          src.slice(0, n.start).split('\n').length
        } this.${n.left.property.name} hides the function of that name`
      )
    }
    if (n.type === 'ObjectExpression' || n.type === 'ClassBody') {
      const seen = new Set()
      for (const m of n.type === 'ClassBody' ? n.body : n.properties) {
        if (!m.key || m.computed) continue
        const name = (m.static ? 'static ' : '') + (m.kind === 'get' || m.kind === 'set' ? m.kind + ' ' : '') +
          (m.key.name ?? m.key.value)
        if (seen.has(name)) {
          bad++
          console.log(
            `src/${f}:${src.slice(0, m.start).split('\n').length} ${name} is written twice, only the last one counts`
          )
        }
        seen.add(name)
      }
    }
    for (const k in n) {
      if (k !== 'type' && typeof n[k] === 'object') over(n[k], own)
    }
  }
  over(parse(src), null)
}

// Every import must ask for something the other file gives away: the browser stops at the first one that does not
const gives = new Map()

const given = f => {
  if (gives.has(f)) return gives.get(f)
  const out = new Set()
  gives.set(f, out)
  let tree
  try {
    tree = parse(readFileSync(f, 'utf8'))
  } catch {
    out.missing = true
    return out
  }
  const add = p => {
    if (!p) return
    if (p.type === 'Identifier') {
      out.add(p.name)
    } else if (p.type === 'ObjectPattern') {
      p.properties.forEach(q => add(q.value || q.argument))
    } else if (p.type === 'ArrayPattern') {
      p.elements.forEach(add)
    } else if (p.type === 'AssignmentPattern') add(p.left)
  }
  for (const n of tree.body) {
    if (n.type === 'ExportDefaultDeclaration') out.add('default')
    if (n.type === 'ExportAllDeclaration') {
      for (const k of given(join(dirname(f), n.source.value))) out.add(k)
    }
    if (n.type === 'ExportNamedDeclaration') {
      n.specifiers.forEach(s => out.add(s.exported.name))
      if (n.declaration) {
        n.declaration.declarations ? n.declaration.declarations.forEach(d => add(d.id)) : add(n.declaration.id)
      }
    }
  }
  return out
}

for (const f of [...readdirSync('src', { recursive: true }).map(f => 'src/' + f),
  ...readdirSync('tools', { recursive: true }).map(f => 'tools/' + f)].filter(f => /\.m?js$/.test(f)))
{
  let tree
  try {
    tree = parse(readFileSync(f, 'utf8'), { allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true })
  } catch (e) {
    bad++
    console.log(`${f} ${e.message}`)
    continue
  }
  for (const n of tree.body) {
    if ((n.type === 'ImportDeclaration' || n.type === 'ExportNamedDeclaration') && n.source?.value[0] === '.') {
      const from = join(dirname(f), n.source.value)
      const has = given(from)
      if (has.missing) {
        bad++
        console.log(`${f}: there is no ${from}`)
        continue
      }
      for (const s of n.specifiers) {
        const name = s.type === 'ImportDefaultSpecifier' ? 'default' : s.imported?.name ?? s.local.name
        if (s.type !== 'ImportNamespaceSpecifier' && !has.has(name)) {
          bad++
          console.log(`${f}: ${from} does not give away ${name}`)
        }
      }
    }
  }
}

console.log(bad ? `${bad} names nobody defined, hidden or written twice` : 'All names are defined')
process.exitCode = bad ? 1 : 0
