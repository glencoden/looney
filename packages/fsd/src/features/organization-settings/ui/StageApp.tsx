import { buttonVariants } from '@looney/ui/components/button'
import { Card, CardContent } from '@looney/ui/components/card'
import { Text } from '@looney/ui/components/text'
import { DownloadSimpleIcon } from '@phosphor-icons/react'

const BUILD_COMMAND = 'pnpm --filter @looney/tool run package'

export function StageApp({ url }: { url: string | null }) {
    return (
        <Card>
            <CardContent className="flex flex-col items-start gap-3">
                <Text strong>Stage app for Mac</Text>
                {url ? (
                    <a
                        href={url}
                        className={buttonVariants({ variant: 'outline' })}
                    >
                        <DownloadSimpleIcon weight="bold" />
                        Download
                    </a>
                ) : (
                    <>
                        <Text variant="support">
                            Not published yet. In the repository, this builds it
                            into <code>apps/tool/release</code>:
                        </Text>
                        <code className="max-w-full border-2 border-black bg-muted px-3 py-2 text-sm break-words select-all">
                            {BUILD_COMMAND}
                        </code>
                    </>
                )}
            </CardContent>
        </Card>
    )
}
