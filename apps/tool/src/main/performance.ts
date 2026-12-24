import {
    LYRICS_START,
    NOTE_SIGNAL_START,
    playStep,
    readDatagram,
    resetLyrics,
    songOverAt,
    startLyrics,
    syllableAt,
    type LoggedSong,
    type LyricsPlay,
    type SignalStart,
    type StepDirection,
    type ToolLogEvent,
} from '@looney/domain/stage'

export type Clock = {
    /** Epoch milliseconds. */
    now: () => number
    /** Milliseconds since the tool was started. */
    ms: () => number
}

const hundredths = (ms: number) => Math.round(ms * 100) / 100

const NOTHING: LyricsPlay = startLyrics('')

/**
 * A song on screen and the notes that move it. The stage has one, a replay
 * another, so that a replay shows what the stage would have done.
 */
export class Performance {
    /** Counts the songs that came on, so that the same one twice is two. */
    count = 0
    song: LoggedSong | null = null
    play: LyricsPlay = NOTHING
    noteCount = 0

    private signal = NOTE_SIGNAL_START
    private phaseBeganAt = 0
    private lastDatagramAt: number | null = null

    constructor(
        /** Answers with the entry's `seq`. */
        private readonly record: (event: ToolLogEvent) => number,
        private readonly clock: Clock
    ) {}

    /** `movesLyrics` is false while only the keys do. */
    receive(hex: string, from: string, movesLyrics: boolean) {
        const ms = this.clock.ms()
        const { signal, reading } = readDatagram(this.signal, hex)

        this.signal = signal
        this.phaseBeganAt = reading.part === 1 ? ms : this.phaseBeganAt

        const datagramSeq = this.record({
            kind: 'datagram',
            length: hex.length / 2,
            hex,
            from,
            phaseMs: hundredths(ms - this.phaseBeganAt),
            pauseMs:
                this.lastDatagramAt === null
                    ? null
                    : hundredths(ms - this.lastDatagramAt),
            ...reading,
        })

        this.lastDatagramAt = this.song ? ms : null

        if (reading.isStep) {
            this.noteCount += 1

            if (movesLyrics) {
                this.step('note', 'next', datagramSeq)
            }
        }
    }

    /** The next datagram begins a note, whatever came before it. */
    restartSignal(why: SignalStart) {
        this.signal = NOTE_SIGNAL_START
        this.record({ kind: 'signal-start', why })
    }

    step(
        cause: 'note' | 'key',
        direction: StepDirection,
        datagramSeq: number | null = null
    ) {
        if (!this.song) {
            this.record({
                kind: 'step',
                cause,
                direction,
                datagramSeq,
                place: null,
            })

            return
        }

        const { play, hasMoved } = playStep(
            this.play,
            direction,
            this.clock.now()
        )

        this.play = play
        this.record({
            kind: 'step',
            cause,
            direction,
            datagramSeq,
            place: hasMoved ? play.place : null,
        })
    }

    reset() {
        if (this.song) {
            this.play = resetLyrics(this.play)
            this.record({
                kind: 'step',
                cause: 'reset',
                direction: null,
                datagramSeq: null,
                place: LYRICS_START,
            })
        }
    }

    putOn(song: LoggedSong | null) {
        if (song || this.song) {
            this.song = song
            this.play = song ? startLyrics(song.lyrics) : NOTHING
            this.count += 1
            this.lastDatagramAt = null
            this.record({ kind: 'song', song })
        }
    }

    /** Someone corrected the lyrics while they are on. */
    correct(song: LoggedSong) {
        const corrected = startLyrics(song.lyrics)
        const { place } = this.play

        this.song = song
        this.play = {
            ...this.play,
            lines: corrected.lines,
            place:
                syllableAt(corrected.lines, place) === null
                    ? LYRICS_START
                    : place,
        }
        this.record({ kind: 'song', song })
    }

    get isOver(): boolean {
        const overAt = songOverAt(this.play)

        return overAt !== null && this.clock.now() >= overAt
    }

    /** When `isOver` turns, null if nothing is to come. */
    get overAt(): number | null {
        return this.isOver ? null : songOverAt(this.play)
    }
}
