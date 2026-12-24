import { GUEST_FEEDBACK } from '@looney/domain/karaoke'
import { HeartIcon } from './icons'
import { useState, type FormEvent } from 'react'
import { useAct } from '../../../shared/convex'
import { useTexts } from '../model/dictionary'
import type { GuestSession } from '../model/guest-session'
import { BigButton } from './BigButton'
import { FailureNote } from './Notes'

/** What the guest tells the band. Sent again, it replaces what was sent. */
export function FeedbackForm({
    session: { feedback, sendFeedback },
    className,
}: {
    session: GuestSession
    className?: string
}) {
    const texts = useTexts()
    const [text, setText] = useState(feedback)
    const [known, setKnown] = useState(feedback)
    const { run, error } = useAct()
    const isSent = feedback !== '' && text.trim() === feedback

    // What was sent earlier arrives after the form: it fills an untouched one.
    if (feedback !== known) {
        setKnown(feedback)

        if (text.trim() === known) {
            setText(feedback)
        }
    }

    function submit(event: FormEvent) {
        event.preventDefault()
        void run(() => sendFeedback(text))
    }

    return (
        <form onSubmit={submit} className={className}>
            <textarea
                aria-label={texts.feedback.title}
                placeholder={texts.feedback.placeholder}
                maxLength={GUEST_FEEDBACK.maxLength}
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="min-h-32 w-full flex-1 resize-none appearance-none rounded-none border-2 border-black bg-white p-4 text-lg font-medium text-black shadow-brutal outline-none placeholder:text-black/40 focus:ring-2 focus:ring-ring"
            />
            <FailureNote error={error} />
            <BigButton
                type="submit"
                look={isSent ? 'calm' : 'go'}
                disabled={isSent || text.trim() === ''}
            >
                {isSent ? (
                    <>
                        <HeartIcon className="text-pink-600" />
                        {texts.feedback.thanks}
                    </>
                ) : feedback === '' ? (
                    texts.feedback.send
                ) : (
                    texts.feedback.update
                )}
            </BigButton>
        </form>
    )
}
