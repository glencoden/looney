import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { Badge } from '@looney/ui/components/badge'
import { Button } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Text } from '@looney/ui/components/text'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { formatInstant } from '../../../shared/calendar'
import {
    changeQuery,
    useAct,
    useAuthenticatedQuery,
} from '../../../shared/convex'
import { Refusal } from '../../../shared/ui'

type ChatGroup = FunctionReturnType<typeof api.chat.chatGroup.list>[number]

export function ChatGroups({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const groups = useAuthenticatedQuery(api.chat.chatGroup.list, {
        organizationId,
    })

    return (
        <Card className="gap-0 py-0">
            <Text
                as="h3"
                variant="support"
                strong
                className="border-b-2 border-black px-4 py-3"
            >
                Signal groups
            </Text>
            {!groups ? (
                <div aria-busy className="p-3">
                    <Skeleton className="h-11" />
                </div>
            ) : groups.length === 0 ? (
                <Text variant="support" muted className="px-4 py-4">
                    No group heard from yet
                </Text>
            ) : (
                <ul className="divide-y divide-black/15">
                    {groups.map((group) => (
                        <ChatGroupRow
                            key={group._id}
                            organizationId={organizationId}
                            group={group}
                        />
                    ))}
                </ul>
            )}
        </Card>
    )
}

function ChatGroupRow({
    organizationId,
    group: { _id: chatGroupId, name, isLinked, lastMessageAt },
}: {
    organizationId: Id<'organization'>
    group: ChatGroup
}) {
    const show = (next: boolean) => (groups: ChatGroup[]) =>
        groups.map((group) =>
            group._id === chatGroupId ? { ...group, isLinked: next } : group
        )
    const link = useMutation(api.chat.chatGroup.link).withOptimisticUpdate(
        (store) =>
            changeQuery(
                store,
                api.chat.chatGroup.list,
                { organizationId },
                show(true)
            )
    )
    const unlink = useMutation(api.chat.chatGroup.unlink).withOptimisticUpdate(
        (store) =>
            changeQuery(
                store,
                api.chat.chatGroup.list,
                { organizationId },
                show(false)
            )
    )
    const { run, error } = useAct()
    const ids = { organizationId, chatGroupId }

    return (
        <li className="flex flex-col gap-3 py-2 pr-2 pl-4">
            <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Text strong className="min-w-0 wrap-anywhere">
                            {name}
                        </Text>
                        {!isLinked && (
                            <Badge className="bg-pink-200 text-black">
                                Not linked
                            </Badge>
                        )}
                    </div>
                    <Text variant="meta" muted>
                        Last message {formatInstant(lastMessageAt)}
                    </Text>
                </div>
                {isLinked ? (
                    <Button
                        variant="ghost"
                        aria-label={`Unlink ${name}`}
                        onClick={() => run(() => unlink(ids))}
                    >
                        Unlink
                    </Button>
                ) : (
                    <Button
                        className="mr-2"
                        aria-label={`Link ${name}`}
                        onClick={() => run(() => link(ids))}
                    >
                        Link
                    </Button>
                )}
            </div>
            <Refusal error={error} className="mr-2" />
        </li>
    )
}
