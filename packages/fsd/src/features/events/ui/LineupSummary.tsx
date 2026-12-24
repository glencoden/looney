import { Badge } from '@looney/ui/components/badge'
import { Text } from '@looney/ui/components/text'
import { CheckIcon, UserIcon } from '@phosphor-icons/react'
import { useMembership } from '../../../entities/membership'
import type { UpcomingEvent } from '../model/events'
import { lineupOf, openSlotsOf, partOf } from '../model/lineup'

/** Whether an event's lineup is complete, and what the user does there. */
export function LineupSummary({ event }: { event: UpcomingEvent }) {
    const { user } = useMembership()
    const slots = lineupOf(event)
    const open = openSlotsOf(slots)
    const parts = partOf(slots, user._id)

    if (slots.length === 0) {
        return null
    }

    return (
        <span className="flex flex-col gap-1.5">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Badge
                    className={
                        open.length === 0
                            ? 'bg-accent text-black'
                            : 'bg-white text-black'
                    }
                >
                    {open.length === 0 && <CheckIcon weight="bold" />}
                    Lineup {slots.length - open.length}/{slots.length}
                </Badge>
                {open.length > 0 && open.length < slots.length && (
                    <Text as="span" variant="meta" className="break-words">
                        {open.map(({ name }) => name).join(', ')} open
                    </Text>
                )}
            </span>
            {parts.length > 0 && (
                <Text
                    as="span"
                    variant="meta"
                    className="flex items-start gap-1.5 font-semibold"
                >
                    <UserIcon
                        aria-hidden
                        weight="fill"
                        className="mt-px size-3.5 shrink-0"
                    />
                    <span className="min-w-0 break-words">
                        <span className="sr-only">You: </span>
                        {parts.join(' · ')}
                    </span>
                </Text>
            )}
        </span>
    )
}
