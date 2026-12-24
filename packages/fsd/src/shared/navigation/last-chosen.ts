import { useState } from 'react'

/** What was open last, also after it was closed. */
export function useLastChosen(chosenId: string | null): string | null {
    const [lastId, setLastId] = useState(chosenId)

    if (chosenId !== null && chosenId !== lastId) {
        setLastId(chosenId)
    }

    return chosenId ?? lastId
}
