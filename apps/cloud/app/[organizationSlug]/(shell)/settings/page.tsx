import { AppLink } from '@/lib/AppLink'
import { ChatSettings } from '@looney/fsd/features/chat'
import { OrganizationSettings } from '@looney/fsd/features/organization-settings'
import type { Metadata } from 'next'
import ShellNotFound from '../not-found'

export const metadata: Metadata = { title: 'Settings' }

export default function SettingsPage() {
    return (
        <OrganizationSettings
            missing={<ShellNotFound />}
            stageAppUrl={process.env.NEXT_PUBLIC_STAGE_APP_URL || null}
        >
            <ChatSettings Link={AppLink} />
        </OrganizationSettings>
    )
}
