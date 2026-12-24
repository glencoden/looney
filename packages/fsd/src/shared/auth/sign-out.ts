import { authClient } from './client'

/**
 * Leaves by a full page load, which drops every query result the client
 * holds. Resolves to false, without leaving, when signing out failed.
 */
export async function signOutTo(path: string): Promise<boolean> {
    const { error } = await authClient.signOut()

    if (error) {
        return false
    }

    window.location.assign(path)

    return true
}
