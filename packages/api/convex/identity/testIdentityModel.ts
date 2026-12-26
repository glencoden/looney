import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'

export async function getCode(ctx: QueryCtx, email: string) {
    return ctx.db
        .query('test_identity_code')
        .withIndex('by_email', (q) => q.eq('email', email))
        .unique()
}

export async function deleteCode(ctx: MutationCtx, email: string) {
    const row = await getCode(ctx, email)

    if (row) {
        await ctx.db.delete(row._id)
    }
}

export async function getLatestMail(ctx: QueryCtx, email: string) {
    return ctx.db
        .query('test_identity_mail')
        .withIndex('by_email', (q) => q.eq('email', email))
        .order('desc')
        .first()
}

export async function deleteMails(ctx: MutationCtx, email: string) {
    const mails = await ctx.db
        .query('test_identity_mail')
        .withIndex('by_email', (q) => q.eq('email', email))
        .collect()
    for (const mail of mails) {
        await ctx.db.delete(mail._id)
    }
}
