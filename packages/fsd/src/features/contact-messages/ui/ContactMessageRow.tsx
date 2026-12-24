import { Button } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import {
    CalendarDotsIcon,
    MapPinIcon,
    PaperPlaneTiltIcon,
    TrashIcon,
    type Icon,
} from '@phosphor-icons/react'
import { useMembership } from '../../../entities/membership'
import { formatDay, formatInstant } from '../../../shared/calendar'
import { useAct } from '../../../shared/convex'
import { Refusal, TextLink } from '../../../shared/ui'
import { useRedeliver, type ContactMessage } from '../model/contact-messages'
import { DeliveryBadge } from './DeliveryBadge'
import { MessageText } from './MessageText'

export function ContactMessageRow({
    message: {
        _id: contactMessageId,
        createdAt,
        name,
        email,
        message,
        eventDate,
        eventPlace,
        delivery,
    },
    onDelete,
}: {
    message: ContactMessage
    onDelete: () => void
}) {
    const { organization } = useMembership()
    const redeliver = useRedeliver()
    const { run, error } = useAct()

    return (
        <li className="flex flex-col gap-3 px-4 py-4 lg:px-5">
            <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                    <Text as="h2" strong className="leading-snug break-words">
                        {name}
                    </Text>
                    <Text variant="support">
                        <TextLink href={`mailto:${email}`}>{email}</TextLink>
                    </Text>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    className="-mt-2 -mr-2"
                    aria-label={`Delete the message of ${name}`}
                    onClick={onDelete}
                >
                    <TrashIcon weight="bold" className="size-5" />
                </Button>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <DeliveryBadge status={delivery.status} />
                <Text as="span" variant="meta" muted>
                    {formatInstant(createdAt)}
                </Text>
            </div>
            {(eventDate || eventPlace) && (
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                    {eventDate && (
                        <Occasion icon={CalendarDotsIcon}>
                            {formatDay(eventDate, {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                            })}
                        </Occasion>
                    )}
                    {eventPlace && (
                        <Occasion icon={MapPinIcon}>{eventPlace}</Occasion>
                    )}
                </div>
            )}
            <MessageText text={message} />
            {delivery.status === 'failed' && (
                <div className="flex flex-col gap-3 border-2 border-black bg-red-100 p-3 sm:flex-row sm:items-center">
                    <Text
                        variant="support"
                        className="min-w-0 flex-1 font-medium wrap-anywhere text-red-950"
                    >
                        {delivery.error}
                    </Text>
                    <Button
                        variant="outline"
                        className="self-start sm:self-center"
                        onClick={() =>
                            run(() =>
                                redeliver({
                                    organizationId: organization._id,
                                    contactMessageId,
                                })
                            )
                        }
                    >
                        <PaperPlaneTiltIcon weight="bold" />
                        Send again
                    </Button>
                </div>
            )}
            <Refusal error={error} />
        </li>
    )
}

function Occasion({
    icon: IconComponent,
    children,
}: {
    icon: Icon
    children: string
}) {
    return (
        <Text
            as="span"
            variant="support"
            strong
            className="flex min-w-0 items-start gap-1.5"
        >
            <IconComponent
                aria-hidden
                weight="bold"
                className="mt-0.5 size-4 shrink-0"
            />
            <span className="min-w-0 wrap-anywhere">{children}</span>
        </Text>
    )
}
