import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

/** Extract one top-level (four-space indented) helper from the browser factory. */
function helper(name) {
  const start = source.indexOf(`    function ${name}(`)
  assert.ok(start >= 0, `${name} exists in client.js`)
  const end = source.indexOf('\n    }\n', start)
  assert.ok(end > start, `${name} has a closing brace`)
  return source.slice(start, end + 6)
}

const helpers = new Function(
  '"use strict";\n' + helper('filterEntries') + '\n' + helper('diffTextLines') + '\nreturn { filterEntries, diffTextLines }',
)()

test('filterEntries combines status, scope and case-insensitive text search', () => {
  const list = [
    { id: '1', scope: 'global', status: 'injected', text: 'Prefers Chinese', injectedText: 'Prefers Chinese' },
    { id: '2', scope: 'session', status: 'budget', text: 'Debugging the LOGIN flow', injectedText: null },
    { id: '3', scope: 'session', status: 'paused', text: 'Old login note', injectedText: null },
  ]
  assert.deepEqual(helpers.filterEntries(list, 'budget', 'all', '').map(item => item.id), ['2'])
  assert.deepEqual(helpers.filterEntries(list, 'all', 'session', '').map(item => item.id), ['2', '3'])
  assert.deepEqual(helpers.filterEntries(list, 'all', 'all', '  chinese ').map(item => item.id), ['1'])
  assert.deepEqual(helpers.filterEntries(list, 'all', 'session', 'login').map(item => item.id), ['2', '3'])
  assert.deepEqual(helpers.filterEntries(list, 'paused', 'global', 'login'), [])
  assert.deepEqual(helpers.filterEntries(undefined, 'all', 'all', ''), [])
})

test('diffTextLines distinguishes added, removed, reordered and identical lines', () => {
  const same = helpers.diffTextLines(['a', 'b'], ['a', 'b'])
  assert.deepEqual(same, { added: [], removed: [], orderChanged: false, same: true })

  const added = helpers.diffTextLines(['a'], ['a', 'b'])
  assert.deepEqual(added, { added: ['b'], removed: [], orderChanged: false, same: false })

  const removed = helpers.diffTextLines(['a', 'b'], ['a'])
  assert.deepEqual(removed, { added: [], removed: ['b'], orderChanged: false, same: false })

  const reordered = helpers.diffTextLines(['a', 'b'], ['b', 'a'])
  assert.deepEqual(reordered, { added: [], removed: [], orderChanged: true, same: false })

  const duplicates = helpers.diffTextLines(['a', 'a'], ['a'])
  assert.deepEqual(duplicates, { added: [], removed: ['a'], orderChanged: false, same: false })
})
