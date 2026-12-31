// Names that are used but defined nowhere in their file (a forgotten import): the game stops when it gets there.
// node tools/names.mjs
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

let bad = 0

for (const f of readdirSync('src', { recursive: true }).filter(f => f.endsWith('.js') && !f.startsWith('v2'))) {
  const src = readFileSync('src/' + f, 'utf8')
  const made = new Set()
  const used = new Map()
  const bind = p => {
    if (!p) return
    const t = p.type
    if (t === 'Identifier') {
      made.add(p.name)
    } else if (t === 'ObjectPattern') {
      p.properties.forEach(q => bind(q.value || q.argument))
    } else if (t === 'ArrayPattern') {
      p.elements.forEach(bind)
    } else if (t === 'AssignmentPattern') {
      bind(p.left)
    } else if (t === 'RestElement') bind(p.argument)
  }
  const walk = (n, up, key) => {
    if (Array.isArray(n)) return n.forEach(q => walk(q, up, key))
    if (!n?.type) return
    if (n.type === 'VariableDeclarator') bind(n.id)
    if (/Function|Class/.test(n.type)) {
      bind(n.id)
      n.params?.forEach(bind)
    }
    if (n.type === 'CatchClause') bind(n.param)
    if (/^Import.*Specifier$/.test(n.type)) {
      bind(n.local)
      return
    }
    if (n.type === 'ExportSpecifier') return
    if (n.type === 'Identifier') {
      const name = up.type === 'MemberExpression' && key === 'property' && !up.computed ||
        /Property|MethodDefinition/.test(up.type) && key === 'key' && !up.computed ||
        /Labeled|Break|Continue|Meta/.test(up.type) && key !== 'body'
      if (!name && !used.has(n.name)) used.set(n.name, n.start)
    }
    for (const k in n) {
      if (k !== 'type' && typeof n[k] === 'object') walk(n[k], n, k)
    }
  }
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
  walk(parse(src), {}, '')
  for (const [k, at] of used) {
    if (!made.has(k) && !KNOWN.has(k)) {
      bad++
      console.log(`src/${f}:${src.slice(0, at).split('\n').length} ${k}`)
    }
  }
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
