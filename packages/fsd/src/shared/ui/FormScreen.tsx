'use client'

import { Button, buttonVariants } from '@looney/ui/components/button'
import { busy } from '@looney/ui/lib/busy'
import type { FormEvent, ReactNode } from 'react'
import { useAct } from '../convex'
import type { AppLink } from '../navigation'
import { PageHeader } from './PageHeader'
import { Refusal } from './Refusal'

/** A screen that is one form, such as the one that creates a song. */
export function FormScreen<Saved>({
    title,
    submitLabel = 'Create',
    cancelHref,
    Link,
    className,
    save,
    onSaved,
    children,
}: {
    title: string
    submitLabel?: string
    cancelHref: string
    Link: AppLink
    className?: string
    save: () => Promise<Saved>
    /** Gets what `save` resolved to. */
    onSaved: (saved: Saved) => void
    children: ReactNode
}) {
    const { run, isPending, error, dismissError } = useAct()

    async function submit(event: FormEvent) {
        event.preventDefault()

        const saved: Saved[] = []

        if (await run(async () => saved.push(await save()))) {
            saved.forEach(onSaved)
        }
    }

    return (
        <form className={className} onSubmit={submit} onChange={dismissError}>
            <PageHeader
                title={title}
                actions={
                    <>
                        <Link
                            href={cancelHref}
                            className={buttonVariants({ variant: 'outline' })}
                        >
                            Cancel
                        </Link>
                        <Button
                            type="submit"
                            variant="accent"
                            {...busy(isPending)}
                        >
                            {submitLabel}
                        </Button>
                    </>
                }
            />
            <div className="flex flex-col gap-5">
                <Refusal error={error} />
                {children}
            </div>
        </form>
    )
}
