import { legalMetadata, LegalTextPage } from '@/lib/pages'

export const metadata = legalMetadata('privacy', 'de')

export default function Page() {
    return <LegalTextPage page="privacy" locale="de" />
}
