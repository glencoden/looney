import type { FunctionArgs } from 'convex/server'
import { components } from '../_generated/api'
import type { MutationCtx } from '../_generated/server'

type DeleteInput = FunctionArgs<
    typeof components.betterAuth.adapter.deleteMany
>['input']

const FIRST_PAGE = { numItems: 100, cursor: null }

async function deleteAll(ctx: MutationCtx, input: DeleteInput) {
    let count: number

    do {
        ;({ count } = await ctx.runMutation(
            components.betterAuth.adapter.deleteMany,
            { input, paginationOpts: FIRST_PAGE }
        ))
    } while (count > 0)
}

/**
 * Removes the Better Auth user with everything hanging off it. The app's
 * `user` row must go in the same transaction: only the creation of an auth
 * user writes one, so an auth user left without it could never sign in again.
 */
export async function deleteAuthIdentity(ctx: MutationCtx, email: string) {
    const authUsers = await ctx.runQuery(
        components.betterAuth.adapter.findMany,
        {
            model: 'user',
            where: [{ field: 'email', value: email }],
            paginationOpts: FIRST_PAGE,
        }
    )

    for (const { _id } of authUsers.page) {
        await deleteAll(ctx, {
            model: 'session',
            where: [{ field: 'userId', value: _id }],
        })
        await deleteAll(ctx, {
            model: 'account',
            where: [{ field: 'userId', value: _id }],
        })
        await deleteAll(ctx, {
            model: 'user',
            where: [{ field: '_id', value: _id }],
        })
    }

    await deleteAll(ctx, {
        model: 'verification',
        where: [{ field: 'identifier', value: `sign-in-otp-${email}` }],
    })
}
