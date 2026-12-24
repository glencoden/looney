import { Text } from '@looney/ui/components/text'
import type { ReactNode } from 'react'

/** The frame of a chart: values on the left, marks along the foot. */
export function Plot({
    ticks,
    marks,
    children,
}: {
    /** From 0 up. The last one is the top. */
    ticks: number[]
    /** `at` in hundredths of the width. */
    marks: { at: number; label: string }[]
    children: ReactNode
}) {
    const top = ticks.at(-1)!

    return (
        <div className="pt-2 pb-6 pl-8">
            <div className="relative h-44">
                {ticks.map((tick) => (
                    <div
                        key={tick}
                        aria-hidden
                        className="absolute inset-x-0 h-px bg-neutral-300"
                        style={{ bottom: `${(tick / top) * 100}%` }}
                    >
                        <Text
                            as="span"
                            variant="meta"
                            muted
                            numeric
                            className="absolute right-full -translate-y-1/2 pr-2"
                        >
                            {tick}
                        </Text>
                    </div>
                ))}
                {marks.map(({ at, label }) => (
                    <Text
                        key={at}
                        as="span"
                        variant="meta"
                        muted
                        numeric
                        aria-hidden
                        className="absolute top-full -translate-x-1/2 pt-1.5 whitespace-nowrap"
                        style={{ left: `${at}%` }}
                    >
                        {label}
                    </Text>
                ))}
                {children}
            </div>
        </div>
    )
}
