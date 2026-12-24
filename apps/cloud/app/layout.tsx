import { ConvexProvider } from '@looney/fsd/shared/auth'
import { TooltipProvider } from '@looney/ui/components/tooltip'
import '@looney/ui/globals.css'
import type { Metadata } from 'next'
import { Pacifico, Poppins } from 'next/font/google'
import type { ReactNode } from 'react'

const poppins = Poppins({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700', '900'],
    variable: '--font-poppins',
})

const pacifico = Pacifico({
    subsets: ['latin'],
    weight: '400',
    variable: '--font-pacifico',
})

export const metadata: Metadata = {
    title: 'Looney Cloud',
}

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html
            lang="en"
            className={`${poppins.variable} ${pacifico.variable} antialiased`}
        >
            <body>
                <ConvexProvider>
                    <TooltipProvider>{children}</TooltipProvider>
                </ConvexProvider>
            </body>
        </html>
    )
}
