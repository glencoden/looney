'use client'

import { StartDispatch } from '@looney/fsd/features/start'
import logo from '@looney/ui/assets/logo-white.png'
import Image from 'next/image'
import { useRouter } from 'next/navigation'

export default function StartPage() {
    const router = useRouter()

    return (
        <main className="flex min-h-dvh flex-col items-center justify-center px-main py-main">
            <StartDispatch
                navigate={router.replace}
                pending={
                    <Image
                        src={logo}
                        alt="Looneytunez"
                        className="w-48 animate-pulse"
                        priority
                    />
                }
            />
        </main>
    )
}
