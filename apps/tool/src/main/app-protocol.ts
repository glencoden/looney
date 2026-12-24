import { net, protocol } from 'electron'
import { isAbsolute, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const SCHEME = 'stage'
const HOST = 'app'

export const APP_ORIGIN = `${SCHEME}://${HOST}`

const CONTENT_SECURITY_POLICY = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
].join('; ')

/** Before the app is ready. Gives the page an origin, which a file has not. */
export function declareAppProtocol() {
    protocol.registerSchemesAsPrivileged([
        {
            scheme: SCHEME,
            privileges: { standard: true, secure: true, supportFetchAPI: true },
        },
    ])
}

/** Serves the built page out of `directory` and nothing else. */
export function serveApp(directory: string) {
    protocol.handle(SCHEME, async (request) => {
        const { host, pathname } = new URL(request.url)
        const path = resolve(directory, `.${decodeURIComponent(pathname)}`)
        const inside = relative(directory, path)

        if (
            host !== HOST ||
            inside === '' ||
            inside.startsWith('..') ||
            isAbsolute(inside)
        ) {
            return new Response(null, { status: 404 })
        }

        const file = await net.fetch(pathToFileURL(path).href)
        const headers = new Headers(file.headers)

        headers.set('content-security-policy', CONTENT_SECURITY_POLICY)

        return new Response(file.body, { status: file.status, headers })
    })
}
