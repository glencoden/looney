import { defineConfig } from 'vitest/config'

export default defineConfig({
    test: {
        environment: 'edge-runtime',
        // Their `/test` entries ship as TypeScript source.
        server: {
            deps: {
                inline: [
                    'convex-test',
                    '@convex-dev/better-auth',
                    '@convex-dev/rate-limiter',
                    '@convex-dev/batch-worker',
                ],
            },
        },
        env: { SITE_URL: 'http://localhost:3000' },
    },
})
