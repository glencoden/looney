import { Card } from '@looney/ui/components/card'
import { Switch } from '@looney/ui/components/switch'
import { Text } from '@looney/ui/components/text'
import { useMembership } from '../../../entities/membership'
import { useAct } from '../../../shared/convex'
import { Refusal } from '../../../shared/ui'
import { useSetlistActs, type Setlist } from '../model/setlists'

/** For admins: makes this the setlist whose songs the website lists. */
export function WebsiteSetlist({
    setlist: { _id: setlistId, isOnWebsite },
    replaced,
}: {
    setlist: Setlist
    /** The setlist on the website now, if it is another one. */
    replaced: Setlist | undefined
}) {
    const { organization } = useMembership()
    const { setOnWebsite } = useSetlistActs()
    const { run, error } = useAct()

    return (
        <Card className="gap-3 px-4 py-2.5">
            <label className="flex min-h-11 items-center gap-3">
                <Switch
                    checked={isOnWebsite}
                    onCheckedChange={(next) =>
                        run(() =>
                            setOnWebsite({
                                organizationId: organization._id,
                                setlistId,
                                isOnWebsite: next,
                            })
                        )
                    }
                />
                <span className="min-w-0">
                    <Text as="span" variant="support" strong className="block">
                        On the website
                    </Text>
                    {replaced && (
                        <Text
                            as="span"
                            variant="meta"
                            muted
                            className="block break-words"
                        >
                            Replaces {replaced.title}
                        </Text>
                    )}
                </span>
            </label>
            <Refusal error={error} />
        </Card>
    )
}
