import { HALF_HOURS } from '@looney/domain/analytics'
import { Card, CardContent } from '@looney/ui/components/card'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { useState } from 'react'
import { axisTicks } from '../lib/figures'
import { Plot } from './Plot'
import { Scrubber } from './Scrubber'

const clock = (halfHours: number) =>
    `${Math.floor(halfHours / 2)}:${halfHours % 2 === 0 ? '00' : '30'}`

/** Counted from the first sign-up of a session. */
const spanLabel = (index: number) =>
    index === HALF_HOURS
        ? `Later than ${clock(HALF_HOURS)} after the first`
        : `${clock(index)} to ${clock(index + 1)} after the first`

/** When in the evening the sign-ups come, for an average session. */
export function SignUpsOverTime({
    signUpsByHalfHour,
    sessions,
}: {
    signUpsByHalfHour: number[]
    sessions: number
}) {
    const [pointed, setPointed] = useState<number | null>(null)
    const averages = signUpsByHalfHour.map((count) => count / sessions)
    const ticks = axisTicks(Math.max(...averages), false)
    const top = ticks.at(-1)!
    const shown = pointed ?? averages.indexOf(Math.max(...averages))
    const textOf = (index: number) =>
        `${spanLabel(index)}: ${averages[index]!.toFixed(1)} per session`

    return (
        <Card className="gap-2">
            <CardContent className="flex flex-col gap-1">
                <Text variant="heading">Sign-ups per half hour</Text>
                <Text variant="support" muted numeric>
                    {textOf(shown)}
                </Text>
            </CardContent>
            <CardContent>
                <Plot
                    ticks={ticks}
                    marks={averages.flatMap((_, index) =>
                        index % 2 === 0
                            ? [
                                  {
                                      at: (index / averages.length) * 100,
                                      label:
                                          index === HALF_HOURS
                                              ? '6 h +'
                                              : `${index / 2} h`,
                                  },
                              ]
                            : []
                    )}
                >
                    <div
                        aria-hidden
                        className="absolute inset-0 flex items-end gap-0.5"
                    >
                        {averages.map((average, index) => (
                            <span
                                key={index}
                                className={cn(
                                    'mx-auto max-w-6 flex-1',
                                    index === shown
                                        ? 'bg-blue-700'
                                        : 'bg-blue-400'
                                )}
                                style={{ height: `${(average / top) * 100}%` }}
                            />
                        ))}
                    </div>
                    <Scrubber
                        label="Sign-ups per half hour"
                        max={averages.length - 1}
                        value={pointed}
                        valueText={textOf(shown)}
                        onChange={setPointed}
                    />
                </Plot>
                <table className="sr-only">
                    <caption>Average sign-ups per half hour</caption>
                    <tbody>
                        {averages.map((average, index) => (
                            <tr key={index}>
                                <th scope="row">{spanLabel(index)}</th>
                                <td>{average.toFixed(1)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </CardContent>
        </Card>
    )
}
