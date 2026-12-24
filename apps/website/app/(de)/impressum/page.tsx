import { legalMetadata, LegalTextPage } from '@/lib/pages'

export const metadata = legalMetadata('imprint', 'de')

export default function Page() {
    return <LegalTextPage page="imprint" locale="de" />
}
