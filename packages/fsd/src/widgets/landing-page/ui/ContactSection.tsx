import type { LandingCopy } from '../model/content'
import { ContactForm } from './ContactForm'
import { SectionHeading } from './SectionHeading'

const STICKERS = [
    '-rotate-3 bg-pink-600 fly-left lg:ml-2',
    'rotate-2 bg-white fly-right lg:ml-16',
    '-rotate-1 bg-yellow-400 fly-left lg:ml-6',
]

export function ContactSection({
    copy: { contact: copy, band },
    action,
}: {
    copy: LandingCopy
    action: string
}) {
    return (
        <section
            id="contact"
            aria-labelledby="contact-heading"
            className="relative flex min-h-svh flex-col justify-center overflow-x-clip bg-blue-700 pt-24 px-main pb-24 text-white lg:pt-36"
        >
            <div
                aria-hidden
                className="halftone absolute inset-0 text-blue-600"
            />
            <div className="relative mx-auto grid w-full max-w-6xl items-start gap-x-16 gap-y-8 lg:grid-cols-[2fr_3fr]">
                <div className="flex flex-col items-start gap-8">
                    <SectionHeading
                        id="contact-heading"
                        className="bg-lemon text-black"
                    >
                        {copy.heading}
                    </SectionHeading>
                    <p className="font-display text-2xl leading-snug lg:text-3xl">
                        <span className="block">{copy.direct}</span>
                        <a
                            href={`mailto:${band.email}`}
                            className="inline-flex min-h-11 items-center break-all text-yellow-300 underline decoration-2 underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 active:opacity-70"
                        >
                            {band.email}
                        </a>
                    </p>
                    <ul className="flex flex-wrap items-start gap-x-3 gap-y-4 lg:flex-col lg:pt-4">
                        {copy.occasions.map((occasion, index) => (
                            <li
                                key={occasion}
                                className={`fly border-4 border-black px-3 py-1 text-base font-black text-black uppercase shadow-brutal lg:px-4 lg:text-2xl ${STICKERS[index % STICKERS.length]}`}
                            >
                                {occasion}
                            </li>
                        ))}
                    </ul>
                </div>
                <ContactForm
                    copy={copy.form}
                    action={action}
                    fallbackEmail={band.email}
                />
            </div>
        </section>
    )
}
