'use client'

import { DragDropProvider } from '@dnd-kit/react'
import type { Id } from '@looney/api/convex/dataModel'
import { Skeleton } from '@looney/ui/components/skeleton'
import { HandshakeIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useAct } from '../../../shared/convex'
import {
    ConfirmDialog,
    EmptyState,
    moveFromDrop,
    Refusal,
} from '../../../shared/ui'
import {
    useReferenceActs,
    useReferences,
    type Reference,
} from '../model/references'
import { AddReference } from './AddReference'
import { ReferenceCard } from './ReferenceCard'

const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4 xl:grid-cols-4'

/** The logos in the website's order, which dragging them changes. */
export function References() {
    const references = useReferences()
    const { move, remove } = useReferenceActs()
    const { run, error } = useAct()
    const [addedId, setAddedId] = useState<Id<'reference'> | null>(null)
    // Stays while the dialog closes.
    const [chosen, setChosen] = useState<Reference | null>(null)
    const [isRemoving, setIsRemoving] = useState(false)

    if (!references) {
        return <ReferencesPending />
    }

    const add = <AddReference onAdded={setAddedId} />

    return (
        <div className="flex flex-col gap-5">
            {references.length === 0 ? (
                <EmptyState
                    icon={HandshakeIcon}
                    line="No references yet"
                    action={add}
                />
            ) : (
                <div>{add}</div>
            )}
            <Refusal error={error} />
            <DragDropProvider
                onDragEnd={(event) => {
                    const drop = moveFromDrop(
                        references.map(({ _id }) => _id),
                        event
                    )

                    if (drop) {
                        void run(() => move(drop.moved, drop.before))
                    }
                }}
            >
                <ol hidden={references.length === 0} className={GRID}>
                    {references.map((reference, index) => (
                        <ReferenceCard
                            key={reference._id}
                            reference={reference}
                            index={index}
                            isJustAdded={reference._id === addedId}
                            onRemove={() => {
                                setChosen(reference)
                                setIsRemoving(true)
                            }}
                        />
                    ))}
                </ol>
            </DragDropProvider>
            {chosen && (
                <ConfirmDialog
                    open={isRemoving}
                    onOpenChange={setIsRemoving}
                    title={`Remove ${chosen.name}?`}
                    confirmLabel="Remove"
                    onConfirm={() => remove(chosen._id)}
                />
            )}
        </div>
    )
}

function ReferencesPending() {
    return (
        <div aria-busy className="flex flex-col gap-5">
            <Skeleton className="h-11 w-40" />
            <div className={GRID}>
                {Array.from({ length: 12 }, (_, index) => (
                    <div key={index} className="paper-sheet">
                        <div className="aspect-3/2 bg-black" />
                        <div className="flex h-34 flex-col gap-6 border-t-2 border-black px-3 py-4">
                            <Skeleton className="h-3.5 w-3/5" />
                            <Skeleton className="h-3.5 w-4/5" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
