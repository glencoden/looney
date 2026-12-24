import { cn } from '@looney/ui/lib/utils'
import { QRCodeSVG } from 'qrcode.react'

/** Fills the width it is given. Its white margin is part of the code. */
export function QrCode({
    value,
    title,
    className,
}: {
    value: string
    /** Read out in place of the image. */
    title: string
    className?: string
}) {
    return (
        <QRCodeSVG
            value={value}
            title={title}
            role="img"
            level="M"
            marginSize={4}
            className={cn('block h-auto w-full bg-white', className)}
        />
    )
}
