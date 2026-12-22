/**
 * Load the real Host entry against the installed DSH packages.
 *
 * The bundle is a locally linked directory, so `@deepseek-ai/*` does not
 * resolve from a plain Node process. Rewrite the one bare import to the
 * running installation's ASAR URL and import the generated twin. Inside
 * app.asar only the DSH runtime can read files, so run tests through
 * `npm test` (scripts/run-tests.mjs re-execs DSH with ELECTRON_RUN_AS_NODE).
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const pkgRoot = resolve(here, '..', '..')
const tmp = join(pkgRoot, 'test', '.tmp')

const modulesDir = process.env.MEMORY_STRATA_TEST_DSH_MODULES
  ?? (process.env.DSH_INSTALL_DIR
    ? resolve(process.env.DSH_INSTALL_DIR, '..')
    : 'D:/DeepSeekHarness/resources/app.asar/dsh/node_modules/@deepseek-ai')
const modulesUrl = pathToFileURL(modulesDir).href
const asarUrl = pathToFileURL(join(modulesDir, 'dsh-typert-protocol', 'lib', 'index.js')).href

let cached

export async function load() {
  if (cached !== undefined) return cached
  let source = readFileSync(join(pkgRoot, 'index.js'), 'utf8')
  source = source.replace("from '@deepseek-ai/dsh-typert-protocol'", `from '${asarUrl}'`)
  mkdirSync(tmp, { recursive: true })
  const twin = join(tmp, 'index.js')
  writeFileSync(twin, source)
  writeFileSync(join(tmp, 'health.js'), readFileSync(join(pkgRoot, 'health.js')))
  const service = await import(pathToFileURL(twin).href)
  const { Context } = await import(`${modulesUrl}/cordis/lib/index.js`)
  const typert = await import(asarUrl)
  cached = { service, Context, typert }
  return cached
}

export function cleanup() {
  rmSync(tmp, { recursive: true, force: true })
}

/** Create the service with a provided `memory` object (or none). */
export async function createService(memory) {
  const { service, Context, typert } = await load()
  const ctx = new Context()
  if (memory !== undefined) ctx.provide('memory', memory)
  const strata = new service.MemoryStrataService(ctx)
  return { ctx, strata, service, typert }
}
