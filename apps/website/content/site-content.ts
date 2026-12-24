import type { LandingCopy, LegalCopy } from '@looney/fsd/widgets/landing-page'

/**
 * Marks a text the band is to replace. It changes nothing on the page: search
 * a content file for `placeholder` to find what is still to be written.
 */
export const placeholder = (
    strings: TemplateStringsArray,
    ...values: unknown[]
) => String.raw({ raw: strings }, ...values)

/** Everything the website says in one language. */
export type SiteContent = {
    landing: LandingCopy
    meta: {
        /** The home page's title, shown whole. */
        title: string
        description: string
        /** What the band is, for search engines and answer engines. */
        about: string
        genres: string[]
        ogAlt: string
        ogTagline: string
    }
    /**
     * The band's profiles elsewhere, for the structured data. Only complete
     * addresses of real profiles belong here; an empty list emits nothing.
     */
    sameAs: string[]
    imprint: LegalCopy & { description: string }
    privacy: LegalCopy & { description: string }
    notFound: { title: string; home: string }
}
