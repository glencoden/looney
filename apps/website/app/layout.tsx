import '@looney/ui/globals.css'
import type { Metadata } from 'next'
import { Pacifico, Poppins } from 'next/font/google'
import type { ReactNode } from 'react'

const poppins = Poppins({
    subsets: ['latin'],
    weight: ['400', '600', '900'],
    variable: '--font-poppins',
})

const pacifico = Pacifico({
    subsets: ['latin'],
    weight: '400',
    variable: '--font-pacifico',
})

export const metadata: Metadata = {
    title: 'Looneytunez Live Karaoke',
}

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html
            lang="de"
            className={`${poppins.variable} ${pacifico.variable} antialiased`}
        >
            <body>{children}</body>
        </html>
    )
}
