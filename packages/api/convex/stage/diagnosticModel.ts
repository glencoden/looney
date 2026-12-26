import { MINUTE } from '@convex-dev/rate-limiter'
import {
    addLogSummaries,
    EMPTY_LOG_SUMMARY,
    MAX_LOG_BATCH_LENGTH,
    parseLog,
    summarizeLog,
} from '@looney/domain/stage'
import type { PaginationOptions } from 'convex/server'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { getSession } from '../karaoke/sessionModel'
import { limitPerKey, type RateLimit } from '../lib/rateLimit'

/** Room for a tool that returns from an evening without a connection. */
const BATCHES_PER_STAGE_KEY: RateLimit = {
    name: 'diagnosticBatchPerStageKey',
    config: { kind: 'token bucket', rate: 60, period: MINUTE, capacity: 200 },
}

/** Twelve hours of a batch every ten seconds. */
const SESSION_BATCHES = 4320
const SONG_LOG_LENGTH = 4_000_000
/** Of what a tool says about itself and its run. */
const RUN_FIELD_LENGTH = 200

export type LogUpload = {
    runId: string
    machineId: string
    version: string
    system: string
    /** As the tool knows it. The session may be gone by now. */
    sessionId: string | null
    log: string
}

/**
 * Gives the last entry stored of the stretch that begins where this one does.
 * A tool that got no answer sends the stretch again, longer by now, and goes on
 * after what is here already.
 */
export async function storeLog(
    ctx: MutationCtx,
    stageKey: Doc<'stage_key'>,
    { sessionId: givenSessionId, log, ...run }: LogUpload
): Promise<number> {
    const entries = log.length <= MAX_LOG_BATCH_LENGTH ? parseLog(log) : []
    const first = entries[0]
    const last = entries.at(-1)

    if (!first || !last) {
        throw new Error(`Not a stretch of a tool's log: ${log.length} long`)
    }

    if (Object.values(run).some((text) => text.length > RUN_FIELD_LENGTH)) {
        throw new Error('A tool names itself and its run in fewer letters')
    }

    const stored = await ctx.db
        .query('stage_diagnostic_batch')
        .withIndex('by_stageKeyId_and_runId_and_firstSeq', (q) =>
            q
                .eq('stageKeyId', stageKey._id)
                .eq('runId', run.runId)
                .eq('firstSeq', first.seq)
        )
        .unique()

    if (stored) {
        return stored.lastSeq
    }

    await limitPerKey(ctx, BATCHES_PER_STAGE_KEY, stageKey._id)

    const { organizationId } = stageKey
    const sessionId = ctx.db.normalizeId('session', givenSessionId ?? '')
    const session =
        sessionId && (await getSession(ctx, organizationId, sessionId))
    const batchId = await ctx.db.insert('stage_diagnostic_batch', {
        organizationId,
        stageKeyId: stageKey._id,
        sessionId: session?._id,
        ...run,
        firstSeq: first.seq,
        lastSeq: last.seq,
        firstAt: first.at,
        lastAt: last.at,
        summary: summarizeLog(entries),
        songs: entries.flatMap((entry) =>
            entry.kind === 'song'
                ? [
                      {
                          seq: entry.seq,
                          at: entry.at,
                          song: entry.song && {
                              lipId: entry.song.lipId,
                              songId: entry.song.songId,
                              artist: entry.song.artist,
                              title: entry.song.title,
                          },
                      },
                  ]
                : []
        ),
    })

    await ctx.db.insert('stage_diagnostic_log', {
        organizationId,
        batchId,
        text: log,
    })

    return last.seq
}

export async function getLatestUpload(
    ctx: QueryCtx,
    stageKeyId: Id<'stage_key'>
) {
    return ctx.db
        .query('stage_diagnostic_batch')
        .withIndex('by_stageKeyId', (q) => q.eq('stageKeyId', stageKeyId))
        .order('desc')
        .first()
}

function batchesOf(ctx: QueryCtx, sessionId: Id<'session'>) {
    return ctx.db
        .query('stage_diagnostic_batch')
        .withIndex('by_sessionId_and_firstAt', (q) =>
            q.eq('sessionId', sessionId)
        )
}

