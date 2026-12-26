import {
    SESSION_TITLE,
    SINGER_NAME,
    type LipStatus,
} from '@looney/domain/karaoke'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import {
    getSetlistByLegacyId,
    getSongByLegacyId,
} from '../catalog/legacyImportModel'
import { boundTextOrRefuse } from '../lib/refuse'
import { mintPublicId } from '../lib/secret'

const STATUS_OF = {
    idle: 'waiting',
    selected: 'up-next',
    live: 'sung',
    done: 'sung',
    'no-show': 'no-show',
    deleted: 'withdrawn',
} as const satisfies Record<string, LipStatus>

export type LegacyLipStatus = keyof typeof STATUS_OF

export const LEGACY_LIP_STATUSES = Object.keys(STATUS_OF) as LegacyLipStatus[]

export type LegacySession = {
    legacyId: string
    title: string
    /** Null where the old product no longer has the setlist. */
    setlistLegacyId: string | null
    startsAt: number
    endsAt: number
    hideFavorites: boolean
}

export type LegacyLip = {
    legacyId: string
    sessionLegacyId: string
    songLegacyId: string
    singerName: string
    status: LegacyLipStatus
    position: number
    isDemo: boolean
    createdAt: number
    upNextAt: number | null
    liveAt: number | null
    sungAt: number | null
    noShowAt: number | null
    withdrawnAt: number | null
}

async function getSessionByLegacyId(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    legacyId: string
) {
    return ctx.db
        .query('session')
        .withIndex('by_organizationId_and_legacyId', (q) =>
            q.eq('organizationId', organizationId).eq('legacyId', legacyId)
        )
        .unique()
}

/** Every session arrives ended: guests of the old product cannot go on here. */
export async function importSession(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    {
        legacyId,
        title,
        setlistLegacyId,
        startsAt,
        endsAt,
        hideFavorites,
    }: LegacySession
) {
    const setlist =
        setlistLegacyId === null
            ? null
            : await getSetlistByLegacyId(ctx, organizationId, setlistLegacyId)

    if (setlistLegacyId !== null && !setlist) {
        throw new Error(`Setlist ${setlistLegacyId} has not been imported`)
    }

    const existing = await getSessionByLegacyId(ctx, organizationId, legacyId)
    const fields = {
        title: boundTextOrRefuse(title, SESSION_TITLE),
        setlistId: setlist?._id,
        startsAt,
        endedAt: Math.min(endsAt, Date.now()),
        hideFavorites,
    }

    if (existing) {
        await ctx.db.patch(existing._id, fields)
    } else {
        await ctx.db.insert('session', {
            organizationId,
            legacyId,
            joinCode: mintPublicId(),
            ...fields,
        })
    }
}

export async function importLip(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    { legacyId, sessionLegacyId, songLegacyId, status, ...lip }: LegacyLip
) {
    const session = await getSessionByLegacyId(
        ctx,
        organizationId,
        sessionLegacyId
    )
    const song = await getSongByLegacyId(ctx, organizationId, songLegacyId)

    if (!session || !song) {
        throw new Error(
            `The session or song of lip ${legacyId} has not been imported`
        )
    }

    const existing = await ctx.db
        .query('lip')
        .withIndex('by_organizationId_and_legacyId', (q) =>
            q.eq('organizationId', organizationId).eq('legacyId', legacyId)
        )
        .unique()
    const fields = {
        sessionId: session._id,
        songId: song._id,
        // The old product let a guest leave the name empty.
        singerName: boundTextOrRefuse(lip.singerName, {
            ...SINGER_NAME,
            required: false,
        }),
        status: STATUS_OF[status],
        position: lip.position,
        isDemo: lip.isDemo,
        createdAt: lip.createdAt,
        upNextAt: lip.upNextAt ?? undefined,
        liveAt: lip.liveAt ?? undefined,
        sungAt: lip.sungAt ?? undefined,
        noShowAt: lip.noShowAt ?? undefined,
        withdrawnAt: lip.withdrawnAt ?? undefined,
    }

    if (existing) {
        await ctx.db.patch(existing._id, fields)
    } else {
        await ctx.db.insert('lip', { organizationId, legacyId, ...fields })
    }
}
