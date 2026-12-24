import { cn } from '@looney/ui/lib/utils'
import { fill, type LandingCopy } from '../model/content'
import { SectionHeading } from './SectionHeading'

const TILTS = ['-rotate-1', 'rotate-[0.75deg]', 'rotate-1', '-rotate-[0.5deg]']

/**
 * The answers with the song count filled in, as the page and its markup give
 * them. An answer that counts songs is left out while there are none to count.
 */
export function faqItems(copy: LandingCopy, songCount: number) {
    return copy.faq.items
        .filter(
            ({ answer }) => songCount > 0 || !answer.includes('{songCount}')
        )
        .map(({ question, answer }) => ({
            question,
            answer: fill(answer, { songCount }),
        }))
}

export function FaqSection({
    copy,
    songCount,
}: {
    copy: LandingCopy
    songCount: number
}) {
    return (
        <section
            id="faq"
            aria-labelledby="faq-heading"
            className="seam flex min-h-svh flex-col justify-center overflow-x-clip bg-yellow-300 pt-28 px-main pb-24 text-black lg:pt-44 lg:pb-32"
        >
            <div className="relative mx-auto flex w-full max-w-6xl flex-col items-start gap-8 lg:gap-12">
                <SectionHeading
                    id="faq-heading"
                    className="bg-blue-800 text-white"
                >
                    {copy.faq.heading}
                </SectionHeading>
                <div className="grid w-full gap-6 md:grid-cols-2 lg:gap-8">
                    {faqItems(copy, songCount).map(
                        ({ question, answer }, index) => (
                            <article
                                key={question}
                                className={cn(
                                    'fly border-4 border-black bg-white p-5 shadow-brutal-lg lg:p-7',
                                    TILTS[index % TILTS.length],
                                    index % 2 === 0 ? 'fly-left' : 'fly-right'
                                )}
                            >
                                <h3 className="text-xl leading-tight font-black text-balance lg:text-2xl">
                                    {question}
                                </h3>
                                <p className="mt-3 leading-relaxed lg:text-lg">
                                    {answer}
                                </p>
                            </article>
                        )
                    )}
                </div>
            </div>
        </section>
    )
}
