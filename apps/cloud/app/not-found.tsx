import { NotFoundState } from '@looney/fsd/shared/ui'
import { buttonVariants } from '@looney/ui/components/button'
import Link from 'next/link'

export default function NotFound() {
    return (
        <main className="flex min-h-dvh flex-col items-center justify-center px-main">
            <NotFoundState
                action={
                    <Link
                        href="/start"
                        className={buttonVariants({ variant: 'accent' })}
                    >
                        To the start
                    </Link>
                }
            />
        </main>
    )
}
