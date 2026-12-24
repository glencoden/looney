import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api } from '../_generated/api'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    type Test,
} from '../lib/test.setup'

const sendMail = vi.hoisted(() => vi.fn())

vi.mock('../mail/send', () => ({ sendMail }))

const { send, list, redeliver, remove } = api.site.contactMessage

const HELLO = {
    organizationSlug: 'band',
    name: ' Ada ',
    email: ' Ada@Example.com ',
    message: ' We marry. Do you play? ',
    eventDate: '2027-06-12',
    eventPlace: ' Hamburg ',
    website: '',
    filledInMs: 20_000,
}

beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv('CONTACT_INBOX', 'inbox@band.test')
    sendMail.mockReset()
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
})

const delivered = (t: Test) => t.finishAllScheduledFunctions(vi.runAllTimers)

async function seedInbox() {
    const t = createTest()
    const band = await seedOrganization(t)
    const { organizationId, admin } = band

    return {
        t,
        ...band,
        read: async () =>
            (
                await admin.as.query(list, {
                    organizationId,
                    paginationOpts: { numItems: 10, cursor: null },
                })
            ).page,
    }
}

test('a message is stored, then mailed to the inbox with the sender to answer', async () => {
    const { t, read } = await seedInbox()

    await t.mutation(send, HELLO)
    expect(await read()).toMatchObject([{ delivery: { status: 'pending' } }])

    await delivered(t)

    expect(await read()).toEqual([
        {
            _id: expect.any(String),
            createdAt: expect.any(Number),
            name: 'Ada',
            email: 'ada@example.com',
            message: 'We marry. Do you play?',
            eventDate: '2027-06-12',
            eventPlace: 'Hamburg',
            delivery: { status: 'sent', at: expect.any(Number) },
        },
    ])
    expect(sendMail).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
        to: 'inbox@band.test',
        replyTo: 'ada@example.com',
        subject: 'Anfrage von Ada',
        text: expect.stringContaining('We marry. Do you play?'),
    })
})

test('date and place are optional', async () => {
    const { t, read } = await seedInbox()

    await t.mutation(send, { ...HELLO, eventDate: '', eventPlace: ' ' })

    expect(await read()).toMatchObject([{ eventDate: null, eventPlace: null }])
})

test('a mail the provider turns down leaves the message, marked failed', async () => {
    const { t, organizationId, admin, read } = await seedInbox()

    sendMail.mockRejectedValueOnce(new Error('Resend rejected the message'))
    await t.mutation(send, HELLO)
    await delivered(t)

    expect(await read()).toMatchObject([
        {
            name: 'Ada',
            delivery: {
                status: 'failed',
                at: expect.any(Number),
                error: 'Resend rejected the message',
            },
        },
    ])

    const [message] = await read()

    await admin.as.mutation(redeliver, {
        organizationId,
        contactMessageId: message!._id,
    })
    expect(await read()).toMatchObject([{ delivery: { status: 'pending' } }])
    await delivered(t)
    expect(await read()).toMatchObject([{ delivery: { status: 'sent' } }])
})

test('without an inbox the message is kept and says why it was not mailed', async () => {
    const { t, read } = await seedInbox()

    vi.stubEnv('CONTACT_INBOX', '')
    await t.mutation(send, HELLO)
    await delivered(t)

    expect(await read()).toMatchObject([
        {
            delivery: {
                status: 'failed',
                error: 'CONTACT_INBOX is not set on this deployment',
            },
        },
    ])
    expect(sendMail).not.toHaveBeenCalled()
})

test('what the form must not send is refused', async () => {
    const { t, read } = await seedInbox()
    const sending = (change: Partial<typeof HELLO>) =>
        t.mutation(send, { ...HELLO, ...change })

    await expectRefusal(sending({ name: ' ' }), 'TEXT_REQUIRED')
    await expectRefusal(sending({ name: 'x'.repeat(121) }), 'TEXT_TOO_LONG')
    await expectRefusal(sending({ message: '' }), 'TEXT_REQUIRED')
    await expectRefusal(sending({ message: 'x'.repeat(4001) }), 'TEXT_TOO_LONG')
    await expectRefusal(
        sending({ eventPlace: 'x'.repeat(201) }),
        'TEXT_TOO_LONG'
    )
    await expectRefusal(sending({ email: '' }), 'TEXT_REQUIRED')
    await expectRefusal(sending({ email: 'ada@example' }), 'EMAIL_INVALID')
    await expectRefusal(sending({ eventDate: 'soon' }), 'DATE_INVALID')
    await expectRefusal(sending({ eventDate: '2027-02-30' }), 'DATE_INVALID')
    await expectRefusal(sending({ organizationSlug: 'nobody' }), 'NOT_FOUND')
    await expectRefusal(sending({ filledInMs: 2999 }), 'SENT_TOO_FAST')

    expect(await read()).toEqual([])
})

test('whoever fills in the hidden field is answered and ignored', async () => {
    const { t, read } = await seedInbox()

    expect(
        await t.mutation(send, { ...HELLO, website: 'https://spam.example' })
    ).toBeNull()
    await delivered(t)

    expect(await read()).toEqual([])
    expect(sendMail).not.toHaveBeenCalled()
})

test('an address sends three messages an hour', async () => {
    const { t, read } = await seedInbox()

    for (const message of ['one', 'two', 'three']) {
        await t.mutation(send, { ...HELLO, message })
    }

    await expectRefusal(t.mutation(send, HELLO), 'RATE_LIMITED')
    await t.mutation(send, { ...HELLO, email: 'bob@example.com' })
    expect(await read()).toHaveLength(4)

    vi.advanceTimersByTime(21 * 60 * 1000)
    await t.mutation(send, HELLO)
})

test('all addresses together send twenty at once', async () => {
    const { t } = await seedInbox()
    const sending = (index: number) =>
        t.mutation(send, { ...HELLO, email: `guest${index}@example.com` })

    for (let index = 0; index < 20; index++) {
        await sending(index)
    }

    await expectRefusal(sending(20), 'RATE_LIMITED')
})

test('only an admin of that organization reads, resends and removes', async () => {
    const { t, organizationId, admin, member, read } = await seedInbox()
    const other = await seedOrganization(t, 'other')

    await t.mutation(send, HELLO)

    const [message] = await read()
    const mine = { organizationId, contactMessageId: message!._id }
    const theirs = { ...mine, organizationId: other.organizationId }
    const paginationOpts = { numItems: 10, cursor: null }

    await expectRefusal(
        member.as.query(list, { organizationId, paginationOpts }),
        'ADMIN_ONLY'
    )
    await expectRefusal(member.as.mutation(remove, mine), 'ADMIN_ONLY')
    await expectRefusal(member.as.mutation(redeliver, mine), 'ADMIN_ONLY')
    await expectRefusal(other.admin.as.mutation(remove, theirs), 'NOT_FOUND')
    await expectRefusal(other.admin.as.mutation(redeliver, theirs), 'NOT_FOUND')
    expect(
        (
            await other.admin.as.query(list, {
                organizationId: other.organizationId,
                paginationOpts,
            })
        ).page
    ).toEqual([])

    await admin.as.mutation(remove, mine)
    expect(await read()).toEqual([])
})
