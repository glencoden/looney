'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { SECTION_IDS, type LandingCopy, type SectionId } from '../model/content'

const BUTTON =
    'relative flex h-12 touch-manipulation items-center overflow-hidden border-[3px] border-black bg-blue-800 px-2.5 text-xs font-semibold tracking-wide text-blue-300 uppercase shadow-brutal outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-offset-2 focus-visible:ring-offset-black aria-[current]:animate-flicker-primary aria-[current]:text-white pressed:translate-x-0.5 pressed:translate-y-0.5 pressed:bg-blue-700 pressed:shadow-brutal-sm min-[400px]:px-3.5 min-[400px]:text-sm lg:h-14 lg:border-4 lg:px-6 lg:text-xl'

// The lit button glows in a brighter blue than its own, inside its frame.
const NEON = { '--neon': 'var(--color-blue-500)' } as CSSProperties

/** The section that lies across the middle of the screen, if it has a button. */
function useActiveSection(): SectionId | null {
    const [active, setActive] = useState<SectionId | null>(null)

    useEffect(() => {
        const inSight = new Set<string>()
        const observer = new IntersectionObserver(
            (entries) => {
                for (const { target, isIntersecting } of entries) {
                    if (isIntersecting) {
                        inSight.add(target.id)
                    } else {
                        inSight.delete(target.id)
                    }
                }

                setActive(SECTION_IDS.find((id) => inSight.has(id)) ?? null)
            },
            { rootMargin: '-50% 0px -50% 0px' }
        )

        for (const id of SECTION_IDS) {
            const section = document.getElementById(id)

            if (section) {
                observer.observe(section)
            }
        }

        // Without a touch listener a phone shows no pressed state until the
        // finger has left again.
        const noop = () => {}

        document.addEventListener('touchstart', noop, { passive: true })

        return () => {
            observer.disconnect()
            document.removeEventListener('touchstart', noop)
        }
    }, [])

    return active
}

/**
 * Along the bottom on a phone, where a thumb reaches it, and along the top on
 * a wide screen. A link scrolls by itself; this only lights the button of the
 * section in sight.
 */
export function SectionNavigation({
    copy,
    otherLanguage,
}: {
    copy: LandingCopy['navigation']
    otherLanguage: LandingCopy['otherLanguage']
}) {
    const active = useActiveSection()

    return (
        <nav
            aria-label={copy.label}
            className="fixed inset-x-0 bottom-0 z-40 flex justify-center bg-black px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:top-0 lg:right-0 lg:bottom-auto lg:left-auto lg:bg-transparent lg:px-8 lg:pt-6 lg:pb-0"
        >
            <ul className="hand-placed flex -translate-y-3 items-center gap-1.5 min-[400px]:gap-2.5 lg:translate-y-0 lg:gap-6">
                {SECTION_IDS.map((id) => (
                    <li key={id} className="relative">
                        <a
                            href={`#${id}`}
                            aria-current={
                                active === id ? 'location' : undefined
                            }
                            className={BUTTON}
                            style={NEON}
                        >
                            {copy[id]}
                        </a>
                    </li>
                ))}
                <li className="relative hidden lg:block">
                    <a
                        href={otherLanguage.href}
                        lang={otherLanguage.locale}
                        hrefLang={otherLanguage.locale}
                        aria-label={otherLanguage.label}
                        className="flex size-11 touch-manipulation items-center justify-center border-2 border-black bg-white text-sm font-semibold text-black uppercase shadow-brutal-sm outline-none focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-offset-2 pressed:translate-x-0.5 pressed:translate-y-0.5 pressed:bg-yellow-300 pressed:shadow-none"
                    >
                        {otherLanguage.locale}
                    </a>
                </li>
            </ul>
        </nav>
    )
}
