'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
    CONTACT_BOUNDS,
    CONTACT_FIELDS,
    contactErrors,
    refusalErrors,
    type ContactErrors,
    type ContactField,
    type ContactValues,
} from '../model/contact-form'
import { fill, type ContactFormCopy } from '../model/content'

const CONTROL =
    'w-full min-w-0 appearance-none rounded-none border-2 border-black bg-white px-3 text-base text-black shadow-brutal-sm outline-none focus-visible:ring-2 focus-visible:ring-pink-600 aria-invalid:border-red-700 aria-invalid:ring-2 aria-invalid:ring-red-700/30'

const EMPTY: ContactValues = {
    name: '',
    email: '',
    eventDate: '',
    eventPlace: '',
    message: '',
}

const INPUTS: Record<
    Exclude<ContactField, 'message'>,
    { type: string; autoComplete: string; className?: string }
> = {
    name: { type: 'text', autoComplete: 'name' },
    email: { type: 'email', autoComplete: 'email' },
    eventDate: { type: 'date', autoComplete: 'off' },
    eventPlace: { type: 'text', autoComplete: 'off' },
}

type Sent = Pick<ContactValues, 'name'>

/**
 * The form posts to this site, which hands the message on. Sent, the sheet it
 * stands on becomes the confirmation.
 */
export function ContactForm({
    copy,
    action,
    fallbackEmail,
}: {
    copy: ContactFormCopy
    /** Where the message is posted, as JSON. */
    action: string
    fallbackEmail: string
}) {
    const id = useId()
    const openedAt = useRef(0)
    const confirmation = useRef<HTMLHeadingElement>(null)
    const [values, setValues] = useState(EMPTY)
    const [errors, setErrors] = useState<ContactErrors>({})
    const [isSending, setIsSending] = useState(false)
    const [sent, setSent] = useState<Sent | null>(null)

    useEffect(() => {
        openedAt.current = Date.now()
    }, [sent])

    useEffect(() => {
        confirmation.current?.focus()
    }, [sent])

    function change(field: ContactField, value: string) {
        const next = { ...values, [field]: value }

        setValues(next)

        // An error leaves as soon as it is mended, and none appears while typing.
        if (errors[field]) {
            setErrors({ ...errors, [field]: contactErrors(next)[field] })
        }
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const form = event.currentTarget
        const found = contactErrors(values)

        setErrors(found)

        const firstWrong = CONTACT_FIELDS.find((field) => found[field])

        if (firstWrong) {
            form.querySelector<HTMLElement>(`[name="${firstWrong}"]`)?.focus()

            return
        }

        setIsSending(true)

        try {
            const response = await fetch(action, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    ...values,
                    website: new FormData(form).get('website') ?? '',
                    filledInMs: Date.now() - openedAt.current,
                }),
            })

            if (response.ok) {
                setSent({ name: values.name.trim() })
                setValues(EMPTY)
            } else {
                const body: unknown = await response.json().catch(() => null)

                setErrors(
                    refusalErrors(
                        typeof body === 'object' && body && 'refusal' in body
                            ? body.refusal
                            : null
                    )
                )
            }
        } catch {
            setErrors({ form: 'failed' })
        } finally {
            setIsSending(false)
        }
    }

    if (sent) {
        return (
            <div
                role="status"
                className="flex min-h-96 flex-col items-start justify-center gap-5 border-4 border-black bg-lemon p-6 text-black shadow-brutal-lg motion-safe:animate-pop lg:p-10"
            >
                <h3
                    ref={confirmation}
                    tabIndex={-1}
                    className="font-display text-4xl leading-tight break-words text-pink-600 outline-none lg:text-6xl"
                >
                    {fill(copy.success.title, { name: sent.name })}
                </h3>
                <p className="text-lg font-semibold lg:text-xl">
                    {copy.success.text}
                </p>
                <button
                    type="button"
                    onClick={() => setSent(null)}
                    className="flex h-11 touch-manipulation items-center border-2 border-black bg-white px-4 text-sm font-semibold shadow-brutal outline-none focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-offset-2 pressed:translate-x-0.5 pressed:translate-y-0.5 pressed:bg-yellow-300 pressed:shadow-brutal-sm"
                >
                    {copy.success.again}
                </button>
            </div>
        )
    }

    function field(name: ContactField) {
        const error = errors[name]
        const bound = CONTACT_BOUNDS[name]
        const shared = {
            id: `${id}-${name}`,
            name,
            value: values[name],
            required: bound?.required,
            maxLength: bound?.maxLength,
            'aria-invalid': error ? true : undefined,
            'aria-describedby': error ? `${id}-${name}-error` : undefined,
        }

        return (
            <div
                className={
                    name === 'message' || name === 'name' || name === 'email'
                        ? 'sm:col-span-2'
                        : undefined
                }
            >
                <label
                    htmlFor={shared.id}
                    className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-semibold"
                >
                    {copy[name]}
                    {!bound?.required && (
                        <span className="text-xs font-normal text-blue-900">
                            {copy.optional}
                        </span>
                    )}
                </label>
                {name === 'message' ? (
                    <textarea
                        {...shared}
                        rows={5}
                        onChange={(event) => change(name, event.target.value)}
                        className={`${CONTROL} block field-sizing-content min-h-32 py-2`}
                    />
                ) : (
                    <input
                        {...shared}
                        {...INPUTS[name]}
                        onChange={(event) => change(name, event.target.value)}
                        className={`${CONTROL} h-12`}
                    />
                )}
                {error && (
                    <p
                        id={`${id}-${name}-error`}
                        className="mt-1.5 text-sm font-semibold text-red-700"
                    >
                        {copy.errors[error]}
                    </p>
                )}
            </div>
        )
    }

    return (
        <form
            noValidate
            onSubmit={submit}
            className="grid gap-x-4 gap-y-5 border-4 border-black bg-white p-5 text-black shadow-brutal-lg sm:grid-cols-2 lg:p-8"
        >
            {field('name')}
            {field('email')}
            {field('eventDate')}
            {field('eventPlace')}
            {field('message')}
            <div
                aria-hidden
                className="absolute -left-[200vw] size-px overflow-hidden"
            >
                <label htmlFor={`${id}-website`}>{copy.honeypot}</label>
                <input
                    id={`${id}-website`}
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                />
            </div>
            <div className="flex flex-col items-start gap-3 sm:col-span-2">
                <button
                    type="submit"
                    disabled={isSending}
                    aria-busy={isSending || undefined}
                    className="flex h-14 touch-manipulation items-center border-4 border-black bg-pink-600 px-8 text-lg font-semibold text-black uppercase shadow-brutal outline-none focus-visible:ring-2 focus-visible:ring-blue-800 focus-visible:ring-offset-2 aria-busy:animate-pulse pressed:translate-x-0.5 pressed:translate-y-0.5 pressed:bg-pink-500 pressed:shadow-brutal-sm"
                >
                    {copy.submit}
                </button>
                {errors.form && (
                    <p
                        role="alert"
                        className="text-sm font-semibold text-red-700"
                    >
                        {copy.errors[errors.form]}{' '}
                        {errors.form === 'failed' && (
                            <a
                                href={`mailto:${fallbackEmail}`}
                                className="underline underline-offset-2"
                            >
                                {fallbackEmail}
                            </a>
                        )}
                    </p>
                )}
            </div>
        </form>
    )
}
