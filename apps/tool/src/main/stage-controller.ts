import {
    LYRICS_START,
    replayOf,
    type LoggedSong,
    type StepDirection,
    type ToolLogEntry,
    type ToolLogEvent,
} from '@looney/domain/stage'
import type {
    StageBeat,
    StageState,
    StageStatus,
    StageView,
} from '@looney/fsd/features/stage-screen'
import type { StageOrganization, StageSession, StageSong } from './feed'
import { Performance, type Clock } from './performance'
import { chooseSession } from './session-choice'
import { songBeside, songByLetter } from './song-pick'

/** How long a called singer is announced, unless the music begins before. */
export const CALL_MS = 15_000

const MAX_TIMER_MS = 2 ** 31 - 1

/** `opening` until the stored stage key could be read. */
type Pairing = 'opening' | 'unpaired' | 'refused' | 'paired'

type Performed = LoggedSong & { singerName: string | null }

export type ControllerDeps = {
    clock: Clock
    /** Answers with the entry's `seq`. */
    record: (event: ToolLogEvent) => number
    /** Where a replay writes, apart from the stage's log. */
    recordReplay: (event: ToolLogEvent) => number
    showState: (state: StageState) => void
    showBeat: (beat: StageBeat) => void
    singUrl: string
    version: string
    machineId: string
    onSessionShown: (sessionId: string | null) => void
}

type Replay = {
    title: string
    speed: number
    performance: Performance
    timers: Set<ReturnType<typeof setTimeout>>
}

/**
 * Decides what the stage screen shows, from the board, the notes and the keys.
 * Knows nothing of Electron, sockets or files.
 */
export class StageController {
    private readonly stage: Performance
    private replay: Replay | null = null

    private pairing: Pairing = 'opening'
    private organization: StageOrganization | null = null
    private session: StageSession | null = null
    private songs: StageSong[] = []
    private sessionId: string | null = null
    private resumedSessionId: string | null = null
    /** Someone asked for the list although a session is shown. */
    private isChoosing = false

    private singerName: string | null = null
    /** When the lip on screen was called. Null for one that needs no announcing. */
    private calledAt: number | null = null

    private status: Omit<
        StageStatus,
        'band' | 'canChooseSession' | 'replay' | 'version' | 'machineId'
    > = {
        isOnline: false,
        isAutoLyrics: true,
        isFullScreen: false,
        udp: { isListening: false, address: '', port: 0, problem: null },
    }

    private timer: ReturnType<typeof setTimeout> | undefined
    private lastViewName: string | null = null

    constructor(private readonly deps: ControllerDeps) {
        this.stage = new Performance(deps.record, deps.clock)
    }

    // What is known of the organization

    setPairing(pairing: Exclude<Pairing, 'opening'>) {
        this.pairing = pairing

        if (pairing !== 'paired') {
            this.organization = null
            this.songs = []
            this.showSession(null)
        }

        this.show()
    }

    setOrganization(organization: StageOrganization) {
        this.organization = organization
        this.followSessions()
        this.show()
    }

    setSongs(songs: StageSong[]) {
        this.songs = songs
    }

    /** Null for a session that is gone. */
    setSession(session: StageSession | null) {
        const before = this.session

        this.session = session

        if (this.status.isAutoLyrics) {
            this.followLip(before, session)
        }

        if (!session) {
            this.followSessions()
        }

        this.show()
    }

    /** The session the stage showed before the tool was started. */
    resumeSession(sessionId: string | null) {
        this.resumedSessionId = sessionId
    }

    chooseSession(sessionId: string | null) {
        this.isChoosing = sessionId === null

        if (
            sessionId !== null &&
            this.organization?.sessions.some(({ _id }) => _id === sessionId)
        ) {
            this.showSession(sessionId)
        }

        this.show()
    }

