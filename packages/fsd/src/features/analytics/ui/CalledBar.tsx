import { callsIn, signUpsIn, type LipTally } from '@looney/domain/analytics'

/** How many of the sign-ups were called. The length is their number. */
export function CalledBar({
    lips,
    longest,
}: {
    lips: LipTally
    /** The sign-ups of a bar of full width. */
    longest: number
}) {
    const signUps = signUpsIn(lips)

    if (signUps === 0) {
        return <span className="block h-2.5" />
    }

    return (
        <span
            aria-hidden
            className="flex h-2.5 gap-0.5"
            style={{ width: `${(signUps / longest) * 100}%` }}
        >
            {callsIn(lips) > 0 && (
                <span
                    className="bg-blue-700"
                    style={{ flexGrow: callsIn(lips) }}
                />
            )}
            {lips.notCalled > 0 && (
                <span
                    className="bg-blue-400"
                    style={{ flexGrow: lips.notCalled }}
                />
            )}
        </span>
    )
}
