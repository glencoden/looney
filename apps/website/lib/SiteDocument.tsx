import '@/app/site.css'
import type { Locale } from '@looney/fsd/widgets/landing-page'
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

/** The document every root layout renders, in its language. */
export function SiteDocument({
    locale,
    children,
}: {
    locale: Locale
    children: ReactNode
}) {
    return (
        <html
            lang={locale}
            className={`${poppins.variable} ${pacifico.variable} antialiased`}
        >
            <body>{children}</body>
        </html>
    )
}
