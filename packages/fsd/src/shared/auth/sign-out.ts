'use client'

import { useAct } from '../convex'
import { authClient, authErrorOf } from './client'

/** Leaves by a full page load, which drops every query result the client holds. */
export function useSignOut(to: string) {
    const { run, isPending, error } = useAct()

    function signOut() {
        return run(async () => {
            if (await authErrorOf(authClient.signOut())) {
                throw new Error('Signing out failed')
            }

            window.location.assign(to)
        })
    }

    return {
        signOut,
        isPending,
        failure: error === null ? null : 'Signing out failed. Try again.',
    }
}
