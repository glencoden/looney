import { EVENT_TEXT_BOUNDS } from '@looney/domain/event'
import { expect, test } from 'vitest'
import { api } from '../_generated/api'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    type Test,
} from '../lib/test.setup'

const {
    create,
    get,
    listUpcoming,
    listPast,
    listPublic,
    update,
    setCancelled,
    remove,
} = api.event.event
const slotDefinition = api.organization.slotDefinition

const TODAY = '2027-01-15'

async function seedBand(t: Test = createTest(), slug?: string) {
    const band = await seedOrganization(t, slug)
    const { organizationId, admin, member } = band

    for (const name of ['Drums', 'Guitar']) {
        await admin.as.mutation(slotDefinition.add, {
            organizationId,
            name,
            today: TODAY,
        })
    }

    return {
        ...band,
        plan: (date: string, title = date) =>
            member.as.mutation(create, {
                organizationId,
                title,
                date,
                location: ' Alte Halle ',
            }),
        read: (eventId: string) =>
            member.as.query(get, { organizationId, eventId }),
        slotsOf: async (eventId: string) =>
            (await member.as.query(get, {
                organizationId,
                eventId,
            }))!.lineup.map(({ name }) => name),
        upcoming: () =>
            member.as.query(listUpcoming, { organizationId, today: TODAY }),
    }
}

test('a member creates an event with one open slot per slot definition', async () => {
    const { plan, read } = await seedBand()
    const event = await read(await plan('2027-02-01', ' Wedding '))
    const slot = {
        person: null,
        note: '',
        definitionArchivedAt: null,
        carryThere: false,
        setup: false,
        carryBack: false,
    }

    expect(event).toMatchObject({
        title: 'Wedding',
        location: 'Alte Halle',
        isPublic: false,
        isCancelled: false,
        schedule: [],
        lineup: [
            { ...slot, name: 'Drums' },
            { ...slot, name: 'Guitar' },
        ],
    })
})

test('an event is upcoming through its own day', async () => {
    const { organizationId, member, plan, upcoming } = await seedBand()

    for (const date of [
        '2027-03-01',
        '2027-01-15',
        '2027-01-14',
        '2026-12-01',
    ]) {
        await plan(date)
    }

    const past = await member.as.query(listPast, {
        organizationId,
        today: TODAY,
        paginationOpts: { numItems: 10, cursor: null },
    })

    expect((await upcoming()).map(({ date }) => date)).toEqual([
        '2027-01-15',
        '2027-03-01',
    ])
    expect(past.page.map(({ date }) => date)).toEqual([
        '2027-01-14',
        '2026-12-01',
    ])
})

test('changes only the fields given, and completes web addresses', async () => {
    const { organizationId, member, plan, read } = await seedBand()
    const eventId = await plan('2027-02-01', 'Wedding')

    await member.as.mutation(update, {
        organizationId,
        eventId,
        locationUrl: 'halle.de/anfahrt',
        fee: ' 800 plus travel ',
    })
    await member.as.mutation(update, {
        organizationId,
        eventId,
        isPublic: true,
    })

    expect(await read(eventId)).toMatchObject({
        title: 'Wedding',
        date: '2027-02-01',
        locationUrl: 'https://halle.de/anfahrt',
        fee: '800 plus travel',
        isPublic: true,
    })
})

test('refuses values out of bounds', async () => {
    const { organizationId, member, plan } = await seedBand()
    const eventId = await plan('2027-02-01')
    const change = (fields: object) =>
        member.as.mutation(update, { organizationId, eventId, ...fields })

    await expectRefusal(change({ title: ' ' }), 'TEXT_REQUIRED')
    await expectRefusal(
        change({ fee: 'x'.repeat(EVENT_TEXT_BOUNDS.fee.maxLength + 1) }),
        'TEXT_TOO_LONG'
    )
    await expectRefusal(change({ date: '2027-02-30' }), 'DATE_INVALID')
    await expectRefusal(
        change({ link: 'javascript:alert(1)' }),
        'WEB_ADDRESS_INVALID'
    )
    await expectRefusal(
        change({ link: `halle.de/${'x'.repeat(500)}` }),
        'TEXT_TOO_LONG'
    )
    await expectRefusal(plan('soon'), 'DATE_INVALID')
    await expectRefusal(plan('2027-02-01', ''), 'TEXT_REQUIRED')
    await expectRefusal(
        member.as.query(listUpcoming, { organizationId, today: 'now' }),
        'DATE_INVALID'
    )
})

