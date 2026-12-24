import { DragDropProvider } from '@dnd-kit/react'
import { useSortable } from '@dnd-kit/react/sortable'
import {
    COMMON_SCHEDULE_LABELS,
    SCHEDULE_ITEM_LABEL,
    SCHEDULE_ITEM_TIME,
} from '@looney/domain/event'
import { Button } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import { Input } from '@looney/ui/components/input'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import {
    CheckIcon,
    DotsSixVerticalIcon,
    PlusIcon,
    TrashIcon,
} from '@phosphor-icons/react'
import {
    useRef,
    useState,
    type FocusEvent,
    type FormEvent,
    type KeyboardEvent,
} from 'react'
import { useMembership } from '../../../entities/membership'
import { useAct } from '../../../shared/convex'
import { moveFromDrop, Refusal } from '../../../shared/ui'
import {
    isConfirmed,
    useEventActs,
    type EventDetails,
    type ScheduleItem,
} from '../model/events'

export function Schedule({
    event: { _id: eventId, schedule },
}: {
    event: EventDetails
}) {
    const { organization } = useMembership()
    const { moveItem, removeItem } = useEventActs(eventId)
    const { run, error } = useAct()
    const unconfirmed = new Set<string | null>(
        schedule.filter((item) => !isConfirmed(item)).map(({ _id }) => _id)
    )

    return (
        <section className="min-w-0">
            <Text variant="heading" className="mb-3">
                Schedule
            </Text>
            <Card className="gap-0 overflow-visible py-0">
                <Refusal error={error} className="m-3" />
                {schedule.length > 0 && (
                    <DragDropProvider
                        onDragEnd={(event) => {
                            const move = moveFromDrop(
                                schedule.map(({ _id }) => _id),
                                event
                            )

                            if (move && !unconfirmed.has(move.before)) {
                                void run(() =>
                                    moveItem({
                                        organizationId: organization._id,
                                        scheduleItemId: move.moved,
                                        beforeItemId: move.before,
                                    })
                                )
                            }
                        }}
                    >
                        <ol className="divide-y divide-black/15 border-b-2 border-black">
                            {schedule.map((item, index) => (
                                <ScheduleRow
                                    key={item._id}
                                    eventId={eventId}
                                    item={item}
                                    index={index}
                                    onRemove={() =>
                                        run(() =>
                                            removeItem({
                                                organizationId:
                                                    organization._id,
                                                scheduleItemId: item._id,
                                            })
                                        )
                                    }
                                />
                            ))}
                        </ol>
                    </DragDropProvider>
                )}
                <AddScheduleItem eventId={eventId} schedule={schedule} />
            </Card>
        </section>
    )
}

