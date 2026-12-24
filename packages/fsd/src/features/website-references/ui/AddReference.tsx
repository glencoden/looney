import type { Id } from '@looney/api/convex/dataModel'
import { REFERENCE_NAME, REFERENCE_URL } from '@looney/domain/site'
import { Button } from '@looney/ui/components/button'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@looney/ui/components/dialog'
import { busy } from '@looney/ui/lib/busy'
import { ImageSquareIcon, PlusIcon } from '@phosphor-icons/react'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useAct } from '../../../shared/convex'
import { Refusal, TextField } from '../../../shared/ui'
import { LOGO_ACCEPT, logoRefusal, refusalOfLogo } from '../lib/logo-file'
import { nameFromFile } from '../lib/name-from-file'
import { useReferenceActs } from '../model/references'
import { LogoTile } from './LogoTile'

export function AddReference({
    onAdded,
}: {
    onAdded: (referenceId: Id<'reference'>) => void
}) {
    const [isOpen, setIsOpen] = useState(false)
    const [isAdding, setIsAdding] = useState(false)

    return (
        <Dialog
            open={isOpen}
            onOpenChange={(next) => !isAdding && setIsOpen(next)}
        >
            <DialogTrigger render={<Button variant="accent" />}>
                <PlusIcon weight="bold" />
                Add reference
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add reference</DialogTitle>
                </DialogHeader>
                <AddReferenceForm
                    onPendingChange={setIsAdding}
                    onAdded={(referenceId) => {
                        setIsOpen(false)
                        onAdded(referenceId)
                    }}
                />
            </DialogContent>
        </Dialog>
    )
}

function AddReferenceForm({
    onPendingChange,
    onAdded,
}: {
    onPendingChange: (isPending: boolean) => void
    onAdded: (referenceId: Id<'reference'>) => void
}) {
    const { add } = useReferenceActs()
    const { run, isPending, error, dismissError } = useAct()
    const logoInput = useRef<HTMLInputElement>(null)
    const [logo, setLogo] = useState<{ file: File; preview: string } | null>(
        null
    )
    const [choiceRefusal, setChoiceRefusal] = useState<unknown>(null)
    // Null while nothing has been typed.
    const [typedName, setTypedName] = useState<string | null>(null)
    const [url, setUrl] = useState('')
    const name = typedName ?? (logo ? nameFromFile(logo.file.name) : '')

    function chooseLogo(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0]

        // The same file can be chosen again after a refusal.
        event.target.value = ''

        if (!file) {
            return
        }

        const refusal = refusalOfLogo(file)

        dismissError()
        setChoiceRefusal(refusal)

        if (!refusal) {
            const reader = new FileReader()

            reader.onload = () =>
                setLogo({ file, preview: reader.result as string })
            reader.readAsDataURL(file)
        }
    }

    async function submit(event: FormEvent) {
        event.preventDefault()

        if (!logo) {
            return
        }

        const added: Id<'reference'>[] = []

        onPendingChange(true)
        await run(async () => added.push(await add(logo.file, { name, url })))
        onPendingChange(false)
        added.forEach(onAdded)
    }

    return (
        <form className="flex flex-col gap-4" onSubmit={submit}>
            <input
                ref={logoInput}
                type="file"
                accept={LOGO_ACCEPT}
                hidden
                onChange={chooseLogo}
            />
            {logo && (
                <LogoTile
                    src={logo.preview}
                    onBroken={() => {
                        setLogo(null)
                        setChoiceRefusal(logoRefusal('LOGO_NOT_AN_IMAGE'))
                    }}
                    className="border-2 border-black"
                />
            )}
            <Button
                variant={logo ? 'outline' : 'accent'}
                disabled={isPending}
                onClick={() => logoInput.current?.click()}
            >
                <ImageSquareIcon weight="bold" />
                {logo ? 'Choose another logo' : 'Choose a logo'}
            </Button>
            <Refusal error={choiceRefusal} />
            <TextField
                label="Name"
                bound={REFERENCE_NAME}
                autoComplete="off"
                value={name}
                onChange={(event) => {
                    dismissError()
                    setTypedName(event.target.value)
                }}
            />
            <TextField
                label="Link (optional)"
                bound={REFERENCE_URL}
                autoComplete="off"
                inputMode="url"
                placeholder="example.com"
                value={url}
                onChange={(event) => {
                    dismissError()
                    setUrl(event.target.value)
                }}
            />
            <Refusal error={error} />
            <Button
                type="submit"
                {...busy(isPending)}
                disabled={isPending || !logo || name.trim() === ''}
            >
                Add
            </Button>
        </form>
    )
}
