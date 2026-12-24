import { ConvexProvider } from '@looney/fsd/shared/auth'
import { Toaster } from '@looney/ui/components/sonner'
import { TooltipProvider } from '@looney/ui/components/tooltip'
import '@looney/ui/globals.css'
import type { Metadata, Viewport } from 'next'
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
    title: { default: 'Looney Cloud', template: '%s · Looney Cloud' },
}

export const viewport: Viewport = {
    viewportFit: 'cover',
    // blue-950, the header's ground
    themeColor: '#162456',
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
                    <Toaster />
                </ConvexProvider>
            </body>
        </html>
    )
}