test('only an admin cancels and deletes', async () => {
    const { organizationId, admin, member, plan, read } = await seedBand()
    const eventId = await plan('2027-02-01')
    const cancel = (by: typeof admin, isCancelled: boolean) =>
        by.as.mutation(setCancelled, { organizationId, eventId, isCancelled })

    await expectRefusal(cancel(member, true), 'ADMIN_ONLY')
    await expectRefusal(
        member.as.mutation(remove, { organizationId, eventId }),
        'ADMIN_ONLY'
    )

    await cancel(admin, true)
    expect(await read(eventId)).toMatchObject({ isCancelled: true })
    await cancel(admin, false)
    expect(await read(eventId)).toMatchObject({ isCancelled: false })
})

test('a deleted event is gone from every list, and nothing changes it', async () => {
    const t = createTest()
    const { organizationId, admin, member, plan, read, upcoming } =
        await seedBand(t)
    const eventId = await plan('2027-02-01')
    const ids = { organizationId, eventId }

    await member.as.mutation(update, { ...ids, isPublic: true })
    await member.as.mutation(api.event.scheduleItem.add, {
        ...ids,
        time: '17:00',
        label: 'Arrive',
    })

    const { schedule, lineup } = (await read(eventId))!

    await admin.as.mutation(remove, ids)

    expect(await read(eventId)).toBeNull()
    expect(await upcoming()).toEqual([])
    expect(
        await t.query(listPublic, { organizationSlug: 'band', today: TODAY })
    ).toEqual([])
    expect(
        (
            await member.as.query(listPast, {
                organizationId,
                today: '2028-01-01',
                paginationOpts: { numItems: 10, cursor: null },
            })
        ).page
    ).toEqual([])

    for (const act of [
        admin.as.mutation(remove, ids),
        member.as.mutation(update, { ...ids, title: 'X' }),
        member.as.mutation(api.event.scheduleItem.remove, {
            organizationId,
            scheduleItemId: schedule[0]!._id,
        }),
        member.as.mutation(api.event.lineupSlot.update, {
            organizationId,
            lineupSlotId: lineup[0]!._id,
            note: 'X',
        }),
    ]) {
        await expectRefusal(act, 'NOT_FOUND')
    }
})

test('another organization neither reads nor changes an event', async () => {
    const t = createTest()
    const { plan } = await seedBand(t)
    const other = await seedBand(t, 'other')
    const foreign = {
        organizationId: other.organizationId,
        eventId: await plan('2027-02-01'),
    }

    expect(await other.read(foreign.eventId)).toBeNull()
    expect(await other.read('no-id')).toBeNull()
    expect(await other.upcoming()).toEqual([])

    for (const act of [
        other.admin.as.mutation(update, { ...foreign, title: 'X' }),
        other.admin.as.mutation(setCancelled, {
            ...foreign,
            isCancelled: true,
        }),
        other.admin.as.mutation(remove, foreign),
    ]) {
        await expectRefusal(act, 'NOT_FOUND')
    }
})

test('a new slot definition reaches the events from today on', async () => {
    const { organizationId, admin, plan, slotsOf } = await seedBand()
    const past = await plan('2027-01-14')
    const tonight = await plan('2027-01-15')
    const later = await plan('2027-02-01')

    await admin.as.mutation(slotDefinition.add, {
        organizationId,
        name: 'Bass',
        today: TODAY,
    })

    expect(await slotsOf(past)).toEqual(['Drums', 'Guitar'])
    expect(await slotsOf(tonight)).toEqual(['Drums', 'Guitar', 'Bass'])
    expect(await slotsOf(later)).toEqual(['Drums', 'Guitar', 'Bass'])
})

