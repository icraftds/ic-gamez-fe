import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SESSION_TIMEOUT_MS,
  getOrCreateVisitorId,
  getOrCreateSessionId,
  normalizeAnalyticsPath,
  extractUtmParams,
} from '../src/utils/analytics.js'

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, val) {
      store.set(key, String(val))
    },
    removeItem(key) {
      store.delete(key)
    },
  }
}

test('getOrCreateVisitorId persists stable visitor_id across calls', () => {
  const storage = createMemoryStorage()
  const first = getOrCreateVisitorId(storage)
  const second = getOrCreateVisitorId(storage)

  assert.ok(first.length >= 8)
  assert.equal(first, second)
})

test('getOrCreateSessionId keeps same session within 30 minutes and rotates after timeout', () => {
  const storage = createMemoryStorage()
  const t0 = 1_700_000_000_000

  const s1 = getOrCreateSessionId(t0, storage)
  const s2 = getOrCreateSessionId(t0 + 10 * 60 * 1000, storage) // +10 min
  assert.equal(s1, s2)

  // After >= 30 minutes of inactivity from last activity (t0 + 10m + 30m)
  const s3 = getOrCreateSessionId(t0 + 10 * 60 * 1000 + SESSION_TIMEOUT_MS, storage)
  assert.notEqual(s2, s3)
})

test('normalizeAnalyticsPath cleans query, hash, duplicate and trailing slashes', () => {
  assert.equal(normalizeAnalyticsPath('/pricing/?plan=pro#top'), '/pricing')
  assert.equal(normalizeAnalyticsPath('//materials///sql/'), '/materials/sql')
  assert.equal(normalizeAnalyticsPath(''), '/')
  assert.equal(normalizeAnalyticsPath('/'), '/')
})

test('extractUtmParams parses both query strings and route query objects', () => {
  assert.deepEqual(
    extractUtmParams('?utm_source=instagram&utm_medium=social&utm_campaign=hmif_unikom'),
    {
      utm_source: 'instagram',
      utm_medium: 'social',
      utm_campaign: 'hmif_unikom',
    }
  )

  assert.deepEqual(
    extractUtmParams({ utm_source: 'tiktok', utm_campaign: 'launch' }),
    {
      utm_source: 'tiktok',
      utm_medium: null,
      utm_campaign: 'launch',
    }
  )
})
