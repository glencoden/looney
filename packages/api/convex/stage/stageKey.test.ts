import { expect, test } from 'vitest'
import { api } from '../_generated/api'
import { expectRefusal } from '../lib/test.setup'
import { seedStage } from './test.setup'

const { list, create, revoke } = api.stage.stageKey
const { readOrganization } = api.stage.screen

test('a key is shown once and stored as a hash', async () => {
    const { t, organizationId, admin, stageKey } = await seedStage()
    const rows = await t.run((ctx) => ctx.db.query('stage_key').collect())

    expect(stageKey).toMatch(/^[0-9a-f]{48}$/)
    expect(JSON.stringify(rows)).not.toContain(stageKey)
    expect(await admin.as.query(list, { organizationId })).toEqual([
        {
            _id: expect.any(String),
            name: 'Stage left',
            createdAt: expect.any(Number),
            lastUsedAt: null,
        },
    ])
})

test('only an admin deals with keys', async () => {
    const { organizationId, admin, member } = await seedStage()
    const [key] = await admin.as.query(list, { organizationId })

    await expectRefusal(member.as.query(list, { organizationId }), 'ADMIN_ONLY')
    await expectRefusal(
        member.as.mutation(create, { organizationId, name: 'X' }),
        'ADMIN_ONLY'
    )
    await expectRefusal(
        member.as.mutation(revoke, { organizationId, stageKeyId: key!._id }),
        'ADMIN_ONLY'
    )
    await expectRefusal(
        admin.as.mutation(create, { organizationId, name: ' ' }),
        'TEXT_REQUIRED'
    )
})

test('a revoked key opens nothing', async () => {
    const { t, organizationId, admin, stageKey, upload } = await seedStage()
    const [key] = await admin.as.query(list, { organizationId })
    const ids = { organizationId, stageKeyId: key!._id }

    expect(await t.query(readOrganization, { stageKey })).toMatchObject({
        name: 'band',
    })
    await admin.as.mutation(revoke, ids)

    await expectRefusal(
        t.query(readOrganization, { stageKey }),
        'STAGE_KEY_UNKNOWN'
    )
    await expectRefusal(upload(null, []), 'STAGE_KEY_UNKNOWN')
    await expectRefusal(admin.as.mutation(revoke, ids), 'NOT_FOUND')
    expect(await admin.as.query(list, { organizationId })).toEqual([])
})

test('a key of another organization is not there to revoke', async () => {
    const { t, organizationId, admin } = await seedStage()
    const other = await seedStage(t, 'other')
    const [theirs] = await other.admin.as.query(list, {
        organizationId: other.organizationId,
    })

    await expectRefusal(
        admin.as.mutation(revoke, { organizationId, stageKeyId: theirs!._id }),
        'NOT_FOUND'
    )
})
