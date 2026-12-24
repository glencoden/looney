import { EVENT_TEXT_BOUNDS } from '@looney/domain/event'
import { Card } from '@looney/ui/components/card'
import { Switch } from '@looney/ui/components/switch'
import { Text } from '@looney/ui/components/text'
import { useMembership } from '../../../entities/membership'
import { useAct } from '../../../shared/convex'
import { EditableText, Refusal } from '../../../shared/ui'
import { useEventActs, type EventDetails } from '../model/events'

export function WebsiteListing({
    event: { _id: eventId, isPublic, publicNote },
}: {
    event: EventDetails
}) {
    const { organization } = useMembership()
    const { update } = useEventActs(eventId)
    const { run, error } = useAct()
    const ids = { organizationId: organization._id, eventId }

    return (
        <Card className="gap-0 py-0">
            <label className="flex min-h-15 items-center justify-between gap-3 px-4 py-2 active:bg-yellow-300">
                <Text as="span" strong>
                    Listed on the website
                </Text>
                <Switch
                    checked={isPublic}
                    onCheckedChange={(next) =>
                        run(() => update({ ...ids, isPublic: next }))
                    }
                />
            </label>
            {error !== null && (
                <div className="px-4 pb-3">
                    <Refusal error={error} />
                </div>
            )}
            {isPublic && (
                <EditableText
                    label="Note for visitors"
                    value={publicNote}
                    bound={EVENT_TEXT_BOUNDS.publicNote}
                    multiline
                    className="border-t border-black/15"
                    onSave={(next) => update({ ...ids, publicNote: next })}
                />
            )}
        </Card>
    )
}
