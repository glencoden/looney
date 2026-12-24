import { LYRICS_START } from '@looney/domain/stage'
import { useEffect, useState } from 'react'
import type { StageBeat, StageState, StageTool } from './stage-tool'

/** Null until the tool has spoken. */
export function useStageState(tool: StageTool): StageState | null {
    const [state, setState] = useState<StageState | null>(null)

    useEffect(() => tool.onState(setState), [tool])

    return state
}

export function useStageBeat(tool: StageTool): StageBeat {
    const [beat, setBeat] = useState<StageBeat>({
        place: LYRICS_START,
        noteCount: 0,
    })

    useEffect(() => tool.onBeat(setBeat), [tool])

    return beat
}
