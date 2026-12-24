import {
    LIP_OUTCOMES,
    type LipOutcome,
    type LipTally,
} from '@looney/domain/analytics'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'

const LOOK: Record<LipOutcome, { label: string; color: string }> = {
    sung: { label: 'Sung', color: 'bg-blue-700' },
    noShow: { label: 'No-show', color: 'bg-pink-500' },
    notCalled: { label: 'Not called', color: 'bg-blue-400' },
    withdrawn: { label: 'Withdrawn', color: 'bg-neutral-400' },
}

export function Outcomes({ lips }: { lips: LipTally }) {
    return (
        <section className="surface-paper paper-sheet">
            <div aria-hidden className="flex h-7 gap-0.5 p-2 pb-0">
                {LIP_OUTCOMES.map(
                    (outcome) =>
                        lips[outcome] > 0 && (
                            <span
                                key={outcome}
                                className={LOOK[outcome].color}
                                style={{ flexGrow: lips[outcome] }}
                            />
                        )
                )}
            </div>
            <dl className="grid grid-cols-4 divide-x divide-black/15">
                {LIP_OUTCOMES.map((outcome) => (
                    <div
                        key={outcome}
                        className="flex min-w-0 flex-col-reverse items-center justify-end px-1 py-3"
                    >
                        <Text as="dt" variant="meta">
                            {LOOK[outcome].label}
                        </Text>
                        <dd className="flex items-center gap-1.5">
                            <span
                                aria-hidden
                                className={cn(
                                    'size-2.5 shrink-0',
                                    LOOK[outcome].color
                                )}
                            />
                            <Text as="span" variant="title">
                                {lips[outcome]}
                            </Text>
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    )
}
