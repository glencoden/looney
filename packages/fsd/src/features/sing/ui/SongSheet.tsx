import { isLipOpen, signUpRefusal, SINGER_NAME } from '@looney/domain/karaoke'
import { classes } from '../lib/classes'
import {
    CheckCircleIcon,
    HourglassMediumIcon,
    UsersThreeIcon,
    WifiSlashIcon,
} from './icons'
import { useRef, useState, type FormEvent } from 'react'
import { useNow } from '../../../shared/calendar'
import { countdown } from '../lib/countdown'
import { songHint } from '../lib/song-hint'
import type { StandingLip } from '../lib/standing'
import { useTexts } from '../model/dictionary'
import type { GuestSession, Song } from '../model/guest-session'
import { BigButton } from './BigButton'
import { Confetti } from './Confetti'
import { MyLip } from './MyLip'
import { Neon } from './Neon'
import { FailureNote, Hint } from './Notes'

/** One song, and the way onto the list with it. */
export function SongSheet({
    song,
    session,
    lips,
    isStarted,
    onClose,
    onShowMine,
}: {
    song: Song
    session: GuestSession
    lips: StandingLip[]
    isStarted: boolean
    onClose: () => void
    onShowMine: () => void
}) {
    const texts = useTexts()
    const [isFresh, setIsFresh] = useState(false)
    const open = lips.filter(({ status }) => isLipOpen(status))
    const own = open.find((lip) => lip.song._id === song._id)
    const isFull =
        signUpRefusal(
            open.map((lip) => ({ songId: lip.song._id, status: lip.status })),
            song._id
        ) === 'LIP_LIMIT_REACHED'
    const failure =
        session.failure?.kind === 'sign-up' &&
        session.failure.song._id === song._id
            ? session.failure.error
            : null
    const hint = songHint(session.turns.get(song._id), own ? 1 : 0)

    function signUp(singerName: string) {
        navigator.vibrate?.([24, 48, 72])
        setIsFresh(true)
        session.signUp(song, singerName)
    }

    if (own) {
        return (
            <div className="flex flex-col gap-4 px-4 pt-3 pb-4">
                {isFresh && (
                    <div className="relative -mx-4 flex justify-center border-y-2 border-black bg-pink-600 py-2">
                        <Confetti />
                        <Neon className="animate-pop text-4xl">
                            {texts.signUp.done}
                        </Neon>
                    </div>
                )}
                <MyLip lip={own} />
                <div className="grid grid-cols-2 gap-3">
                    <BigButton look="calm" onClick={onShowMine}>
                        {texts.nav.mine}
                    </BigButton>
                    <BigButton onClick={onClose}>
                        {texts.signUp.another}
                    </BigButton>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-3 px-4 pt-3 pb-4 [@container_app_(max-height:420px)]:gap-2 [@container_app_(max-height:420px)]:pt-1">
            <div>
                <p className="truncate text-sm font-medium text-black/65">
                    {song.artist}
                </p>
                <h2 className="line-clamp-2 text-2xl leading-8 font-bold break-words [@container_app_(max-height:420px)]:line-clamp-1">
                    {song.title}
                </h2>
            </div>
            {hint && (
                <Hint
                    icon={
                        hint.kind === 'sung' ? (
                            <CheckCircleIcon />
                        ) : (
                            <UsersThreeIcon />
                        )
                    }
                    className="[@container_app_(max-height:420px)]:hidden"
                >
                    {hint.kind === 'sung'
                        ? texts.signUp.sung
                        : texts.signUp.queued(hint.count)}
                </Hint>
            )}
            {!isStarted ? (
                <OpensIn startsAt={session.startsAt} />
            ) : isFull ? (
                <>
                    <Hint icon={<HourglassMediumIcon />}>
                        {texts.signUp.limit}
                    </Hint>
                    <BigButton look="calm" onClick={onShowMine}>
                        {texts.nav.mine}
                    </BigButton>
                </>
            ) : (
                <SignUpForm
                    rememberedName={session.singerName}
                    failure={failure}
                    isCutOff={session.isCutOff}
                    onSignUp={signUp}
                />
            )}
        </div>
    )
}

function OpensIn({ startsAt }: { startsAt: number }) {
    const texts = useTexts()
    const now = useNow()

    return (
        <p className="flex h-14 items-center justify-between gap-3 border-2 border-black bg-blue-100 px-4 font-bold">
            <span className="min-w-0 truncate">{texts.signUp.opensIn}</span>
            <span className="text-xl tabular-nums">
                {countdown(startsAt - now)}
            </span>
        </p>
    )
}

function SignUpForm({
    rememberedName,
    failure,
    isCutOff,
    onSignUp,
}: {
    rememberedName: string
    failure: unknown
    isCutOff: boolean
    onSignUp: (singerName: string) => void
}) {
    const texts = useTexts()
    const input = useRef<HTMLInputElement>(null)
    const [name, setName] = useState(rememberedName)
    const [isMissing, setIsMissing] = useState(false)

    function submit(event: FormEvent) {
        event.preventDefault()

        if (name.trim() === '') {
            setIsMissing(true)
            input.current?.focus()
            input.current?.animate(
                {
                    transform: [
                        'none',
                        'translateX(-6px)',
                        'translateX(6px)',
                        'none',
                    ],
                },
                { duration: 240 }
            )
            return
        }

        onSignUp(name)
    }

    return (
        <form onSubmit={submit} noValidate className="contents">
            <label className="flex flex-col gap-1">
                <span className="text-sm font-bold">
                    {isMissing
                        ? texts.signUp.nameMissing
                        : texts.signUp.whoSings}
                </span>
                <input
                    ref={input}
                    name="singer"
                    autoComplete="given-name"
                    autoCapitalize="words"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    maxLength={SINGER_NAME.maxLength}
                    placeholder={texts.signUp.name}
                    value={name}
                    aria-invalid={isMissing || undefined}
                    onChange={(event) => {
                        setName(event.target.value)
                        setIsMissing(false)
                    }}
                    data-autofocus={rememberedName === '' || undefined}
                    className={classes(
                        'h-14 w-full appearance-none rounded-none border-2 border-black px-4 text-xl font-bold text-black shadow-brutal-sm outline-none placeholder:font-medium placeholder:text-black/40 focus:ring-2 focus:ring-pink-600',
                        isMissing ? 'bg-red-100' : 'bg-white'
                    )}
                />
            </label>
            {isCutOff && (
                <Hint icon={<WifiSlashIcon />}>{texts.signUp.offline}</Hint>
            )}
            <FailureNote error={failure} />
            <BigButton type="submit" size="main">
                {texts.signUp.go}
            </BigButton>
        </form>
    )
}
