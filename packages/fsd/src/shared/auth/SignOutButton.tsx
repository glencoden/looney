'use client'

import { Button } from '@looney/ui/components/button'
import { FieldError } from '@looney/ui/components/field'
import { busy } from '@looney/ui/lib/busy'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { signOutTo } from './sign-out'

export function SignOutButton({
    to,
    variant,
    children,
}: {
    to: string
    variant: ComponentProps<typeof Button>['variant']
    children: ReactNode
}) {
    const [state, setState] = useState<'idle' | 'pending' | 'failed'>('idle')

    async function signOut() {
        setState('pending')

        if (!(await signOutTo(to))) {
            setState('failed')
        }
    }

    return (
        <>
            <Button
                variant={variant}
                onClick={signOut}
                {...busy(state === 'pending')}
            >
                {children}
            </Button>
            {state === 'failed' && (
                <FieldError>Signing out failed. Try again.</FieldError>
            )}
        </>
    )
}
