import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { DownloadSimpleIcon } from '@phosphor-icons/react/dist/ssr'
import type { ReactNode } from 'react'
import type { PublicSetlistContent } from '../model/content'
import { FavoriteMark, GenreSongs } from './GenreSongs'
import { PrintButton } from './PrintButton'

const genreId = (index: number) => `genre-${index + 1}`

export function PublicSetlist({
    setlist: { title, band, genres },
    logo,
    pdfHref,
    websiteUrl,
}: {
    setlist: PublicSetlistContent
    logo: ReactNode
    pdfHref: string
    websiteUrl: string
}) {
    const hasFavorite = genres.some(({ songs }) =>
        songs.some(({ isFavorite }) => isFavorite)
    )

    return (
        // In print every page keeps room at its foot for the fixed footer.
        <div className="mx-auto max-w-7xl py-8 px-main lg:py-14 print:max-w-none print:box-decoration-clone print:p-0 print:pb-[12mm]">
            <header className="mb-8 flex flex-col items-start gap-6 md:flex-row md:items-center md:gap-10 lg:mb-12 print:mb-[6mm] print:flex-row print:items-center print:gap-[8mm]">
                <div className="surface-paper shrink-0 -rotate-3 border-2 border-black bg-white p-4 shadow-brutal-lg print:rotate-0 print:border-0 print:p-0 print:shadow-none">
                    {logo}
                </div>
                <div className="flex w-full min-w-0 flex-1 flex-col gap-5 print:gap-[2mm]">
                    <h1 className="text-4xl leading-tight font-black break-words lg:text-6xl print:text-[24pt]">
                        {title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-4">
                        <a
                            href={pdfHref}
                            download
                            className={buttonVariants({
                                variant: 'accent',
                                className: 'print:hidden',
                            })}
                        >
                            <DownloadSimpleIcon weight="bold" />
                            PDF herunterladen
                        </a>
                        <div className="contents print:hidden">
                            <PrintButton />
                        </div>
                        {hasFavorite && (
                            <Text
                                variant="support"
                                as="div"
                                strong
                                className="flex items-center gap-2 print:gap-[1.5mm] print:text-[9pt]"
                            >
                                <FavoriteMark isNamed={false} />
                                Unsere Empfehlungen
                            </Text>
                        )}
                    </div>
                </div>
            </header>
            <main>
                {genres.length > 2 && (
                    <nav
                        aria-label="Genres"
                        className="mb-8 flex flex-wrap gap-3 print:hidden"
                    >
                        {genres.map(({ name }, index) => (
                            <a
                                key={name}
                                href={`#${genreId(index)}`}
                                className={buttonVariants({
                                    variant: 'outline',
                                    className:
                                        'h-auto min-h-11 max-w-full shrink py-2 whitespace-normal',
                                })}
                            >
                                {name}
                            </a>
                        ))}
                    </nav>
                )}
                {genres.length > 0 ? (
                    <div className="flex flex-wrap items-stretch gap-8 print:block print:columns-3 print:gap-[7mm]">
                        {genres.map((genre, index) => (
                            <GenreSongs
                                key={genre.name}
                                id={genreId(index)}
                                index={index}
                                genre={genre}
                            />
                        ))}
                    </div>
                ) : (
                    <Text strong>Noch keine Songs</Text>
                )}
            </main>
            <footer className="mt-12 flex flex-wrap items-center justify-between gap-x-6 print:fixed print:inset-x-0 print:bottom-0 print:mt-0 print:border-t print:border-black print:pt-[2mm]">
                <Text
                    as="span"
                    variant="support"
                    strong
                    className="min-w-0 break-words print:text-[8pt]"
                >
                    {band}
                </Text>
                <a
                    href={websiteUrl}
                    className="flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 active:opacity-70 print:min-h-0 print:text-[8pt] print:no-underline"
                >
                    {new URL(websiteUrl).host}
                </a>
            </footer>
        </div>
    )
}
