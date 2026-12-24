'use client'

import { cn } from '@looney/ui/lib/utils'
import { useEffect, useEffectEvent, useState } from 'react'
import { keyAct } from '../lib/key-act'
import { useIsPointerIdle } from '../model/idle-pointer'
import { useStageState } from '../model/stage'
import type { StageTool, StageView } from '../model/stage-tool'
import { Call } from './Call'
import { ChooseSession } from './ChooseSession'
import { Countdown, Ended, Home, NoSession } from './Home'
import { Lyrics } from './Lyrics'
import { Pairing } from './Pairing'
import { StageMenu } from './StageMenu'
import { Trouble } from './Trouble'

/** The display on stage. Read from three metres, and moved by keys alone. */
export function StageScreen({
    tool,
    logoUrl,
}: {
    tool: StageTool
    logoUrl: string
}) {
    const state = useStageState(tool)
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const isPointerIdle = useIsPointerIdle()
    const isTyping = isMenuOpen || state?.view.name === 'pairing'

    const press = useEffectEvent((event: KeyboardEvent) => {
        const act = isTyping
            ? null
            : keyAct(event, tool, () => setIsMenuOpen(true))

        if (act) {
            event.preventDefault()
            act()
        }
    })

    useEffect(() => {
        document.addEventListener('keydown', press)

        return () => document.removeEventListener('keydown', press)
    }, [])

    return (
        <div
            className={cn(
                'relative h-dvh overflow-hidden select-none [--u:min(1vw,1.7778vh)]',
                isPointerIdle && !isTyping && 'cursor-none'
            )}
        >
            {state && (
                <>
                    <View view={state.view} tool={tool} />
                    {state.view.name !== 'lyrics' && (
                        <img
                            src={logoUrl}
                            alt=""
                            className="absolute top-[4vh] left-[3vw] w-[calc(11*var(--u))]"
                        />
                    )}
                    <Trouble status={state.status} />
                    <StageMenu
                        status={state.status}
                        tool={tool}
                        isOpen={isMenuOpen}
                        onOpenChange={setIsMenuOpen}
                    />
                </>
            )}
        </div>
    )
}

function View({ view, tool }: { view: StageView; tool: StageTool }) {
    switch (view.name) {
        case 'loading':
            return null
        case 'pairing':
            return <Pairing isKeyRefused={view.isKeyRefused} tool={tool} />
        case 'no-session':
            return <NoSession band={view.band} />
        case 'choose-session':
            return <ChooseSession sessions={view.sessions} tool={tool} />
        case 'countdown':
            return <Countdown {...view} />
        case 'home':
            return <Home title={view.title} joinUrl={view.joinUrl} />
        case 'call':
            return <Call {...view} />
        case 'lyrics':
            return <Lyrics key={view.id} view={view} tool={tool} />
        case 'ended':
            return <Ended title={view.title} />
    }
}
