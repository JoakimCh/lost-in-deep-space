// Names that are used but defined nowhere in their file (a forgotten import). The build does not notice them; the game stops when it gets there.
// node tools/names.mjs
// And a class that puts a value where one of its own functions is (this.dry = ... beside dry() {}): calling it then stops everything after it. That kept empty guns silent and in his hand until build 298.
import { readdirSync, readFileSync } from 'node:fs'
import { parseAst } from 'vite'
const KNOWN = new Set(('__BUILD__ window document navigator location localStorage sessionStorage performance requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval fetch console URL URLSearchParams Blob File Image ImageData Worker self postMessage onmessage OffscreenCanvas createImageBitmap AudioContext OfflineAudioContext webkitAudioContext GPUBufferUsage GPUTextureUsage GPUShaderStage GPUMapMode devicePixelRatio innerWidth innerHeight addEventListener removeEventListener matchMedia screen history getComputedStyle Event CustomEvent MouseEvent KeyboardEvent PointerEvent HTMLElement Node ResizeObserver structuredClone queueMicrotask crypto btoa atob TextEncoder TextDecoder arguments undefined NaN Infinity alert confirm prompt open close process').split(' ').concat(Object.getOwnPropertyNames(globalThis)))
let bad = 0
for (const f of readdirSync('src', { recursive: true }).filter(f => f.endsWith('.js') && !f.startsWith('v2'))) {
  const src = readFileSync('src/' + f, 'utf8'), made = new Set(), used = new Map()
  const bind = p => { if (!p) return; const t = p.type; if (t === 'Identifier') made.add(p.name); else if (t === 'ObjectPattern') p.properties.forEach(q => bind(q.value || q.argument)); else if (t === 'ArrayPattern') p.elements.forEach(bind); else if (t === 'AssignmentPattern') bind(p.left); else if (t === 'RestElement') bind(p.argument) }
  const walk = (n, up, key) => {
    if (Array.isArray(n)) return n.forEach(q => walk(q, up, key)); if (!n?.type) return
    if (n.type === 'VariableDeclarator') bind(n.id); if (/Function|Class/.test(n.type)) { bind(n.id); n.params?.forEach(bind) } if (n.type === 'CatchClause') bind(n.param); if (/^Import.*Specifier$/.test(n.type)) { bind(n.local); return } if (n.type === 'ExportSpecifier') return
    if (n.type === 'Identifier') { const name = up.type === 'MemberExpression' && key === 'property' && !up.computed || /Property|MethodDefinition/.test(up.type) && key === 'key' && !up.computed || /Labeled|Break|Continue|Meta/.test(up.type) && key !== 'body'; if (!name && !used.has(n.name)) used.set(n.name, n.start) }
    for (const k in n) if (k !== 'type' && typeof n[k] === 'object') walk(n[k], n, k)
  }
  const over = (n, own) => {
    if (Array.isArray(n)) return n.forEach(q => over(q, own)); if (!n?.type) return
    if (n.type === 'ClassBody') own = new Set(n.body.filter(m => m.type === 'MethodDefinition' && m.kind === 'method' && !m.static).map(m => m.key.name))
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object.type === 'ThisExpression' && !n.left.computed && own?.has(n.left.property.name)) { bad++; console.log(`src/${f}:${src.slice(0, n.start).split('\n').length} this.${n.left.property.name} hides the function of that name`) }
    for (const k in n) if (k !== 'type' && typeof n[k] === 'object') over(n[k], own)
  }
  over(parseAst(src), null)
  walk(parseAst(src), {}, ''); for (const [k, at] of used) if (!made.has(k) && !KNOWN.has(k)) { bad++; console.log(`src/${f}:${src.slice(0, at).split('\n').length} ${k}`) }
}
console.log(bad ? `${bad} names nobody defined, or hidden` : 'All names are defined'); process.exitCode = bad ? 1 : 0
