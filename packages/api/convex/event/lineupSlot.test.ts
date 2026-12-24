import { LINEUP_SLOT_NOTE } from '@looney/domain/event'
import { expect, test } from 'vitest'
import { api } from '../_generated/api'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    seedUser,
    type Test,
} from '../lib/test.setup'

const { update } = api.event.lineupSlot

/** An event with one slot, for drums. */
async function seedSlot(t: Test, slug?: string) {
    const band = await seedOrganization(t, slug)
    const { organizationId, admin, member } = band

    await admin.as.mutation(api.organization.slotDefinition.add, {
        organizationId,
        name: 'Drums',
        today: '2027-01-15',
    })

    const eventId = await member.as.mutation(api.event.event.create, {
        organizationId,
        title: 'Wedding',
        date: '2027-02-01',
        location: '',
    })
    const read = async () =>
        (await member.as.query(api.event.event.get, {
            organizationId,
            eventId,
        }))!.lineup[0]!

    return { ...band, read, lineupSlotId: (await read())._id }
}

test('names a member, a note and duties, each on its own', async () => {
    const { organizationId, member, admin, lineupSlotId, read } =
        await seedSlot(createTest())
    const change = (fields: object) =>
        member.as.mutation(update, { organizationId, lineupSlotId, ...fields })

    await change({ userId: admin.userId })
    await change({ note: ' Own kit ' })
    await change({ carryThere: true, carryBack: true })
    await change({ carryBack: false })

    expect(await read()).toMatchObject({
        person: { _id: admin.userId, name: 'band-admin', isMember: true },
        note: 'Own kit',
        carryThere: true,
        setup: false,
        carryBack: false,
    })

    await change({ userId: null })
    expect(await read()).toMatchObject({ person: null, carryThere: true })
    await expectRefusal(
        change({ note: 'x'.repeat(LINEUP_SLOT_NOTE.maxLength + 1) }),
        'TEXT_TOO_LONG'
    )
})

test('only a member of the organization can be picked', async () => {
    const t = createTest()
    const { organizationId, member, lineupSlotId } = await seedSlot(t)
    const { userId } = await seedUser(t, 'stranger')

    await expectRefusal(
        member.as.mutation(update, { organizationId, lineupSlotId, userId }),
        'NOT_A_MEMBER'
    )
})

test('someone who left stays named, but not as a member', async () => {
    const { organizationId, member, admin, lineupSlotId, read } =
        await seedSlot(createTest())

    await admin.as.mutation(update, {
        organizationId,
        lineupSlotId,
        userId: admin.userId,
    })
    await admin.as.mutation(api.organization.membership.changeRole, {
        organizationId,
        userId: member.userId,
        role: 'admin',
    })
    await admin.as.mutation(api.organization.membership.leave, {
        organizationId,
    })

    expect((await read()).person).toMatchObject({
        _id: admin.userId,
        isMember: false,
    })
})

test('another organization changes no lineup', async () => {
    const t = createTest()
    const { lineupSlotId } = await seedSlot(t)
    const { organizationId, admin } = await seedSlot(t, 'other')

    await expectRefusal(
        admin.as.mutation(update, { organizationId, lineupSlotId, note: 'X' }),
        'NOT_FOUND'
    )
})
