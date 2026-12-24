import type { SessionState } from '@looney/domain/karaoke'
import { Badge } from '@looney/ui/components/badge'

const LABEL: Record<SessionState, string> = {
    'not-started': 'Not started',
    running: 'Running',
    ended: 'Ended',
}

const LOOK: Record<SessionState, string> = {
    'not-started': 'bg-white text-black',
    running: 'bg-accent text-black',
    ended: 'bg-blue-100 text-black',
}

export function SessionBadge({ state }: { state: SessionState }) {
    return <Badge className={LOOK[state]}>{LABEL[state]}</Badge>
}
