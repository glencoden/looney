interface ImportMetaEnv {
    readonly VITE_CONVEX_URL: string
    /** Origin of the band's website, linked when a session has ended. */
    readonly VITE_WEBSITE_URL?: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}
