import type { StepCause } from '@looney/domain/stage'
import { Text } from '@looney/ui/components/text'
import { timeLabel } from '../lib/time-label'
import type { Mark } from './Timeline'

const CAUSES: Record<StepCause, string> = {
    note: 'Step by note',
    key: 'Step by key',
    reset: 'Reset',
}

/** What is known of the mark under the pointer. Keeps its height without one. */
export function MarkDetail({ mark }: { mark: Mark | null }) {
    return (
        <div
            aria-live="polite"
            className="sticky bottom-0 min-h-32 border-t-2 border-black bg-muted px-4 py-3"
        >
            {mark === null ? null : mark.kind === 'step' ? (
                <Text variant="support" numeric>
                    <strong>{timeLabel(mark.step.at, true)}</strong>{' '}
                    {CAUSES[mark.step.cause]}
                    {mark.step.isBack && ', back'}
                    {mark.step.syllable === null
                        ? ', moved nothing'
                        : mark.step.syllable === ''
                          ? ' to a pause'
                          : ` to “${mark.step.syllable}”`}
                </Text>
            ) : (
                <>
                    <Text variant="support" numeric>
                        <strong>{timeLabel(mark.note.from, true)}</strong>{' '}
                        {mark.note.isTorn ? 'Torn note' : 'Note'}
                        {mark.note.until !== null &&
                            ` of ${Math.round(mark.note.until - mark.note.from)} ms`}
                        {mark.note.isMismatch && ', begin and end do not match'}
                    </Text>
                    <ol className="mt-1 grid gap-x-6 font-mono text-xs leading-5 sm:grid-cols-2">
                        {mark.note.datagrams.map(
                            ({ seq, phase, part, phaseMs, hex }) => (
                                <li key={seq} className="truncate">
                                    {phase} {part} +{phaseMs} ms {hex}
                                </li>
                            )
                        )}
                    </ol>
                </>
            )}
        </div>
    )
}
