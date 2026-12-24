import { cn } from '@looney/ui/lib/utils'
import { formatDay } from '../../../shared/calendar'

/** A day as a leaf of a calendar. Other years than this one are named. */
export function DateBlock({
    date,
    today,
    isLarge = false,
    isMuted = false,
}: {
    date: string
    today: string
    isLarge?: boolean
    isMuted?: boolean
}) {
    const isThisYear = date.slice(0, 4) === today.slice(0, 4)

    return (
        <time
            dateTime={date}
            className={cn(
                'flex shrink-0 flex-col items-center justify-center border-2 border-black text-center font-semibold text-black',
                isLarge
                    ? 'size-22 gap-1.5 text-sm leading-none'
                    : 'size-16 gap-1 text-xs leading-none',
                isMuted ? 'bg-blue-100' : 'bg-accent'
            )}
        >
            <span>{formatDay(date, { weekday: 'short' })}</span>
            <span
                className={cn(
                    'font-black tabular-nums',
                    isLarge ? 'text-4xl leading-none' : 'text-xl leading-none'
                )}
            >
                {formatDay(date, { day: 'numeric' })}
            </span>
            <span>
                {formatDay(date, { month: 'short' })}
                {!isThisYear && ` ’${date.slice(2, 4)}`}
            </span>
        </time>
    )
}
