import type { TextBound } from '@looney/domain/text-bound'
import { Field, FieldLabel } from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import { useId, type ComponentProps } from 'react'

export function TextField({
    label,
    bound,
    ...props
}: Omit<
    ComponentProps<'input'>,
    'id' | 'maxLength' | 'required' | 'children'
> & {
    label: string
    bound: TextBound
}) {
    const id = useId()

    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
                {...props}
                id={id}
                maxLength={bound.maxLength}
                required={bound.required}
            />
        </Field>
    )
}
