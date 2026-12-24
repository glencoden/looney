import { MEMBERSHIP_ROLES } from '@looney/domain/organization'
import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const membershipRole = v.union(
    ...MEMBERSHIP_ROLES.map((role) => v.literal(role))
)

export const organizationTables = {
    organization: defineTable({
        name: v.string(),
        slug: v.string(),
    }).index('by_slug', ['slug']),

    membership: defineTable({
        organizationId: v.id('organization'),
        userId: v.id('user'),
        role: membershipRole,
    })
        .index('by_userId', ['userId'])
        .index('by_organizationId_and_userId', ['organizationId', 'userId']),
}
