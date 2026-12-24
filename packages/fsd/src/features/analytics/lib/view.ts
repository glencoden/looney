import { isCalendarDay } from '@looney/domain/calendar-day'

export const RANKED_LISTS = ['songs', 'genres', 'unrequested'] as const
export const RANK_MEASURES = [
    'sign-ups',
    'called',
    'ratio',
    'not-called',
] as const

export type RankedList = (typeof RANKED_LISTS)[number]
export type RankMeasure = (typeof RANK_MEASURES)[number]

/** What of the analytics is looked at, as the address carries it. */
export type AnalyticsView = {
    /** The first and the last calendar day, both included. Null: no bound. */
    from: string | null
    to: string | null
    list: RankedList
    sort: RankMeasure
    isAscending: boolean
    /** Every bar has the full width, to compare the shares in it. */
    isRelative: boolean
    /** The whole list rather than its beginning. */
    isWhole: boolean
}

function oneOf<Value extends string>(
    values: readonly Value[],
    given: string | null
): Value {
    return values.find((value) => value === given) ?? values[0]!
}

const dayOrNull = (given: string | null) =>
    given !== null && isCalendarDay(given) ? given : null

export function parseView(search: string): AnalyticsView {
    const params = new URLSearchParams(search)

    return {
        from: dayOrNull(params.get('from')),
        to: dayOrNull(params.get('to')),
        list: oneOf(RANKED_LISTS, params.get('list')),
        sort: oneOf(RANK_MEASURES, params.get('sort')),
        isAscending: params.get('order') === 'asc',
        isRelative: params.get('bars') === 'relative',
        isWhole: params.get('show') === 'all',
    }
}

/** Names only what differs from the view of the bare address. */
export function searchOf(view: AnalyticsView): string {
    const params = new URLSearchParams()
    const set = (name: string, value: string | null, isNamed = true) => {
        if (value !== null && isNamed) {
            params.set(name, value)
        }
    }

    set('from', view.from)
    set('to', view.to)
    set('list', view.list, view.list !== RANKED_LISTS[0])
    set('sort', view.sort, view.sort !== RANK_MEASURES[0])
    set('order', 'asc', view.isAscending)
    set('bars', 'relative', view.isRelative)
    set('show', 'all', view.isWhole)

    return params.toString()
}
