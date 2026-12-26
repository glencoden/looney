import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { BOT_MODES, type BotMode as BotModeValue } from '@looney/domain/chat'
import { Card } from '@looney/ui/components/card'
import { RadioGroup, RadioGroupItem } from '@looney/ui/components/radio-group'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Text } from '@looney/ui/components/text'
import { useMutation } from 'convex/react'
import { useAct, useAuthenticatedQuery } from '../../../shared/convex'
import { Refusal } from '../../../shared/ui'

const MODE: Record<BotModeValue, { label: string; effect: string }> = {
    off: { label: 'Off', effect: 'Messages are kept, and nobody acts on them' },
    'dry-run': {
        label: 'Dry run',
        effect: 'Notes what it would change, and changes nothing',
    },
    on: { label: 'On', effect: 'Changes events at once, without asking' },
}

export function BotMode({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const mode = useAuthenticatedQuery(api.chat.chatGroup.readBotMode, {
        organizationId,
    })
    const change = useMutation(
        api.chat.chatGroup.changeBotMode
    ).withOptimisticUpdate((store, { mode: next }) =>
        store.setQuery(api.chat.chatGroup.readBotMode, { organizationId }, next)
    )
    const { run, error } = useAct()

    return (
        <Card className="gap-0 py-0">
            <Text
                id="bot-mode"
                as="h3"
                variant="support"
                strong
                className="border-b-2 border-black px-4 py-3"
            >
                Bot
            </Text>
            {mode === undefined ? (
                <div aria-busy className="divide-y divide-black/15">
                    {BOT_MODES.map((each) => (
                        <div key={each} className="h-15 p-3">
                            <Skeleton className="h-full" />
                        </div>
                    ))}
                </div>
            ) : (
                <RadioGroup
                    aria-labelledby="bot-mode"
                    className="gap-0 divide-y divide-black/15"
                    value={mode}
                    onValueChange={(next) =>
                        run(() =>
                            change({
                                organizationId,
                                mode: next as BotModeValue,
                            })
                        )
                    }
                >
                    {BOT_MODES.map((each) => (
                        <label
                            key={each}
                            className="flex min-h-15 pressable-row items-center gap-3 px-4 py-2"
                        >
                            <RadioGroupItem
                                value={each}
                                aria-label={MODE[each].label}
                            />
                            <span className="min-w-0">
                                <Text
                                    as="span"
                                    variant="support"
                                    strong
                                    className="block"
                                >
                                    {MODE[each].label}
                                </Text>
                                <Text
                                    as="span"
                                    variant="meta"
                                    muted
                                    className="block"
                                >
                                    {MODE[each].effect}
                                </Text>
                            </span>
                        </label>
                    ))}
                </RadioGroup>
            )}
            <Refusal error={error} className="m-3" />
        </Card>
    )
}
