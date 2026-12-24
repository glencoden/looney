import { absoluteUrl } from '@/lib/seo/metadata'
import {
    DEFAULT_LOCALE,
    IS_LEGAL_TEXT_PENDING,
    LOCALES,
    PATHS,
    type PageName,
} from '@/lib/site'
import { readSiteData } from '@/lib/site-data'
import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'
export const revalidate = 3600

const INDEXED: PageName[] = IS_LEGAL_TEXT_PENDING
    ? ['home']
    : ['home', 'imprint', 'privacy']

/** Every indexed page in every language, each naming the others. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const { today } = await readSiteData()

    return INDEXED.flatMap((page) =>
        LOCALES.map((locale) => ({
            url: absoluteUrl(PATHS[page][locale]),
            ...(page === 'home' && {
                lastModified: today,
                changeFrequency: 'weekly' as const,
            }),
            priority: page === 'home' ? 1 : 0.2,
            alternates: {
                languages: {
                    ...Object.fromEntries(
                        LOCALES.map((other) => [
                            other,
                            absoluteUrl(PATHS[page][other]),
                        ])
                    ),
                    'x-default': absoluteUrl(PATHS[page][DEFAULT_LOCALE]),
                },
            },
        }))
    )
}