    private followSessions() {
        const sessions = this.organization?.sessions ?? []
        const chosen = chooseSession(
            sessions,
            this.sessionId ?? this.resumedSessionId,
            this.deps.clock.now()
        )

        // One that has ended stays on, as its own end, until another opens.
        if (chosen) {
            this.showSession(chosen._id)
        } else if (sessions.length > 0 || !this.session) {
            this.showSession(null)
        }
    }

    private showSession(sessionId: string | null) {
        if (sessionId === this.sessionId) {
            return
        }

        const next = this.organization?.sessions.find(
            ({ _id }) => _id === sessionId
        )

        this.sessionId = sessionId
        this.session = null
        this.isChoosing = false
        this.putOn(null)
        this.deps.record({
            kind: 'session',
            sessionId,
            title: next?.title ?? null,
            isOnline: this.status.isOnline,
            isListening: this.status.udp.isListening,
        })
        this.deps.onSessionShown(sessionId)
    }

    private followLip(before: StageSession | null, now: StageSession | null) {
        const live = now?.endedAt === null ? now.live : null
        const { song } = this.stage

        if (!live) {
            if (before?.live) {
                this.putOn(null)
            }

            return
        }

        const next: Performed = {
            lipId: live._id,
            songId: live.song._id,
            artist: live.song.artist,
            title: live.song.title,
            lyrics: live.song.lyrics,
            singerName: live.singerName,
        }

        if (before?.live?._id !== live._id) {
            this.stopReplay()
            this.putOn(next, before !== null)
        } else if (before.lyricsResetAt !== now!.lyricsResetAt) {
            if (song?.lipId === live._id) {
                this.reset()
            } else {
                this.putOn(next)
            }
        } else if (
            song?.lipId === live._id &&
            (song.lyrics !== next.lyrics ||
                song.title !== next.title ||
                song.artist !== next.artist)
        ) {
            this.stage.correct(withoutSinger(next))
        }
    }

    private putOn(song: Performed | null, isCall = false) {
        this.singerName = song?.singerName ?? null
        this.calledAt = isCall ? this.deps.clock.now() : null
        this.stage.putOn(song && withoutSinger(song))
    }

    // Notes and keys

    receive(datagram: Uint8Array, from: string) {
        const noteCount = this.stage.noteCount

        this.stage.receive(
            Buffer.from(datagram).toString('hex'),
            from,
            this.status.isAutoLyrics
        )

        if (this.stage.noteCount > noteCount) {
            this.afterStep()
        }
    }

    step(direction: StepDirection) {
        this.stage.step('key', direction)
        this.afterStep()
    }

    private afterStep() {
        this.showBeat()

        // Ends the announcement, or brings back a song taken to be over.
        if (this.lastViewName !== 'lyrics') {
            this.show()
        } else {
            this.schedule()
        }
    }

    resetLyrics() {
        this.reset()
        this.show()
    }

    /** The singer is on stage by now, so nobody is announced again. */
    private reset() {
        this.calledAt = null
        this.stage.reset()
    }

    pickSongByLetter(letter: string) {
        this.pick(songByLetter(this.songs, letter))
    }

    pickSongBeside(direction: StepDirection) {
        this.pick(
            songBeside(this.songs, this.stage.song?.songId ?? null, direction)
        )
    }

    private pick(song: StageSong | null) {
        // The join code gives way to a singer, not to a stray key.
        const isOpen = !this.status.isAutoLyrics || this.stage.song !== null

        if (song && isOpen) {
            this.putOn({
                lipId: null,
                songId: song._id,
                artist: song.artist,
                title: song.title,
                lyrics: song.lyrics,
                singerName: null,
            })
            this.show()
        }
    }

    // The tool itself

