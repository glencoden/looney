import { AppLink } from '@/lib/AppLink'
import { CompareSetlists } from '@looney/fsd/features/setlists'
import ShellNotFound from '../../../../not-found'

export default async function CompareSetlistsPage({
    params,
}: PageProps<'/[organizationSlug]/setlists/[setlistId]/compare/[[...other]]'>) {
    const { setlistId, other } = await params

    return (
        <CompareSetlists
            setlistId={setlistId}
            otherId={other?.join('/')}
            Link={AppLink}
            missing={<ShellNotFound />}
        />
    )
}
