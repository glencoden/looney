import type { LandingCopy } from '../model/content'
import { CALL_TO_ACTION } from './call-to-action'
import { Lettering } from './Lettering'
import { TeaserVideo, type TeaserSources } from './TeaserVideo'

export type LogoSource = { src: string; srcSet: string }

/** The old website's first screen: yellow, the tilted logo, the city, the lettering. */
export function Hero({
    copy,
    logo,
    cityHref,
    teaser,
}: {
    copy: LandingCopy
    logo: LogoSource
    cityHref: string
    teaser: TeaserSources
}) {
    const { hero, band, otherLanguage } = copy

    return (
        <section
            aria-labelledby="hero-title"
            className="relative isolate flex min-h-svh flex-col justify-center overflow-hidden bg-lemon pt-6 px-main pb-28 text-black lg:pt-28 lg:pb-24"
        >
            <div
                aria-hidden
                className="halftone absolute inset-0 -z-10 text-white/70"
            />
            <img
                src={cityHref}
                alt=""
                width={800}
                height={800}
                fetchPriority="low"
                className="absolute bottom-16 -left-6 -z-10 h-[60vmin] w-auto opacity-80 blur-[2px] lg:top-24 lg:right-4 lg:bottom-auto lg:left-auto lg:blur-[5px]"
            />
            <Lettering className="absolute right-0 -bottom-4 -z-10 hidden text-[11vw] text-white opacity-80 blur-[5px] sm:flex lg:right-auto lg:left-4 lg:text-[min(13vw,22vh)]" />

            <a
                href={otherLanguage.href}
                lang={otherLanguage.locale}
                hrefLang={otherLanguage.locale}
                aria-label={otherLanguage.label}
                className="absolute top-3 right-3 flex size-11 touch-manipulation items-center justify-center border-2 border-black bg-white text-sm font-semibold uppercase shadow-brutal-sm outline-none focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-offset-2 lg:hidden pressed:translate-x-0.5 pressed:translate-y-0.5 pressed:bg-yellow-300 pressed:shadow-none"
            >
                {otherLanguage.locale}
            </a>

            <div className="mx-auto grid w-full max-w-7xl items-center justify-items-center gap-x-12 gap-y-7 lg:grid-cols-[5fr_7fr] lg:justify-items-start">
                <div className="flex flex-col items-center gap-5 text-center lg:col-start-1 lg:row-start-1 lg:items-start lg:gap-7 lg:self-end lg:text-left">
                    <div className="relative w-[52vw] max-w-56 -rotate-[10deg] lg:max-w-80">
                        <img
                            {...logo}
                            alt=""
                            aria-hidden
                            sizes="(min-width: 1024px) 320px, 224px"
                            className="motion-safe:animate-logo-glow absolute inset-0 size-full scale-110 blur-[12px] brightness-0 invert motion-reduce:opacity-60"
                        />
                        <img
                            {...logo}
                            alt={`${band.name} Karaoke`}
                            width={480}
                            height={325}
                            sizes="(min-width: 1024px) 320px, 224px"
                            fetchPriority="high"
                            className="relative h-auto w-full drop-shadow-[3px_3px_0_#000]"
                        />
                    </div>
                    <h1
                        id="hero-title"
                        className="text-[clamp(2.5rem,13vw,4.25rem)] leading-[0.9] font-black tracking-tight text-balance uppercase lg:text-[clamp(3.5rem,6.2vw,6.5rem)]"
                    >
                        {hero.title}
                    </h1>
                    <p className="-rotate-2 font-display text-3xl leading-tight text-pink-600 lg:text-5xl">
                        {hero.tagline}
                    </p>
                </div>
                <div className="w-full rotate-1 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:rotate-[1.5deg]">
                    <TeaserVideo sources={teaser} copy={hero.video} />
                </div>
                <a
                    href="#contact"
                    className={`${CALL_TO_ACTION} mt-4 h-14 -rotate-1 px-8 text-lg lg:col-start-1 lg:row-start-2 lg:mt-0 lg:h-16 lg:self-start lg:text-2xl`}
                >
                    {hero.cta}
                </a>
            </div>
        </section>
    )
}