async function readLogOf(
    ctx: QueryCtx,
    batchId: Id<'stage_diagnostic_batch'>
): Promise<string> {
    const log = await ctx.db
        .query('stage_diagnostic_log')
        .withIndex('by_batchId', (q) => q.eq('batchId', batchId))
        .unique()

    return log?.text ?? ''
}

export async function summarizeSession(
    ctx: QueryCtx,
    sessionId: Id<'session'>
) {
    const batches = await batchesOf(ctx, sessionId).take(SESSION_BATCHES)
    const tools = new Map<
        string,
        Pick<
            Doc<'stage_diagnostic_batch'>,
            'machineId' | 'version' | 'system' | 'stageKeyId'
        >
    >()

    for (const { machineId, version, system, stageKeyId } of batches) {
        tools.set([machineId, version, stageKeyId].join(), {
            machineId,
            version,
            system,
            stageKeyId,
        })
    }

    return {
        summary: batches.reduce(
            (sum, batch) => addLogSummaries(sum, batch.summary),
            EMPTY_LOG_SUMMARY
        ),
        firstAt: batches[0]?.firstAt ?? null,
        lastAt: batches.at(-1)?.lastAt ?? null,
        tools: await Promise.all(
            [...tools.values()].map(async ({ stageKeyId, ...tool }) => ({
                ...tool,
                stageKeyName: (await ctx.db.get(stageKeyId))?.name ?? null,
            }))
        ),
        songs: songsIn(batches),
    }
}

/** Each song that came on, with the entry that ended it, in the order of time. */
function songsIn(batches: Doc<'stage_diagnostic_batch'>[]) {
    const changes = batches.flatMap(({ runId, songs }) =>
        songs.map((change) => ({ runId, ...change }))
    )

    return changes.flatMap(({ runId, seq, at, song }, index) => {
        const next = changes
            .slice(index + 1)
            .find((change) => change.runId === runId)

        return song
            ? [{ runId, song, at, fromSeq: seq, untilSeq: next?.seq ?? null }]
            : []
    })
}

/** The log around the entries from `fromSeq` to `untilSeq`, null for the end. */
export async function readLogRange(
    ctx: QueryCtx,
    sessionId: Id<'session'>,
    {
        runId,
        fromSeq,
        untilSeq,
    }: { runId: string; fromSeq: number; untilSeq: number | null }
): Promise<string> {
    const inRun = () => ctx.db.query('stage_diagnostic_batch')
    const beginning = await inRun()
        .withIndex('by_sessionId_and_runId_and_firstSeq', (q) =>
            q
                .eq('sessionId', sessionId)
                .eq('runId', runId)
                .lte('firstSeq', fromSeq)
        )
        .order('desc')
        .first()
    const following = inRun().withIndex(
        'by_sessionId_and_runId_and_firstSeq',
        (q) =>
            q
                .eq('sessionId', sessionId)
                .eq('runId', runId)
                .gt('firstSeq', fromSeq)
                .lte('firstSeq', untilSeq ?? Infinity)
    )
    let text = beginning ? await readLogOf(ctx, beginning._id) : ''

    for await (const { _id } of following) {
        if (text.length > SONG_LOG_LENGTH) {
            break
        }

        text += await readLogOf(ctx, _id)
    }

    return text
}

/** The whole log of a session in pages, for a download. */
export async function paginateLog(
    ctx: QueryCtx,
    sessionId: Id<'session'>,
    paginationOpts: PaginationOptions
) {
    const result = await batchesOf(ctx, sessionId).paginate(paginationOpts)

    return {
        ...result,
        page: await Promise.all(
            result.page.map(({ _id }) => readLogOf(ctx, _id))
        ),
    }
}

/** What was recorded while a session waited for its start outlives it. */
export async function detachDiagnosticsFromSession(
    ctx: MutationCtx,
    sessionId: Id<'session'>
) {
    for (const { _id } of await batchesOf(ctx, sessionId).collect()) {
        await ctx.db.patch(_id, { sessionId: undefined })
    }
}
