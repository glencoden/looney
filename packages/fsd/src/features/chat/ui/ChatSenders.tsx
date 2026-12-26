'use client'

import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { userLabel } from '@looney/domain/identity'
import { Button } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@looney/ui/components/select'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useMembership } from '../../../entities/membership'
import {
    changeQuery,
    useAct,
    useAuthenticatedQuery,
} from '../../../shared/convex'
import { Refusal } from '../../../shared/ui'

type ChatSender = FunctionReturnType<typeof api.chat.chatSender.list>[number]
type Person = FunctionReturnType<
    typeof api.organization.membership.list
>[number]['user']

/** Which member writes under which name in the chat. For admins. */
export function ChatSenders() {
    const { role } = useMembership()

    return role === 'admin' ? <Senders /> : null
}

function Senders() {
    const { organization } = useMembership()
    const ids = { organizationId: organization._id }
    const senders = useAuthenticatedQuery(api.chat.chatSender.list, ids)
    const members = useAuthenticatedQuery(api.organization.membership.list, ids)

    if (!senders?.length || !members) {
        return null
    }

    const people = members
        .map(({ user }) => user)
        .sort((a, b) => userLabel(a).localeCompare(userLabel(b)))

    return (
        <section className="flex flex-col gap-3">
            <Text variant="heading">In the Signal chat</Text>
            <Card className="py-0">
                <ul className="divide-y divide-black/15">
                    {senders.map((sender) => (
                        <SenderRow
                            key={sender._id}
                            organizationId={organization._id}
                            sender={sender}
                            people={people}
                        />
                    ))}
                </ul>
            </Card>
        </section>
    )
}

function SenderRow({
    organizationId,
    sender: { _id: chatSenderId, name, userId, suggestedUserId },
    people,
}: {
    organizationId: Id<'organization'>
    sender: ChatSender
    people: Person[]
}) {
    const setMember = useMutation(
        api.chat.chatSender.setMember
    ).withOptimisticUpdate((store, change) =>
        changeQuery(
            store,
            api.chat.chatSender.list,
            { organizationId },
            (senders) =>
                senders.map((sender) =>
                    sender._id === chatSenderId
                        ? {
                              ...sender,
                              userId: change.userId,
                              suggestedUserId: null,
                          }
                        : sender
                )
        )
    )
    const { run, error } = useAct()
    const suggested = people.find(({ _id }) => _id === suggestedUserId)
    const choose = (next: Id<'user'> | null) =>
        run(() => setMember({ organizationId, chatSenderId, userId: next }))
    const choices: (Person | null)[] = [null, ...people]
    const labelOf = (person: Person | null) =>
        person ? userLabel(person) : 'No member'

    return (
        <li className="flex flex-col gap-3 px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Text strong className="min-w-32 flex-1 wrap-anywhere">
                    {name}
                </Text>
                {suggested && (
                    <Button
                        variant="outline"
                        className="max-w-full"
                        onClick={() => choose(suggested._id)}
                    >
                        <span className="truncate">
                            Link to {userLabel(suggested)}
                        </span>
                    </Button>
                )}
                <Select
                    items={choices.map((person) => ({
                        value: person?._id ?? null,
                        label: labelOf(person),
                    }))}
                    value={userId}
                    onValueChange={choose}
                >
                    <SelectTrigger
                        aria-label={`Member who is ${name}`}
                        className={cn(
                            'w-full min-w-0 sm:w-56',
                            userId === null && 'bg-pink-200'
                        )}
                    >
                        <SelectValue className="min-w-0 truncate" />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                        {choices.map((person) => (
                            <SelectItem
                                key={person?._id ?? 'none'}
                                value={person?._id ?? null}
                            >
                                {labelOf(person)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <Refusal error={error} />
        </li>
    )
}
