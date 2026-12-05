// Paid cheatsheet files live outside public/ and are only served to a verified
// Expert/Lifetime session. Anything that cannot be verified is refused.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const DIRECTORY = join(process.cwd(), 'protected/cheatsheet')
const FILE_NAME = /^[a-z0-9-]+\.(html|js)$/
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8' }
const PLANS = ['expert', 'lifetime']
const HEADERS = { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow', vary: 'Cookie' }

function sessionId(cookieHeader, name) {
  const values = String(cookieHeader || '').split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(`${name}=`))
    .map((part) => part.slice(name.length + 1))
  return values.length === 1 ? values[0] : undefined
}

const refuse = (status, message) => ({
  status,
  headers: { ...HEADERS, 'content-type': TYPES.html },
  body: `<!doctype html><html lang="id"><meta charset="utf-8"><title>${message}</title><p>${message} <a href="/pricing" target="_top">Lihat paket</a></p></html>`,
})

/** @param {() => { configuration: object, sessions: object }} createRuntime */
export async function serveCheatsheet({ file, cookieHeader }, createRuntime) {
  const match = typeof file === 'string' && file.match(FILE_NAME)
  if (!match) return refuse(404, 'Halaman tidak ditemukan.')

  let user
  try {
    const { configuration, sessions } = createRuntime()
    user = (await sessions.verify(sessionId(cookieHeader, configuration.cookieName))).user
  } catch (error) {
    if (error.status === 401 || error.status === 403) return refuse(401, 'Silakan masuk untuk membuka cheatsheet.')
    return refuse(503, 'Verifikasi akun belum tersedia. Coba lagi.')
  }

  const plan = typeof user?.current_plan === 'object' ? user.current_plan?.slug : user?.current_plan
  if (!PLANS.includes(plan)) return refuse(403, 'Cheatsheet ini khusus paket Expert.')

  try {
    return { status: 200, headers: { ...HEADERS, 'content-type': TYPES[match[1]] }, body: await readFile(join(DIRECTORY, file)) }
  } catch {
    return refuse(404, 'Halaman tidak ditemukan.')
  }
}
