'use client'

import { api } from '@looney/api/convex'
import { authClient } from '@looney/fsd/shared/auth'
import { Badge } from '@looney/ui/components/badge'
import { Button } from '@looney/ui/components/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@looney/ui/components/card'
import { useQuery } from 'convex/react'
import { useRouter } from 'next/navigation'

export default function HomePage() {
    const router = useRouter()
    const me = useQuery(api.identity.user.me)

    async function signOut() {
        await authClient.signOut()
        router.replace('/sign-in')
    }

    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-main py-main">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle>{me?.user.name ?? '…'}</CardTitle>
                    <CardDescription>{me?.user.email}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    {me?.memberships.length === 0 && (
                        <p>You are not a member of any organization.</p>
                    )}
                    {me?.memberships.map((membership) => (
                        <div
                            key={membership.organization?._id}
                            className="flex items-center justify-between"
                        >
                            <span className="font-semibold">
                                {membership.organization?.name}
                            </span>
                            <Badge variant="secondary">{membership.role}</Badge>
                        </div>
                    ))}
                    <Button variant="outline" onClick={signOut}>
                        Sign out
                    </Button>
                </CardContent>
            </Card>
        </main>
    )
}
