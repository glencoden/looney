interface ImportMetaEnv {
    readonly VITE_CONVEX_URL: string
    /** Origin of the band's website, linked when a session has ended. */
    readonly VITE_WEBSITE_URL?: string
}

interface Window {
    /** Set by index.html for an address that names a session. */
    __headStart?: import('@looney/fsd/features/sing').HeadStart
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}
