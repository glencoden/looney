import { signUpsIn } from '@looney/domain/analytics'
import { Text } from '@looney/ui/components/text'
import { useMembership } from '../../../entities/membership'
import { formatInstant } from '../../../shared/calendar'
import type { AppLink } from '../../../shared/navigation'
import { countLabel } from '../lib/figures'
import { rankBy } from '../lib/ranking'
import type { Overview } from '../model/analytics'
import { CalledBar } from './CalledBar'
import { CALLED_LEGEND, Legend } from './Legend'

const SHOWN = 6

export function BusiestSessions({
    perSession,
    Link,
}: {
    perSession: Overview['perSession']
    Link: AppLink
}) {
    const { organization } = useMembership()
    const busiest = rankBy(perSession, 'sign-ups', false).slice(0, SHOWN)
    const most = signUpsIn(busiest[0]!.lips)

    return (
        <section className="paper-sheet">
            <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b-2 border-black px-4 py-3">
                <Text variant="heading">Busiest sessions</Text>
                <Legend entries={CALLED_LEGEND} />
            </header>
            <ol className="divide-y divide-black/15">
                {busiest.map(({ _id, title, startsAt, lips }) => (
                    <li key={_id}>
                        <Link
                            href={`/${organization.slug}/events/sessions/${_id}/insights`}
                            className="grid pressable-row grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-3 px-4 py-2.5"
                        >
                            <span className="flex min-w-0 flex-col gap-1.5 group-data-pending/link:animate-pulse">
                                <span>
                                    <Text
                                        as="span"
                                        variant="meta"
                                        muted
                                        className="block"
                                    >
                                        {formatInstant(startsAt)}
                                    </Text>
                                    <Text
                                        as="span"
                                        variant="support"
                                        strong
                                        className="block break-words"
                                    >
                                        {title}
                                    </Text>
                                </span>
                                <CalledBar lips={lips} longest={most} />
                            </span>
                            <Text
                                as="span"
                                variant="support"
                                strong
                                numeric
                                className="text-right"
                            >
                                {countLabel(signUpsIn(lips))}
                                <span className="sr-only"> sign-ups</span>
                            </Text>
                        </Link>
                    </li>
                ))}
            </ol>
        </section>
    )
}
