/**
 * Signs and notarises as soon as the credentials named in ENVIRONMENTS.md are
 * in the environment. Without them the app is signed ad hoc, which is the least
 * an Apple silicon Mac runs, and Gatekeeper asks once.
 */
/* global process */
const { CSC_LINK, CSC_NAME, APPLE_API_KEY, APPLE_ID } = process.env
const isSigned = Boolean(CSC_LINK || CSC_NAME)

/** @type {import('electron-builder').Configuration} */
export default {
    appId: 'de.looneytunez.stage',
    productName: 'Looney Stage',
    artifactName: 'Looney-Stage-${version}-${arch}.${ext}',
    directories: { output: 'release', buildResources: 'build' },
    // Vite has bundled everything the app needs.
    files: ['dist/**', 'package.json', '!node_modules/**'],
    electronFuses: {
        runAsNode: false,
        enableNodeOptionsEnvironmentVariable: false,
        onlyLoadAppFromAsar: true,
    },
    electronLanguages: ['en', 'de'],
    mac: {
        target: ['dmg', 'zip'],
        category: 'public.app-category.music',
        icon: 'build/icon.png',
        hardenedRuntime: true,
        notarize: isSigned && Boolean(APPLE_API_KEY || APPLE_ID),
        ...(!isSigned && { identity: '-' }),
        extendInfo: {
            NSLocalNetworkUsageDescription:
                'Receives the notes that move the lyrics on.',
        },
    },
}
