import { safeStorage } from 'electron'

/** Encrypted with a key from the system's keychain. */
export async function sealStageKey(stageKey: string): Promise<string> {
    const sealed = await safeStorage.encryptStringAsync(stageKey)

    return sealed.toString('base64')
}

/** Rejects for what this computer cannot open, such as settings copied to it. */
export async function openStageKey(sealed: string): Promise<string> {
    const { result } = await safeStorage.decryptStringAsync(
        Buffer.from(sealed, 'base64')
    )

    return result
}
