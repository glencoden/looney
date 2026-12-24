import { api } from '@looney/api/convex'
import { refusalCodeOf } from '@looney/domain/refusal'
import { ConvexClient, ConvexHttpClient } from 'convex/browser'
import type { FunctionArgs, FunctionReturnType } from 'convex/server'
import { ConvexError } from 'convex/values'

export type StageOrganization = FunctionReturnType<
    typeof api.stage.screen.readOrganization
>
export type StageSession = NonNullable<
    FunctionReturnType<typeof api.stage.screen.readSession>
>
export type StageSong = FunctionReturnType<
    typeof api.stage.screen.listSongs
>[number]

type Listeners = {
    onOrganization: (organization: StageOrganization) => void
    onSession: (session: StageSession | null) => void
    onSongs: (songs: StageSong[]) => void
    onOnline: (isOnline: boolean) => void
    onKeyRefused: () => void
    onError: (where: string, error: unknown) => void
}

/** Shorter cuts are hiccups that nobody needs to know of. */
const OFFLINE_AFTER_MS = 2000

export const isKeyRefusal = (error: unknown): boolean =>
    error instanceof ConvexError &&
    refusalCodeOf(error.data) === 'STAGE_KEY_UNKNOWN'

/**
 * What Convex knows, live. The connection comes back by itself, and until then
 * nothing is called, so that whoever listens keeps what they have.
 */
export class StageFeed {
    private readonly client: ConvexClient
    private readonly stops: (() => void)[] = []
    private stopSession: (() => void) | null = null
    private offlineTimer: ReturnType<typeof setTimeout> | undefined
    private isClosed = false

    constructor(
        url: string,
        private readonly stageKey: string,
        private readonly listeners: Listeners
    ) {
        this.client = new ConvexClient(url)
        this.stops.push(
            this.client.onUpdate(
                api.stage.screen.readOrganization,
                { stageKey },
                this.whileOpen(listeners.onOrganization),
                (error) => this.fail('organization', error)
            ),
            this.client.onUpdate(
                api.stage.screen.listSongs,
                { stageKey },
                this.whileOpen(listeners.onSongs),
                (error) => this.fail('songs', error)
            ),
            this.client.subscribeToConnectionState(({ isWebSocketConnected }) =>
                this.noticeConnection(isWebSocketConnected)
            )
        )
    }

    showSession(sessionId: string | null) {
        this.stopSession?.()
        this.stopSession =
            sessionId === null
                ? null
                : this.client.onUpdate(
                      api.stage.screen.readSession,
                      { stageKey: this.stageKey, sessionId },
                      this.whileOpen(this.listeners.onSession),
                      (error) => this.fail('session', error)
                  )
    }

    close() {
        this.isClosed = true
        clearTimeout(this.offlineTimer)
        this.stopSession?.()
        this.stops.forEach((stop) => stop())
        void this.client.close()
    }

    private whileOpen<Value>(listener: (value: Value) => void) {
        return (value: Value) => {
            if (!this.isClosed) {
                listener(value)
            }
        }
    }

    private noticeConnection(isConnected: boolean) {
        clearTimeout(this.offlineTimer)

        if (this.isClosed) {
            return
        }

        if (isConnected) {
            this.listeners.onOnline(true)
        } else {
            this.offlineTimer = setTimeout(
                () => this.listeners.onOnline(false),
                OFFLINE_AFTER_MS
            )
        }
    }

    private fail(where: string, error: unknown) {
        if (this.isClosed) {
            return
        }

        if (isKeyRefusal(error)) {
            this.listeners.onKeyRefused()
        } else {
            this.listeners.onError(where, error)
        }
    }
}

/** Whether the key opens an organization. Rejects when nobody answers. */
export async function checkStageKey(
    url: string,
    stageKey: string
): Promise<boolean> {
    try {
        await new ConvexHttpClient(url).query(
            api.stage.screen.readOrganization,
            { stageKey }
        )

        return true
    } catch (error) {
        if (isKeyRefusal(error)) {
            return false
        }

        throw error
    }
}

/** Travels apart from the stage's own connection, so as not to hold it up. */
export function uploadLog(
    url: string,
    upload: FunctionArgs<typeof api.stage.diagnostic.upload>
) {
    return new ConvexHttpClient(url).mutation(
        api.stage.diagnostic.upload,
        upload
    )
}
