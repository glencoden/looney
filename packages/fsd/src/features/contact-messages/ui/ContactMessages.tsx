'use client'

import { api } from '@looney/api/convex'
import { Button } from '@looney/ui/components/button'
import { busy } from '@looney/ui/lib/busy'
import { EnvelopeSimpleIcon } from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { useMembership } from '../../../entities/membership'
import { ConfirmDialog, EmptyState, RowsPending } from '../../../shared/ui'
import {
    PAGE_SIZE,
    useContactMessages,
    type ContactMessage,
} from '../model/contact-messages'
import { ContactMessageRow } from './ContactMessageRow'

export function ContactMessages() {
    const { organization } = useMembership()
    const { results, status, loadMore } = useContactMessages()
    const remove = useMutation(api.site.contactMessage.remove)
    // Stays while the dialog closes.
    const [chosen, setChosen] = useState<ContactMessage | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    if (status === 'LoadingFirstPage') {
        return (
            <div className="max-w-3xl paper-sheet">
                <RowsPending />
            </div>
        )
    }

    return (
        <div className="flex max-w-3xl flex-col gap-5">
            {results.length === 0 && status === 'Exhausted' && (
                <EmptyState icon={EnvelopeSimpleIcon} line="No messages yet" />
            )}
            {results.length > 0 && (
                <ul className="divide-y-2 divide-black paper-sheet">
                    {results.map((message) => (
                        <ContactMessageRow
                            key={message._id}
                            message={message}
                            onDelete={() => {
                                setChosen(message)
                                setIsDeleting(true)
                            }}
                        />
                    ))}
                </ul>
            )}
            {(status === 'CanLoadMore' || status === 'LoadingMore') && (
                <Button
                    variant="outline"
                    className="self-start"
                    {...busy(status === 'LoadingMore')}
                    onClick={() => loadMore(PAGE_SIZE)}
                >
                    Show more
                </Button>
            )}
            {chosen && (
                <ConfirmDialog
                    open={isDeleting}
                    onOpenChange={setIsDeleting}
                    title={`Delete the message of ${chosen.name}?`}
                    confirmLabel="Delete"
                    onConfirm={() =>
                        remove({
                            organizationId: organization._id,
                            contactMessageId: chosen._id,
                        })
                    }
                />
            )}
        </div>
    )
}
