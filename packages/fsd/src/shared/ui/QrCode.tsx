import { QRCodeSVG } from 'qrcode.react'

/** Fills the width it is given. Its white margin is part of the code. */
export function QrCode({
    value,
    title,
}: {
    value: string
    /** Read out in place of the image. */
    title: string
}) {
    return (
        <QRCodeSVG
            value={value}
            title={title}
            role="img"
            level="M"
            marginSize={4}
            className="block h-auto w-full bg-white"
        />
    )
}
