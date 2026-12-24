import type { LogEntryOf, ToolLogEntry } from './tool-log'

/** What reached the tool from outside. All else in a log followed from it. */
export type ReplayInput =
    | LogEntryOf<'datagram'>
    | LogEntryOf<'signal-start'>
    | LogEntryOf<'song'>
    | LogEntryOf<'step'>

function isReplayInput(entry: ToolLogEntry): entry is ReplayInput {
    return (
        entry.kind === 'datagram' ||
        entry.kind === 'signal-start' ||
        entry.kind === 'song' ||
        (entry.kind === 'step' && entry.cause !== 'note')
    )
}

/**
 * The inputs of a log, each with the milliseconds to wait since the replay
 * began. The run's clock starts at zero again with each run, so a log of
 * several runs plays them back to back.
 */
export function replayOf(
    entries: readonly ToolLogEntry[],
    speed: number
): { after: number; input: ReplayInput }[] {
    const inputs: { after: number; input: ReplayInput }[] = []
    let elapsed = 0
    let before: number | null = null

    for (const input of entries.filter(isReplayInput)) {
        elapsed += Math.max(0, input.ms - (before ?? input.ms))
        before = input.ms
        inputs.push({ after: elapsed / speed, input })
    }

    return inputs
}
