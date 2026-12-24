import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@looney/ui/components/card'
import type { ReactNode } from 'react'

export function InvitationCard({
    logo,
    title,
    children,
}: {
    logo: ReactNode
    title: string
    children: ReactNode
}) {
    return (
        <>
            {logo}
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    {children}
                </CardContent>
            </Card>
        </>
    )
}
