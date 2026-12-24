type OpenSession = { _id: string; startsAt: number }

/**
 * Which of the open sessions the stage shows: the one chosen, or shown until
 * now, as long as it is open. Else the only one, or the only one that runs.
 * Null leaves it to someone at the tool.
 */
export function chooseSession<Session extends OpenSession>(
    sessions: readonly Session[],
    currentId: string | null,
    now: number
): Session | null {
    const running = sessions.filter(({ startsAt }) => startsAt <= now)
    const only =
        sessions.length === 1
            ? sessions[0]
            : running.length === 1
              ? running[0]
              : undefined

    return sessions.find(({ _id }) => _id === currentId) ?? only ?? null
}
