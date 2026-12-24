'use client'

import { Invitation } from '@looney/fsd/widgets/invitation'
import logo from '@looney/ui/assets/logo-white.png'
import Image from 'next/image'
import { useParams, useRouter } from 'next/navigation'

export default function InvitationPage() {
    const { secret } = useParams<{ secret: string }>()
    const router = useRouter()

    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-10 py-main px-main">
            <Invitation
                secret={secret}
                navigate={router.replace}
                logo={
                    <Image
                        src={logo}
                        alt="Looneytunez"
                        className="w-48"
                        priority
                    />
                }
            />
        </main>
    )
}
