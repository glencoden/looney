import { OG_IMAGE_SIZE } from '@/lib/seo/metadata'
import { CONTENT, isLocale, LOCALES } from '@/lib/site'
import {
    GLYPH_HEIGHT,
    LETTERING,
    LETTERING_LINES,
    type Glyph,
} from '@looney/fsd/widgets/landing-page'
import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const dynamic = 'force-static'

export function generateStaticParams() {
    return LOCALES.map((locale) => ({ locale }))
}

const LEMON = '#f0ec00'
const PINK = '#e60076'

// The files are named in `outputFileTracingIncludes`, so the bundler need not
// follow these paths, which it could only do by taking the whole project along.
const asset = (...path: string[]) =>
    readFile(join(/* turbopackIgnore: true */ process.cwd(), ...path))

function GlyphImage({ glyph, height }: { glyph: Glyph; height: number }) {
    return (
        <svg
            width={(height * glyph.width) / GLYPH_HEIGHT}
            height={height}
            viewBox={`0 0 ${glyph.width} ${GLYPH_HEIGHT}`}
        >
            <path d={glyph.path} fill="currentColor" />
        </svg>
    )
}

/** The picture a shared link shows: the first screen of the site, as a poster. */
export async function GET(
    _request: Request,
    { params }: RouteContext<'/og/[locale]'>
) {
    const { locale } = await params

    if (!isLocale(locale)) {
        return new Response(null, { status: 404 })
    }

    const { landing, meta } = CONTENT[locale]
    const [black, script, logo] = await Promise.all([
        asset('assets', 'fonts', 'Poppins-Black.ttf'),
        asset('assets', 'fonts', 'Pacifico-Regular.ttf'),
        asset('..', '..', 'packages', 'ui', 'src', 'assets', 'logo.png'),
    ])
    const heart = LETTERING[3]!

    return new ImageResponse(
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                position: 'relative',
                overflow: 'hidden',
                background: LEMON,
                fontFamily: 'Poppins',
                color: '#000',
            }}
        >
            <div
                style={{
                    position: 'absolute',
                    right: -30,
                    top: 250,
                    display: 'flex',
                    flexDirection: 'column',
                    color: '#fff',
                    opacity: 0.7,
                }}
            >
                {LETTERING_LINES.map((line, row) => (
                    <div key={row} style={{ display: 'flex' }}>
                        {line.map((glyph, index) => (
                            <GlyphImage
                                key={index}
                                glyph={glyph}
                                height={170}
                            />
                        ))}
                    </div>
                ))}
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not sent to a browser */}
            <img
                alt=""
                src={`data:image/png;base64,${logo.toString('base64')}`}
                width={430}
                height={291}
                style={{
                    position: 'absolute',
                    left: 44,
                    top: 78,
                    transform: 'rotate(-10deg)',
                }}
            />

            <div
                style={{
                    position: 'absolute',
                    left: 540,
                    top: 56,
                    width: 640,
                    display: 'flex',
                    flexDirection: 'column',
                    fontSize: 112,
                    fontWeight: 900,
                    lineHeight: 0.92,
                    letterSpacing: -3,
                    textTransform: 'uppercase',
                }}
            >
                {landing.hero.title}
            </div>

            <div
                style={{
                    position: 'absolute',
                    left: 548,
                    top: 372,
                    display: 'flex',
                    fontFamily: 'Pacifico',
                    fontSize: 60,
                    color: PINK,
                    transform: 'rotate(-3deg)',
                }}
            >
                {meta.ogTagline}
            </div>

            <div
                style={{
                    position: 'absolute',
                    left: -40,
                    bottom: 34,
                    width: 1300,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 26,
                    padding: '14px 0',
                    background: '#000',
                    color: LEMON,
                    fontSize: 38,
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    transform: 'rotate(-2deg)',
                }}
            >
                {landing.contact.occasions.flatMap((occasion, index) => [
                    index > 0 && (
                        <GlyphImage
                            key={`heart-${index}`}
                            glyph={heart}
                            height={34}
                        />
                    ),
                    <span key={occasion}>{occasion}</span>,
                ])}
            </div>
        </div>,
        {
            ...OG_IMAGE_SIZE,
            fonts: [
                { name: 'Poppins', data: black, weight: 900, style: 'normal' },
                {
                    name: 'Pacifico',
                    data: script,
                    weight: 400,
                    style: 'normal',
                },
            ],
        }
    )
}
