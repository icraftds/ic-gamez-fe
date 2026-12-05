import { serveCheatsheet } from '../server/cheatsheet/access.js'
import { gamezRuntime } from '../server/sso/runtime.js'
import { ssoConfiguration } from '../server/sso/vercel.js'

export default async function handler(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.statusCode = 405
    return res.end()
  }
  const response = await serveCheatsheet(
    { file: req.query?.file, cookieHeader: req.headers.cookie },
    () => gamezRuntime(ssoConfiguration()),
  )
  res.statusCode = response.status
  for (const [name, value] of Object.entries(response.headers)) res.setHeader(name, value)
  res.end(req.method === 'HEAD' ? undefined : response.body)
}
