import { redirect } from 'next/navigation'

export default async function OrganizationPage({
    params,
}: PageProps<'/[organizationSlug]'>) {
    const { organizationSlug } = await params

    redirect(`/${organizationSlug}/events`)
}
