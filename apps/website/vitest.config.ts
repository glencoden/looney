import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
    resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
    test: {
        include: ['{app,lib}/**/*.test.ts'],
        env: { NEXT_PUBLIC_WEBSITE_URL: 'https://band.example' },
    },
})
