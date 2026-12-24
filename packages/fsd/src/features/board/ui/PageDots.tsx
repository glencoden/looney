import { cn } from '@looney/ui/lib/utils'
import type { Column } from '../model/lip-drag'

/** On a phone, which of the two pages is in view. */
export function PageDots({
    page,
    hasNews,
    onShow,
}: {
    page: Column
    /** Lips have just come in on the waiting page. */
    hasNews: boolean
    onShow: (page: Column) => void
}) {
    return (
        <nav
            aria-label="Pages"
            className="flex shrink-0 justify-center border-t-2 border-black bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden"
        >
            <PageDot
                label="Live"
                isCurrent={page === 'left'}
                onShow={() => onShow('left')}
            />
            <PageDot
                label="Waiting"
                isCurrent={page === 'right'}
                hasNews={hasNews}
                onShow={() => onShow('right')}
            />
        </nav>
    )
}

function PageDot({
    label,
    isCurrent,
    hasNews = false,
    onShow,
}: {
    label: string
    isCurrent: boolean
    hasNews?: boolean
    onShow: () => void
}) {
    return (
        <button
            type="button"
            aria-current={isCurrent || undefined}
            className={cn(
                'flex h-12 w-32 touch-manipulation items-center justify-center gap-2 text-xs font-semibold text-white active:bg-white/20',
                !isCurrent && 'text-white/70'
            )}
            onClick={onShow}
        >
            <span
                className={cn(
                    'size-3 rounded-full border-2 border-white',
                    isCurrent && 'bg-white',
                    hasNews && 'animate-pulse border-accent bg-accent'
                )}
            />
            {label}
        </button>
    )
}
