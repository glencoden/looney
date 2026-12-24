import type { StageStatus } from '../model/stage-tool'

/** Only what keeps the show from going on by itself, for whoever looks after it. */
export function Trouble({ status }: { status: StageStatus }) {
    const { band, isOnline, isAutoLyrics, udp, replay } = status
    const troubles = [
        replay && `Replay: ${replay.title}`,
        band !== null && !isOnline && 'No connection',
        udp.problem !== null && `No note signal: port ${udp.port} is not free`,
        !isAutoLyrics && 'Auto lyrics off',
    ].filter((trouble) => typeof trouble === 'string')

    return (
        troubles.length > 0 && (
            <ul
                role="status"
                className="absolute top-[2vh] right-[2vw] flex flex-col items-end gap-[calc(0.5*var(--u))]"
            >
                {troubles.map((trouble) => (
                    <li
                        key={trouble}
                        className="border-2 border-black bg-yellow-400 px-[calc(0.8*var(--u))] text-[calc(1.4*var(--u))] font-bold text-black"
                    >
                        {trouble}
                    </li>
                ))}
            </ul>
        )
    )
}