    /** Off, the song on screen stays and only the keys move it. */
    setAutoLyrics(isAutoLyrics: boolean) {
        if (isAutoLyrics === this.status.isAutoLyrics) {
            return
        }

        this.setStatus({ isAutoLyrics })
        this.deps.record({ kind: 'auto-lyrics', isOn: isAutoLyrics })

        if (isAutoLyrics) {
            this.stage.restartSignal('auto-lyrics-on')

            const live =
                this.session?.endedAt === null ? this.session.live : null

            if (!live) {
                this.putOn(null)
            } else if (this.stage.song?.lipId !== live._id) {
                this.followLip({ ...this.session!, live: null }, this.session)
            }

            this.show()
        }
    }

    /** The page has loaded, first or again. */
    screenLoaded() {
        this.stage.restartSignal('screen-loaded')
        this.show()
    }

    setOnline(isOnline: boolean) {
        if (isOnline !== this.status.isOnline) {
            this.deps.record({ kind: 'connection', isOnline })
            this.setStatus({ isOnline })
        }
    }

    setUdp(udp: StageStatus['udp']) {
        this.deps.record({ kind: 'udp', ...udp })

        if (udp.isListening) {
            this.stage.restartSignal('port-opened')
        }

        this.setStatus({ udp })
    }

    setFullScreen(isFullScreen: boolean) {
        this.setStatus({ isFullScreen })
    }

    private setStatus(change: Partial<typeof this.status>) {
        this.status = { ...this.status, ...change }
        this.show()
    }

    /** Whether closing the tool would take something from the stage. */
    get hasRunningSession(): boolean {
        return (
            this.session !== null &&
            this.session.endedAt === null &&
            this.session.startsAt <= this.deps.clock.now()
        )
    }

    get isOnline(): boolean {
        return this.status.isOnline
    }

    get isShowingSession(): boolean {
        return this.session !== null && this.session.endedAt === null
    }

    // Replay

    /** Plays what reached the tool in a log. The stage goes on underneath. */
    startReplay(
        title: string,
        entries: readonly ToolLogEntry[],
        speed: number
    ) {
        this.stopReplay()

        const performance = new Performance(
            this.deps.recordReplay,
            this.deps.clock
        )
        const replay: Replay = { title, speed, performance, timers: new Set() }
        const inputs = replayOf(entries, speed)

        this.replay = replay

        // One timer at a time, so that a long log does not fill the memory.
        const began = this.deps.clock.ms()
        const playFrom = (index: number) => {
            const elapsed = this.deps.clock.ms() - began
            let next = index

            while (inputs[next] && inputs[next]!.after <= elapsed) {
                this.replayInput(performance, inputs[next]!.input)
                next += 1
            }

            if (next > index) {
                this.show()
                this.showBeat()
            }

            if (inputs[next]) {
                const timer = setTimeout(
                    () => {
                        replay.timers.delete(timer)
                        playFrom(next)
                    },
                    Math.ceil(inputs[next]!.after - elapsed)
                )

                replay.timers.add(timer)
            }
        }

        playFrom(0)
    }

    private replayInput(
        performance: Performance,
        input: ReturnType<typeof replayOf>[number]['input']
    ) {
        if (input.kind === 'datagram') {
            performance.receive(input.hex, input.from, true)
        } else if (input.kind === 'song') {
            performance.putOn(input.song)
        } else if (input.kind === 'signal-start') {
            performance.restartSignal(input.why)
        } else if (input.cause === 'reset') {
            performance.reset()
        } else {
            performance.step('key', input.direction ?? 'next')
        }
    }

    stopReplay() {
        this.replay?.timers.forEach(clearTimeout)
        this.replay = null
        this.show()
        this.showBeat()
    }

    // What shows

    dispose() {
        clearTimeout(this.timer)
        this.replay?.timers.forEach(clearTimeout)
    }

