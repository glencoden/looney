import {
    formatLogEntry,
    MAX_LOG_BATCH_LENGTH,
    summarizeLog,
    syntheticLog,
} from '@looney/domain/stage'
import { expect, test } from 'vitest'
import { api } from '../_generated/api'
import { HOUR } from '../karaoke/test.setup'
import { expectRefusal } from '../lib/test.setup'
import { seedStage } from './test.setup'

const { read, readSongLog, pageLog } = api.stage.diagnostic

const LOG = syntheticLog('lost-datagram')
const HALF = 100
const textOf = (entries: typeof LOG) => entries.map(formatLogEntry).join('')

test('puts the parts of a log together again', async () => {
    const { organizationId, admin, open, upload } = await seedStage()
    const ids = { organizationId, sessionId: await open() }

    expect(await upload(ids.sessionId, LOG.slice(0, HALF))).toEqual({
        storedUntilSeq: HALF - 1,
    })
    await upload(ids.sessionId, LOG.slice(HALF))

    const diagnostics = (await admin.as.query(read, ids))!

    expect(diagnostics).toMatchObject({
        title: 'Karaoke',
        summary: summarizeLog(LOG),
        firstAt: LOG[0]!.at,
        lastAt: LOG.at(-1)!.at,
        tools: [{ machineId: 'machine', stageKeyName: 'Stage left' }],
        songs: [
            {
                runId: 'run',
                song: { title: 'Counting Datagrams' },
                fromSeq: 2,
                untilSeq: null,
            },
        ],
    })
    expect(
        await admin.as.query(readSongLog, {
            ...ids,
            runId: 'run',
            fromSeq: 2,
            untilSeq: null,
        })
    ).toBe(textOf(LOG))
    expect(
        (
            await admin.as.query(pageLog, {
                ...ids,
                paginationOpts: { numItems: 10, cursor: null },
            })
        ).page.join('')
    ).toBe(textOf(LOG))
})

test('reads only the stretches a song lies in', async () => {
    const { organizationId, admin, open, upload } = await seedStage()
    const sessionId = await open()

    for (let start = 0; start < 200; start += 50) {
        await upload(sessionId, LOG.slice(start, start + 50))
    }

    expect(
        await admin.as.query(readSongLog, {
            organizationId,
            sessionId,
            runId: 'run',
            fromSeq: 60,
            untilSeq: 120,
        })
    ).toBe(textOf(LOG.slice(50, 150)))
})

test('a stretch sent again is stored once, and says where to go on', async () => {
    const { organizationId, admin, open, upload } = await seedStage()
    const sessionId = await open()

    await upload(sessionId, LOG.slice(0, HALF))

    expect(await upload(sessionId, LOG)).toEqual({ storedUntilSeq: HALF - 1 })
    expect(
        (await admin.as.query(read, { organizationId, sessionId }))!.summary
    ).toEqual(summarizeLog(LOG.slice(0, HALF)))
})

test('the end of a song is the next change in the same run', async () => {
    const { organizationId, admin, open, upload } = await seedStage()
    const sessionId = await open()
    const song = LOG[2]!
    const change = (seq: number, isOn: boolean) =>
        ({
            ...song,
            seq,
            at: seq,
            ...(!isOn && { song: null }),
        }) as typeof song

    await upload(sessionId, [change(0, true), change(5, false)])
    await upload(sessionId, [change(0, true)], { runId: 'later' })

    expect(
        (await admin.as.query(read, { organizationId, sessionId }))!.songs.map(
            ({ runId, fromSeq, untilSeq }) => [runId, fromSeq, untilSeq]
        )
    ).toEqual([
        ['run', 0, 5],
        ['later', 0, null],
    ])
})

test('keeps what belongs to no session here, without naming one', async () => {
    const { t, upload } = await seedStage()
    const other = await seedStage(t, 'other')
    const foreign = await other.open()

    await upload(foreign, LOG.slice(0, 2))
    await upload(null, LOG.slice(2, 4))

    const batches = await t.run((ctx) =>
        ctx.db.query('stage_diagnostic_batch').collect()
    )

    expect(batches.map(({ sessionId }) => sessionId)).toEqual([
        undefined,
        undefined,
    ])
})

test('outlives a session that is deleted before its start', async () => {
    const { t, organizationId, member, open, upload } = await seedStage()
    const sessionId = await open({ startsAt: Date.now() + HOUR })

    await upload(sessionId, LOG.slice(0, 2))
    await member.as.mutation(api.karaoke.session.remove, {
        organizationId,
        sessionId,
    })

    const [batch] = await t.run((ctx) =>
        ctx.db.query('stage_diagnostic_batch').collect()
    )

    expect(batch!.sessionId).toBeUndefined()
})

test('takes no log that is empty or too long', async () => {
    const { upload } = await seedStage()

    await expect(upload(null, [])).rejects.toThrow()
    await expect(
        upload(null, [
            {
                ...LOG[0]!,
                kind: 'error',
                where: 'x',
                message: 'x'.repeat(MAX_LOG_BATCH_LENGTH),
            },
        ])
    ).rejects.toThrow()
})

test('only admins of the organization read it', async () => {
    const { t, organizationId, member, open } = await seedStage()
    const other = await seedStage(t, 'other')
    const sessionId = await open()
    const theirs = { organizationId: other.organizationId, sessionId }

    await expectRefusal(
        member.as.query(read, { organizationId, sessionId }),
        'ADMIN_ONLY'
    )
    expect(await other.admin.as.query(read, theirs)).toBeNull()
    await expectRefusal(
        other.admin.as.query(readSongLog, {
            ...theirs,
            runId: 'run',
            fromSeq: 0,
            untilSeq: null,
        }),
        'NOT_FOUND'
    )
    await expectRefusal(
        other.admin.as.query(pageLog, {
            ...theirs,
            paginationOpts: { numItems: 1, cursor: null },
        }),
        'NOT_FOUND'
    )
})

test('refuses a tool that names itself at length', async () => {
    const { t, stageKey, open } = await seedStage()

    await expect(
        t.mutation(api.stage.diagnostic.upload, {
            stageKey,
            runId: 'run',
            machineId: 'm'.repeat(201),
            version: '1.0.0',
            system: 'darwin',
            sessionId: await open(),
            log: LOG.slice(0, 5).map(formatLogEntry).join(''),
        })
    ).rejects.toThrow('fewer letters')
})
