import { SCHEDULE_ITEM_TIME } from '@looney/domain/event'
import { expect, test } from 'vitest'
import { api } from '../_generated/api'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    type Test,
} from '../lib/test.setup'

const { add, update, move, remove } = api.event.scheduleItem

/** An event with the schedule items A, B and C. */
async function seedSchedule(t: Test = createTest(), slug?: string) {
    const { organizationId, member } = await seedOrganization(t, slug)
    const eventId = await member.as.mutation(api.event.event.create, {
        organizationId,
        title: 'Wedding',
        date: '2027-02-01',
        location: '',
    })

    for (const label of ['A', 'B', 'C']) {
        await member.as.mutation(add, {
            organizationId,
            eventId,
            time: '',
            label,
        })
    }

    const read = async () =>
        (await member.as.query(api.event.event.get, {
            organizationId,
            eventId,
        }))!.schedule

    return {
        organizationId,
        member,
        eventId,
        read,
        order: async () => (await read()).map(({ label }) => label).join(''),
        idOf: async (label: string) =>
            (await read()).find((item) => item.label === label)!._id,
    }
}

test('keeps the order it is given', async () => {
    const { organizationId, member, order, idOf } = await seedSchedule()

    async function put(label: string, before: string | null) {
        await member.as.mutation(move, {
            organizationId,
            scheduleItemId: await idOf(label),
            beforeItemId: before === null ? null : await idOf(before),
        })

        return order()
    }

    expect(await order()).toBe('ABC')
    expect(await put('C', 'A')).toBe('CAB')
    expect(await put('C', null)).toBe('ABC')

    await member.as.mutation(remove, {
        organizationId,
        scheduleItemId: await idOf('B'),
    })
    expect(await order()).toBe('AC')
})

test('time and label are free text, and only the label is required', async () => {
    const { organizationId, member, read, idOf } = await seedSchedule()
    const scheduleItemId = await idOf('A')
    const change = (time: string, label: string) =>
        member.as.mutation(update, {
            organizationId,
            scheduleItemId,
            time,
            label,
        })

    await change(' after dinner ', ' Soundcheck ')
    expect((await read())[0]).toMatchObject({
        time: 'after dinner',
        label: 'Soundcheck',
    })
    await expectRefusal(change('17:00', ' '), 'TEXT_REQUIRED')
    await expectRefusal(
        change('x'.repeat(SCHEDULE_ITEM_TIME.maxLength + 1), 'A'),
        'TEXT_TOO_LONG'
    )
})

test('another organization changes no schedule', async () => {
    const t = createTest()
    const { eventId, idOf } = await seedSchedule(t)
    const { organizationId, member } = await seedSchedule(t, 'other')
    const foreign = { organizationId, scheduleItemId: await idOf('A') }
    const item = { time: '', label: 'X' }

    for (const act of [
        member.as.mutation(add, { organizationId, eventId, ...item }),
        member.as.mutation(update, { ...foreign, ...item }),
        member.as.mutation(move, { ...foreign, beforeItemId: null }),
        member.as.mutation(remove, foreign),
    ]) {
        await expectRefusal(act, 'NOT_FOUND')
    }
})
