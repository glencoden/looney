'use client'

import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import { BackLink, PageHeader, RowsPending } from '../../../shared/ui'
import { useBotTurn } from '../model/bot-turns'
import { BotTurnCard } from './BotTurnCard'

type BotTurnDetailProps = {
    /** As the address carries it. */
    botTurnId: string
    Link: AppLink
    /** Shown to a member who is not an admin, and for an unknown turn. */
    missing: ReactNode
}

/** One turn on its own, for a link from what it changed. */
export function BotTurnDetail(props: BotTurnDetailProps) {
    const { role } = useMembership()

    return role === 'admin' ? <Turn {...props} /> : props.missing
}

function Turn({ botTurnId, Link, missing }: BotTurnDetailProps) {
    const { organization } = useMembership()
    const turn = useBotTurn(botTurnId)

    if (turn === null) {
        return missing
    }

    return (
        <div className="max-w-3xl">
            <BackLink
                href={`/${organization.slug}/chat`}
                label="Chat activity"
                Link={Link}
            />
            <PageHeader title="What the bot read" />
            <div className="paper-sheet">
                {turn ? (
                    <BotTurnCard turn={turn} Link={Link} />
                ) : (
                    <RowsPending count={4} />
                )}
            </div>
        </div>
    )
}
