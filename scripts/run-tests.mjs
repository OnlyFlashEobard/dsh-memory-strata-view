#!/usr/bin/env node
/**
 * Run the suite inside the DSH runtime.
 *
 * Memory strata's host tests import a DSH package from inside app.asar, which
 * only the DSH executable acting as Node can read. Each test file is run
 * directly (in-process node:test) instead of through `node --test` so confined
 * Windows environments do not hit the runner's piped child-process spawn.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultFiles = readdirSync(join(pkgRoot, 'test'))
  .filter(name => name.endsWith('.test.mjs'))
  .sort()
  .map(name => join('test', name))
const target = process.argv.slice(2)
const args = target.length > 0 ? target : defaultFiles
const dsh = process.env.DSH_NODE_EXECUTABLE
const useDsh = typeof dsh === 'string' && dsh.length > 0
const command = useDsh ? dsh : process.execPath
const env = { ...process.env }
if (useDsh) env.ELECTRON_RUN_AS_NODE = '1'

console.log(`[test] ${args.join(' ')} using ${useDsh ? 'the DSH runtime' : 'the current Node'}`)
if (!useDsh) console.log('[test] DSH_NODE_EXECUTABLE is not set; app.asar-dependent tests may fail.')

let exitCode = 0
for (const testFile of args) {
  const result = spawnSync(command, [testFile], { stdio: 'inherit', env, cwd: pkgRoot })
  if (result.status !== 0) exitCode = result.status ?? 1
}
process.exit(exitCode)
