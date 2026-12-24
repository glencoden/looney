'use client'

import type { TextBound } from '@looney/domain/text-bound'
import { Button } from '@looney/ui/components/button'
import { Input } from '@looney/ui/components/input'
import { Text } from '@looney/ui/components/text'
import { Textarea } from '@looney/ui/components/textarea'
import { cn } from '@looney/ui/lib/utils'
import { PencilSimpleIcon } from '@phosphor-icons/react'
import {
    useId,
    useState,
    type ComponentProps,
    type KeyboardEvent,
    type ReactNode,
} from 'react'
import { useAct } from '../convex'
import { Refusal } from './Refusal'

/**
 * A text that turns into its field where it stands. Leaving the field saves,
 * Escape does not. A save that fails opens the field again with what was typed.
 */
export function EditableText({
    label,
    isLabelShown = true,
    value,
    bound,
    placeholder,
    multiline = false,
    inputMode,
    linked,
    textClassName,
    className,
    onSave,
}: {
    label: string
    isLabelShown?: boolean
    value: string
    bound: TextBound
    /** Stands in the empty field. */
    placeholder?: string
    multiline?: boolean
    inputMode?: ComponentProps<'input'>['inputMode']
    /** The value with links in it. Then only the pencil opens the field. */
    linked?: ReactNode
    textClassName?: string
    className?: string
    onSave: (value: string) => Promise<unknown>
}) {
    const { run, error, dismissError } = useAct()
    // Null while nothing is being edited.
    const [draft, setDraft] = useState<string | null>(null)
    const [wasLeftByKey, setWasLeftByKey] = useState(false)
    const labelId = useId()

    async function save() {
        const next = draft?.trim()

        setDraft(null)

        if (
            next === undefined ||
            next === value ||
            (bound.required && next === '')
        ) {
            return
        }

        if (!(await run(() => onSave(next)))) {
            setDraft(next)
        }
    }

    function open() {
        dismissError()
        setWasLeftByKey(false)
        setDraft(value)
    }

    function handleKey(
        event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
    ) {
        const isDone =
            event.key === 'Enter' &&
            !event.nativeEvent.isComposing &&
            (!multiline || event.metaKey || event.ctrlKey)

        if (isDone) {
            event.preventDefault()
            setWasLeftByKey(true)
            event.currentTarget.blur()
        }

        if (event.key === 'Escape') {
            dismissError()
            setWasLeftByKey(true)
            setDraft(null)
        }
    }

    const heading = (
        <Text
            as="span"
            variant="meta"
            muted
            id={labelId}
            className={isLabelShown ? 'block' : 'sr-only'}
        >
            {label}
        </Text>
    )
    const row = cn('px-4 py-2.5', className)

    if (draft !== null) {
        const field = {
            'aria-labelledby': labelId,
            autoFocus: true,
            autoComplete: 'off',
            maxLength: bound.maxLength,
            placeholder,
            value: draft,
            onBlur: save,
            onKeyDown: handleKey,
        }

        return (
            <div className={cn(row, 'flex flex-col gap-1.5')}>
                {heading}
                {multiline ? (
                    <Textarea
                        {...field}
                        onChange={(event) => setDraft(event.target.value)}
                    />
                ) : (
                    <Input
                        {...field}
                        inputMode={inputMode}
                        enterKeyHint="done"
                        onChange={(event) => setDraft(event.target.value)}
                    />
                )}
                <Refusal error={error} />
            </div>
        )
    }

    const text = cn(
        'block text-base leading-snug font-medium break-words whitespace-pre-line',
        textClassName
    )

    if (linked && value !== '') {
        return (
            <div className={cn(row, 'flex items-center gap-1 pr-1')}>
                <div className="min-w-0 flex-1">
                    {heading}
                    <span className={text}>{linked}</span>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${label}`}
                    className="-my-1"
                    autoFocus={wasLeftByKey}
                    onClick={open}
                >
                    <PencilSimpleIcon weight="bold" className="opacity-60" />
                </Button>
            </div>
        )
    }

    return (
        <button
            type="button"
            autoFocus={wasLeftByKey}
            className={cn(
                'flex min-h-11 w-full touch-manipulation items-center gap-3 text-left outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-yellow-300 active:text-black',
                row
            )}
            onClick={open}
        >
            <span className="min-w-0 flex-1">
                {value === '' && !isLabelShown ? null : heading}
                {value === '' ? (
                    <span className="block text-sm font-medium text-muted-foreground italic">
                        {isLabelShown ? 'Add' : `Add ${label.toLowerCase()}`}
                    </span>
                ) : (
                    <span className={text}>{value}</span>
                )}
            </span>
            <PencilSimpleIcon
                aria-hidden
                weight="bold"
                className="mr-0.5 size-4 shrink-0 opacity-60"
            />
        </button>
    )
}
