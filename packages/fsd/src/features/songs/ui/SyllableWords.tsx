import {
    hasBreakBefore,
    isPauseOnly,
    PAUSE,
    plainLyrics,
    replaceWord,
    stripBreaks,
    toggleBreak,
} from '@looney/domain/catalog'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@looney/ui/components/dialog'
import { cn } from '@looney/ui/lib/utils'
import { useState } from 'react'

/** The lyrics as words to press. A pressed word opens to set its breaks. */
export function SyllableWords({
    lyrics,
    onLyricsChange,
}: {
    lyrics: string
    onLyricsChange: (lyrics: string) => void
}) {
    const [openWord, setOpenWord] = useState<string | null>(null)

    function toggle(word: string, letterIndex: number) {
        const next = toggleBreak(word, letterIndex)

        onLyricsChange(replaceWord(lyrics, word, next))
        setOpenWord(next)
    }

    return (
        <>
            <div className="flex flex-col text-base font-medium">
                {lyrics.split('\n').map((line, lineIndex) => (
                    <div
                        key={lineIndex}
                        className="-mx-1.5 flex min-h-5 flex-wrap"
                    >
                        {(line.match(/\S+/g) ?? []).map((word, wordIndex) =>
                            isPauseOnly(word) ? (
                                <span
                                    key={wordIndex}
                                    className="px-1.5 leading-11"
                                >
                                    {word}
                                </span>
                            ) : (
                                <button
                                    key={wordIndex}
                                    type="button"
                                    aria-label={`Split ${plainLyrics(word)}`}
                                    className="h-11 max-w-full min-w-11 touch-manipulation truncate px-1.5 text-center underline decoration-black/30 decoration-dotted underline-offset-4 outline-none hover:bg-blue-100 focus-visible:ring-2 focus-visible:ring-ring active:bg-yellow-300"
                                    onClick={() => setOpenWord(word)}
                                >
                                    {word}
                                </button>
                            )
                        )}
                    </div>
                ))}
            </div>
            <Dialog
                open={openWord !== null}
                onOpenChange={(isOpen) => !isOpen && setOpenWord(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="break-words">
                            {openWord}
                        </DialogTitle>
                    </DialogHeader>
                    {openWord !== null && (
                        <WordLetters word={openWord} onToggle={toggle} />
                    )}
                </DialogContent>
            </Dialog>
        </>
    )
}

/**
 * Pressing a letter begins a syllable with it, or joins it to the one before.
 * A pause stands apart from both its neighbours.
 */
function WordLetters({
    word,
    onToggle,
}: {
    word: string
    onToggle: (word: string, letterIndex: number) => void
}) {
    const syllables: { letter: string; index: number }[][] = []

    const characters = Array.from(stripBreaks(word))
    const isFixed = (index: number) =>
        index === 0 ||
        characters[index] === PAUSE ||
        characters[index - 1] === PAUSE

    for (const [index, letter] of characters.entries()) {
        if (isFixed(index) || hasBreakBefore(word, index)) {
            syllables.push([])
        }

        syllables.at(-1)?.push({ letter, index })
    }

    return (
        <div className="flex flex-wrap gap-3">
            {syllables.map((letters) => (
                <div
                    key={letters[0]?.index}
                    className="flex flex-wrap border-2 border-black bg-white shadow-brutal-sm"
                >
                    {letters.map(({ letter, index }, place) => (
                        <button
                            key={index}
                            type="button"
                            disabled={isFixed(index)}
                            aria-pressed={place === 0}
                            aria-label={
                                letter === PAUSE
                                    ? 'Pause'
                                    : `Syllable begins with letter ${index + 1}, ${letter}`
                            }
                            className={cn(
                                'size-11 touch-manipulation text-lg font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-yellow-300',
                                place === 0 && letter !== PAUSE && 'bg-accent'
                            )}
                            onClick={() => onToggle(word, index)}
                        >
                            {letter}
                        </button>
                    ))}
                </div>
            ))}
        </div>
    )
}
