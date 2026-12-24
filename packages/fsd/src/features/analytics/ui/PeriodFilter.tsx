import { isCalendarDay } from '@looney/domain/calendar-day'
import { Field, FieldLabel } from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@looney/ui/components/select'
import { useId, useState } from 'react'
import { useToday } from '../../../shared/calendar'
import { periodChoices, type Period } from '../lib/period'

export function PeriodFilter({
    period,
    onChange,
}: {
    period: Period
    onChange: (period: Period) => void
}) {
    const id = useId()
    const choices = periodChoices(useToday())
    const chosen = choices.find(
        ({ from, to }) => from === period.from && to === period.to
    )

    return (
        <div className="grid grid-cols-2 gap-x-3 gap-y-3 sm:flex sm:flex-wrap">
            <Field className="col-span-2 sm:w-44">
                <FieldLabel htmlFor={id}>Period</FieldLabel>
                <Select
                    items={[...choices, { value: 'own', label: 'Own dates' }]}
                    value={chosen?.value ?? 'own'}
                    onValueChange={(value) => {
                        const choice = choices.find(
                            (one) => one.value === value
                        )

                        if (choice) {
                            onChange({ from: choice.from, to: choice.to })
                        }
                    }}
                >
                    <SelectTrigger id={id} className="w-full">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                        {choices.map(({ value, label }) => (
                            <SelectItem key={value} value={value}>
                                {label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </Field>
            <DayField
                label="From"
                day={period.from}
                max={period.to}
                onChange={(from) => onChange({ ...period, from })}
            />
            <DayField
                label="To"
                day={period.to}
                min={period.from}
                onChange={(to) => onChange({ ...period, to })}
            />
        </div>
    )
}

function DayField({
    label,
    day,
    min,
    max,
    onChange,
}: {
    label: string
    day: string | null
    min?: string | null
    max?: string | null
    onChange: (day: string | null) => void
}) {
    const id = useId()
    // What is being typed, which is no date yet between two keystrokes.
    const [draft, setDraft] = useState<string | null>(null)

    return (
        <Field className="sm:w-40">
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
                id={id}
                type="date"
                min={min ?? undefined}
                max={max ?? undefined}
                value={draft ?? day ?? ''}
                onChange={({ target: { value } }) => {
                    setDraft(value)

                    if (value === '' || isCalendarDay(value)) {
                        onChange(value || null)
                    }
                }}
                onBlur={() => setDraft(null)}
            />
        </Field>
    )
}
