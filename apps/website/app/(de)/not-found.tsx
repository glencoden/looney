import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import Link from 'next/link'

export default function NotFound() {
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
                Diese Seite gibt es nicht
            </Text>
            <Link href="/" className={buttonVariants({ variant: 'accent' })}>
                Zur Startseite
            </Link>
        </main>
    )
}
