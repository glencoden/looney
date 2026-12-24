import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'electron-vite'
import { resolve } from 'node:path'

const inApp = (path: string) => resolve(import.meta.dirname, path)

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, import.meta.dirname, 'MAIN_VITE_')

    for (const name of ['MAIN_VITE_CONVEX_URL', 'MAIN_VITE_SING_URL']) {
        if (!env[name]) {
            throw new Error(`${name} is not set`)
        }
    }

    // Everything is bundled, so that the packaged app carries no node_modules.
    return {
        main: {
            build: {
                outDir: 'dist/main',
                externalizeDeps: false,
                rollupOptions: { input: inApp('src/main/index.ts') },
            },
        },
        preload: {
            build: {
                outDir: 'dist/preload',
                externalizeDeps: false,
                rollupOptions: {
                    input: inApp('src/preload/index.ts'),
                    // A sandboxed preload script cannot be a module.
                    output: { format: 'cjs', entryFileNames: '[name].cjs' },
                },
            },
        },
        renderer: {
            root: inApp('src/renderer'),
            build: {
                outDir: inApp('dist/renderer'),
                rollupOptions: { input: inApp('src/renderer/index.html') },
            },
            plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
        },
    }
})
