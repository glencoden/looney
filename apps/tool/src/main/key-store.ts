import { safeStorage } from 'electron'

/** Encrypted with a key from the system's keychain. */
export const sealStageKey = (stageKey: string): string =>
    safeStorage.encryptString(stageKey).toString('base64')

/** Null for what this computer cannot open, such as settings copied to it. */
export function openStageKey(sealed: string): string | null {
    try {
        return safeStorage.decryptString(Buffer.from(sealed, 'base64'))
    } catch {
        return null
    }
}
