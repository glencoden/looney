import { CheckIcon, CopyIcon, ShareNetworkIcon } from './icons'
import { useState } from 'react'
import { useAct } from '../../../shared/convex'
import { QrCode } from '../../../shared/ui'
import { useTexts } from '../model/dictionary'
import { BigButton } from './BigButton'
import { FailureNote } from './Notes'

const COPIED_MS = 2000

/** The join link to hold out to the next table, or to send. */
export default function ShareSheet({
    title,
    joinLink,
}: {
    title: string
    joinLink: string
}) {
    const texts = useTexts()
    const { run, error } = useAct()
    const [isCopied, setIsCopied] = useState(false)

    async function share() {
        try {
            await navigator.share({ title, url: joinLink })
        } catch (failure) {
            // Closing the share sheet rejects too.
            const isDismissed =
                failure instanceof DOMException && failure.name === 'AbortError'

            if (!isDismissed) {
                throw failure
            }
        }
    }

    async function copy() {
        if (await run(() => navigator.clipboard.writeText(joinLink))) {
            setIsCopied(true)
            setTimeout(() => setIsCopied(false), COPIED_MS)
        }
    }

    return (
        <div className="flex flex-col gap-3 px-4 pt-3 pb-4">
            <h2 className="text-center text-2xl leading-8 font-bold break-words">
                {texts.share.title}
            </h2>
            <div className="mx-auto w-full max-w-[min(100%,42dvh)] border-2 border-black">
                <QrCode value={joinLink} title={texts.share.qr(title)} />
            </div>
            <FailureNote error={error} />
            {'share' in navigator ? (
                <BigButton onClick={() => run(share)}>
                    <ShareNetworkIcon />
                    {texts.share.send}
                </BigButton>
            ) : (
                <BigButton onClick={copy}>
                    {isCopied ? <CheckIcon /> : <CopyIcon />}
                    <span aria-live="polite">
                        {isCopied ? texts.share.copied : texts.share.copy}
                    </span>
                </BigButton>
            )}
        </div>
    )
}
