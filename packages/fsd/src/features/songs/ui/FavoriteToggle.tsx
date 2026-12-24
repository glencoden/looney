import { Button } from '@looney/ui/components/button'
import { toastFailure } from '@looney/ui/components/sonner'
import { cn } from '@looney/ui/lib/utils'
import { StarIcon } from '@phosphor-icons/react'
import { useMembership } from '../../../entities/membership'
import type { Song } from '../../../entities/song'
import { refusalMessage } from '../../../shared/convex'
import { useSetFavorite } from '../model/favorite'

/** To a member who cannot change it, a favourite shows as a plain star. */
export function FavoriteToggle({
    song: { _id: songId, title, isFavorite },
    onPaper = false,
}: {
    song: Pick<Song, '_id' | 'title' | 'isFavorite'>
    onPaper?: boolean
}) {
    const { organization, role } = useMembership()
    const setFavorite = useSetFavorite()
    const star = (
        <StarIcon
            weight={isFavorite ? 'fill' : 'bold'}
            className={cn(
                'size-5',
                isFavorite
                    ? onPaper
                        ? 'text-yellow-500 group-data-chosen/row:text-black'
                        : 'text-accent'
                    : 'opacity-40'
            )}
        />
    )

    if (role !== 'admin') {
        return (
            isFavorite && (
                <span
                    role="img"
                    aria-label="Favourite"
                    className="flex size-11 shrink-0 items-center justify-center"
                >
                    {star}
                </span>
            )
        )
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            aria-label={`Favourite ${title}`}
            aria-pressed={isFavorite}
            onClick={() =>
                setFavorite({
                    organizationId: organization._id,
                    songId,
                    isFavorite: !isFavorite,
                }).catch((error: unknown) =>
                    toastFailure(refusalMessage(error))
                )
            }
        >
            {star}
        </Button>
    )
}
