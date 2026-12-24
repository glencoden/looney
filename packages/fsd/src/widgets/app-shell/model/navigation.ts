import {
    CalendarDotsIcon,
    ChartBarIcon,
    MusicNotesIcon,
    PlaylistIcon,
    type Icon,
} from '@phosphor-icons/react'

export type NavigationItem = { segment: string; label: string; icon: Icon }

export const NAVIGATION: readonly NavigationItem[] = [
    { segment: 'events', label: 'Events', icon: CalendarDotsIcon },
    { segment: 'setlists', label: 'Setlists', icon: PlaylistIcon },
    { segment: 'songs', label: 'Songs', icon: MusicNotesIcon },
    { segment: 'analytics', label: 'Analytics', icon: ChartBarIcon },
]

export function isWithin(pathname: string, href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`)
}
