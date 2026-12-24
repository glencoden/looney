import { isCalendarDay } from '@looney/domain/calendar-day'
import type { Refusal, RefusalCode } from '@looney/domain/refusal'
import { boundText, type TextBound } from '@looney/domain/text-bound'
import { ConvexError } from 'convex/values'

export function refuse(code: RefusalCode, detail?: string): never {
    const refusal: Refusal = detail === undefined ? { code } : { code, detail }

    throw new ConvexError(refusal)
}

export function boundTextOrRefuse(value: string, bound: TextBound): string {
    const bounded = boundText(value, bound)

    return bounded.ok
        ? bounded.text
        : refuse(bounded.refusal.code, bounded.refusal.detail)
}

export function calendarDayOrRefuse(value: string): string {
    return isCalendarDay(value) ? value : refuse('DATE_INVALID')
}
