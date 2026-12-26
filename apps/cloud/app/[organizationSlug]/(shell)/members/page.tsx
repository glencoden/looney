import { ChatSenders } from '@looney/fsd/features/chat'
import { OrganizationMembers } from '@looney/fsd/features/organization-members'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Members' }

export default function MembersPage() {
    return (
        <OrganizationMembers>
            <ChatSenders />
        </OrganizationMembers>
    )
}
