import type { Locale } from '@looney/fsd/widgets/landing-page'
import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { CONTENT, PATHS } from './site'

export function NotFoundPage({ locale }: { locale: Locale }) {
    const { notFound } = CONTENT[locale]

    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-6 py-main px-main text-center">
            <Text
                variant="display"
                aria-hidden
                className="animate-flicker-secondary px-8 text-7xl"
            >
                404
            </Text>
            <Text variant="heading" as="h1">
                {notFound.title}
            </Text>
            <a
                href={PATHS.home[locale]}
                className={buttonVariants({ variant: 'accent' })}
            >
                {notFound.home}
            </a>
        </main>
    )
}
