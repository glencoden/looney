const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL?.replace(
    /\/+$/,
    ''
)

if (!convexSiteUrl) {
    throw new Error(
        'NEXT_PUBLIC_CONVEX_SITE_URL must be set, because the Better Auth route cannot reach Convex without it'
    )
}

const convexSiteHost = new URL(convexSiteUrl).host

/**
 * Forwards `/api/auth/*` to the Better Auth routes inside the Convex
 * deployment. This stands in for the component's own Next.js handler, which
 * forwards the inbound `x-forwarded-host`: Convex's edge resolves the
 * deployment from that header, the app's host resolves to none, and the
 * request dies as an empty 404. The component restores the host inside the
 * deployment from `x-better-auth-forwarded-host`.
 */
async function proxyToConvex(request: Request): Promise<Response> {
    const requestUrl = new URL(request.url)
    const protocol = requestUrl.protocol.replace(/:$/, '')

    const headers = new Headers(request.headers)
    headers.delete('transfer-encoding')
    headers.delete('content-length')
    headers.delete('connection')
    headers.delete('x-forwarded-host')
    headers.set('accept-encoding', 'application/json')
    headers.set('host', convexSiteHost)
    headers.set('x-forwarded-proto', protocol)
    headers.set('x-better-auth-forwarded-host', requestUrl.host)
    headers.set('x-better-auth-forwarded-proto', protocol)

    const init: RequestInit = {
        headers,
        method: request.method,
        redirect: 'manual',
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
        const body = await request.arrayBuffer()

        if (body.byteLength > 0) {
            init.body = body
        }
    }

    return fetch(
        `${convexSiteUrl}${requestUrl.pathname}${requestUrl.search}`,
        init
    )
}

export const authRouteHandler = {
    GET: proxyToConvex,
    POST: proxyToConvex,
}
