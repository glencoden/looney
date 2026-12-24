import { isLipOpen } from '@looney/domain/karaoke'
import { TrashIcon } from './icons'
import { standingText } from '../lib/standing-text'
import type { StandingLip } from '../lib/standing'
import { useTexts } from '../model/dictionary'
import { BigButton } from './BigButton'
import { MyLip } from './MyLip'
import { Neon } from './Neon'

/** The guest's lips: where each one stands, and what became of the others. */
export function MySongs({
    lips,
    onPick,
    onWithdraw,
}: {
    lips: StandingLip[]
    onPick: () => void
    onWithdraw: (lip: StandingLip) => void
}) {
    const texts = useTexts()
    const open = lips.filter(({ status }) => isLipOpen(status))
    const over = lips.filter(
        ({ status }) => status === 'sung' || status === 'no-show'
    )

    return (
        <div className="flex h-full animate-screen-in flex-col gap-5 overflow-y-auto overscroll-contain px-4 pt-5 pb-6 *:shrink-0">
            <Neon as="h1" className="text-4xl">
                {texts.nav.mine}
            </Neon>
            {open.length > 0 && (
                <ul className="flex flex-col gap-4">
                    {open.map((lip) => (
                        <li key={lip._id}>
                            <MyLip
                                lip={lip}
                                action={
                                    lip.standing.kind === 'waiting' && (
                                        <button
                                            type="button"
                                            aria-label={texts.mine.withdraw(
                                                lip.song.title
                                            )}
                                            onClick={() => onWithdraw(lip)}
                                            className="flex size-12 shrink-0 touch-manipulation items-center justify-center border-l-2 border-black bg-white text-black outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pressed:bg-red-200"
                                        >
                                            <TrashIcon className="size-5" />
                                        </button>
                                    )
                                }
                            />
                        </li>
                    ))}
                </ul>
            )}
            {open.length === 0 && (
                <p className="text-lg font-bold">{texts.mine.empty}</p>
            )}
            <BigButton
                look={open.length === 0 ? 'go' : 'calm'}
                onClick={onPick}
            >
                {open.length === 0 ? texts.mine.pick : texts.signUp.another}
            </BigButton>
            {over.length > 0 && (
                <section className="mt-2">
                    <h2 className="mb-2 font-display text-2xl leading-normal">
                        {texts.mine.earlier}
                    </h2>
                    <PastLips lips={over} />
                </section>
            )}
        </div>
    )
}

/** What the guest sang, or missed. */
export function PastLips({ lips }: { lips: StandingLip[] }) {
    const texts = useTexts()

    return (
        <ul className="divide-y divide-black/15 paper-sheet">
            {lips.map((lip) => (
                <li key={lip._id} className="flex h-16 items-center gap-3 px-4">
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs leading-4 font-medium text-black/65">
                            {lip.song.artist}
                        </span>
                        <span className="block truncate text-base leading-6 font-bold">
                            {lip.song.title}
                        </span>
                    </span>
                    <span className="shrink-0 text-xs font-bold text-black/65">
                        {standingText(lip.standing, texts)}
                    </span>
                </li>
            ))}
        </ul>
    )
}
