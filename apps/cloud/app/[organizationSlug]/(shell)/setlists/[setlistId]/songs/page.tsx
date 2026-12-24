import { AppLink } from '@/lib/AppLink'
import { SetlistSongPicker } from '@looney/fsd/features/setlists'
import ShellNotFound from '../../../not-found'

export default async function SetlistSongsPage({
    params,
}: PageProps<'/[organizationSlug]/setlists/[setlistId]/songs'>) {
    const { setlistId } = await params

    return (
        <SetlistSongPicker
            setlistId={setlistId}
            Link={AppLink}
            missing={<ShellNotFound />}
        />
    )
}
