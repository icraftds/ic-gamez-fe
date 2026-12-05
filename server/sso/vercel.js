import { gamezRuntime } from './runtime.js'
import { GAMEZ_CONTRACT } from './config.js'
import { handleSso } from './handler.js'
import { SsoError, noStoreHeaders, singleParameter, productUrl } from './security.js'
import { buildSsoErrorResponse, shouldRenderHtmlError } from './errorPage.js'

export function functionRequestUrl(requestUrl, query = {}) {
    const url = new URL(requestUrl, GAMEZ_CONTRACT.appOrigin)
    if (url.pathname === '/api/sso') {
        const parameter = name => {
            const raw = query[name]
            if (Array.isArray(raw)) throw new SsoError(400, 'Duplicate routing parameter.', 'invalid_path')
            return singleParameter(url.searchParams, name, false) || (typeof raw === 'string' ? raw : null)
        }
        const route = parameter('__sso_route')
        const paths = { start: '/auth/start', callback: '/auth/callback', session: '/api/session', logout: '/api/auth/logout' }
        if (route === 'bff') {
            const path = parameter('__sso_path')
            productUrl(path, '', GAMEZ_CONTRACT.backendOrigin)
            url.pathname = `/api/bff/${path}`
        } else if (Object.hasOwn(paths, route)) url.pathname = paths[route]
        else throw new SsoError(404, 'Route not found.', 'route_missing')
    }
    url.searchParams.delete('__sso_route'); url.searchParams.delete('__sso_path')
    return url
}

export function ssoConfiguration() {
    return {
        ...GAMEZ_CONTRACT, enabled: process.env.SSO_ENABLED === 'true',
        issuer: process.env.SSO_ISSUER || GAMEZ_CONTRACT.issuer,
        clientId: process.env.SSO_CLIENT_ID || GAMEZ_CONTRACT.clientId,
        redirectUri: process.env.SSO_REDIRECT_URI || GAMEZ_CONTRACT.redirectUri,
        appOrigin: process.env.APP_ORIGIN || GAMEZ_CONTRACT.appOrigin,
        backendOrigin: process.env.PRODUCT_BACKEND_URL || GAMEZ_CONTRACT.backendOrigin,
        clientSecret: process.env.SSO_CLIENT_SECRET || '',
        encryptionKey: process.env.BFF_SESSION_ENCRYPTION_KEY || '',
        redisUrl: process.env.REDIS_URL || process.env.UPSTASH_REDIS_REST_URL || (process.env.SSO_CLIENT_SECRET ? `${(process.env.PRODUCT_BACKEND_URL || GAMEZ_CONTRACT.backendOrigin).replace(/\/+$/, '')}/api/internal/sso-redis` : ''),
        redisToken: process.env.REDIS_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || process.env.INTERNAL_API_KEY || 'KunciRahasia_iCraft2026',
        environment: process.env.VERCEL_ENV || 'development',
    }
}

let cachedRuntimeKey = ''
let cachedRuntimeInstance = null

function resolveRuntime(configuration) {
    const key = JSON.stringify(configuration)
    if (!cachedRuntimeInstance || cachedRuntimeKey !== key) {
        cachedRuntimeInstance = gamezRuntime(configuration)
        cachedRuntimeKey = key
    }
    return cachedRuntimeInstance
}

export default async function handler(req, res) {
    let response
    try {
        const configuration = ssoConfiguration()
        const requestHeaders = new Headers()
        for (const [name, value] of Object.entries(req.headers)) {
            if (typeof value === 'string') requestHeaders.set(name, value)
            else if (Array.isArray(value)) for (const item of value) requestHeaders.append(name, item)
        }
        const url = functionRequestUrl(req.url, req.query)
        const body = ['GET', 'HEAD'].includes(req.method) ? undefined : req
        const request = new Request(url, { method: req.method, headers: requestHeaders, ...(body ? { body, duplex: 'half' } : {}) })
        response = await handleSso(request, resolveRuntime(configuration))
    } catch (error) {
        const safe = error instanceof SsoError ? error : new SsoError(503, 'SSO service is unavailable.')
        const rawRoute = Array.isArray(req.query?.__sso_route) ? req.query.__sso_route[0] : req.query?.__sso_route
        let pathname = ''
        try { pathname = new URL(req.url || '/', GAMEZ_CONTRACT.appOrigin).pathname } catch { /* Ignore malformed request URLs. */ }
        const html = shouldRenderHtmlError({
            pathname,
            routeHint: typeof rawRoute === 'string' ? rawRoute : '',
            method: req.method,
            accept: Array.isArray(req.headers?.accept) ? req.headers.accept.join(',') : req.headers?.accept,
            secFetchMode: Array.isArray(req.headers?.['sec-fetch-mode']) ? req.headers['sec-fetch-mode'][0] : req.headers?.['sec-fetch-mode'],
        })
        const errorHeaders = new Headers(noStoreHeaders)
        if (safe.retryAfter) errorHeaders.set('retry-after', String(safe.retryAfter))
        response = buildSsoErrorResponse({ status: safe.status, code: safe.code, message: safe.message, headers: errorHeaders, html, method: req.method })
    }
    res.statusCode = response.status
    for (const [name, value] of response.headers) if (name !== 'set-cookie') res.setHeader(name, value)
    const cookies = response.headers.getSetCookie()
    if (cookies.length) res.setHeader('set-cookie', cookies)
    if (!response.body) return res.end()
    const reader = response.body.getReader()
    try {
        while (true) {
            const { value, done } = await reader.read()
            if (done) break
            if (!res.write(Buffer.from(value))) await new Promise(resolve => res.once('drain', resolve))
        }
    } finally { reader.releaseLock(); res.end() }
}
