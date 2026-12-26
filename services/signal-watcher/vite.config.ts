import { defineConfig } from 'vite'

// One file without dependencies, so that the server needs Node and nothing else.
export default defineConfig({
    ssr: { noExternal: true },
    build: { ssr: 'src/main.ts', target: 'node24' },
})
