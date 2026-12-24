import {
    MEMBERSHIP_INVITATION_STATUSES,
    MEMBERSHIP_ROLES,
} from '@looney/domain/organization'
import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const membershipRole = v.union(
    ...MEMBERSHIP_ROLES.map((role) => v.literal(role))
)

export const organizationTables = {
    organization: defineTable({
        name: v.string(),
        slug: v.string(),
        /** Ends the join links printed for the old product. */
        legacyJoinSecret: v.optional(v.string()),
        /** The setlist whose songs the website lists. */
        websiteSetlistId: v.optional(v.id('setlist')),
    })
        .index('by_slug', ['slug'])
        .index('by_legacyJoinSecret', ['legacyJoinSecret']),

    membership: defineTable({
        organizationId: v.id('organization'),
        userId: v.id('user'),
        role: membershipRole,
    })
        .index('by_userId', ['userId'])
        .index('by_organizationId_and_userId', ['organizationId', 'userId']),
    // Accepting one makes its person a `member`, never an admin.
    membership_invitation: defineTable({
        organizationId: v.id('organization'),
        email: v.string(),
        secret: v.string(),
        expiresAt: v.number(),
        status: v.union(
            ...MEMBERSHIP_INVITATION_STATUSES.map((status) => v.literal(status))
        ),
        invitedByUserId: v.id('user'),
    })
        .index('by_secret', ['secret'])
        .index('by_email', ['email'])
        .index('by_invitedByUserId', ['invitedByUserId'])
        .index('by_organizationId_and_status_and_email', [
            'organizationId',
            'status',
            'email',
        ]),
    slot_definition: defineTable({
        organizationId: v.id('organization'),
        name: v.string(),
        position: v.number(),
        archivedAt: v.optional(v.number()),
    }).index('by_organizationId_and_archivedAt_and_position', [
        'organizationId',
        'archivedAt',
        'position',
    ]),
}
