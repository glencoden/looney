import { formatInstant } from '../../../shared/calendar'
import type { StageTool, StageView } from '../model/stage-tool'
import { Party } from './Party'

export function ChooseSession({
    sessions,
    tool,
}: Pick<Extract<StageView, { name: 'choose-session' }>, 'sessions'> & {
    tool: StageTool
}) {
    return (
        <Party>
            <h1 className="text-[calc(4.4*var(--u))] leading-tight font-bold text-yellow-400">
                Which session?
            </h1>
            <ul className="mt-[5vh] flex max-h-[60vh] w-[60vw] flex-col gap-[calc(1.4*var(--u))] overflow-y-auto p-[calc(1*var(--u))]">
                {sessions.map(({ _id, title, startsAt }, index) => (
                    <li key={_id}>
                        <button
                            type="button"
                            autoFocus={index === 0}
                            onClick={() => tool.chooseSession(_id)}
                            className="surface-paper flex w-full items-baseline justify-between gap-[2vw] border-[calc(0.25*var(--u))] border-black bg-white px-[calc(2*var(--u))] py-[calc(1.2*var(--u))] text-left shadow-[calc(0.5*var(--u))_calc(0.5*var(--u))_0_#000] outline-none hover:bg-blue-50 focus-visible:bg-yellow-200 active:translate-x-1 active:translate-y-1 active:bg-yellow-300 active:shadow-none"
                        >
                            <span className="min-w-0 truncate text-[calc(2.4*var(--u))] font-bold">
                                {title}
                            </span>
                            <span className="shrink-0 text-[calc(1.6*var(--u))] font-medium">
                                {formatInstant(startsAt)}
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </Party>
    )
}
