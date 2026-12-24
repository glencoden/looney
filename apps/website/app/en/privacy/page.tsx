import { legalMetadata, LegalTextPage } from '@/lib/pages'

export const metadata = legalMetadata('privacy', 'en')

export default function Page() {
    return <LegalTextPage page="privacy" locale="en" />
}
