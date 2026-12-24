import { cn } from '@looney/ui/lib/utils'
import { dateParts } from '../lib/format-date'
import type { LandingCopy, PublicEvent } from '../model/content'
import { splitEvents } from '../model/events'
import { CALL_TO_ACTION } from './call-to-action'
import { SectionHeading } from './SectionHeading'

function Place({ event }: { event: PublicEvent }) {
    return event.locationUrl ? (
        <a
            href={event.locationUrl}
            rel="noopener"
            className="-my-2.5 inline-block py-2.5 underline decoration-2 underline-offset-4 outline-none hover:decoration-pink-600 focus-visible:ring-2 focus-visible:ring-pink-600 active:opacity-70"
        >
            {event.location}
        </a>
    ) : (
        event.location
    )
}

/** An event to come, as the ticket to it: the date on the stub. */
function Ticket({
    event,
    copy,
    locale,
    index,
}: {
    event: PublicEvent
    copy: LandingCopy['events']
    locale: LandingCopy['locale']
    index: number
}) {
    const date = dateParts(event.date, locale)

    return (
        <li
            className={cn(
                'fly',
                index % 2 === 0
                    ? 'fly-left -rotate-[0.6deg]'
                    : 'fly-right rotate-[0.6deg]'
            )}
        >
            <article className="flex border-4 border-black bg-white text-black shadow-brutal-lg">
                <time
                    dateTime={event.date}
                    aria-label={date.full}
                    className="flex w-24 shrink-0 flex-col items-center justify-center gap-0.5 border-r-4 border-dashed border-black bg-lemon px-1 py-4 text-center leading-none lg:w-40 lg:py-6"
                >
                    <span className="text-xs font-semibold tracking-widest uppercase lg:text-sm">
                        {date.weekday}
                    </span>
                    <span className="text-5xl font-black lg:text-7xl">
                        {date.day}
                    </span>
                    <span className="font-display text-xl leading-tight lg:text-3xl">
                        {date.month}
                    </span>
                    <span className="text-xs font-semibold lg:text-sm">
                        {date.year}
                    </span>
                </time>
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 p-4 lg:gap-2 lg:p-7">
                    <h3 className="text-xl leading-tight font-black break-words uppercase lg:text-3xl">
                        {event.title}
                    </h3>
                    {event.location && (
                        <p className="font-semibold break-words lg:text-lg">
                            <Place event={event} />
                        </p>
                    )}
                    <p className="font-display text-lg leading-snug break-words text-pink-700 lg:text-2xl">
                        {event.publicNote || copy.defaultNote}
                    </p>
                </div>
            </article>
        </li>
    )
}

export function EventsSection({
    copy: { events: copy, locale },
    events,
    today,
}: {
    copy: LandingCopy
    events: PublicEvent[]
    today: string
}) {
    const { upcoming, past } = splitEvents(events, today)

    return (
        <section
            id="events"
            aria-labelledby="events-heading"
            className="pb-seam relative flex min-h-svh flex-col justify-center overflow-x-clip bg-blue-800 pt-24 px-main text-white lg:pt-36"
        >
            <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-8 lg:gap-12">
                <SectionHeading
                    id="events-heading"
                    className="bg-lemon text-black"
                >
                    {copy.heading}
                </SectionHeading>

                {upcoming.length > 0 ? (
                    <ol className="flex w-full flex-col gap-6 lg:gap-8">
                        {upcoming.map((event, index) => (
                            <Ticket
                                key={`${event.date} ${event.title}`}
                                event={event}
                                copy={copy}
                                locale={locale}
                                index={index}
                            />
                        ))}
                    </ol>
                ) : (
                    <div className="flex flex-col items-start gap-5">
                        <p className="font-display text-3xl leading-snug text-yellow-300 lg:text-5xl">
                            {copy.empty}
                        </p>
                        <a
                            href="#contact"
                            className={`${CALL_TO_ACTION} h-14 px-6 text-lg`}
                        >
                            {copy.emptyAction}
                        </a>
                    </div>
                )}

                {past.length > 0 && (
                    <div className="w-full">
                        <h3 className="font-display text-2xl text-yellow-300 lg:text-3xl">
                            {copy.past}
                        </h3>
                        <ul className="mt-2 divide-y-2 divide-white/25 border-y-2 border-white/25">
                            {past.map((event) => (
                                <li
                                    key={`${event.date} ${event.title}`}
                                    className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 py-3"
                                >
                                    <time
                                        dateTime={event.date}
                                        className="w-28 shrink-0 text-sm font-semibold text-blue-200 tabular-nums"
                                    >
                                        {dateParts(event.date, locale).short}
                                    </time>
                                    <span className="font-semibold break-words">
                                        {event.title}
                                    </span>
                                    <span className="break-words text-blue-200">
                                        {event.location}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </section>
    )
}
