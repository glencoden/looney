'use client'

import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { PlaylistIcon, PlusIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { useLastChosen, type AppLink } from '../../../shared/navigation'
import {
    EmptyState,
    ListDetail,
    PageHeader,
    RowsPending,
} from '../../../shared/ui'
import { songCount } from '../lib/song-count'
import { useSetlists } from '../model/setlists'

/** The list of setlists, beside the screen of the one that is chosen. */
export function Setlists({
    chosen,
    Link,
    children,
}: {
    /** The address below the list: a setlist's id, `new`, or null at the list. */
    chosen: string | null
    Link: AppLink
    children: ReactNode
}) {
    const { organization, role } = useMembership()
    const setlists = useSetlists()
    const lastChosen = useLastChosen(chosen)
    const base = `/${organization.slug}/setlists`
    const newSetlist = role === 'admin' && (
        <Link
            href={`${base}/new`}
            className={buttonVariants({ variant: 'accent' })}
        >
            <PlusIcon weight="bold" />
            New setlist
        </Link>
    )

    if (setlists?.length === 0 && chosen === null) {
        return (
            <>
                <PageHeader title="Setlists" />
                <EmptyState
                    icon={PlaylistIcon}
                    line="No setlists yet"
                    action={newSetlist}
                />
            </>
        )
    }

    return (
        <ListDetail
            isListShown={chosen === null}
            idle="Choose a setlist"
            header={<PageHeader title="Setlists" actions={newSetlist} />}
            list={
                setlists ? (
                    <ul className="divide-y divide-black/15">
                        {setlists.map(
                            ({
                                _id,
                                title,
                                isPublic,
                                isOnWebsite,
                                songIds,
                            }) => (
                                <li
                                    key={_id}
                                    data-last-chosen={
                                        _id === lastChosen || undefined
                                    }
                                >
                                    <Link
                                        href={`${base}/${_id}`}
                                        aria-current={
                                            _id === chosen ? 'page' : undefined
                                        }
                                        className={cn(
                                            'flex min-h-15 touch-manipulation items-center px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-yellow-300',
                                            _id === chosen
                                                ? 'bg-accent'
                                                : 'hover:bg-black/5'
                                        )}
                                    >
                                        <span className="min-w-0 group-data-pending/link:animate-pulse">
                                            <Text
                                                as="span"
                                                variant="support"
                                                strong
                                                className="block break-words"
                                            >
                                                {title}
                                            </Text>
                                            <Text
                                                as="span"
                                                variant="meta"
                                                className="block opacity-75"
                                            >
                                                {songCount(songIds.length)}
                                                {isPublic && ' · public'}
                                                {isOnWebsite &&
                                                    ' · on the website'}
                                            </Text>
                                        </span>
                                    </Link>
                                </li>
                            )
                        )}
                    </ul>
                ) : (
                    <RowsPending count={6} />
                )
            }
        >
            {children}
        </ListDetail>
    )
}
