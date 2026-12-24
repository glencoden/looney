import { StageScreen, type StageTool } from '@looney/fsd/features/stage-screen'
import logoUrl from '@looney/ui/assets/logo-white.png'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './app.css'

declare global {
    interface Window {
        /** From the preload script. Absent where a browser opens the page. */
        stageTool?: StageTool
    }
}

const tool =
    window.stageTool ??
    (import.meta.env.DEV
        ? (await import('./mock-tool')).createMockTool()
        : undefined)

if (!tool) {
    throw new Error('The stage screen runs inside the tool only')
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <StageScreen tool={tool} logoUrl={logoUrl} />
    </StrictMode>
)
