import {
    addDays,
    HOME_TIME_ZONE,
    startOfDayIn,
} from '@looney/domain/calendar-day'

export type Period = { from: string | null; to: string | null }

/** The moments a period of whole days lies between. */
export function instantsOf({ from, to }: Period) {
    return {
        from: from === null ? null : startOfDayIn(from, HOME_TIME_ZONE),
        until:
            to === null ? null : startOfDayIn(addDays(to, 1), HOME_TIME_ZONE),
    }
}

export function periodChoices(today: string) {
    const year = Number(today.slice(0, 4))

    return [
        { value: 'all', label: 'All time', from: null, to: null },
        { value: 'year', label: 'This year', from: `${year}-01-01`, to: null },
        {
            value: 'last-year',
            label: 'Last year',
            from: `${year - 1}-01-01`,
            to: `${year - 1}-12-31`,
        },
        {
            value: 'quarter',
            label: 'Last 90 days',
            from: addDays(today, -89),
            to: null,
        },
    ]
}
