import { SLOT_DEFINITION_NAME } from '@looney/domain/organization'
import { expect, test } from 'vitest'
import { api, internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    type Test,
} from '../lib/test.setup'

const { list, add, rename, move, archive } = api.organization.slotDefinition

const TODAY = '2027-01-15'

async function seedBand(t: Test, slug?: string) {
    const { organizationId, admin, member } = await seedOrganization(t, slug)

    for (const name of ['Drums', 'Guitar', 'Bass']) {
        await admin.as.mutation(add, { organizationId, name, today: TODAY })
    }

    const read = () => member.as.query(list, { organizationId })

    return {
        organizationId,
        admin,
        member,
        names: async () => (await read()).map(({ name }) => name),
        idOf: async (name: string) =>
            (await read()).find((definition) => definition.name === name)!._id,
    }
}

test('moves one step at a time, and stops at the ends', async () => {
    const { organizationId, admin, names, idOf } = await seedBand(createTest())
    const bass = await idOf('Bass')

    async function step(
        slotDefinitionId: Id<'slot_definition'>,
        direction: 'up' | 'down'
    ) {
        await admin.as.mutation(move, {
            organizationId,
            slotDefinitionId,
            direction,
        })

        return names()
    }

    expect(await step(bass, 'up')).toEqual(['Drums', 'Bass', 'Guitar'])
    expect(await step(bass, 'up')).toEqual(['Bass', 'Drums', 'Guitar'])
    expect(await step(bass, 'up')).toEqual(['Bass', 'Drums', 'Guitar'])
    expect(await step(bass, 'down')).toEqual(['Drums', 'Bass', 'Guitar'])
})

test('a name is taken once', async () => {
    const { organizationId, admin, names, idOf } = await seedBand(createTest())
    const slotDefinitionId = await idOf('Drums')

    await expectRefusal(
        admin.as.mutation(add, {
            organizationId,
            name: ' drums',
            today: TODAY,
        }),
        'NAME_TAKEN'
    )
    await expectRefusal(
        admin.as.mutation(rename, {
            organizationId,
            slotDefinitionId,
            name: 'BASS',
        }),
        'NAME_TAKEN'
    )
    await admin.as.mutation(rename, {
        organizationId,
        slotDefinitionId,
        name: 'DRUMS',
    })

    expect(await names()).toEqual(['DRUMS', 'Guitar', 'Bass'])
})

test('refuses a name out of bounds', async () => {
    const { organizationId, admin, idOf } = await seedBand(createTest())
    const slotDefinitionId = await idOf('Drums')
    const tooLong = 'x'.repeat(SLOT_DEFINITION_NAME.maxLength + 1)

    await expectRefusal(
        admin.as.mutation(add, { organizationId, name: ' ', today: TODAY }),
        'TEXT_REQUIRED'
    )
    await expectRefusal(
        admin.as.mutation(rename, {
            organizationId,
            slotDefinitionId,
            name: tooLong,
        }),
        'TEXT_TOO_LONG'
    )
})

test('an archived one is gone from the list until its name is added again', async () => {
    const { organizationId, admin, names, idOf } = await seedBand(createTest())
    const slotDefinitionId = await idOf('Drums')

    await admin.as.mutation(archive, { organizationId, slotDefinitionId })
    expect(await names()).toEqual(['Guitar', 'Bass'])
    await expectRefusal(
        admin.as.mutation(archive, { organizationId, slotDefinitionId }),
        'NOT_FOUND'
    )

    await admin.as.mutation(add, {
        organizationId,
        name: 'drums',
        today: TODAY,
    })
    expect(await names()).toEqual(['Guitar', 'Bass', 'drums'])
    expect(await idOf('drums')).toBe(slotDefinitionId)
})

test('only an admin of that organization changes them', async () => {
    const t = createTest()
    const { organizationId, member, idOf } = await seedBand(t)
    const other = await seedBand(t, 'other')
    const slotDefinitionId = await idOf('Drums')

    await expectRefusal(
        member.as.mutation(add, { organizationId, name: 'Keys', today: TODAY }),
        'ADMIN_ONLY'
    )

    const foreign = { organizationId: other.organizationId, slotDefinitionId }

    await expectRefusal(other.admin.as.mutation(archive, foreign), 'NOT_FOUND')
    await expectRefusal(
        other.admin.as.mutation(rename, { ...foreign, name: 'Keys' }),
        'NOT_FOUND'
    )
    await expectRefusal(
        other.admin.as.mutation(move, { ...foreign, direction: 'up' }),
        'NOT_FOUND'
    )
})

test('seeding twice adds nothing twice', async () => {
    const t = createTest()
    const { organizationId, member } = await seedOrganization(t)
    const args = {
        organizationSlug: 'band',
        names: ['Drums', 'Host'],
        today: TODAY,
    }

    await t.mutation(internal.organization.slotDefinition.seed, args)
    await t.mutation(internal.organization.slotDefinition.seed, args)

    expect(await member.as.query(list, { organizationId })).toMatchObject([
        { name: 'Drums' },
        { name: 'Host' },
    ])
})
