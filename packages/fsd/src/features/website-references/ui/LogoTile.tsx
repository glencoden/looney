import { cn } from '@looney/ui/lib/utils'

/** A logo on the black ground the website gives it. */
export function LogoTile({
    src,
    className,
    onBroken,
}: {
    src: string | null
    className?: string
    /** The file turned out to be no image. */
    onBroken?: () => void
}) {
    return (
        <div className={cn('relative aspect-3/2 bg-black', className)}>
            {src !== null && (
                <img
                    src={src}
                    alt=""
                    draggable={false}
                    onError={onBroken}
                    className="absolute inset-0 size-full object-contain p-4"
                />
            )}
        </div>
    )
}
