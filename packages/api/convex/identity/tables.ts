import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const identityTables = {
    // The app row for a person. `authId` is the Better Auth user id and is
    // absent on a row seeded before its person first signed in; the first
    // sign-in with the same address links it.
    user: defineTable({
        authId: v.optional(v.string()),
        email: v.string(),
        name: v.string(),
        image: v.optional(v.string()),
    })
        .index('by_authId', ['authId'])
        .index('by_email', ['email']),

    test_identity_code: defineTable({
        email: v.string(),
        code: v.string(),
    }).index('by_email', ['email']),
    test_identity_mail: defineTable({
        email: v.string(),
        subject: v.string(),
        text: v.string(),
    }).index('by_email', ['email']),
}
