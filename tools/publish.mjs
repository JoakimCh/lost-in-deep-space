// Publishes the commit that is checked out: node tools/publish.mjs
// Everything happens on this computer. It runs the checks, lays the finished site out as static files, and pushes both:
// the code to main, and the site to the branch `site`, which GitHub hands out as it is. Then it waits until it is online.
//
// Nothing is built, the files are copied. But browsers keep a file for ten minutes, and would mix old code with new just
// after a release. So the code of every build has a folder of its own (342/src/...), the pages point there, and
// src/build.js is told its number. The build before stays too, for whoever has just opened the old page.
// In a copy of the project: Settings, Pages, Deploy from a branch, `site`.
import { execFileSync, spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const index = join(tmpdir(), `site-${process.pid}.index`) // a list of files of its own: nothing is checked out or touched
const git = (args, input) =>
  execFileSync('git', args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'inherit'],
    env: { ...process.env, GIT_INDEX_FILE: index } }).trim()
const stop = why => {
  console.log(why)
  process.exit(1)
}

if (execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' })) stop('First commit everything')
execFileSync('git', ['fetch', '-q', 'origin'])
if (spawnSync('node', ['tools/before-push.mjs'], { stdio: 'inherit' }).status) stop('Nothing is published')

// ---- the site
const [, owner, project] = git(['remote', 'get-url', 'origin']).match(/([^/:]+)\/([^/]+?)(?:\.git)?$/)
const url = `https://${owner.toLowerCase()}.github.io/${project}/`
const online = () => fetch(`${url}version.json?${Date.now()}`).then(answer => answer.json()).catch(() => null)

const branch = spawnSync('git', ['show', 'origin/site:version.json'], { encoding: 'utf8' })
const last = branch.status ? 0 : JSON.parse(branch.stdout).n
const n = (last || (await online())?.n || 0) + 1
const sha = git(['rev-parse', '--short=7', 'HEAD'])
const date = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC'

const put = (path, text) =>
  git(['update-index', '--add', '--cacheinfo', `100644,${git(['hash-object', '-w', '--stdin'], text)},${path}`])
git(['read-tree', '--empty'])
git(['read-tree', `--prefix=${n}/src/`, 'HEAD:src'])
git(['read-tree', '--prefix=posters/', 'HEAD:posters'])
if (last && git(['ls-tree', 'origin/site', String(last)])) {
  git(['read-tree', `--prefix=${last}/`, `origin/site:${last}`])
}
for (const page of git(['ls-tree', '--name-only', 'HEAD']).split('\n').filter(file => file.endsWith('.html'))) {
  put(page, git(['show', `HEAD:${page}`]).replaceAll('./src/', `./${n}/src/`) + '\n')
}
put(`${n}/src/build.js`, `export const BUILD = { n: ${n}, date: '${date}' }\n`)
put('version.json', JSON.stringify({ n, sha, date }) + '\n')
put('.nojekyll', '') // GitHub must not try to make anything of it
const [name, email, subject] = git(['log', '-1', '--format=%an%n%ae%n%s']).split('\n')
const who = ['-c', `user.name=${name}`, '-c', `user.email=${email}`]
const site = git([...who, 'commit-tree', git(['write-tree']), ...last ? ['-p', 'origin/site'] : [], '-m',
  `Build ${n}: ${subject}`])
rmSync(index, { force: true })

// ---- both at once, or neither
const push = ['push', '-q', '--atomic', 'origin', 'HEAD:refs/heads/main', `${site}:refs/heads/site`]
const env = { ...process.env, CHECKED: git(['rev-parse', 'HEAD']) } // or the hook does the same checks again
if (spawnSync('git', push, { stdio: 'inherit', env }).status) stop('Nothing is published')

for (let i = 0; i < 100; i++) {
  const now = await online()
  if (now?.sha === sha && now.n === n) {
    console.log(`Build ${n} is online: ${url}`)
    process.exit(0)
  }
  await new Promise(done => setTimeout(done, 2000))
}
stop(`Build ${n} is pushed, but not online yet: ${url}`)
