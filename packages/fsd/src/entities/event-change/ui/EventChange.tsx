import { Text } from '@looney/ui/components/text'
import { LongText } from '../../../shared/ui'
import { describeChange, type EventChangeView } from '../lib/describe-change'

/** One change: what it was made to, what was there, and what is there now. */
export function EventChange({ change }: { change: EventChangeView }) {
    const { what, before, after } = describeChange(change)

    return (
        <div className="grid min-w-0 grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-x-4">
            <Text
                as="span"
                variant="support"
                muted
                className="font-medium break-words"
            >
                {what}
            </Text>
            {(before ?? after) !== undefined && (
                <div className="flex min-w-0 flex-col gap-0.5">
                    {before !== undefined && (
                        <LongText
                            as="del"
                            variant="support"
                            muted
                            lines={3}
                            className="block"
                            text={before}
                        />
                    )}
                    {after !== undefined && (
                        <LongText
                            as="ins"
                            variant="support"
                            strong
                            lines={3}
                            className="block no-underline"
                            text={after}
                        />
                    )}
                </div>
            )}
        </div>
    )
}
