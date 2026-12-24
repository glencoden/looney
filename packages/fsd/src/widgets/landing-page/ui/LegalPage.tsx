import type { ReactNode } from 'react'
import { SiteFooter, type FooterCopy } from './SiteFooter'

export type LegalCopy = {
    title: string
    /** Shown on the page for as long as a lawyer has not replaced the text. */
    placeholderNotice: string
    placeholderMark: string
    sections: {
        heading: string
        paragraphs: string[]
        /** Text the band still has to supply. */
        isPlaceholder?: boolean
    }[]
}

export function LegalPage({
    copy,
    footer,
    logo,
    footerLogo,
    homeHref,
}: {
    copy: LegalCopy
    footer: FooterCopy
    logo: ReactNode
    footerLogo: ReactNode
    homeHref: string
}) {
    return (
        <div className="flex min-h-svh flex-col bg-blue-800">
            <header className="pt-6 px-main">
                <a
                    href={homeHref}
                    className="inline-block -rotate-6 outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 active:opacity-70"
                >
                    {logo}
                </a>
            </header>
            <main className="mx-auto w-full max-w-3xl flex-1 py-10 px-main lg:py-14">
                <article className="border-4 border-black bg-white p-6 text-black shadow-brutal-lg lg:p-10">
                    <h1 className="text-3xl leading-tight font-black break-words uppercase lg:text-5xl">
                        {copy.title}
                    </h1>
                    <p className="mt-5 border-2 border-black bg-lemon px-3 py-2 text-sm font-semibold">
                        {copy.placeholderNotice}
                    </p>
                    {copy.sections.map(
                        ({ heading, paragraphs, isPlaceholder }) => (
                            <section key={heading} className="mt-8">
                                <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl leading-tight font-black">
                                    {heading}
                                    {isPlaceholder && (
                                        <span className="bg-pink-600 px-2 py-0.5 text-xs font-semibold tracking-wide uppercase">
                                            {copy.placeholderMark}
                                        </span>
                                    )}
                                </h2>
                                {paragraphs.map((paragraph) => (
                                    <p
                                        key={paragraph}
                                        className="mt-3 leading-relaxed break-words whitespace-pre-line"
                                    >
                                        {paragraph}
                                    </p>
                                ))}
                            </section>
                        )
                    )}
                </article>
            </main>
            <SiteFooter copy={footer} logo={footerLogo} />
        </div>
    )
}
