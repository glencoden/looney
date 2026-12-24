import { api } from '@looney/api/convex'
import { userLabel } from '@looney/domain/identity'
import type { MembershipRole } from '@looney/domain/organization'
import { Badge } from '@looney/ui/components/badge'
import { DropdownMenuItem } from '@looney/ui/components/dropdown-menu'
import { Text } from '@looney/ui/components/text'
import {
    ShieldSlashIcon,
    ShieldStarIcon,
    SignOutIcon,
    UserMinusIcon,
} from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'
import { useMembership } from '../../../entities/membership'
import { useAct } from '../../../shared/convex'
import { ConfirmDialog, Refusal, UserAvatar } from '../../../shared/ui'
import { RowMenu } from './RowMenu'

type Member = FunctionReturnType<
    typeof api.organization.membership.list
>[number]

export function MemberRow({ member: { user, role } }: { member: Member }) {
    const { organization, role: ownRole, user: self } = useMembership()
    const organizationId = organization._id
    const userId = user._id
    const isSelf = userId === self._id
    const label = userLabel(user)

    const changeRole = useMutation(
        api.organization.membership.changeRole
    ).withOptimisticUpdate((store, change) => {
        const members = store.getQuery(api.organization.membership.list, {
            organizationId,
        })

        if (members) {
            store.setQuery(
                api.organization.membership.list,
                { organizationId },
                members.map((member) =>
                    member.user._id === change.userId
                        ? { ...member, role: change.role }
                        : member
                )
            )
        }
    })
    const remove = useMutation(api.organization.membership.remove)
    const leave = useMutation(api.organization.membership.leave)

    const { run, error } = useAct()
    const [confirming, setConfirming] = useState<
        'remove' | 'leave' | 'step-down' | null
    >(null)

    const changeRoleTo = (next: MembershipRole) =>
        changeRole({ organizationId, userId, role: next })
    const confirmationOf = (act: typeof confirming) => ({
        open: confirming === act,
        onOpenChange: (open: boolean) => setConfirming(open ? act : null),
    })

    return (
        <li className="flex flex-col gap-3 px-4 py-3">
            <div className="flex min-h-11 items-center gap-3">
                <UserAvatar user={user} />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Text
                            variant="support"
                            strong
                            className="min-w-0 break-words"
                        >
                            {label}
                            {isSelf && (
                                <span className="font-medium text-muted-foreground">
                                    {' '}
                                    (you)
                                </span>
                            )}
                        </Text>
                        {role === 'admin' && (
                            <Badge variant="secondary">Admin</Badge>
                        )}
                    </div>
                    {label !== user.email && (
                        <Text variant="meta" muted className="break-words">
                            {user.email}
                        </Text>
                    )}
                </div>
                {(isSelf || ownRole === 'admin') && (
                    <RowMenu label={`Manage ${label}`}>
                        {ownRole === 'admin' &&
                            (role === 'admin' ? (
                                <DropdownMenuItem
                                    onClick={() =>
                                        isSelf
                                            ? setConfirming('step-down')
                                            : run(() => changeRoleTo('member'))
                                    }
                                >
                                    <ShieldSlashIcon weight="bold" />
                                    Make member
                                </DropdownMenuItem>
                            ) : (
                                <DropdownMenuItem
                                    onClick={() =>
                                        run(() => changeRoleTo('admin'))
                                    }
                                >
                                    <ShieldStarIcon weight="bold" />
                                    Make admin
                                </DropdownMenuItem>
                            ))}
                        {isSelf ? (
                            <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setConfirming('leave')}
                            >
                                <SignOutIcon weight="bold" />
                                Leave
                            </DropdownMenuItem>
                        ) : (
                            <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setConfirming('remove')}
                            >
                                <UserMinusIcon weight="bold" />
                                Remove
                            </DropdownMenuItem>
                        )}
                    </RowMenu>
                )}
            </div>
            <Refusal error={error} />
            <ConfirmDialog
                {...confirmationOf('remove')}
                title={`Remove ${label}?`}
                confirmLabel="Remove"
                onConfirm={() => remove({ organizationId, userId })}
            />
            <ConfirmDialog
                {...confirmationOf('leave')}
                title={`Leave ${organization.name}?`}
                consequence="Coming back takes a new invitation."
                confirmLabel="Leave"
                onConfirm={() => leave({ organizationId })}
            />
            <ConfirmDialog
                {...confirmationOf('step-down')}
                title={`Stop being an admin of ${organization.name}?`}
                consequence="Only another admin can undo this."
                confirmLabel="Make me a member"
                onConfirm={() => changeRoleTo('member')}
            />
        </li>
    )
}
