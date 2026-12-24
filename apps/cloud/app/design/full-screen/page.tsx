'use client'

import { FullScreenFrame } from '@looney/fsd/shared/ui'
import { Badge } from '@looney/ui/components/badge'
import { Button } from '@looney/ui/components/button'
import { Card, CardHeader, CardTitle } from '@looney/ui/components/card'
import { Text } from '@looney/ui/components/text'
import { useRouter } from 'next/navigation'

const SINGERS = Array.from({ length: 14 }, (_, index) => `Singer ${index + 1}`)

export default function FullScreenDesignPage() {
    const router = useRouter()

    return (
        <FullScreenFrame
            title="Kiezkaraoke in the Monarch with a long title"
            detail={<Text variant="meta">Starts in 4:07</Text>}
            controls={
                <>
                    <Badge variant="secondary">Live</Badge>
                    <Button variant="accent">Add</Button>
                </>
            }
            onClose={() => router.push('/design')}
        >
            <ul className="flex max-w-xl flex-col gap-3">
                {SINGERS.map((singer) => (
                    <li key={singer}>
                        <Card size="sm">
                            <CardHeader>
                                <CardTitle>{singer}</CardTitle>
                            </CardHeader>
                        </Card>
                    </li>
                ))}
            </ul>
        </FullScreenFrame>
    )
}
