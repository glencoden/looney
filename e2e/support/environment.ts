import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnvFile } from 'node:process'

const root = join(import.meta.dirname, '../..')

// CI has neither file and sets the variables itself.
for (const file of ['.scratch/remake/e2e.env', 'apps/cloud/.env.local']) {
    const path = join(root, file)

    if (existsSync(path)) {
        loadEnvFile(path)
    }
}

function required(name: string): string {
    const value = process.env[name]

    if (!value) {
        throw new Error(
            `${name} is not set (see ENVIRONMENTS.md, End-to-end tests)`
        )
    }

    return value
}

export const CONVEX_URL = required('NEXT_PUBLIC_CONVEX_URL')
export const CONVEX_SITE_URL = required('NEXT_PUBLIC_CONVEX_SITE_URL')
export const E2E_SECRET = required('E2E_SECRET')

/** The address Better Auth trusts, being the deployment's `SITE_URL`. */
export const CLOUD_URL = 'http://localhost:3000'
export const SING_URL = 'http://localhost:3001'
export const WEBSITE_URL = 'http://localhost:3002'
export const STAGE_URL = 'http://localhost:3003'

/**
 * Where cloud really listens. With 3000 taken by something else, another port
 * goes unseen by the browser, which is made to find `CLOUD_URL` there.
 */
export const CLOUD_PORT = process.env.E2E_CLOUD_PORT ?? '3000'

export const ORGANIZATION_SLUG = 'test-band'
