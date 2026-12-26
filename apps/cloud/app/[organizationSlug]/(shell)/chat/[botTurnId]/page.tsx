'use client'

import { AppLink } from '@/lib/AppLink'
import { BotTurnDetail } from '@looney/fsd/features/chat'
import { useParams } from 'next/navigation'
import ShellNotFound from '../../not-found'

export default function BotTurnPage() {
    const { botTurnId } = useParams<{ botTurnId: string }>()

    return (
        <BotTurnDetail
            key={botTurnId}
            botTurnId={botTurnId}
            Link={AppLink}
            missing={<ShellNotFound />}
        />
    )
}
