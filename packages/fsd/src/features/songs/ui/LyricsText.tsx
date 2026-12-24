import { PAUSE } from '@looney/domain/catalog'
import { Button } from '@looney/ui/components/button'
import { Textarea } from '@looney/ui/components/textarea'
import { PauseIcon } from '@phosphor-icons/react'
import { useRef, type ReactNode } from 'react'
import { LyricsBar } from './LyricsBar'

export function LyricsText({
    maxLength,
    value,
    onValueChange,
    stepCount,
}: {
    maxLength: number
    value: string
    onValueChange: (lyrics: string) => void
    stepCount: ReactNode
}) {
    const ref = useRef<HTMLTextAreaElement>(null)

    function insertPause() {
        ref.current?.focus()
        // Deprecated without a successor: nothing else that writes into a
        // field leaves its undo history whole.
        document.execCommand('insertText', false, PAUSE)
    }

    return (
        <>
            <LyricsBar>
                {stepCount}
                <Button
                    type="button"
                    variant="outline"
                    aria-label="Insert pause"
                    // Keeps the caret and, on a phone, the keyboard.
                    onPointerDown={(event) => event.preventDefault()}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={insertPause}
                >
                    <PauseIcon weight="bold" />
                    Pause
                </Button>
            </LyricsBar>
            <Textarea
                ref={ref}
                aria-label="Lyrics"
                autoComplete="off"
                spellCheck={false}
                maxLength={maxLength}
                className="min-h-96 leading-relaxed"
                value={value}
                onChange={(event) => onValueChange(event.target.value)}
            />
        </>
    )
}
