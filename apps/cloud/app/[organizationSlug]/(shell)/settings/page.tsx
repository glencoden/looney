import { OrganizationSettings } from '@looney/fsd/features/organization-settings'
import type { Metadata } from 'next'
import ShellNotFound from '../not-found'

export const metadata: Metadata = { title: 'Settings' }

export default function SettingsPage() {
    return <OrganizationSettings missing={<ShellNotFound />} />
}
