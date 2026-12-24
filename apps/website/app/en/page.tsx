import { homeMetadata, HomePage } from '@/lib/pages'

// The lists come from Convex with every regeneration, never per request.
export const dynamic = 'force-static'
export const revalidate = 60

export const metadata = homeMetadata('en')

export default function Page() {
    return <HomePage locale="en" />
}
