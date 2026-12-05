import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { serveCheatsheet } from '../server/cheatsheet/access.js'

const runtime = (verify) => () => ({ configuration: { cookieName: 'sid' }, sessions: { verify } })
const plan = (current_plan) => runtime(async (id) => {
  if (id !== 'abc') throw Object.assign(new Error('none'), { status: 401 })
  return { user: { current_plan } }
})
const get = (file, create, cookieHeader = 'sid=abc') => serveCheatsheet({ file, cookieHeader }, create)

test('paid files need a verified Expert or Lifetime session', async () => {
  assert.equal((await get('sql.html', plan('expert'), '')).status, 401)
  for (const slug of ['free', 'pro', undefined]) assert.equal((await get('sql.html', plan(slug))).status, 403)
  for (const slug of ['expert', 'lifetime', { slug: 'expert' }]) {
    const response = await get('sql.html', plan(slug))
    assert.equal(response.status, 200)
    assert.equal(response.headers['cache-control'], 'private, no-store')
  }
  assert.equal((await get('script.js', plan('free'))).status, 403)
})

test('verification failures and bad file names are refused', async () => {
  assert.equal((await get('sql.html', () => { throw new Error('not configured') })).status, 503)
  for (const file of ['../../package.json', 'README.md', ['sql.html'], undefined]) {
    assert.equal((await get(file, plan('expert'))).status, 404)
  }
})

test('paid files are not public and are routed through the function', () => {
  const root = new URL('../', import.meta.url)
  const paid = readdirSync(new URL('protected/cheatsheet', root))
  assert.ok(paid.length > 20)
  for (const file of paid) assert.ok(!existsSync(new URL(`public/cheatsheet/${file}`, root)), file)
  const config = JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8'))
  assert.ok(config.rewrites.some((r) => r.destination === '/api/cheatsheet?file=:file'))
  assert.equal(config.functions['api/cheatsheet.js'].includeFiles, 'protected/cheatsheet/**')
})
