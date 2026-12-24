import { useSortable } from '@dnd-kit/react/sortable'
import { REFERENCE_NAME, REFERENCE_URL } from '@looney/domain/site'
import { Button } from '@looney/ui/components/button'
import { busy } from '@looney/ui/lib/busy'
import { cn } from '@looney/ui/lib/utils'
import {
    DotsSixVerticalIcon,
    ImageSquareIcon,
    TrashIcon,
} from '@phosphor-icons/react'
import { useEffect, useRef, type ChangeEvent } from 'react'
import { useAct } from '../../../shared/convex'
import { EditableText, Refusal, TextLink } from '../../../shared/ui'
import { LOGO_ACCEPT } from '../lib/logo-file'
import { useReferenceActs, type Reference } from '../model/references'
import { LogoTile } from './LogoTile'

export function ReferenceCard({
    reference: { _id: referenceId, name, url, logoUrl },
    index,
    isJustAdded,
    onRemove,
}: {
    reference: Reference
    index: number
    /** Then it scrolls into view. */
    isJustAdded: boolean
    onRemove: () => void
}) {
    const { change, replaceLogo } = useReferenceActs()
    const { run, isPending, error } = useAct()
    const { ref, handleRef, isDragging } = useSortable({
        id: referenceId,
        index,
    })
    const card = useRef<HTMLDivElement>(null)
    const logoInput = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (isJustAdded) {
            card.current?.scrollIntoView({ block: 'center' })
        }
    }, [isJustAdded])

    function chooseLogo(event: ChangeEvent<HTMLInputElement>) {
        const logo = event.target.files?.[0]

        // The same file can be chosen again after a refusal.
        event.target.value = ''

        if (logo) {
            void run(() => replaceLogo(referenceId, logo))
        }
    }

    return (
        <li ref={ref} className="min-w-0">
            <div
                ref={card}
                className={cn(
                    'flex h-full flex-col paper-sheet text-black',
                    isDragging && 'bg-accent shadow-brutal-lg'
                )}
            >
                <LogoTile
                    src={logoUrl}
                    className={cn(isPending && 'animate-pulse')}
                />
                <div className="flex-1 divide-y divide-black/15 border-t-2 border-black">
                    <EditableText
                        label="Name"
                        isLabelShown={false}
                        value={name}
                        bound={REFERENCE_NAME}
                        textClassName="text-sm font-semibold"
                        className="px-3"
                        onSave={(next) => change(referenceId, { name: next })}
                    />
                    <EditableText
                        label="Link"
                        isLabelShown={false}
                        value={url}
                        bound={REFERENCE_URL}
                        placeholder="example.com"
                        inputMode="url"
                        linked={
                            url !== '' && (
                                <TextLink href={url}>
                                    {url.replace(
                                        /^https?:\/\/(?:www\.)?|\/$/g,
                                        ''
                                    )}
                                </TextLink>
                            )
                        }
                        textClassName="line-clamp-1 text-sm break-all"
                        className="px-3"
                        onSave={(next) => change(referenceId, { url: next })}
                    />
                </div>
                <Refusal error={error} className="mx-2 mb-2" />
                <div className="flex border-t border-black/15 bg-muted">
                    <button
                        ref={handleRef}
                        type="button"
                        aria-label={`Move ${name}`}
                        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing active:bg-yellow-300"
                    >
                        <DotsSixVerticalIcon weight="bold" className="size-5" />
                    </button>
                    <input
                        ref={logoInput}
                        type="file"
                        accept={LOGO_ACCEPT}
                        hidden
                        onChange={chooseLogo}
                    />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="ml-auto"
                        aria-label={`Replace the logo of ${name}`}
                        {...busy(isPending)}
                        onClick={() => logoInput.current?.click()}
                    >
                        <ImageSquareIcon weight="bold" className="size-5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${name}`}
                        onClick={onRemove}
                    >
                        <TrashIcon weight="bold" className="size-5" />
                    </Button>
                </div>
            </div>
        </li>
    )
}
