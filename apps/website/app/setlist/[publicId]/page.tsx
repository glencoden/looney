import './print.css'
import { readPublicSetlist } from '@/lib/public-setlist'
import { WEBSITE_URL } from '@/lib/website-url'
import { PublicSetlist } from '@looney/fsd/features/public-setlist'
import logoBlack from '@looney/ui/assets/logo-black.png'
import logo from '@looney/ui/assets/logo.png'
import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'

type Props = PageProps<'/setlist/[publicId]'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const setlist = await readPublicSetlist((await params).publicId)

    return {
        title: setlist ? `${setlist.title} – ${setlist.band}` : undefined,
        robots: { index: false, follow: false },
    }
}

export default async function SetlistPage({ params }: Props) {
    const { publicId } = await params
    const setlist = await readPublicSetlist(publicId)

    if (!setlist) {
        notFound()
    }

    return (
        <PublicSetlist
            setlist={setlist}
            logo={
                <>
                    <Image
                        src={logo}
                        alt={setlist.band}
                        className="w-32 lg:w-44 print:hidden"
                        priority
                    />
                    {/* Loaded eagerly, or it would be missing from the first print. */}
                    <Image
                        src={logoBlack}
                        alt={setlist.band}
                        loading="eager"
                        className="hidden w-[34mm] print:block"
                    />
                </>
            }
            pdfHref={`/setlist/${encodeURIComponent(publicId)}/pdf`}
            websiteUrl={WEBSITE_URL}
        />
    )
}
