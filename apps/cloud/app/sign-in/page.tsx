import { EmailCodeSignIn } from '@looney/fsd/features/sign-in'
import logo from '@looney/ui/assets/logo-white.png'
import Image from 'next/image'

export default function SignInPage() {
    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-10 px-main py-main">
            <Image src={logo} alt="Looneytunez" className="w-48" priority />
            <EmailCodeSignIn target="/start" />
        </main>
    )
}
