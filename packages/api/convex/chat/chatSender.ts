import { suggestPerson } from '@looney/domain/chat'
import { v } from 'convex/values'
import { adminMutation, adminQuery } from '../lib/functions'
import { listMembers } from '../organization/membershipModel'
import { listSenders, setSenderMember } from './chatSenderModel'

/** Those nobody has linked to a member come first, each group by name. */
export const list = adminQuery({
    args: {},
    handler: async (ctx) => {
        const organizationId = ctx.organization._id
        const senders = await listSenders(ctx, organizationId)
        const members = (await listMembers(ctx, organizationId)).map(
            ({ user }) => user
        )

        return senders
            .map(({ _id, name, externalId, userId }) => {
                const member = members.find((user) => user._id === userId)

                return {
                    _id,
                    name: name || externalId,
                    /** Null for one who has left the organization, too. */
                    userId: member?._id ?? null,
                    suggestedUserId: member
                        ? null
                        : (suggestPerson(name, members)?._id ?? null),
                }
            })
            .sort(
                (a, b) =>
                    Number(a.userId !== null) - Number(b.userId !== null) ||
                    a.name.localeCompare(b.name)
            )
    },
})

export const setMember = adminMutation({
    args: {
        chatSenderId: v.id('chat_sender'),
        userId: v.union(v.id('user'), v.null()),
    },
    handler: async (ctx, { chatSenderId, userId }) => {
        await setSenderMember(ctx, ctx.organization._id, chatSenderId, userId)
    },
})
