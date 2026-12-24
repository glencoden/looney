interface ImportMetaEnv {
    /** The deployment that knows the stage keys. */
    readonly MAIN_VITE_CONVEX_URL: string
    /** Origin of the sing app, where the join code leads. */
    readonly MAIN_VITE_SING_URL: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}
