import { Badge } from '@looney/ui/components/badge'
import { Text } from '@looney/ui/components/text'
import { PaperclipIcon, WarningIcon } from '@phosphor-icons/react'
import { EventChange } from '../../../entities/event-change'
import { useMembership } from '../../../entities/membership'
import { formatInstant } from '../../../shared/calendar'
import type { AppLink } from '../../../shared/navigation'
import { LongText } from '../../../shared/ui'
import { stateOf, type BotTurn, type TurnState } from '../model/bot-turns'

const LABEL: Record<TurnState, string> = {
    running: 'Reading',
    failed: 'Failed',
    changed: 'Changed',
    unchanged: 'Nothing to change',
}

const LOOK: Record<TurnState, string> = {
    running: 'animate-pulse bg-white text-black',
    failed: 'bg-destructive text-white',
    changed: 'bg-accent text-black',
    unchanged: 'bg-white text-black',
}

/** What the bot read, what it made of it, and what it changed. */
export function BotTurnCard({ turn, Link }: { turn: BotTurn; Link: AppLink }) {
    const { startedAt, groupName, isDryRun, result, messages, calls } = turn
    const state = stateOf(turn)

    return (
        <article className="flex flex-col gap-4 px-4 py-4 lg:px-5">
            <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Badge className={LOOK[state]}>
                    {state === 'changed' && isDryRun
                        ? 'Would change'
                        : LABEL[state]}
                </Badge>
                {isDryRun && (
                    <Badge className="bg-blue-100 text-black">Dry run</Badge>
                )}
                <Text as="h2" variant="meta" muted className="break-words">
                    <time dateTime={new Date(startedAt).toISOString()}>
                        {formatInstant(startedAt)}
                    </time>
                    {groupName && ` · ${groupName}`}
                </Text>
            </header>
            <ul className="flex flex-col gap-2 border-l-4 border-blue-400 pl-3">
                {messages.map(
                    ({ _id, senderName, sentAt, text, attachments }) => (
                        <li key={_id}>
                            <Text variant="meta" muted>
                                <span className="font-bold text-black">
                                    {senderName || 'Unknown'}
                                </span>{' '}
                                {formatInstant(sentAt)}
                                {attachments > 0 && (
                                    <PaperclipIcon
                                        weight="bold"
                                        aria-label="With an attachment"
                                        className="ml-1 inline size-3.5"
                                    />
                                )}
                            </Text>
                            <LongText variant="support" lines={3} text={text} />
                        </li>
                    )
                )}
            </ul>
            {result?.status === 'done' && result.words && (
                <Text variant="support" className="italic">
                    {result.words}
                </Text>
            )}
            {result?.status === 'failed' && (
                <Text variant="support" className="font-medium text-refusal">
                    {result.error}
                </Text>
            )}
            {calls.length > 0 && (
                <ul className="flex flex-col gap-3">
                    {calls.map((call) => (
                        <Call key={call._id} call={call} Link={Link} />
                    ))}
                </ul>
            )}
        </article>
    )
}

/** A call without changes asked for what the event said already. */
function Call({
    call: { reason, error, changes },
    Link,
}: {
    call: BotTurn['calls'][number]
    Link: AppLink
}) {
    const { organization } = useMembership()
    const [first] = changes

    if (!first && error === null) {
        return null
    }

    return (
        <li className="flex flex-col gap-2 border-2 border-black bg-muted p-3">
            {first && (
                <Text variant="support" strong className="break-words">
                    {first.eventId ? (
                        <Link
                            href={`/${organization.slug}/events/${first.eventId}`}
                            className="touch-manipulation py-3 underline decoration-2 underline-offset-4 outline-none hover:decoration-4 focus-visible:ring-2 focus-visible:ring-ring active:bg-yellow-300"
                        >
                            {first.eventTitle}
                        </Link>
                    ) : (
                        first.eventTitle
                    )}
                </Text>
            )}
            <Text variant="meta" muted>
                {reason}
            </Text>
            {changes.map(({ change }, index) => (
                <EventChange key={index} change={change} />
            ))}
            {error !== null && (
                <Text
                    variant="support"
                    className="flex items-start gap-1.5 font-medium wrap-anywhere text-refusal"
                >
                    <WarningIcon
                        aria-hidden
                        weight="bold"
                        className="mt-0.5 size-4 shrink-0"
                    />
                    Refused: {error}
                </Text>
            )}
        </li>
    )
}
