import { readPublicSetlist } from '@/lib/public-setlist'
import { pdfDisposition, renderSetlistPdf } from '@/lib/setlist-pdf'
import { WEBSITE_URL } from '@/lib/website-url'
import { notFound } from 'next/navigation'

export async function GET(
    _request: Request,
    { params }: RouteContext<'/setlist/[publicId]/pdf'>
) {
    const setlist = await readPublicSetlist((await params).publicId)

    if (!setlist) {
        notFound()
    }

    return new Response(
        await renderSetlistPdf(setlist, new URL(WEBSITE_URL).host),
        {
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': pdfDisposition(setlist.title),
                'Cache-Control': 'no-store',
                'X-Robots-Tag': 'noindex',
            },
        }
    )
}
