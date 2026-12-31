// Shows the game on this computer. The game is plain files, so any web server will do; this one never lets the browser
// keep an old file.
//   node tools/serve.mjs [port]     then open http://localhost:5173
import http from 'node:http'
import { readFileSync } from 'node:fs'

const ROOT = new URL('..', import.meta.url).pathname
const KINDS = { html: 'text/html', js: 'text/javascript', json: 'application/json', webp: 'image/webp' }
// the only things the page needs. Nothing else in the folder is handed out
const PARTS = /^\/((src|posters)\/[\w./-]+|[\w-]+\.html)$/

// from: a folder with a copy of the game. extra: what to answer for an address instead of the file, such as {
// '/src/build.js': '...' }
export function answer(request, reply, from, extra = {}) {
  let path = new URL(request.url, 'http://localhost').pathname
  if (path === '/') path = '/index.html'
  if (/^\/[\w-]+$/.test(path)) path += '.html' // as GitHub Pages does: /texture-lab
  try {
    if (!(path in extra) && (!from.any && !PARTS.test(path) || path.includes('..'))) {
      throw new Error('not part of the game')
    }
    const body = extra[path] ?? readFileSync((from.any || from) + path)
    reply.setHeader('cache-control', 'no-store')
    reply.setHeader('content-type', KINDS[path.split('.').pop()] || 'application/octet-stream')
    reply.end(body)
  } catch {
    reply.statusCode = 404
    reply.end()
  }
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const port = +process.argv[2] || 5173
  http.createServer((request, reply) => answer(request, reply, ROOT)).listen(port, 'localhost', () =>
    console.log(`http://localhost:${port}`))
}
