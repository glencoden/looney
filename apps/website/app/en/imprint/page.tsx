import { legalMetadata, LegalTextPage } from '@/lib/pages'

export const metadata = legalMetadata('imprint', 'en')

export default function Page() {
    return <LegalTextPage page="imprint" locale="en" />
}
