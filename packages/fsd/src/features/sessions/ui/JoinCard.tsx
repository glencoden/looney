import { Button } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import { ShareNetworkIcon } from '@phosphor-icons/react'
import { useAct } from '../../../shared/convex'
import { CopyLinkButton, QrCode, Refusal } from '../../../shared/ui'

/** The join link, to be scanned from this screen or sent to someone. */
export function JoinCard({ title, url }: { title: string; url: string }) {
    const { run, error } = useAct()

    async function share() {
        try {
            await navigator.share({ title, url })
        } catch (failure) {
            // Closing the share sheet rejects too.
            const isDismissed =
                failure instanceof DOMException && failure.name === 'AbortError'

            if (!isDismissed) {
                throw failure
            }
        }
    }

    return (
        <Card className="gap-0 py-0">
            <QrCode value={url} title={`Join link of ${title}`} />
            <div className="flex flex-col gap-3 border-t-2 border-black p-4">
                <div className="flex flex-wrap gap-3">
                    <CopyLinkButton url={url} run={run} />
                    {'share' in navigator && (
                        <Button variant="outline" onClick={() => run(share)}>
                            <ShareNetworkIcon weight="bold" />
                            Share
                        </Button>
                    )}
                </div>
                <Refusal error={error} />
            </div>
        </Card>
    )
}
