import { publicQuery } from '../lib/functions'
import { listMembershipsOfUser } from '../organization/membershipModel'
import { getCurrentUser } from './userModel'

/** Null for a session whose person has no user row. */
export const me = publicQuery({
    args: {},
    handler: async (ctx) => {
        const user = await getCurrentUser(ctx)

        if (!user) {
            return null
        }

        const { _id, name, email, image } = user

        return {
            user: { _id, name, email, image },
            memberships: await listMembershipsOfUser(ctx, _id),
        }
    },
})
