'use client'

import { Button } from '@looney/ui/components/button'
import { FieldError } from '@looney/ui/components/field'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { signOutTo } from '../../../shared/auth'

export function SignOutButton({
    variant,
    children,
}: {
    variant: ComponentProps<typeof Button>['variant']
    children: ReactNode
}) {
    const [state, setState] = useState<'idle' | 'pending' | 'failed'>('idle')
    const isPending = state === 'pending'

    async function signOut() {
        setState('pending')

        if (!(await signOutTo('/sign-in'))) {
            setState('failed')
        }
    }

    return (
        <>
            <Button
                variant={variant}
                disabled={isPending}
                aria-busy={isPending}
                className="aria-busy:animate-pulse"
                onClick={signOut}
            >
                {children}
            </Button>
            {state === 'failed' && (
                <FieldError>Signing out failed. Try again.</FieldError>
            )}
        </>
    )
}