test('a slot definition brought back finds its slots, and adds the missing ones', async () => {
    const { organizationId, admin, member, plan, read, slotsOf } =
        await seedBand()
    const before = await plan('2027-02-01')
    const drums = (await read(before))!.lineup[0]!
    const [definition] = await member.as.query(slotDefinition.list, {
        organizationId,
    })

    await member.as.mutation(api.event.lineupSlot.update, {
        organizationId,
        lineupSlotId: drums._id,
        note: 'Own kit',
    })
    await admin.as.mutation(slotDefinition.archive, {
        organizationId,
        slotDefinitionId: definition!._id,
    })
    expect((await read(before))!.lineup[0]!.definitionArchivedAt).toEqual(
        expect.any(Number)
    )

    const between = await plan('2027-02-02')

    expect(await slotsOf(between)).toEqual(['Guitar'])
    await admin.as.mutation(slotDefinition.add, {
        organizationId,
        name: 'Drums',
        today: TODAY,
    })
    expect(await slotsOf(between)).toEqual(['Guitar', 'Drums'])
    expect((await read(before))!.lineup).toMatchObject([
        { name: 'Guitar' },
        { _id: drums._id, note: 'Own kit', definitionArchivedAt: null },
    ])
})

test('an event put off gets the slots added since', async () => {
    const { organizationId, admin, member, plan, slotsOf } = await seedBand()
    const eventId = await plan('2027-01-14')
    const move = (date: string) =>
        member.as.mutation(update, { organizationId, eventId, date })

    await admin.as.mutation(slotDefinition.add, {
        organizationId,
        name: 'Bass',
        today: TODAY,
    })
    await move('2027-01-13')
    expect(await slotsOf(eventId)).toEqual(['Drums', 'Guitar'])
    await move('2027-02-01')
    expect(await slotsOf(eventId)).toEqual(['Drums', 'Guitar', 'Bass'])
})

test('the public list holds public events of the last 180 days and later, and only public fields', async () => {
    const t = createTest()
    const { organizationId, admin, member, plan } = await seedBand(t)
    const dates = ['2026-07-18', '2026-07-19', '2027-02-01', '2027-02-02']
    const ids = []

    for (const date of dates) {
        const eventId = await plan(date)

        ids.push(eventId)
        await member.as.mutation(update, {
            organizationId,
            eventId,
            isPublic: true,
            publicNote: 'Free entry',
            contactPerson: 'Ada',
            fee: '800',
        })
    }

    await plan('2027-02-03')
    await admin.as.mutation(setCancelled, {
        organizationId,
        eventId: ids[3]!,
        isCancelled: true,
    })

    const read = (organizationSlug: string) =>
        t.query(listPublic, { organizationSlug, today: TODAY })
    const shown = {
        location: 'Alte Halle',
        locationUrl: '',
        publicNote: 'Free entry',
    }

    expect(await read('band')).toEqual([
        { ...shown, title: '2026-07-19', date: '2026-07-19' },
        { ...shown, title: '2027-02-01', date: '2027-02-01' },
    ])
    expect(await read('unknown')).toEqual([])
})

test('a caller who names an early day reads no more than the latest public events', async () => {
    const t = createTest()
    const { organizationId, member, plan } = await seedBand(t)
    const eventId = await plan('2020-01-01')

    await member.as.mutation(update, {
        organizationId,
        eventId,
        isPublic: true,
    })
    await t.run(async (ctx) => {
        const { _id, _creationTime, ...event } = (await ctx.db.get(eventId))!

        for (let day = 1; day <= 200; day += 1) {
            await ctx.db.insert('event', {
                ...event,
                date: new Date(Date.UTC(2021, 0, day))
                    .toISOString()
                    .slice(0, 10),
            })
        }
    })

    const events = await t.query(listPublic, {
        organizationSlug: 'band',
        today: '2000-01-01',
    })

    expect(events).toHaveLength(200)
    expect(events[0]!.date).toBe('2021-01-01')
})
