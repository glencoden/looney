import { buttonVariants } from '@looney/ui/components/button'
import { DownloadSimpleIcon } from '@phosphor-icons/react'

/** Absent until the app is published somewhere. */
export function StageApp({ url }: { url: string | null }) {
    return (
        url && (
            <a
                href={url}
                className={buttonVariants({
                    variant: 'outline',
                    className: 'self-start',
                })}
            >
                <DownloadSimpleIcon weight="bold" />
                Stage app for Mac
            </a>
        )
    )
}
