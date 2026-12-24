import { isCalendarDay } from '@looney/domain/calendar-day'
import { Text } from '@looney/ui/components/text'
import { CalendarBlankIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { formatDay, relativeDay, useToday } from '../../../shared/calendar'
import { useAct } from '../../../shared/convex'
import { Refusal } from '../../../shared/ui'

/** The date in words. An invisible date input over it opens the calendar. */
export function EventDate({
    date,
    onSave,
}: {
    date: string
    onSave: (date: string) => Promise<unknown>
}) {
    const today = useToday()
    const { run, error } = useAct()
    // What is being typed, which is no date yet between two keystrokes.
    const [draft, setDraft] = useState<string | null>(null)

    function change(next: string) {
        setDraft(next)

        if (isCalendarDay(next) && next !== date) {
            void run(() => onSave(next))
        }
    }

    return (
        <div className="bg-accent text-accent-foreground">
            <label className="relative flex min-h-16 items-center gap-3 px-4 py-2.5 focus-within:ring-2 focus-within:ring-ring focus-within:ring-inset hover:bg-yellow-300 active:bg-yellow-200">
                <span className="min-w-0 flex-1">
                    <Text as="span" variant="meta" className="block">
                        {relativeDay(date, today)}
                    </Text>
                    <span className="block text-xl leading-snug font-bold">
                        {formatDay(date, {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                        })}
                    </span>
                </span>
                <CalendarBlankIcon
                    aria-hidden
                    weight="bold"
                    className="size-5 shrink-0"
                />
                <input
                    type="date"
                    aria-label="Date"
                    required
                    className="absolute inset-0 size-full cursor-pointer touch-manipulation appearance-none opacity-0"
                    value={draft ?? date}
                    onChange={(event) => change(event.target.value)}
                    onBlur={() => setDraft(null)}
                    onClick={(event) => event.currentTarget.showPicker()}
                />
            </label>
            {error !== null && (
                <div className="px-4 pb-3">
                    <Refusal error={error} />
                </div>
            )}
        </div>
    )
}
