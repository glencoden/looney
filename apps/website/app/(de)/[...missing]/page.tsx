import { CONTENT } from '@/lib/site'
import { notFound } from 'next/navigation'

export const metadata = {
    title: CONTENT.de.notFound.title,
    robots: { index: false },
}

/** Any address no page answers, so that it gets this layout's not-found page. */
export default function Missing() {
    notFound()
}
