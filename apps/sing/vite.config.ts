import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
    if (!loadEnv(mode, import.meta.dirname).VITE_CONVEX_URL) {
        throw new Error('VITE_CONVEX_URL is not set')
    }

    return {
        plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
        server: { host: true },
    }
})
