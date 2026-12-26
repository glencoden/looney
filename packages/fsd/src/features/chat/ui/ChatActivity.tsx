'use client'

import { ChatCircleTextIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import {
    BackLink,
    EmptyState,
    PageHeader,
    RowsPending,
    ShowMore,
} from '../../../shared/ui'
import { TURNS_PAGE_SIZE, useBotTurns } from '../model/bot-turns'
import { BotTurnCard } from './BotTurnCard'

type ChatActivityProps = {
    Link: AppLink
    /** Shown to a member who is not an admin. */
    missing: ReactNode
}

/** The turns of the bot, the latest first. */
export function ChatActivity(props: ChatActivityProps) {
    const { role } = useMembership()

    return role === 'admin' ? <Turns Link={props.Link} /> : props.missing
}

function Turns({ Link }: { Link: AppLink }) {
    const { organization } = useMembership()
    const { results, status, loadMore } = useBotTurns()

    return (
        <div className="max-w-3xl">
            <BackLink
                href={`/${organization.slug}/settings`}
                label="Settings"
                Link={Link}
            />
            <PageHeader title="Chat activity" />
            <div className="flex flex-col gap-5">
                {status === 'LoadingFirstPage' ? (
                    <div className="paper-sheet">
                        <RowsPending />
                    </div>
                ) : results.length === 0 ? (
                    <EmptyState
                        icon={ChatCircleTextIcon}
                        line="The bot has read nothing yet"
                    />
                ) : (
                    <ol className="divide-y-2 divide-black paper-sheet">
                        {results.map((turn) => (
                            <li key={turn._id}>
                                <BotTurnCard turn={turn} Link={Link} />
                            </li>
                        ))}
                    </ol>
                )}
                <ShowMore
                    status={status}
                    onLoadMore={() => loadMore(TURNS_PAGE_SIZE)}
                />
            </div>
        </div>
    )
}
