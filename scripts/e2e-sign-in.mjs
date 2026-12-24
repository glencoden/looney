// Usage: node scripts/e2e-sign-in.mjs <stamp> [--read]
// Prints the address and a sign-in code of the test identity <stamp>.
// --read prints the code a sign-in form already asked for.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnvFile } from 'node:process'
import { testIdentityEmail } from '../packages/domain/src/identity/test-identity.ts'

const root = join(import.meta.dirname, '..')

for (const file of ['.scratch/remake/e2e.env', 'apps/cloud/.env.local']) {
    const path = join(root, file)

    if (existsSync(path)) {
        loadEnvFile(path)
    }
}

const {
    E2E_SECRET,
    NEXT_PUBLIC_CONVEX_SITE_URL: convexSiteUrl,
    // Better Auth answers only to the deployment's SITE_URL.
    SITE_URL = 'http://localhost:3000',
} = process.env
const args = process.argv.slice(2)
const stamp = args.find((arg) => !arg.startsWith('--'))

if (!E2E_SECRET || !convexSiteUrl || !stamp) {
    console.error(
        'Needs a stamp, E2E_SECRET and NEXT_PUBLIC_CONVEX_SITE_URL (see ENVIRONMENTS.md)'
    )
    process.exit(1)
}

const email = testIdentityEmail(stamp)

async function post(path, body, headers = {}) {
    const response = await fetch(new URL(path, convexSiteUrl), {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
    })

    if (!response.ok) {
        throw new Error(
            `${path} answered ${response.status} ${await response.text()}`
        )
    }

    return response.json()
}

if (!args.includes('--read')) {
    await post(
        '/api/auth/email-otp/send-verification-otp',
        { email, type: 'sign-in' },
        { origin: SITE_URL }
    )
}

const { code } = await post(
    '/e2e/otp',
    { email },
    { 'x-e2e-secret': E2E_SECRET }
)

if (!code) {
    console.error(`No code is waiting for ${email}`)
    process.exit(1)
}

console.log(`${email} ${code}`)
