import { notFound } from 'next/navigation'

export const metadata = { robots: { index: false } }

/** Any address no page answers, so that it gets this layout's not-found page. */
export default function Missing() {
    notFound()
}
