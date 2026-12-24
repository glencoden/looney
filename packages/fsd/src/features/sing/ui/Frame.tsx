import type { ReactNode } from 'react'

/**
 * The phone's screen, as far as the keyboard leaves it. On anything wider it
 * is a phone-sized column. It clips instead of hiding its overflow, so that
 * focusing something outside it cannot scroll the app out of place.
 */
export function Frame({ children }: { children: ReactNode }) {
    return (
        <div className="group/app fixed inset-x-0 top-[var(--app-top,0px)] mx-auto flex h-[var(--app-height,100dvh)] max-w-md flex-col overflow-clip bg-background text-foreground [container:app/size] sm:border-x-4 sm:border-black">
            {children}
        </div>
    )
}

/** A screen that says one thing and offers one way on. */
export function Notice({
    children,
    action,
}: {
    children: ReactNode
    action?: ReactNode
}) {
    return (
        <div className="flex h-full flex-col justify-center gap-6 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
            <p className="text-2xl leading-8 font-bold break-words hyphens-auto">
                {children}
            </p>
            {action}
        </div>
    )
}
