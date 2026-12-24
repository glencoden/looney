import { Card, CardContent } from '@looney/ui/components/card'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { useState } from 'react'
import { clockTicks, countUntil, stepPath, type Course } from '../lib/course'
import { axisTicks } from '../lib/figures'
import { timeOfDay } from '../lib/time-of-day'
import { Plot } from './Plot'
import { Scrubber } from './Scrubber'

const MINUTE = 60 * 1000

/** Sign-ups and calls so far. What lies between the lines is the queue. */
export function CourseChart({ course }: { course: Course }) {
    const { from, until, signUps, calls, strays } = course
    const [pointed, setPointed] = useState<number | null>(null)
    const minutes = Math.ceil((until - from) / MINUTE)
    const moment =
        pointed === null ? until : Math.min(until, from + pointed * MINUTE)
    const ticks = axisTicks(Math.max(signUps.length, calls.length), true)
    const top = ticks.at(-1)!
    const at = (time: number) => ((time - from) / (until - from)) * 100
    const marks = clockTicks(course)

    function countsAt(time: number) {
        const signedUp = countUntil(signUps, time)
        const called = countUntil(calls, time)

        return [
            { label: 'Sign-ups', color: 'bg-blue-400', count: signedUp },
            ...(calls.length > 0
                ? [
                      { label: 'Called', color: 'bg-blue-700', count: called },
                      {
                          label: 'In the queue',
                          color: null,
                          count: Math.max(0, signedUp - called),
                      },
                  ]
                : []),
        ]
    }

    const shown = countsAt(moment)

    return (
        <Card className="gap-2">
            <CardContent className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-4">
                    <Text variant="heading">Course of the session</Text>
                    <Text variant="support" strong numeric>
                        {timeOfDay(moment)}
                    </Text>
                </div>
                <dl className="flex flex-wrap gap-x-5 gap-y-1">
                    {shown.map(({ label, color, count }) => (
                        <div key={label} className="flex items-center gap-1.5">
                            {color && (
                                <span
                                    aria-hidden
                                    className={cn('h-1 w-4', color)}
                                />
                            )}
                            <Text as="dt" variant="meta">
                                {label}
                            </Text>
                            <Text as="dd" variant="support" strong numeric>
                                {count}
                            </Text>
                        </div>
                    ))}
                </dl>
            </CardContent>
            <CardContent>
                <Plot
                    ticks={ticks}
                    marks={marks.map((time) => ({
                        at: at(time),
                        label: timeOfDay(time),
                    }))}
                >
                    <svg
                        aria-hidden
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="absolute inset-0 size-full overflow-visible"
                    >
                        <path
                            d={stepPath(signUps, course, top)}
                            className="fill-none stroke-blue-400 stroke-2"
                            vectorEffect="non-scaling-stroke"
                        />
                        {calls.length > 0 && (
                            <path
                                d={stepPath(calls, course, top)}
                                className="fill-none stroke-blue-700 stroke-2"
                                vectorEffect="non-scaling-stroke"
                            />
                        )}
                    </svg>
                    {pointed !== null && (
                        <span
                            aria-hidden
                            className="absolute inset-y-0 w-px bg-black"
                            style={{ left: `${at(moment)}%` }}
                        />
                    )}
                    <Scrubber
                        label="Time"
                        max={minutes}
                        value={pointed}
                        valueText={`${timeOfDay(moment)}: ${shown
                            .map(({ label, count }) => `${label} ${count}`)
                            .join(', ')}`}
                        onChange={setPointed}
                    />
                </Plot>
                <table className="sr-only">
                    <caption>Course of the session</caption>
                    <tbody>
                        {[...marks, until].map((time) => (
                            <tr key={time}>
                                <th scope="row">{timeOfDay(time)}</th>
                                {countsAt(time).map(({ label, count }) => (
                                    <td key={label}>
                                        {label} {count}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
                {strays > 0 && (
                    <Text variant="meta" muted>
                        {strays} more, over 3 h apart
                    </Text>
                )}
            </CardContent>
        </Card>
    )
}
