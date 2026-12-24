'use client'

import { Button } from '@looney/ui/components/button'
import { CheckIcon, CopyIcon } from '@phosphor-icons/react'
import { useState } from 'react'

const COPIED_MS = 2000

export function CopyButton({
    text,
    label = 'Copy link',
    run,
}: {
    text: string
    label?: string
    /** From the `useAct` whose refusal is shown nearby. */
    run: (act: () => Promise<unknown>) => Promise<boolean>
}) {
    const [isCopied, setIsCopied] = useState(false)

    async function copy() {
        if (await run(() => navigator.clipboard.writeText(text))) {
            setIsCopied(true)
            setTimeout(() => setIsCopied(false), COPIED_MS)
        }
    }

    return (
        <Button variant="outline" onClick={copy}>
            {isCopied ? (
                <CheckIcon weight="bold" />
            ) : (
                <CopyIcon weight="bold" />
            )}
            <span className="grid text-left" aria-live="polite">
                {/* Holds the width, so that the button stays put. */}
                <span aria-hidden className="invisible col-start-1 row-start-1">
                    {label}
                </span>
                <span className="col-start-1 row-start-1">
                    {isCopied ? 'Copied' : label}
                </span>
            </span>
        </Button>
    )
}
