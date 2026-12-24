import { userLabel } from '@looney/domain/identity'
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from '@looney/ui/components/avatar'
import type { ComponentProps } from 'react'
import { initialsOf } from './initials'

/** Decorative: the person's name or email stands beside it or labels its control. */
export function UserAvatar({
    user,
    size,
}: {
    user: { name: string; email: string; image?: string }
    size?: ComponentProps<typeof Avatar>['size']
}) {
    return (
        <Avatar size={size} aria-hidden>
            {user.image && (
                <AvatarImage
                    src={user.image}
                    alt=""
                    // Google refuses avatar requests that name another site.
                    referrerPolicy="no-referrer"
                />
            )}
            <AvatarFallback>{initialsOf(userLabel(user))}</AvatarFallback>
        </Avatar>
    )
}
