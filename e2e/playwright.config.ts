import { defineConfig, devices } from '@playwright/test'
import {
    CLOUD_PORT,
    CLOUD_URL,
    CONVEX_SITE_URL,
    CONVEX_URL,
    ORGANIZATION_SLUG,
    SING_URL,
    STAGE_URL,
    WEBSITE_URL,
} from './support/environment'

const isCi = Boolean(process.env.CI)

const app = (name: string, options = '') => {
    const run = (script: string) => `pnpm --filter @looney/${name} ${script}`

    return isCi
        ? `${run('build')} && ${run('start')} ${options}`
        : `${run('dev')} ${options}`
}

export default defineConfig({
    testDir: './journeys',
    globalSetup: './global-setup.ts',
    // For a whole journey, over several screens a dev server first compiles.
    timeout: 120_000,
    expect: { timeout: 20_000 },
    // Every run shares one deployment and its rate limits.
    workers: 1,
    forbidOnly: isCi,
    retries: isCi ? 1 : 0,
    reporter: isCi ? [['github'], ['html', { open: 'never' }]] : 'list',
    use: {
        ...devices['Desktop Chrome'],
        baseURL: CLOUD_URL,
        actionTimeout: 20_000,
        locale: 'en-GB',
        timezoneId: 'Europe/Berlin',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        launchOptions: {
            args:
                CLOUD_PORT === '3000'
                    ? []
                    : [
                          `--host-resolver-rules=MAP localhost:3000 127.0.0.1:${CLOUD_PORT}`,
                      ],
        },
    },
    webServer: [
        {
            name: 'cloud',
            command: app('cloud', `--port ${CLOUD_PORT}`),
            url: `http://localhost:${CLOUD_PORT}/sign-in`,
            env: {
                NEXT_PUBLIC_CONVEX_URL: CONVEX_URL,
                NEXT_PUBLIC_CONVEX_SITE_URL: CONVEX_SITE_URL,
                NEXT_PUBLIC_SING_URL: SING_URL,
                NEXT_PUBLIC_WEBSITE_URL: WEBSITE_URL,
            },
            reuseExistingServer: !isCi,
            timeout: 240_000,
        },
        {
            name: 'sing',
            command: app('sing'),
            url: SING_URL,
            env: { VITE_CONVEX_URL: CONVEX_URL },
            reuseExistingServer: !isCi,
            timeout: 120_000,
        },
        {
            name: 'website',
            command: app('website'),
            url: `${WEBSITE_URL}/robots.txt`,
            env: {
                NEXT_PUBLIC_CONVEX_URL: CONVEX_URL,
                NEXT_PUBLIC_WEBSITE_URL: WEBSITE_URL,
                WEBSITE_ORGANIZATION_SLUG: ORGANIZATION_SLUG,
            },
            // One already running would show, and write to, the band's own
            // organization.
            reuseExistingServer: false,
            timeout: 240_000,
        },
        {
            name: 'stage',
            command: 'pnpm --filter @looney/tool dev:page',
            url: STAGE_URL,
            reuseExistingServer: !isCi,
            timeout: 60_000,
        },
    ],
})
