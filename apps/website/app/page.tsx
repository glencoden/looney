import logo from '@looney/ui/assets/logo-white.png'
import { buttonVariants } from '@looney/ui/components/button'
import Image from 'next/image'

export default function HomePage() {
    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-10 px-main py-main text-center">
            <Image src={logo} alt="Looneytunez" className="w-56" priority />
            <h1 className="animate-flicker-secondary font-display text-5xl">
                Live Karaoke
            </h1>
            <a
                href="#contact"
                className={buttonVariants({ variant: 'secondary', size: 'lg' })}
            >
                Book the band
            </a>
        </main>
    )
}
