import { Suspense, type ReactNode } from 'react'
import type { LandingCopy, LandingData } from '../model/content'
import { ContactSection } from './ContactSection'
import { EventsSection } from './EventsSection'
import { FaqSection } from './FaqSection'
import { Hero, type LogoSource } from './Hero'
import { LetteringSymbols } from './Lettering'
import { ReferencesSection } from './ReferencesSection'
import { SectionNavigation } from './SectionNavigation'
import { SiteFooter } from './SiteFooter'
import { SongsSection } from './SongsSection'
import { Tape } from './Tape'
import type { TeaserSources } from './TeaserVideo'

export type LandingAssets = {
    logo: LogoSource
    footerLogo: ReactNode
    city: string
    teaser: TeaserSources
}

export function LandingPage({
    copy,
    data,
    assets,
    contactAction,
}: {
    copy: LandingCopy
    data: LandingData
    assets: LandingAssets
    contactAction: string
}) {
    return (
        <div className="overflow-x-clip">
            <a
                href="#content"
                className="fixed top-2 left-2 z-50 -translate-y-20 border-2 border-black bg-white px-4 py-3 font-semibold text-black shadow-brutal outline-none focus-visible:translate-y-0"
            >
                {copy.navigation.skip}
            </a>
            <LetteringSymbols />
            <SectionNavigation
                copy={copy.navigation}
                otherLanguage={copy.otherLanguage}
            />
            <main id="content">
                <Hero
                    copy={copy}
                    logo={assets.logo}
                    cityHref={assets.city}
                    teaser={assets.teaser}
                />
                <Tape words={copy.hero.tape} className="bg-black text-lemon" />
                {/* Each boundary is brought to life by itself, so that a phone
                    is never kept busy by the whole page at once. */}
                <Suspense>
                    <EventsSection
                        copy={copy}
                        events={data.events}
                        today={data.today}
                    />
                </Suspense>
                <Suspense>
                    <SongsSection copy={copy} songs={data.songs} />
                </Suspense>
                <Suspense>
                    <ReferencesSection
                        copy={copy}
                        references={data.references}
                        cityHref={assets.city}
                    />
                </Suspense>
                <Suspense>
                    <FaqSection copy={copy} songCount={data.songs.length} />
                </Suspense>
                <Tape
                    words={[copy.hero.cta, copy.band.name]}
                    className="bg-pink-600 text-black"
                />
                <Suspense>
                    <ContactSection copy={copy} action={contactAction} />
                </Suspense>
            </main>
            <SiteFooter copy={copy} logo={assets.footerLogo} hasNavigation />
        </div>
    )
}
