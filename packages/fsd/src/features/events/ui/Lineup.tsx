import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { DUTIES, isSlotOpen, LINEUP_SLOT_NOTE } from '@looney/domain/event'
import { userLabel } from '@looney/domain/identity'
import { Card } from '@looney/ui/components/card'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@looney/ui/components/select'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { CheckIcon } from '@phosphor-icons/react'
import { DUTY_LABEL } from '../../../entities/event-change'
import { useMembership } from '../../../entities/membership'
import { useAct, useAuthenticatedQuery } from '../../../shared/convex'
import { EditableText, Refusal, UserAvatar } from '../../../shared/ui'
import { useEventActs, type EventDetails } from '../model/events'
import { lineupOf, openSlotsOf, type LineupSlot } from '../model/lineup'

type Person = { _id: Id<'user'>; name: string; email: string; image?: string }

export function Lineup({ event }: { event: EventDetails }) {
    const { organization, user } = useMembership()
    const members = useAuthenticatedQuery(api.organization.membership.list, {
        organizationId: organization._id,
    })
    const slots = lineupOf(event)
    const people = (members ?? [])
        .map((member) => member.user)
        .sort(
            (a, b) =>
                Number(b._id === user._id) - Number(a._id === user._id) ||
                userLabel(a).localeCompare(userLabel(b))
        )

    if (slots.length === 0) {
        return null
    }

    return (
        <section className="min-w-0">
            <div className="mb-3 flex items-baseline justify-between gap-3">
                <Text variant="heading">Lineup</Text>
                <Text variant="support" strong numeric>
                    {slots.length - openSlotsOf(slots).length}/{slots.length}
                </Text>
            </div>
            <Card className="gap-0 py-0">
                <ul className="divide-y-2 divide-black">
                    {slots.map((slot) => (
                        <LineupRow
                            key={slot._id}
                            eventId={event._id}
                            slot={slot}
                            people={people}
                            isOwn={slot.person?._id === user._id}
                        />
                    ))}
                </ul>
            </Card>
        </section>
    )
}

function LineupRow({
    eventId,
    slot,
    people,
    isOwn,
}: {
    eventId: EventDetails['_id']
    slot: LineupSlot
    people: Person[]
    isOwn: boolean
}) {
    const { organization } = useMembership()
    const { updateSlot } = useEventActs(eventId)
    const { run, error } = useAct()
    const ids = { organizationId: organization._id, lineupSlotId: slot._id }
    const { person } = slot
    const hasLeft = person !== null && !person.isMember
    const choices: (Person | null)[] = [null, ...people]

    return (
        <li className={isOwn ? 'bg-yellow-100' : undefined}>
            <div className="flex items-center gap-3 px-4 pt-3">
                <Text strong className="w-2/5 min-w-0 leading-snug break-words">
                    {slot.name}
                </Text>
                <Select
                    items={choices.map((choice) => ({
                        value: choice?._id ?? null,
                        label: choice ? userLabel(choice) : 'Open',
                    }))}
                    value={person?._id ?? null}
                    onValueChange={(userId) =>
                        run(() => updateSlot({ ...ids, userId }))
                    }
                >
                    <SelectTrigger
                        aria-label={slot.name}
                        className={cn(
                            'w-0 min-w-0 flex-1',
                            isSlotOpen(slot) && 'bg-pink-200'
                        )}
                    >
                        <SelectValue className="min-w-0">
                            {person ? (
                                <PersonLabel
                                    person={person}
                                    hasLeft={hasLeft}
                                />
                            ) : (
                                'Open'
                            )}
                        </SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                        {choices.map((choice) => (
                            <SelectItem
                                key={choice?._id ?? 'open'}
                                value={choice?._id ?? null}
                            >
                                {choice ? (
                                    <PersonLabel person={choice} />
                                ) : (
                                    'Open'
                                )}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <EditableText
                label="Note"
                isLabelShown={false}
                value={slot.note}
                bound={LINEUP_SLOT_NOTE}
                textClassName="text-sm"
                onSave={(note) => updateSlot({ ...ids, note })}
            />
            <div
                role="group"
                aria-label={`Duties of ${slot.name}`}
                className="grid grid-cols-3 divide-x-2 divide-black border-t-2 border-black"
            >
                {DUTIES.map((duty) => (
                    <button
                        key={duty}
                        type="button"
                        role="checkbox"
                        aria-checked={slot[duty]}
                        className={cn(
                            'flex min-h-13 touch-manipulation items-center gap-2 px-2.5 py-1.5 text-left text-xs leading-tight font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-4 sm:text-sm',
                            slot[duty]
                                ? 'bg-accent active:bg-yellow-300'
                                : 'bg-white hover:bg-black/5 active:bg-yellow-200'
                        )}
                        onClick={() =>
                            run(() =>
                                updateSlot({ ...ids, [duty]: !slot[duty] })
                            )
                        }
                    >
                        <span
                            aria-hidden
                            className="flex size-5 shrink-0 items-center justify-center border-2 border-black bg-white"
                        >
                            {slot[duty] && (
                                <CheckIcon weight="bold" className="size-3.5" />
                            )}
                        </span>
                        {/* Breaks at every space on a phone, so that the three look alike. */}
                        <span className="max-sm:w-min">{DUTY_LABEL[duty]}</span>
                    </button>
                ))}
            </div>
            {error !== null && (
                <div className="border-t-2 border-black p-3">
                    <Refusal error={error} />
                </div>
            )}
        </li>
    )
}

function PersonLabel({
    person,
    hasLeft = false,
}: {
    person: Person
    hasLeft?: boolean
}) {
    return (
        <span className="flex min-w-0 items-center gap-2">
            <UserAvatar user={person} size="sm" />
            <span className={cn('truncate', hasLeft && 'line-through')}>
                {userLabel(person)}
            </span>
            {hasLeft && <span className="shrink-0">left</span>}
        </span>
    )
}
