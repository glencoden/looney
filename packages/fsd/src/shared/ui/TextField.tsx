import type { TextBound } from '@looney/domain/text-bound'
import { Field, FieldError, FieldLabel } from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import { useId, type ComponentProps } from 'react'

export function TextField({
    label,
    bound,
    error,
    ...props
}: Omit<
    ComponentProps<'input'>,
    'id' | 'maxLength' | 'required' | 'children'
> & {
    label: string
    bound: TextBound
    error?: string | null
}) {
    const id = useId()
    const errorId = `${id}-error`

    return (
        <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
                {...props}
                id={id}
                maxLength={bound.maxLength}
                required={bound.required}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
            />
            {error && <FieldError id={errorId}>{error}</FieldError>}
        </Field>
    )
}
