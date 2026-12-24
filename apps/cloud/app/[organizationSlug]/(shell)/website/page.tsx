import { redirect } from 'next/navigation'

export default async function WebsitePage({
    params,
}: PageProps<'/[organizationSlug]/website'>) {
    const { organizationSlug } = await params

    redirect(`/${organizationSlug}/website/references`)
}
