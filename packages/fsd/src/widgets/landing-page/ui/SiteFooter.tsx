import type { ReactNode } from 'react'
import type { LandingCopy, Link } from '../model/content'

const LINK =
    'flex min-h-11 items-center underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-yellow-300 active:opacity-70'

export type FooterCopy = Pick<
    LandingCopy,
    'band' | 'footer' | 'otherLanguage'
> & { home?: Link }

/** `hasNavigation` leaves room for the bar a phone keeps at its foot. */
export function SiteFooter({
    copy: { band, footer, otherLanguage, home },
    logo,
    hasNavigation = false,
}: {
    copy: FooterCopy
    logo: ReactNode
    hasNavigation?: boolean
}) {
    return (
        <footer
            className={`flex flex-col items-center gap-4 bg-black pt-10 px-main text-sm font-semibold text-white lg:flex-row lg:justify-between lg:pb-10 ${hasNavigation ? 'pb-28' : 'pb-10'}`}
        >
            {logo}
            <nav aria-label={footer.rights}>
                <ul className="flex flex-wrap items-center justify-center gap-x-6">
                    {home && (
                        <li>
                            <a href={home.href} className={LINK}>
                                {home.label}
                            </a>
                        </li>
                    )}
                    <li>
                        <a href={footer.imprint.href} className={LINK}>
                            {footer.imprint.label}
                        </a>
                    </li>
                    <li>
                        <a href={footer.privacy.href} className={LINK}>
                            {footer.privacy.label}
                        </a>
                    </li>
                    <li>
                        <a
                            href={otherLanguage.href}
                            lang={otherLanguage.locale}
                            hrefLang={otherLanguage.locale}
                            className={LINK}
                        >
                            {otherLanguage.label}
                        </a>
                    </li>
                </ul>
            </nav>
            <p className="text-neutral-300">© {band.name}</p>
        </footer>
    )
}