function ScheduleRow({
    eventId,
    item,
    index,
    onRemove,
}: {
    eventId: EventDetails['_id']
    item: ScheduleItem
    index: number
    /** Run by the schedule, which is still there to show a refusal once the row is gone. */
    onRemove: () => void
}) {
    const { organization } = useMembership()
    const { updateItem } = useEventActs(eventId)
    const { run, error, dismissError } = useAct()
    // Null while nothing is being edited.
    const [draft, setDraft] = useState<{
        time: string
        label: string
        startsAt: 'time' | 'label'
    } | null>(null)
    const [leftByKey, setLeftByKey] = useState<'time' | 'label' | null>(null)
    const { ref, handleRef, isDragging } = useSortable({
        id: item._id,
        index,
        disabled: draft !== null || !isConfirmed(item),
    })
    const ids = { organizationId: organization._id, scheduleItemId: item._id }

    async function save() {
        if (!draft) {
            return
        }

        const time = draft.time.trim()
        const label = draft.label.trim() || item.label

        setDraft(null)

        if (time === item.time && label === item.label) {
            return
        }

        if (!(await run(() => updateItem({ ...ids, time, label })))) {
            setDraft({ ...draft, time, label })
        }
    }

    function open(startsAt: 'time' | 'label') {
        dismissError()
        setLeftByKey(null)
        setDraft({ time: item.time, label: item.label, startsAt })
    }

    function handleKey(event: KeyboardEvent) {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault()
            setLeftByKey(draft?.startsAt ?? null)
            void save()
        }

        if (event.key === 'Escape') {
            dismissError()
            setLeftByKey(draft?.startsAt ?? null)
            setDraft(null)
        }
    }

    function handleBlur(event: FocusEvent<HTMLElement>) {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            void save()
        }
    }

    // Stays in the row while it is edited: without its handle, dnd-kit would
    // make a button of the row itself.
    const handle = (
        <button
            ref={handleRef}
            type="button"
            aria-label={`Move ${item.label}`}
            hidden={draft !== null}
            className="flex w-11 shrink-0 cursor-grab touch-none items-center justify-center outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing active:bg-yellow-300 [&[hidden]]:hidden"
        >
            <DotsSixVerticalIcon weight="bold" className="size-5 opacity-60" />
        </button>
    )

    if (draft) {
        return (
            <li
                ref={ref}
                className="flex flex-col gap-3 bg-blue-50 p-3"
                onBlur={handleBlur}
            >
                <div className="flex gap-3" onKeyDown={handleKey}>
                    <Input
                        aria-label={`Time of ${item.label}`}
                        placeholder="17:00"
                        autoComplete="off"
                        enterKeyHint="done"
                        autoFocus={draft.startsAt === 'time'}
                        maxLength={SCHEDULE_ITEM_TIME.maxLength}
                        className="w-28 shrink-0"
                        value={draft.time}
                        onChange={(event) =>
                            setDraft({ ...draft, time: event.target.value })
                        }
                    />
                    <Input
                        aria-label={`Label of ${item.label}`}
                        autoComplete="off"
                        enterKeyHint="done"
                        autoFocus={draft.startsAt === 'label'}
                        maxLength={SCHEDULE_ITEM_LABEL.maxLength}
                        value={draft.label}
                        onChange={(event) =>
                            setDraft({ ...draft, label: event.target.value })
                        }
                    />
                </div>
                <Refusal error={error} />
                <div
                    className="flex justify-between"
                    // Keeps the focus in the field, so that a press here is
                    // not first a blur that closes the row under the finger.
                    onMouseDown={(event) => event.preventDefault()}
                >
                    <Button variant="outline" onClick={onRemove}>
                        <TrashIcon weight="bold" />
                        Remove
                    </Button>
                    <Button onClick={save}>
                        <CheckIcon weight="bold" />
                        Done
                    </Button>
                </div>
                {handle}
            </li>
        )
    }

    const part =
        'pressable-row min-h-12 py-2 text-left leading-snug break-words'

    return (
        <li
            ref={ref}
            className={cn(
                'flex items-stretch bg-white text-black',
                isDragging &&
                    'z-10 bg-accent shadow-brutal outline-2 outline-black'
            )}
        >
            <button
                type="button"
                disabled={!isConfirmed(item)}
                aria-label={
                    item.time
                        ? `${item.time}, edit time of ${item.label}`
                        : `Add time to ${item.label}`
                }
                className={cn(
                    part,
                    'w-24 shrink-0 pr-2 pl-4 text-base font-bold tabular-nums'
                )}
                autoFocus={leftByKey === 'time'}
                onClick={() => open('time')}
            >
                {item.time || (
                    <span className="text-sm font-medium text-muted-foreground italic">
                        Time
                    </span>
                )}
            </button>
            <button
                type="button"
                disabled={!isConfirmed(item)}
                className={cn(
                    part,
                    'min-w-0 flex-1 px-2 text-base font-medium'
                )}
                autoFocus={leftByKey === 'label'}
                onClick={() => open('label')}
            >
                {item.label}
            </button>
            {handle}
        </li>
    )
}

function AddScheduleItem({
    eventId,
    schedule,
}: {
    eventId: EventDetails['_id']
    schedule: ScheduleItem[]
}) {
    const { organization } = useMembership()
    const { addItem } = useEventActs(eventId)
    const { run, error, dismissError } = useAct()
    const [time, setTime] = useState('')
    const [label, setLabel] = useState('')
    const timeField = useRef<HTMLInputElement>(null)
    const taken = new Set(schedule.map((item) => item.label.toLowerCase()))
    const suggestions = COMMON_SCHEDULE_LABELS.filter(
        (suggestion) => !taken.has(suggestion.toLowerCase())
    )

    async function add(item: { time: string; label: string }) {
        setTime('')
        setLabel('')

        const isAdded = await run(() =>
            addItem({ organizationId: organization._id, eventId, ...item })
        )

        if (!isAdded) {
            setTime(item.time)
            setLabel(item.label)
        }
    }

    function submit(event: FormEvent) {
        event.preventDefault()
        void add({ time: time.trim(), label: label.trim() })
        timeField.current?.focus()
    }

    return (
        <form
            className="flex flex-col gap-3 bg-muted p-3"
            onSubmit={submit}
            onChange={dismissError}
        >
            <div className="flex gap-2">
                <Input
                    ref={timeField}
                    aria-label="Time"
                    placeholder="17:00"
                    autoComplete="off"
                    maxLength={SCHEDULE_ITEM_TIME.maxLength}
                    className="w-22 shrink-0"
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                />
                <Input
                    aria-label="What happens"
                    placeholder="Arrive"
                    autoComplete="off"
                    maxLength={SCHEDULE_ITEM_LABEL.maxLength}
                    value={label}
                    onChange={(event) => setLabel(event.target.value)}
                />
                <Button
                    type="submit"
                    size="icon"
                    aria-label="Add to schedule"
                    disabled={label.trim() === ''}
                >
                    <PlusIcon weight="bold" />
                </Button>
            </div>
            {suggestions.length > 0 && (
                <div className="flex flex-wrap gap-3">
                    {suggestions.map((suggestion) => (
                        <Button
                            key={suggestion}
                            variant="outline"
                            size="sm"
                            className="shadow-brutal-sm"
                            onClick={() =>
                                add({ time: time.trim(), label: suggestion })
                            }
                        >
                            {suggestion}
                        </Button>
                    ))}
                </div>
            )}
            <Refusal error={error} />
        </form>
    )
}
