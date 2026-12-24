import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

const PUBLIC_ROUTE = /^\/(?:sign-in|invitation|design|api\/auth)(?:\/.*)?$/

// The cookie only says a session was once issued. Whether it still holds,
// and what its person may see, is decided by Convex on every query.
export default function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl
    const isSignedIn = getSessionCookie(request) !== null

    if (isSignedIn && (pathname === '/' || pathname === '/sign-in')) {
        return NextResponse.redirect(new URL('/start', request.url))
    }

    if (!isSignedIn && !PUBLIC_ROUTE.test(pathname)) {
        return NextResponse.redirect(new URL('/sign-in', request.url))
    }

    return NextResponse.next()
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|.*\\.(?:ico|png|svg|webp)$).*)'],
}
