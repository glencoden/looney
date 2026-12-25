import { CONVEX_SITE_URL, E2E_SECRET } from './environment'

/** The routes for test identities (`convex/identity/testIdentityRoutes.ts`). */
export async function askDeployment(
    route: 'otp' | 'mail' | 'role' | 'purge',
    email: string,
    body: object = {}
): Promise<unknown> {
    const response = await fetch(`${CONVEX_SITE_URL}/e2e/${route}`, {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            'x-e2e-secret': E2E_SECRET,
        },
        body: JSON.stringify({ email, ...body }),
    })

    if (!response.ok) {
        throw new Error(
            `/e2e/${route} answered ${response.status}: is E2E_SECRET the one of ${CONVEX_SITE_URL}, and are its functions up to date?`
        )
    }

    return response.status === 204 ? null : response.json()
}
