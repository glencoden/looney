import {
    LandingPage,
    LegalPage,
    type Locale,
} from '@looney/fsd/widgets/landing-page'
import logoWhite from '@looney/ui/assets/logo-white.png'
import logo from '@looney/ui/assets/logo.png'
import type { Metadata } from 'next'
import { getImageProps, type ImageProps } from 'next/image'
import { preload } from 'react-dom'
import { JsonLd } from './seo/JsonLd'
import { homeJsonLd, subpageJsonLd } from './seo/json-ld'
import { pageMetadata } from './seo/metadata'
import {
    CONTACT_ACTION,
    CONTENT,
    IS_LEGAL_TEXT_PENDING,
    PATHS,
    TEASER,
} from './site'
import { readSiteData } from './site-data'

const HERO_LOGO = {
    src: '/logo-480.webp',
    srcSet: '/logo-240.webp 240w, /logo-480.webp 480w',
}

/**
 * An image in the sizes and formats the image optimizer offers, as a plain
 * element: `next/image` itself would send its script along.
 */
function Picture(props: ImageProps) {
    // eslint-disable-next-line @next/next/no-img-element -- these props are what next/image would render
    return <img {...getImageProps(props).props} />
}

function FooterLogo({ name }: { name: string }) {
    return (
        <Picture
            src={logoWhite}
            alt={name}
            sizes="96px"
            className="h-auto w-24"
        />
    )
}

export function homeMetadata(locale: Locale): Metadata {
    const { title, description } = CONTENT[locale].meta

    return pageMetadata({ page: 'home', locale, title, description })
}

export async function HomePage({ locale }: { locale: Locale }) {
    const { landing } = CONTENT[locale]
    const data = await readSiteData()

    preload(TEASER.poster, { as: 'image', fetchPriority: 'high' })

    return (
        <>
            <JsonLd data={homeJsonLd(locale, data)} />
            <LandingPage
                copy={landing}
                data={{
                    ...data,
                    references: data.references.map(
                        ({ name, url, logoUrl }) => ({
                            name,
                            url,
                            logo: (
                                <Picture
                                    src={logoUrl}
                                    alt={name}
                                    width={160}
                                    height={160}
                                />
                            ),
                        })
                    ),
                }}
                assets={{
                    logo: HERO_LOGO,
                    footerLogo: <FooterLogo name={landing.band.name} />,
                    city: '/city.svg',
                    teaser: TEASER,
                }}
                contactAction={CONTACT_ACTION}
            />
        </>
    )
}

type LegalPageName = 'imprint' | 'privacy'

export function legalMetadata(page: LegalPageName, locale: Locale): Metadata {
    const { title, description } = CONTENT[locale][page]
    const { name } = CONTENT[locale].landing.band

    return pageMetadata({
        page,
        locale,
        title: `${title} | ${name}`,
        description,
        isIndexed: !IS_LEGAL_TEXT_PENDING,
    })
}

export function LegalTextPage({
    page,
    locale,
}: {
    page: LegalPageName
    locale: Locale
}) {
    const content = CONTENT[locale]
    const { landing } = content
    const copy = content[page]
    const home = PATHS.home[locale]

    return (
        <>
            <JsonLd data={subpageJsonLd(page, locale, copy)} />
            <LegalPage
                copy={copy}
                footer={{
                    ...landing,
                    otherLanguage: {
                        ...landing.otherLanguage,
                        href: PATHS[page][landing.otherLanguage.locale],
                    },
                    home: { label: landing.band.name, href: home },
                }}
                logo={
                    <Picture
                        src={logo}
                        alt={landing.band.name}
                        sizes="144px"
                        className="h-auto w-28 lg:w-36"
                        loading="eager"
                    />
                }
                footerLogo={<FooterLogo name={landing.band.name} />}
                homeHref={home}
            />
        </>
    )
}
