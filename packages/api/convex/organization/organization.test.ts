import { expect, test } from 'vitest'
import { api } from '../_generated/api'
import { createTest, expectRefusal, seedOrganization } from '../lib/test.setup'

const { rename } = api.organization.organization

test('an admin renames the organization within bounds', async () => {
    const t = createTest()
    const { organizationId, admin, member } = await seedOrganization(t)

    await admin.as.mutation(rename, { organizationId, name: ' Ada’s band ' })
    await expectRefusal(
        admin.as.mutation(rename, { organizationId, name: ' ' }),
        'TEXT_REQUIRED'
    )
    await expectRefusal(
        member.as.mutation(rename, { organizationId, name: 'Mine' }),
        'ADMIN_ONLY'
    )

    expect(await t.run((ctx) => ctx.db.get(organizationId))).toMatchObject({
        name: 'Ada’s band',
        slug: 'band',
    })
})
