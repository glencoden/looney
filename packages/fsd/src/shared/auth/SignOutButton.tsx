'use client'

import { Button } from '@looney/ui/components/button'
import { FieldError } from '@looney/ui/components/field'
import { busy } from '@looney/ui/lib/busy'
import type { ComponentProps, ReactNode } from 'react'
import { useSignOut } from './sign-out'

export function SignOutButton({
    to,
    variant,
    children,
}: {
    to: string
    variant: ComponentProps<typeof Button>['variant']
    children: ReactNode
}) {
    const { signOut, isPending, failure } = useSignOut(to)

    return (
        <>
            <Button variant={variant} onClick={signOut} {...busy(isPending)}>
                {children}
            </Button>
            {failure && <FieldError>{failure}</FieldError>}
        </>
    )
}
