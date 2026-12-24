import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api } from '../_generated/api'
import { expectRefusal } from '../lib/test.setup'
import { HOUR, seedKaraoke } from './test.setup'

const { create, end, get, listByEvent, listOpen, listPast, remove } =
    api.karaoke.session

const NOW = Date.parse('2027-01-15T20:00Z')

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())

test('a member opens several sessions at once', async () => {
    const { organizationId, member, open } = await seedKaraoke()
    const later = await open({ title: ' Late ', startsAt: NOW + HOUR })
    const now = await open()
    const sessions = await member.as.query(listOpen, { organizationId })

    expect(sessions).toEqual([
        {
            _id: now,
            title: 'Karaoke',
            startsAt: expect.any(Number),
            endedAt: null,
            event: null,
            setlistTitle: 'Summer',
        },
        expect.objectContaining({
            _id: later,
            title: 'Late',
            startsAt: NOW + HOUR,
        }),
    ])
})

test('refuses what a session cannot be made of', async () => {
    const { t, organizationId, admin, member, setlistId, open } =
        await seedKaraoke()
    const other = await seedKaraoke(t, 'other')

    await expectRefusal(open({ title: ' ' }), 'TEXT_REQUIRED')
    await expectRefusal(open({ startsAt: NOW - 24 * HOUR }), 'DATE_INVALID')
    await expectRefusal(
        member.as.mutation(create, {
            organizationId,
            title: 'X',
            setlistId: other.setlistId,
            hideFavorites: false,
        }),
        'NOT_FOUND'
    )

    const foreignEvent = await other.admin.as.mutation(api.event.event.create, {
        organizationId: other.organizationId,
        title: 'Theirs',
        date: '2027-02-01',
        location: '',
    })

    await expectRefusal(open({ eventId: foreignEvent }), 'NOT_FOUND')

    await admin.as.mutation(api.catalog.setlist.archive, {
        organizationId,
        setlistId,
    })
    await expectRefusal(open(), 'NOT_FOUND')
})

test('ends once, and the live lip was sung however briefly', async () => {
    const { t, organizationId, member, open, addDemo, readBoard } =
        await seedKaraoke()
    const sessionId = await open()
    const lipId = await addDemo(sessionId, 'x')
    const waitingId = await addDemo(sessionId, 'y')

    await member.as.mutation(api.karaoke.board.callLive, {
        organizationId,
        lipId,
        replacesLipId: null,
    })
    vi.setSystemTime(NOW + 1000)
    await member.as.mutation(end, { organizationId, sessionId })
    vi.setSystemTime(NOW + 2000)
    await member.as.mutation(end, { organizationId, sessionId })

    expect((await readBoard(sessionId)).session.endedAt).toBe(NOW + 1000)
    expect(await t.run((ctx) => ctx.db.get(lipId))).toMatchObject({
        status: 'sung',
        sungAt: NOW + 1000,
    })
    expect(await t.run((ctx) => ctx.db.get(waitingId))).toMatchObject({
        status: 'waiting',
    })
    expect(await member.as.query(listOpen, { organizationId })).toEqual([])
    expect(
        await member.as.query(get, { organizationId, sessionId })
    ).toMatchObject({ lipCounts: { sung: 1, waiting: 1, live: 0 } })

    const past = await member.as.query(listPast, {
        organizationId,
        paginationOpts: { numItems: 5, cursor: null },
    })

    expect(past.page.map(({ _id }) => _id)).toEqual([sessionId])
})

test('is deleted before its start and ended after it', async () => {
    const { t, organizationId, member, open, addDemo, join } =
        await seedKaraoke()
    const sessionId = await open({ startsAt: NOW + HOUR })

    await addDemo(sessionId, 'x')
    await join(sessionId)
    await expectRefusal(
        member.as.mutation(end, { organizationId, sessionId }),
        'SESSION_NOT_STARTED'
    )

    vi.setSystemTime(NOW + HOUR)
    await expectRefusal(
        member.as.mutation(remove, { organizationId, sessionId }),
        'SESSION_STARTED'
    )

    vi.setSystemTime(NOW)
    await member.as.mutation(remove, { organizationId, sessionId })

    expect(await member.as.query(get, { organizationId, sessionId })).toBeNull()
    expect(
        await t.run(async (ctx) => [
            ...(await ctx.db.query('lip').collect()),
            ...(await ctx.db.query('guest').collect()),
        ])
    ).toEqual([])
})

test('ends by itself twelve hours after its start', async () => {
    const { t, open, readBoard } = await seedKaraoke()
    const sessionId = await open({ startsAt: NOW + HOUR })

    vi.advanceTimersByTime(12 * HOUR)
    await t.finishInProgressScheduledFunctions()
    expect((await readBoard(sessionId)).session.endedAt).toBeNull()

    vi.advanceTimersByTime(HOUR)
    await t.finishInProgressScheduledFunctions()
    expect((await readBoard(sessionId)).session.endedAt).toBe(NOW + 13 * HOUR)
})

test('outlives its event', async () => {
    const { organizationId, admin, member, open } = await seedKaraoke()
    const eventId = await member.as.mutation(api.event.event.create, {
        organizationId,
        title: 'Wedding',
        date: '2027-01-15',
        location: '',
    })
    const second = await open({ eventId, startsAt: NOW + HOUR })
    const first = await open({ eventId })
    await open()

    const sessions = await member.as.query(listByEvent, {
        organizationId,
        eventId,
    })

    expect(sessions.map(({ _id }) => _id)).toEqual([first, second])
    expect(sessions[0]!.event).toEqual({ _id: eventId, title: 'Wedding' })

    await admin.as.mutation(api.event.event.setCancelled, {
        organizationId,
        eventId,
        isCancelled: true,
    })
    expect(
        await member.as.query(get, { organizationId, sessionId: first })
    ).toMatchObject({ endedAt: null, event: { _id: eventId } })

    await admin.as.mutation(api.event.event.remove, { organizationId, eventId })
    expect(
        await member.as.query(get, { organizationId, sessionId: first })
    ).toMatchObject({ endedAt: null, event: null })
})

test('is unknown to another organization', async () => {
    const { t, open, ...band } = await seedKaraoke()
    const eventId = await band.member.as.mutation(api.event.event.create, {
        organizationId: band.organizationId,
        title: 'Wedding',
        date: '2027-01-15',
        location: '',
    })
    const sessionId = await open({ eventId })
    const other = await seedKaraoke(t, 'other')
    const { organizationId, member } = other

    expect(await member.as.query(get, { organizationId, sessionId })).toBeNull()
    expect(
        await member.as.query(api.karaoke.board.read, {
            organizationId,
            sessionId,
        })
    ).toBeNull()
    expect(await member.as.query(listOpen, { organizationId })).toEqual([])
    expect(
        await member.as.query(listByEvent, { organizationId, eventId })
    ).toEqual([])
    await expectRefusal(
        member.as.mutation(end, { organizationId, sessionId }),
        'NOT_FOUND'
    )
    await expectRefusal(
        member.as.mutation(remove, { organizationId, sessionId }),
        'NOT_FOUND'
    )
})
