const VISITOR_ID_KEY = 'ic_analytics_vid'
const SESSION_ID_KEY = 'ic_analytics_sid'
const SESSION_TS_KEY = 'ic_analytics_sts'

export const SESSION_TIMEOUT_MS = 30 * 60 * 1000 // 30 minutes (GA4 standard)

let lastTrackedPath = null
let lastTrackedAt = 0

function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export function getOrCreateVisitorId(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    const existing = storage?.getItem(VISITOR_ID_KEY)
    if (existing && existing.length >= 8) {
      return existing
    }
    const id = generateUuid()
    storage?.setItem(VISITOR_ID_KEY, id)
    return id
  } catch {
    return generateUuid()
  }
}

export function getOrCreateSessionId(
  nowMs = Date.now(),
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  try {
    const existingId = storage?.getItem(SESSION_ID_KEY)
    const lastTs = Number(storage?.getItem(SESSION_TS_KEY) || 0)

    if (existingId && existingId.length >= 8 && lastTs > 0 && nowMs - lastTs < SESSION_TIMEOUT_MS) {
      storage?.setItem(SESSION_TS_KEY, String(nowMs))
      return existingId
    }

    const nextId = generateUuid()
    storage?.setItem(SESSION_ID_KEY, nextId)
    storage?.setItem(SESSION_TS_KEY, String(nowMs))
    return nextId
  } catch {
    return generateUuid()
  }
}

export function normalizeAnalyticsPath(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return '/'
  let path = rawPath.split('?')[0].split('#')[0].trim()
  if (!path) return '/'
  path = path.replace(/\/+/g, '/')
  if (!path.startsWith('/')) path = `/${path}`
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1)
  return path.slice(0, 255)
}

export function extractUtmParams(searchOrQuery = '') {
  const result = {
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
  }

  try {
    if (typeof searchOrQuery === 'string') {
      const params = new URLSearchParams(searchOrQuery)
      result.utm_source = params.get('utm_source')?.trim() || null
      result.utm_medium = params.get('utm_medium')?.trim() || null
      result.utm_campaign = params.get('utm_campaign')?.trim() || null
    } else if (searchOrQuery && typeof searchOrQuery === 'object') {
      result.utm_source = typeof searchOrQuery.utm_source === 'string' ? searchOrQuery.utm_source.trim() || null : null
      result.utm_medium = typeof searchOrQuery.utm_medium === 'string' ? searchOrQuery.utm_medium.trim() || null : null
      result.utm_campaign = typeof searchOrQuery.utm_campaign === 'string' ? searchOrQuery.utm_campaign.trim() || null : null
    }
  } catch {
    // Ignore malformed query strings
  }

  return result
}

function getApiBaseUrl() {
  try {
    return (import.meta?.env?.VITE_BASE_URL || 'https://icgamez.unikom.my.id/api').replace(/\/+$/, '')
  } catch {
    return 'https://icgamez.unikom.my.id/api'
  }
}

function sendAnalyticsPayload(payload, authContext = {}) {
  if (typeof window === 'undefined') return false

  const body = JSON.stringify(payload)

  // 1. Authenticated SSO session via BFF so backend attaches logged-in user_id
  if (authContext.ssoEnabled && authContext.ssoLoggedIn && authContext.csrfToken) {
    try {
      fetch('/api/bff/analytics/collect', {
        method: 'POST',
        credentials: 'include',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-CSRF-Token': authContext.csrfToken,
        },
        body,
      }).catch(() => {})
      return true
    } catch {
      return false
    }
  }

  const endpoint = `${getApiBaseUrl()}/analytics/collect`

  // 2. Legacy bearer token mode
  if (authContext.bearerToken) {
    try {
      fetch(endpoint, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${authContext.bearerToken}`,
        },
        body,
      }).catch(() => {})
      return true
    } catch {
      return false
    }
  }

  // 3. Guest / public visitor: prefer navigator.sendBeacon (0ms blocking, no CORS preflight with text/plain)
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' })
      if (navigator.sendBeacon(endpoint, blob)) {
        return true
      }
    } catch {
      // Fall through to fetch keepalive
    }
  }

  try {
    fetch(endpoint, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body,
    }).catch(() => {})
    return true
  } catch {
    return false
  }
}

export function trackAnalyticsEvent(eventName, path, options = {}) {
  if (typeof window === 'undefined' || globalThis.__PRERENDER__) return false
  if (typeof navigator !== 'undefined' && navigator.webdriver && !options.allowWebdriver) return false

  const normalizedPath = normalizeAnalyticsPath(path || window.location?.pathname || '/')
  const nowMs = Date.now()

  // Prevent duplicate page_view fires on rapid double navigation to the exact same path (< 1.5s)
  if (eventName === 'page_view' && lastTrackedPath === normalizedPath && nowMs - lastTrackedAt < 1500) {
    return false
  }
  if (eventName === 'page_view') {
    lastTrackedPath = normalizedPath
    lastTrackedAt = nowMs
  }

  const utm = extractUtmParams(options.query ?? window.location?.search ?? '')
  const payload = {
    visitor_id: getOrCreateVisitorId(),
    session_id: getOrCreateSessionId(nowMs),
    event_name: eventName || 'page_view',
    path: normalizedPath,
    referrer: typeof document !== 'undefined' ? document.referrer || null : null,
    utm_source: utm.utm_source,
    utm_medium: utm.utm_medium,
    utm_campaign: utm.utm_campaign,
  }

  return sendAnalyticsPayload(payload, options.authContext || {})
}

export function trackPageView(route, authContext = {}) {
  const path = route?.path || (typeof window !== 'undefined' ? window.location.pathname : '/')
  const query = route?.query && Object.keys(route.query).length > 0
    ? route.query
    : (typeof window !== 'undefined' ? window.location.search : '')

  const sent = trackAnalyticsEvent('page_view', path, { query, authContext })

  if (route?.name === 'checkout') {
    trackAnalyticsEvent('begin_checkout', path, { query, authContext })
  }

  return sent
}
