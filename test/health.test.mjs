import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  STALE_AFTER_DAYS, SIMILARITY_THRESHOLD, normalizeForHealth,
  similarityScore, findHealthHints,
} from '../health.js'

const entry = (id, text, updatedAt = '2026-12-20T00:00:00.000Z', scope = 'global') => ({
  id, text, scope, updatedAt,
})

test('health normalization ignores case, whitespace and punctuation', () => {
  assert.equal(normalizeForHealth('  Prefers  Chinese, please!  '), 'preferschineseplease')
  assert.equal(similarityScore('Prefers Chinese answers.', 'prefers chinese answers'), 1)
})

test('similarity hints catch near duplicates without flagging shared boilerplate', () => {
  assert.ok(similarityScore('用户偏好中文回答', '用户偏好用中文回答') >= SIMILARITY_THRESHOLD)
  assert.ok(similarityScore('The user prefers concise replies in Chinese', 'The user prefers concise reply in Chinese') >= SIMILARITY_THRESHOLD)
  assert.ok(similarityScore('Alpha project uses pnpm', 'Beta project uses pnpm') < SIMILARITY_THRESHOLD)
  assert.ok(similarityScore('I prefer Chinese answers', 'I prefer Chinese replies') < SIMILARITY_THRESHOLD)
})

test('findHealthHints reports duplicate and similar pairs across visible scopes', () => {
  const now = Date.parse('2026-12-23T00:00:00.000Z')
  const hints = findHealthHints([
    entry('g1', 'Prefers Chinese answers.', '2026-12-22T00:00:00.000Z'),
    entry('s1', '  prefers chinese answers ', '2026-12-22T00:00:00.000Z', 'session'),
    entry('g2', '用户偏好中文回答', '2026-12-22T00:00:00.000Z'),
    entry('s2', '用户偏好用中文回答', '2026-12-22T00:00:00.000Z', 'session'),
    entry('g3', 'Project uses pnpm', '2026-12-22T00:00:00.000Z'),
  ], now)
  assert.equal(hints.counts.duplicates, 1)
  assert.equal(hints.counts.similar, 1)
  assert.equal(hints.pairs.length, 2)
  assert.deepEqual(hints.pairs.find(pair => pair.kind === 'duplicate'), {
    leftId: 'g1', rightId: 's1', kind: 'duplicate', score: 1,
  })
  assert.equal(hints.pairs.find(pair => pair.kind === 'similar').leftId, 'g2')
  assert.equal(hints.pairs.find(pair => pair.kind === 'similar').rightId, 's2')
})

test('findHealthHints reports stale entries by the configured day threshold', () => {
  const now = Date.parse('2026-12-23T00:00:00.000Z')
  const justUnder = new Date(now - (STALE_AFTER_DAYS - 1) * 86400000).toISOString()
  const old = new Date(now - (STALE_AFTER_DAYS + 3) * 86400000).toISOString()
  const hints = findHealthHints([
    entry('fresh', 'Recently updated', justUnder),
    entry('old', 'Kept for a while', old),
    { id: 'broken', text: 'No usable timestamp', updatedAt: 'not-a-date' },
  ], now)
  assert.equal(hints.staleAfterDays, STALE_AFTER_DAYS)
  assert.deepEqual(hints.stale, [{ id: 'old', days: STALE_AFTER_DAYS + 3 }])
  assert.equal(hints.counts.stale, 1)
  assert.equal(hints.counts.pairs, 0)
})

test('flattening absent or empty input never throws', () => {
  const hints = findHealthHints(undefined, Date.parse('2026-12-23T00:00:00.000Z'))
  assert.deepEqual(hints.pairs, [])
  assert.deepEqual(hints.stale, [])
  assert.equal(findHealthHints([], 0).counts.pairs, 0)
})
