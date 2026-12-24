import { Field, FieldLabel } from '@looney/ui/components/field'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@looney/ui/components/select'
import { useId } from 'react'

export type Choice<Value> = { value: Value | null; label: string }

export function ChoiceField<Value extends string>({
    label,
    choices,
    value,
    onValueChange,
    required = false,
}: {
    label: string
    /** The one with the value null stands for having chosen none. */
    choices: Choice<Value>[]
    value: Value | null
    onValueChange: (value: Value | null) => void
    required?: boolean
}) {
    const id = useId()

    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Select
                items={choices}
                value={value}
                required={required}
                onValueChange={onValueChange}
            >
                <SelectTrigger id={id}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                    {choices.map((choice) => (
                        <SelectItem
                            key={choice.value ?? 'none'}
                            value={choice.value}
                        >
                            {choice.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    )
}
