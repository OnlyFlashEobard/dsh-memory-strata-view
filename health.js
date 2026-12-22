/**
 * Heuristic memory-health hints for Memory strata.
 *
 * These are deliberately cheap, local text heuristics: no model call, no
 * mutation. A hint asks the user to look; it never deletes, pauses, rewrites,
 * or changes the injection plan.
 */

/** An entry whose last update is at least this many days old is reported. */
export const STALE_AFTER_DAYS = 30

/** Similarity score at or above which two entries look similar. */
export const SIMILARITY_THRESHOLD = 0.8

const CJK = /[\u3400-\u9fff\uf900-\ufaff]/

/** Lowercase and drop whitespace, punctuation and symbols for comparison. */
export function normalizeForHealth(text) {
  return String(text ?? '').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '')
}

/** Character-bigram multiset used by the similarity hint. */
function bigrams(text) {
  const out = []
  for (let i = 0; i + 1 < text.length; i++) out.push(text.slice(i, i + 2))
  return out
}

function tokensOf(text) {
  return (String(text ?? '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
}

function diceOver(left, right) {
  if (left.length === 0 || right.length === 0) return 0
  const counts = new Map()
  for (const item of left) counts.set(item, (counts.get(item) ?? 0) + 1)
  let common = 0
  for (const item of right) {
    const n = counts.get(item) ?? 0
    if (n > 0) {
      common += 1
      counts.set(item, n - 1)
    }
  }
  return (2 * common) / (left.length + right.length)
}

/**
 * Dice similarity (0..1). Exact normalized text is 1. CJK text uses character
 * bigrams; other text uses word tokens so shared boilerplate does not dominate
 * the score. Short text has too little signal for a partial-match hint.
 */
export function similarityScore(left, right) {
  const a = normalizeForHealth(left)
  const b = normalizeForHealth(right)
  if (a === b) return a === '' ? 0 : 1
  if (a.length < 4 || b.length < 4) return 0
  if (CJK.test(a) || CJK.test(b)) return diceOver(bigrams(a), bigrams(b))
  const leftTokens = tokensOf(left)
  const rightTokens = tokensOf(right)
  if (leftTokens.length < 2 || rightTokens.length < 2) return 0
  return diceOver(leftTokens, rightTokens)
}

function timestamp(iso) {
  const value = Date.parse(iso)
  return Number.isFinite(value) ? value : null
}

/**
 * @param {readonly object[]} entries - current live memory entries.
 * @param {number} [nowMs] - testable clock in Unix epoch ms.
 * @returns {{ generatedAt:string, staleAfterDays:number, similarThreshold:number, pairs:object[], stale:object[], counts:object }}
 */
export function findHealthHints(entries, nowMs = Date.now()) {
  const list = Array.isArray(entries) ? entries : []
  const now = Number.isFinite(nowMs) ? nowMs : Date.now()
  const pairs = []
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const left = list[i]
      const right = list[j]
      if (left.id === right.id) continue
      const score = similarityScore(left.text, right.text)
      if (score <= 0) continue
      if (score >= 1) pairs.push({ leftId: left.id, rightId: right.id, kind: 'duplicate', score: 1 })
      else if (score >= SIMILARITY_THRESHOLD) pairs.push({ leftId: left.id, rightId: right.id, kind: 'similar', score })
    }
  }
  pairs.sort((a, b) => b.score - a.score || a.leftId.localeCompare(b.leftId) || a.rightId.localeCompare(b.rightId))

  const stale = []
  const staleMs = STALE_AFTER_DAYS * 24 * 60 * 60 * 1000
  for (const entry of list) {
    const at = timestamp(entry.updatedAt)
    if (at === null || now - at < staleMs) continue
    stale.push({ id: entry.id, days: Math.floor((now - at) / (24 * 60 * 60 * 1000)) })
  }
  stale.sort((a, b) => b.days - a.days || a.id.localeCompare(b.id))
  return {
    generatedAt: new Date(now).toISOString(),
    staleAfterDays: STALE_AFTER_DAYS,
    similarThreshold: SIMILARITY_THRESHOLD,
    pairs,
    stale,
    counts: {
      pairs: pairs.length,
      duplicates: pairs.filter(pair => pair.kind === 'duplicate').length,
      similar: pairs.filter(pair => pair.kind === 'similar').length,
      stale: stale.length,
    },
  }
}
