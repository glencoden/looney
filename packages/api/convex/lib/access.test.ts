import { ConvexError } from 'convex/values'
import { refusalCodeOf } from '@looney/domain/refusal'
import { expect, test } from 'vitest'
import type { Id } from '../_generated/dataModel'
import type { ActionCtx } from '../_generated/server'
import { createTest, seedOrganization } from './test.setup'

type Handler = (
    ctx: ActionCtx,
    args: {
        organizationId: Id<'organization'>
        guestToken: string
        stageKey: string
    }
) => Promise<unknown>

const modules = import.meta.glob<Record<string, unknown>>(
    ['../*/*.ts', '!../*/*.*.ts', '!../_generated/*', '!../lib/*'],
    { eager: true }
)

const publicFunctions = Object.entries(modules).flatMap(([path, module]) =>
    Object.entries(module).flatMap(([name, value]) =>
        typeof value === 'function' && 'isPublic' in value
            ? [
                  {
                      name: `${path.slice(3, -3)}:${name}`,
                      handler: (value as unknown as { _handler: Handler })
                          ._handler,
                  },
              ]
            : []
    )
)

/**
 * The functions that do not turn the caller down with this code. They get no
 * arguments of their own, so that whatever else becomes of the call says
 * nothing.
 */
async function openTo(caller: 'nobody' | 'member', refusal: string) {
    const names: string[] = []

    for (const { name, handler } of publicFunctions) {
        // Its own, as a function that lets the caller in may change it.
        const t = createTest()
        const { organizationId, member } = await seedOrganization(t)
        const code = await (caller === 'member' ? member.as : t).run((ctx) =>
            handler(ctx as unknown as ActionCtx, {
                organizationId,
                guestToken: '',
                stageKey: '',
            }).then(
                () => null,
                (error: unknown) =>
                    error instanceof ConvexError
                        ? refusalCodeOf(error.data)
                        : null
            )
        )

        if (code !== refusal) {
            names.push(name)
        }
    }

    return names.sort()
}

// Whoever opens a function to more people than admins says so here.

const WITHOUT_SIGN_IN = [
    'catalog/setlist:readPublic',
    'catalog/setlist:readWebsite',
    'event/event:listPublic',
    'identity/user:me',
    'karaoke/guest:addLip',
    'karaoke/guest:join',
    'karaoke/guest:listByLegacySecret',
    'karaoke/guest:me',
    'karaoke/guest:readQueue',
    'karaoke/guest:readSession',
    'karaoke/guest:setFeedback',
    'karaoke/guest:withdrawLip',
    'organization/membershipInvitation:bySecret',
    'site/contactMessage:send',
    'site/reference:listPublic',
    'stage/diagnostic:upload',
    'stage/screen:listSongs',
    'stage/screen:readOrganization',
    'stage/screen:readSession',
]

const FOR_MEMBERS = [
    'analytics/overview:read',
    'analytics/sessionInsights:read',
    'catalog/setlist:list',
    'catalog/song:get',
    'catalog/song:list',
    'event/event:create',
    'event/event:get',
    'event/event:listPast',
    'event/event:listUpcoming',
    'event/event:update',
    'event/eventLog:list',
    'event/lineupSlot:update',
    'event/scheduleItem:add',
    'event/scheduleItem:move',
    'event/scheduleItem:remove',
    'event/scheduleItem:update',
    'karaoke/board:addDemo',
    'karaoke/board:callLive',
    'karaoke/board:moveToQueue',
    'karaoke/board:read',
    'karaoke/board:resetLyrics',
    'karaoke/board:undoWithdraw',
    'karaoke/board:withdraw',
    'karaoke/session:create',
    'karaoke/session:end',
    'karaoke/session:get',
    'karaoke/session:listByEvent',
    'karaoke/session:listOpen',
    'karaoke/session:listPast',
    'karaoke/session:remove',
    'organization/membership:leave',
    'organization/membership:list',
    'organization/membershipInvitation:accept',
    'organization/slotDefinition:list',
]

test('only these functions answer someone who has not signed in', async () => {
    expect(await openTo('nobody', 'NOT_SIGNED_IN')).toEqual(WITHOUT_SIGN_IN)
})

test('a member is refused everything but these', async () => {
    expect(await openTo('member', 'ADMIN_ONLY')).toEqual(
        [...WITHOUT_SIGN_IN, ...FOR_MEMBERS].sort()
    )
})