    private get view(): StageView {
        if (this.replay) {
            const { performance, title } = this.replay

            return performance.song
                ? lyricsView(performance, null, null, `replay-${title}`)
                : { name: 'loading' }
        }

        if (this.pairing === 'opening') {
            return { name: 'loading' }
        }

        if (this.pairing !== 'paired') {
            return {
                name: 'pairing',
                isKeyRefused: this.pairing === 'refused',
            }
        }

        if (!this.status.isAutoLyrics && this.stage.song) {
            return this.lyrics
        }

        const { organization, session } = this
        const now = this.deps.clock.now()

        if (!organization) {
            return { name: 'loading' }
        }

        if (this.isChoosing || (!this.sessionId && !session)) {
            return organization.sessions.length > 0
                ? {
                      name: 'choose-session',
                      band: organization.name,
                      sessions: organization.sessions,
                  }
                : { name: 'no-session', band: organization.name }
        }

        if (!session) {
            return { name: 'loading' }
        }

        if (session.endedAt !== null) {
            return { name: 'ended', title: session.title }
        }

        if (this.stage.song && !this.stage.isOver) {
            return this.isAnnouncing
                ? {
                      name: 'call',
                      singerName: this.singerName ?? '',
                      artist: this.stage.song.artist,
                      title: this.stage.song.title,
                  }
                : this.lyrics
        }

        return session.startsAt > now
            ? {
                  name: 'countdown',
                  title: session.title,
                  startsAt: session.startsAt,
                  joinUrl: this.joinUrl!,
              }
            : { name: 'home', title: session.title, joinUrl: this.joinUrl! }
    }

    private get lyrics(): StageView {
        return lyricsView(this.stage, this.singerName, this.joinUrl, 'stage')
    }

    private get joinUrl(): string | null {
        return this.session
            ? new URL(`/j/${this.session.joinCode}`, this.deps.singUrl).href
            : null
    }

    private get isAnnouncing(): boolean {
        return (
            this.calledAt !== null &&
            this.stage.play.firstStepAt === null &&
            this.deps.clock.now() < this.calledAt + CALL_MS
        )
    }

    private show() {
        const { view } = this

        if (view.name !== this.lastViewName) {
            this.lastViewName = view.name
            this.deps.record({ kind: 'screen', name: view.name })
        }

        this.deps.showState({
            view,
            status: {
                ...this.status,
                version: this.deps.version,
                machineId: this.deps.machineId,
                band: this.organization?.name ?? null,
                canChooseSession: (this.organization?.sessions.length ?? 0) > 1,
                replay: this.replay && {
                    title: this.replay.title,
                    speed: this.replay.speed,
                },
            },
        })
        this.showBeat()
        this.schedule()
    }

    private showBeat() {
        const { play } = this.replay?.performance ?? this.stage

        this.deps.showBeat({
            place: play.lines.length > 0 ? play.place : LYRICS_START,
            noteCount: this.stage.noteCount,
        })
    }

    /** Looks again when time alone changes the view. */
    private schedule() {
        clearTimeout(this.timer)

        const now = this.deps.clock.now()
        const next = [
            this.stage.overAt,
            this.isAnnouncing ? this.calledAt! + CALL_MS : null,
            this.session?.startsAt ?? null,
            // A later session may become the only one that runs.
            ...(this.organization?.sessions ?? []).map(
                ({ startsAt }) => startsAt
            ),
        ].filter((at) => at !== null && at > now) as number[]

        if (next.length > 0) {
            this.timer = setTimeout(
                () => {
                    this.followSessions()
                    this.show()
                },
                Math.min(Math.min(...next) - now, MAX_TIMER_MS)
            )
        }
    }
}

function withoutSinger({
    lipId,
    songId,
    artist,
    title,
    lyrics,
}: Performed): LoggedSong {
    return { lipId, songId, artist, title, lyrics }
}

function lyricsView(
    { song, play, count }: Performance,
    singerName: string | null,
    joinUrl: string | null,
    source: string
): StageView {
    return {
        name: 'lyrics',
        id: `${source}-${count}`,
        singerName,
        artist: song!.artist,
        title: song!.title,
        lines: play.lines,
        joinUrl,
    }
}
