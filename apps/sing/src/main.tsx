import { Sing } from '@looney/fsd/features/sing'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './app.css'

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Sing
            convexUrl={import.meta.env.VITE_CONVEX_URL}
            websiteUrl={import.meta.env.VITE_WEBSITE_URL}
            headStart={window.__headStart}
        />
    </StrictMode>
)
