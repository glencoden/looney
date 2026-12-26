/// <reference types="vite/client" />
import { expect, test } from 'vitest'
import { api, internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import { createTest, seedOrganization, type Test } from '../lib/test.setup'

const { create, update, setCancelled, remove } = api.event.event
const { list } = api.event.eventLog
const { check, backfill, read } = internal.event.eventLog
const scheduleItem = api.event.scheduleItem
const lineupSlot = api.event.lineupSlot

const TODAY = '2027-01-15'
const EVENT = { title: 'Wedding', date: '2027-02-01', location: 'Halle' }

async function seedEvent(t: Test = createTest()) {
    const band = await seedOrganization(t)
    const { organizationId, admin, member } = band
    const addSlotDefinition = (name: string) =>
        admin.as.mutation(api.organization.slotDefinition.add, {
            organizationId,
            name,
            today: TODAY,
        })

    await addSlotDefinition('Drums')

    const eventId = await member.as.mutation(create, {
        organizationId,
        ...EVENT,
    })
    const ids = { organizationId, eventId }

    return {
        ...band,
        t,
        ids,
        eventId,
        addSlotDefinition,
        get: async () => (await member.as.query(api.event.event.get, ids))!,
        log: () => t.query(read, { eventId }),
        history: async () =>
            (
                await member.as.query(list, {
                    ...ids,
                    paginationOpts: { numItems: 50, cursor: null },
                })
            ).page,
        verdict: () => t.query(check, { organizationSlug: 'band' }),
    }
}

test('the log of an event leads to the event, whatever was done to it', async () => {
    const seeded = await seedEvent()
    const { t, organizationId, admin, member, ids, get, log, verdict } = seeded
    const add = (label: string) =>
        member.as.mutation(scheduleItem.add, { ...ids, time: '', label })
    const itemOf = async (label: string) => ({
        organizationId,
        scheduleItemId: (await get()).schedule.find(
            (item) => item.label === label
        )!._id,
    })

    for (const label of ['A', 'B', 'C', 'D']) {
        await add(label)
    }

    await member.as.mutation(scheduleItem.remove, await itemOf('B'))
    await add('E')
    await member.as.mutation(scheduleItem.move, {
        ...(await itemOf('D')),
        beforeItemId: (await itemOf('A')).scheduleItemId,
    })
    await member.as.mutation(scheduleItem.move, {
        ...(await itemOf('A')),
        beforeItemId: null,
    })
    await member.as.mutation(scheduleItem.update, {
        ...(await itemOf('C')),
        time: '17:00',
        label: 'Soundcheck',
    })
    await member.as.mutation(update, {
        ...ids,
        title: 'Party',
        fee: '800',
        isPublic: true,
        date: '2027-02-02',
    })
    await seeded.addSlotDefinition('Bass')

    const slot = { organizationId, lineupSlotId: (await get()).lineup[1]!._id }

    await member.as.mutation(lineupSlot.update, {
        ...slot,
        userId: member.userId,
        note: 'Own amp',
        setup: true,
    })
    await member.as.mutation(lineupSlot.update, { ...slot, userId: null })
    await admin.as.mutation(setCancelled, { ...ids, isCancelled: true })
    await admin.as.mutation(setCancelled, { ...ids, isCancelled: false })

    expect((await get()).schedule.map(({ label }) => label)).toEqual([
        'D',
        'Soundcheck',
        'E',
        'A',
    ])
    expect(await verdict()).toEqual({ checked: 1, wrong: [], next: null })

    await admin.as.mutation(remove, ids)

    expect(await verdict()).toEqual({ checked: 1, wrong: [], next: null })
    expect(new Set((await log()).map(({ change }) => change.kind)).size).toBe(
        14
    )

    const rows = await t.run(async (ctx) => [
        await ctx.db.get(ids.eventId),
        ...(await ctx.db.query('event_schedule_item').collect()),
        ...(await ctx.db.query('event_lineup_slot').collect()),
    ])

    expect(rows).toHaveLength(7)
    expect(rows[0]).toMatchObject({
        title: 'Party',
        deletedAt: expect.any(Number),
    })
})

test('an entry says who, what was there and what is there now', async () => {
    const { ids, admin, member, get, history } = await seedEvent()

    await admin.as.mutation(update, { ...ids, fee: '800' })
    await admin.as.mutation(lineupSlot.update, {
        organizationId: ids.organizationId,
        lineupSlotId: (await get()).lineup[0]!._id,
        userId: member.userId,
    })

    const byAdmin = {
        actor: { kind: 'member', person: { name: 'band-admin' } },
        at: expect.any(Number),
    }

    expect(await history()).toMatchObject([
        {
            ...byAdmin,
            change: {
                kind: 'slot-member-set',
                slot: 'Drums',
                before: null,
                after: 'band-member',
            },
        },
        {
            ...byAdmin,
            change: {
                kind: 'field-set',
                field: 'fee',
                before: '',
                after: '800',
            },
        },
        {
            actor: { kind: 'member', person: { name: 'band-member' } },
            change: { kind: 'created', ...EVENT },
        },
    ])
})

test('what changes nothing is not logged', async () => {
    const { ids, admin, member, get, log } = await seedEvent()

    await member.as.mutation(scheduleItem.add, { ...ids, time: '', label: 'A' })

    const { schedule, lineup } = await get()
    const { organizationId } = ids
    const before = await log()

    await member.as.mutation(update, { ...ids, ...EVENT, title: ' Wedding ' })
    await member.as.mutation(scheduleItem.update, {
        organizationId,
        scheduleItemId: schedule[0]!._id,
        time: '',
        label: 'A',
    })
    await member.as.mutation(scheduleItem.move, {
        organizationId,
        scheduleItemId: schedule[0]!._id,
        beforeItemId: null,
    })
    await member.as.mutation(lineupSlot.update, {
        organizationId,
        lineupSlotId: lineup[0]!._id,
        userId: null,
        note: '',
        setup: false,
    })
    await admin.as.mutation(setCancelled, { ...ids, isCancelled: false })

    expect(await log()).toEqual(before)
})

test('the log keeps which sessions a deleted event had', async () => {
    const { t, organizationId, admin, ids, log, eventId } = await seedEvent()
    const sessionId = await t.run(async (ctx) =>
        ctx.db.insert('session', {
            organizationId,
            title: 'Gig',
            joinCode: 'code',
            startsAt: 0,
            hideFavorites: false,
            eventId,
        })
    )

    await admin.as.mutation(remove, ids)

    expect((await log()).at(-1)!.change).toEqual({
        kind: 'deleted',
        sessionIds: [sessionId],
    })
    expect(
        await t.run(async (ctx) => (await ctx.db.get(sessionId))!.eventId)
    ).toBeNull()
})

test('a write past the log is found, and an event older than it gets one', async () => {
    const { t, eventId, member, ids, log, verdict } = await seedEvent()

    await t.run((ctx) => ctx.db.patch(eventId, { fee: '1' }))
    expect(await verdict()).toMatchObject({
        checked: 1,
        wrong: [{ eventId, mismatch: expect.stringContaining('"fee","1"') }],
    })

    await t.run(async (ctx) => {
        for (const { _id } of await ctx.db.query('event_change').collect()) {
            await ctx.db.delete(_id)
        }
    })

    const run = () => t.mutation(backfill, { organizationSlug: 'band' })

    expect(await run()).toEqual({ begun: 1, next: null })
    expect(await run()).toEqual({ begun: 0, next: null })
    await member.as.mutation(update, { ...ids, fee: '2' })
    expect(await verdict()).toMatchObject({ checked: 1, wrong: [] })
    expect(await log()).toMatchObject([
        {
            actor: { kind: 'system', reason: 'baseline' },
            change: { kind: 'created', fields: { fee: '1' } },
        },
        { change: { before: '1', after: '2' } },
    ])
})

test('the history of another organization is empty', async () => {
    const t = createTest()
    const { eventId } = await seedEvent(t)
    const other = await seedOrganization(t, 'other')
    const { page } = await other.admin.as.query(list, {
        organizationId: other.organizationId,
        eventId,
        paginationOpts: { numItems: 10, cursor: null },
    })

    expect(page).toEqual([])
    expect(
        await t.query(check, {
            organizationSlug: 'other',
            eventId: eventId as Id<'event'>,
        })
    ).toMatchObject({ checked: 0 })
})

/**
 * `MutationCtx` of `lib/context` keeps the models out. A handler gets the
 * context of Convex itself, so what it writes is looked for here.
 */
test('no other module writes the tables of the ledger', () => {
    const sources = import.meta.glob<string>(
        ['../**/*.ts', '!../**/*.*.ts', '!../_generated/*'],
        { eager: true, query: '?raw', import: 'default' }
    )
    const offenders = Object.entries(sources)
        .filter(([path]) => !path.endsWith('/eventLedger.ts'))
        .filter(([path, source]) => {
            const isGuarded = path === '../lib/context.ts'
            const importsUnguarded =
                /import type \{[^}]*\bMutationCtx\b[^}]*\} from '\.\.\/_generated\/server'/.test(
                    source
                ) && !isGuarded
            const writes = path.startsWith('./')
                ? /\bdb\s*\.(insert|patch|replace|delete)\(/
                : /\bdb\s*\.(insert|patch|replace|delete)\(\s*['"]event/

            return importsUnguarded || writes.test(source)
        })
        .map(([path]) => path)

    expect(Object.keys(sources).length).toBeGreaterThan(40)
    expect(offenders).toEqual([])
})
