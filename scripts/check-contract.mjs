#!/usr/bin/env node
/**
 * Static contract check for dsh-memory-strata-view.
 *
 * Catches the failures that would otherwise surface only in the browser:
 * endpoint-name drift, reserved Remote members, missing UI strings, broken
 * manifest exports, imports of harness Client packages, and non-theme tokens
 * in the stylesheet. It does not replace running the installed page.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const failures = []
const notes = []
const read = (file) => readFileSync(join(root, file), 'utf8')
const fail = (message) => failures.push(message)
const ok = (message) => notes.push(`ok   ${message}`)

const host = read('index.js')
const client = read('client.js')
const manifest = JSON.parse(read('package.json'))

// 1. Remote endpoint names agree between Host and Client.
const hostNames = [...host.matchAll(/markRemote\(this,\s*'[^']+',\s*'([^']+)'\)/g)].map(match => match[1])
const clientNames = [...client.matchAll(/service:\s*'memoryStrata',\s*namespace:\s*'memoryStrata',\s*method:\s*'([^']+)'/g)].map(match => match[1])
if (hostNames.length === 0) fail('index.js declares no Remote endpoints')
if (clientNames.length === 0) fail('client.js declares no Remote descriptors')
if (hostNames.length !== clientNames.length) fail(`endpoint count differs: host ${hostNames.length}, client ${clientNames.length}`)
for (const name of hostNames) if (!clientNames.includes(name)) fail(`host endpoint "${name}" has no client descriptor`)
for (const name of clientNames) if (!hostNames.includes(name)) fail(`client descriptor "${name}" has no host endpoint`)

// 2. No reserved namespace member is used as an endpoint.
const RESERVED = new Set([
  'ctx', 'empty', 'invokeRemote', 'methods', 'name', 'namespace', 'constructor',
  'assertMethodAvailable', 'has', 'installDirect', 'installScoped', 'install', 'remove',
])
for (const name of clientNames) if (RESERVED.has(name)) fail(`endpoint "${name}" conflicts with the Remote namespace service`)
if (new Set(clientNames).size !== clientNames.length) fail('an endpoint is declared twice')
if (failures.length === 0) ok(`endpoint names agree: ${hostNames.join(', ')}`)

// 3. Every literal t('key') and every dynamic status/scope key exists in both dictionaries.
const dictionaryKeys = (lang) => {
  const start = client.indexOf(`var ${lang} = {`)
  if (start < 0) return new Set()
  const end = client.indexOf('\n    }', start)
  return new Set([...client.slice(start, end).matchAll(/(?:^|[\s{,])([A-Za-z][A-Za-z0-9]*)\s*:/g)].map(match => match[1]))
}
const enKeys = dictionaryKeys('en')
const zhKeys = dictionaryKeys('zh')
const used = new Set([...client.matchAll(/\bt\(\s*'([^']+)'/g)].map(match => match[1]))
const dynamicKeys = [
  'statusInjected', 'statusBudget', 'statusPaused',
  'scopeGlobal', 'scopeSession', 'scopeGlobalLong', 'scopeSessionLong',
  'sourceAgent', 'sourceUser', 'coreEmptyNone', 'coreEmptyNoInjected',
  'trayEmptyAll', 'trayNone',
]
for (const key of dynamicKeys) used.add(key)
for (const lang of ['en', 'zh']) {
  const keys = lang === 'en' ? enKeys : zhKeys
  if (keys.size === 0) { fail(`dictionary "${lang}" not found in client.js`); continue }
  for (const key of used) if (!keys.has(key)) fail(`string "${key}" is used but missing from the ${lang} dictionary`)
}
if (used.size > 0 && (enKeys.size > 0 && zhKeys.size > 0)) ok(`${used.size} UI strings present in both dictionaries`)

// 4. Manifest resources exist and display metadata is usable.
const exportTarget = (key) => {
  const value = (manifest.exports || {})[key]
  return typeof value === 'string' ? value : undefined
}
for (const [key, label] of [['.', 'host entry'], ['./client', 'browser bundle'], ['./icon', 'icon']]) {
  const target = exportTarget(key)
  if (target === undefined) fail(`package.json exports["${key}"] (${label}) is missing`)
  else if (!existsSync(join(root, target))) fail(`exports["${key}"] points at missing ${target}`)
}
if (!manifest.dsh || !manifest.dsh.client) fail('package.json has no dsh.client declaration')
else if (manifest.dsh.client.platform !== 'web') fail('dsh.client.platform must be "web"')
else ok('dsh.client platform is web')
for (const file of ['locale/en.json', 'locale/zh.json']) {
  try {
    const meta = JSON.parse(read(file)).meta
    if (!meta || typeof meta.title !== 'string' || !meta.title.trim()) fail(`${file}: meta.title is missing`)
    if (!meta || typeof meta.description !== 'string' || meta.description.length < 40) fail(`${file}: meta.description is too short`)
  } catch (error) {
    fail(`${file}: invalid JSON (${error.message})`)
  }
}
try {
  const iconBytes = statSync(join(root, 'icon.svg')).size
  if (iconBytes > 256 * 1024) fail(`icon.svg is ${iconBytes} bytes (limit 256 KiB)`)
  if (!read('icon.svg').trimStart().startsWith('<svg')) fail('icon.svg is not an SVG document')
  else ok(`icon.svg decodes as SVG (${iconBytes} bytes)`)
} catch { fail('icon.svg is missing') }
for (const file of ['README.md', 'LICENSE', 'cordis.patch.yml']) if (!existsSync(join(root, file))) fail(`${file} is missing`)

// 5. The browser half must not import harness Client packages.
if (/@deepseek-ai\/dsh-client-ui-primitives/.test(client)) fail('client imports the internal UI primitives package')
if (/require\(\s*['"]@deepseek-ai\//.test(client)) fail('client requires a harness package directly')
if (/<iframe/i.test(client) || /iframe/i.test(client)) fail('client embeds an iframe')
if (!/ctx\.slots\.inject\('sidebar\.panellist'/.test(client)) fail('client does not register sidebar.panellist')
if (!/ctx\.slots\.inject\('main'/.test(client)) fail('client does not register the main page')

// 6. CSS variables must be Theme tokens or plugin-local --ms-* variables.
const ALLOWED_THEME = new Set([
  '--dsw-alias-bg-base', '--dsw-alias-bg-layer-1', '--dsw-alias-bg-layer-2',
  '--dsw-alias-bg-overlay', '--dsw-alias-border-l1', '--dsw-alias-border-l2',
  '--dsw-alias-brand-primary', '--dsw-alias-label-primary', '--dsw-alias-label-secondary',
  '--dsw-alias-state-error-primary', '--dsw-alias-state-idle-primary',
  '--dsw-alias-state-success-primary', '--dsw-alias-state-warn-primary',
  '--dsw-specific-sidebar-fill',
])
const cssVars = new Set([...client.matchAll(/var\((--[a-z0-9-]+)/g)].map(match => match[1]))
for (const name of cssVars) {
  if (name.startsWith('--ms-')) continue
  if (!ALLOWED_THEME.has(name)) fail(`stylesheet uses non-theme variable ${name}`)
}
if (cssVars.size > 0 && failures.length === 0) ok(`styles use Theme tokens or --ms-* artwork variables (${cssVars.size} variables)`)

for (const note of notes) console.log(note)
if (failures.length > 0) {
  console.error('\ncontract check FAILED:')
  for (const message of failures) console.error(`  - ${message}`)
  process.exit(1)
}
console.log('\ncontract check passed.')
