import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { cleanup, createService } from './support/fixture.mjs'

after(cleanup)

const preview = (sessionId) => ({
  generatedAt: '2026-12-23T01:30:00.000Z',
  sessionId,
  limit: 4000,
  used: 27,
  remaining: 3973,
  counts: { total: 2, active: 2, injected: 2, budget: 0, paused: 0 },
  omittedNotice: null,
  entries: [
    { id: 'mem-1', scope: 'global', text: 'Prefers Chinese', status: 'injected', position: 1, chars: 18 },
    { id: 'mem-2', scope: 'session', text: 'Debugging login', status: 'injected', position: 2, chars: 19 },
  ],
})

test('snapshot bridges memory-manager injectionPreview as read-only data', async () => {
  let received
  const fake = {
    async injectionPreview(sessionId) {
      received = sessionId
      return preview(sessionId)
    },
  }
  const { strata } = await createService(fake)
  const result = await strata.snapshot('session-1')
  assert.equal(received, 'session-1')
  assert.equal(result.schemaVersion, 1)
  assert.equal(result.available, true)
  assert.equal(result.reason, null)
  assert.equal(result.sessionId, 'session-1')
  assert.equal(result.limit, 4000)
  assert.equal(result.used, 27)
  assert.equal(result.remaining, 3973)
  assert.equal(result.counts.injected, 2)
  assert.deepEqual(result.entries.map(entry => entry.status), ['injected', 'injected'])
  assert.equal(typeof result.contentHash, 'string')
  assert.equal(result.health.counts.pairs, 0)
  assert.equal(Array.isArray(result.health.stale), true)
  await new Promise(resolve => setTimeout(resolve, 5))
  const again = await strata.snapshot('session-1')
  assert.equal(again.contentHash, result.contentHash, 'health timestamps must not change the render hash')
})

test('the public snapshot method carries the expected Remote marker and namespace', async () => {
  const { strata, typert } = await createService({ async injectionPreview(sessionId) { return preview(sessionId) } })
  assert.equal(strata.typertRemote.serviceKey, 'memoryStrata')
  assert.equal(strata.typertRemote.namespace, 'memoryStrata')
  const markers = typert.remoteMethods(strata)
  assert.deepEqual(
    markers.map(marker => ({ method: marker.method, exportName: marker.exportName, kind: marker.invocation.kind })),
    [
      { method: 'snapshot', exportName: 'strataSnapshot', kind: 'direct' },
      { method: 'simulate', exportName: 'strataSimulate', kind: 'direct' },
      { method: 'changes', exportName: 'strataChanges', kind: 'direct' },
    ],
  )
})

test('changes waits on the memory-manager revision primitive', async () => {
  let received
  const fake = {
    async injectionPreview(sessionId) { return preview(sessionId) },
    async waitForMemoryChange(afterRevision, timeoutMs) {
      received = { afterRevision, timeoutMs }
      return afterRevision + 1
    },
  }
  const { strata } = await createService(fake)
  const result = await strata.changes('session-1', 12)
  assert.deepEqual(received, { afterRevision: 12, timeoutMs: 15000 })
  assert.equal(result.available, true)
  assert.equal(result.revision, 13)
})

test('changes reports an outdated memory-manager that cannot wait for updates', async () => {
  const { strata } = await createService({ async injectionPreview(sessionId) { return preview(sessionId) } })
  const result = await strata.changes('session-1', 12)
  assert.equal(result.available, false)
  assert.equal(result.reason, 'memory-manager-outdated')
})

test('simulate bridges a read-only what-if without touching snapshot state', async () => {
  let received
  const fake = {
    async injectionPreview(sessionId) { return preview(sessionId) },
    async simulateInjection(sessionId, pausedIds) {
      received = { sessionId, pausedIds }
      return {
        ...preview(sessionId),
        simulated: true,
        simulatedPausedIds: pausedIds,
        entries: preview(sessionId).entries.map(entry => (
          entry.id === pausedIds[0] ? { ...entry, status: 'paused', simulatedPaused: true } : entry
        )),
      }
    },
  }
  const { strata } = await createService(fake)
  const result = await strata.simulate('session-1', 'mem-1')
  assert.deepEqual(received, { sessionId: 'session-1', pausedIds: ['mem-1'] })
  assert.equal(result.available, true)
  assert.equal(result.simulated, true)
  assert.deepEqual(result.simulatedPausedIds, ['mem-1'])
  assert.equal(result.entries[0].status, 'paused')

  // Snapshot still uses the unchanged injectionPreview path.
  assert.equal((await strata.snapshot('session-1')).entries[0].status, 'injected')
  assert.deepEqual((await strata.simulate('session-1', 12)).simulatedPausedIds, [])
})

test('simulate reports an outdated memory-manager separately', async () => {
  const { strata } = await createService({ async injectionPreview(sessionId) { return preview(sessionId) } })
  const result = await strata.simulate('session-1', 'mem-1')
  assert.equal(result.available, false)
  assert.equal(result.reason, 'memory-manager-outdated')
})

test('non-string session ids are normalized before reaching memory-manager', async () => {
  let received = 'not-called'
  const fake = { async injectionPreview(sessionId) { received = sessionId; return preview(sessionId) } }
  const { strata } = await createService(fake)
  const result = await strata.snapshot(42)
  assert.equal(received, '')
  assert.equal(result.sessionId, '')
})

test('a missing memory-manager is reported as data, not as an exception', async () => {
  const { strata } = await createService()
  const result = await strata.snapshot('session-1')
  assert.equal(result.available, false)
  assert.equal(result.reason, 'memory-manager-missing')
  assert.equal(result.sessionId, 'session-1')
  assert.equal(result.generatedAt !== undefined, true)
})

test('an installed memory-manager without the planner contract is reported as outdated', async () => {
  const { strata } = await createService({})
  const result = await strata.snapshot('session-1')
  assert.equal(result.available, false)
  assert.equal(result.reason, 'memory-manager-outdated')
})

test('unexpected read failures propagate to the page error state', async () => {
  const fake = { async injectionPreview() { throw new Error('memory storage is closed') } }
  const { strata } = await createService(fake)
  await assert.rejects(() => strata.snapshot('session-1'), /memory storage is closed/)
})
