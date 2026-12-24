'use client'

import { useState } from 'react'

/**
 * For the screen of a thing that can be deleted or archived there. The thing is
 * gone from its query before the screen has left; until then `isRemoved` tells
 * that from an address that never named anything.
 */
export function useRemoval(onRemoved: () => void) {
    const [isRemoved, setIsRemoved] = useState(false)

    async function remove(act: () => Promise<unknown>) {
        setIsRemoved(true)

        try {
            await act()
        } catch (error) {
            setIsRemoved(false)
            throw error
        }

        onRemoved()
    }

    return { isRemoved, remove }
}
