import { userLabel } from '@looney/domain/identity'
import { Button } from '@looney/ui/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@looney/ui/components/dropdown-menu'
import { FieldError } from '@looney/ui/components/field'
import { Text } from '@looney/ui/components/text'
import { SignOutIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import type { Membership } from '../../../entities/membership'
import { signOutTo } from '../../../shared/auth'
import { UserAvatar } from '../../../shared/ui'

export function UserMenu({ user }: { user: Membership['user'] }) {
    const [state, setState] = useState<'idle' | 'pending' | 'failed'>('idle')
    const isPending = state === 'pending'
    const label = userLabel(user)

    async function signOut() {
        setState('pending')

        if (!(await signOutTo('/sign-in'))) {
            setState('failed')
        }
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon"
                        className="-mr-1.5"
                        aria-label={`Account of ${label}`}
                    />
                }
            >
                <UserAvatar user={user} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
                <div className="px-3 py-3">
                    <Text variant="support" strong className="break-words">
                        {label}
                    </Text>
                    {label !== user.email && (
                        <Text variant="meta" muted className="break-words">
                            {user.email}
                        </Text>
                    )}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    closeOnClick={false}
                    disabled={isPending}
                    aria-busy={isPending || undefined}
                    className="aria-busy:animate-pulse"
                    onClick={signOut}
                >
                    <SignOutIcon weight="bold" />
                    Sign out
                </DropdownMenuItem>
                {state === 'failed' && (
                    <FieldError className="px-3 pb-3">
                        Signing out failed. Try again.
                    </FieldError>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
