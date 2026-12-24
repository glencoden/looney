import { Button, buttonVariants } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import { Switch } from '@looney/ui/components/switch'
import { Text } from '@looney/ui/components/text'
import { ArrowSquareOutIcon, CheckIcon, CopyIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useMembership } from '../../../entities/membership'
import { useAct } from '../../../shared/convex'
import { Refusal } from '../../../shared/ui'
import { useSetlistActs, type Setlist } from '../model/setlists'

const COPIED_MS = 2000

export function PublicPage({
    setlist: { _id: setlistId, publicId, isPublic },
    websiteUrl,
}: {
    setlist: Setlist
    websiteUrl: string
}) {
    const { organization, role } = useMembership()
    const { setPublic } = useSetlistActs()
    const { run, error } = useAct()
    const [isCopied, setIsCopied] = useState(false)
    const isAdmin = role === 'admin'
    const url = new URL(`/setlist/${publicId}`, websiteUrl).href

    if (!isPublic && !isAdmin) {
        return null
    }

    async function copy() {
        if (await run(() => navigator.clipboard.writeText(url))) {
            setIsCopied(true)
            setTimeout(() => setIsCopied(false), COPIED_MS)
        }
    }

    return (
        <Card className="gap-3 px-4 py-2.5">
            <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-3">
                <label className="flex min-h-11 flex-1 items-center gap-3 whitespace-nowrap">
                    {isAdmin && (
                        <Switch
                            checked={isPublic}
                            onCheckedChange={(next) =>
                                run(() =>
                                    setPublic({
                                        organizationId: organization._id,
                                        setlistId,
                                        isPublic: next,
                                    })
                                )
                            }
                        />
                    )}
                    <Text as="span" variant="support" strong>
                        Public page
                    </Text>
                </label>
                {isPublic && (
                    <div className="flex gap-3 pb-1">
                        <Button variant="outline" onClick={copy}>
                            {isCopied ? (
                                <CheckIcon weight="bold" />
                            ) : (
                                <CopyIcon weight="bold" />
                            )}
                            <span className="grid text-left" aria-live="polite">
                                {/* Holds the width, so that the button stays put. */}
                                <span
                                    aria-hidden
                                    className="invisible col-start-1 row-start-1"
                                >
                                    Copy link
                                </span>
                                <span className="col-start-1 row-start-1">
                                    {isCopied ? 'Copied' : 'Copy link'}
                                </span>
                            </span>
                        </Button>
                        <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className={buttonVariants({ variant: 'outline' })}
                        >
                            <ArrowSquareOutIcon weight="bold" />
                            Open
                        </a>
                    </div>
                )}
            </div>
            <Refusal error={error} />
        </Card>
    )
}
