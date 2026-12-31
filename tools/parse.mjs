// Reads JavaScript into a tree, for the tools that look at the code itself. The reader (acorn) is the one inside Node,
// so there is nothing to install.
// Node only shows it when started with a certain flag: a tool that imports this file is started again with that flag by
// itself.
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const FLAG = '--expose-internals'

if (!process.execArgv.includes(FLAG)) {
  process.exit(
    spawnSync(process.execPath, [FLAG, ...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit' }).status ?? 1
  )
}

const acorn = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn')
export const parse = (code, more) => acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', ...more })
