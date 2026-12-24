import { Button } from '@looney/ui/components/button'
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from '@looney/ui/components/dialog'
import { Input } from '@looney/ui/components/input'
import { Switch } from '@looney/ui/components/switch'
import { Text } from '@looney/ui/components/text'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { ConfirmDialog } from '../../../shared/ui'
import { useStageBeat } from '../model/stage'
import type { StageStatus, StageTool } from '../model/stage-tool'

export function StageMenu({
    status,
    tool,
    isOpen,
    onOpenChange,
}: {
    status: StageStatus
    tool: StageTool
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
}) {
    const [isUnpairing, setIsUnpairing] = useState(false)

    function close(act: () => void) {
        act()
        onOpenChange(false)
    }

    return (
        <>
            <Dialog open={isOpen} onOpenChange={onOpenChange}>
                <DialogContent className="gap-0 p-0 text-base sm:max-w-lg">
                    <DialogTitle className="border-b-2 border-black px-5 py-4">
                        {status.band ?? 'Stage screen'}
                    </DialogTitle>
                    <div className="divide-y divide-black/15">
                        <SwitchRow
                            label="Full screen"
                            hint="Shift F"
                            isOn={status.isFullScreen}
                            onChange={tool.toggleFullScreen}
                        />
                        <SwitchRow
                            label="Auto lyrics"
                            isOn={status.isAutoLyrics}
                            onChange={tool.setAutoLyrics}
                        />
                        <div className="flex flex-wrap gap-3 px-5 py-4">
                            <Button
                                variant="accent"
                                onClick={() => close(tool.resetLyrics)}
                            >
                                Reset lyrics
                            </Button>
                            {status.canChooseSession && (
                                <Button
                                    variant="outline"
                                    onClick={() =>
                                        close(() => tool.chooseSession(null))
                                    }
                                >
                                    Change session
                                </Button>
                            )}
                        </div>
                        <NoteSignal
                            key={`${status.udp.address}:${status.udp.port}`}
                            udp={status.udp}
                            tool={tool}
                        />
                        <div className="flex items-center justify-between gap-4 bg-muted px-5 py-3">
                            <Text variant="support" muted>
                                {status.isOnline ? 'Online' : 'No connection'} ·
                                version {status.version} · machine{' '}
                                {status.machineId.slice(0, 8)}
                            </Text>
                            {status.band !== null && (
                                <Button
                                    variant="ghost"
                                    className="-mr-2"
                                    onClick={() =>
                                        close(() => setIsUnpairing(true))
                                    }
                                >
                                    Disconnect
                                </Button>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
            <ConfirmDialog
                open={isUnpairing}
                onOpenChange={setIsUnpairing}
                title={`Disconnect from ${status.band}?`}
                consequence="Connecting again needs a stage key."
                confirmLabel="Disconnect"
                onConfirm={async () => tool.unpair()}
            />
        </>
    )
}

function SwitchRow({
    label,
    hint,
    isOn,
    onChange,
}: {
    label: string
    /** The key that does the same. */
    hint?: string
    isOn: boolean
    onChange: (isOn: boolean) => void
}) {
    const id = useId()

    return (
        <div className="flex min-h-14 items-center gap-4 px-5">
            <Switch id={id} checked={isOn} onCheckedChange={onChange} />
            <label htmlFor={id} className="flex-1 py-3 font-semibold">
                {label}
            </label>
            {hint && (
                <Text as="kbd" variant="support" muted>
                    {hint}
                </Text>
            )}
        </div>
    )
}

function NoteSignal({
    udp,
    tool,
}: {
    udp: StageStatus['udp']
    tool: StageTool
}) {
    const { noteCount } = useStageBeat(tool)
    const [address, setAddress] = useState(udp.address)
    const [port, setPort] = useState(String(udp.port))
    const [isRefused, setIsRefused] = useState(false)
    const isChanged = address !== udp.address || port !== String(udp.port)

    async function submit(event: FormEvent) {
        event.preventDefault()
        setIsRefused(!(await tool.listenAt(address.trim(), Number(port))))
    }

    return (
        <form className="flex flex-col gap-3 px-5 py-4" onSubmit={submit}>
            <div className="flex items-baseline justify-between gap-4">
                <Text as="h3" strong>
                    Note signal
                </Text>
                <Status isGood={udp.isListening && !isRefused}>
                    {isRefused || !udp.isListening
                        ? 'Cannot listen here'
                        : `${noteCount} ${noteCount === 1 ? 'note' : 'notes'}`}
                </Status>
            </div>
            <div className="flex gap-3">
                <Input
                    aria-label="Address"
                    autoComplete="off"
                    className="min-w-0 flex-1 tabular-nums"
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                />
                <Input
                    aria-label="Port"
                    inputMode="numeric"
                    autoComplete="off"
                    className="w-24 tabular-nums"
                    value={port}
                    onChange={(event) => setPort(event.target.value)}
                />
                <Button type="submit" variant="outline" disabled={!isChanged}>
                    Listen
                </Button>
            </div>
        </form>
    )
}

function Status({
    isGood,
    children,
}: {
    isGood: boolean
    children: ReactNode
}) {
    return (
        <Text
            as="span"
            variant="support"
            strong
            numeric
            aria-live="polite"
            className={isGood ? undefined : 'text-refusal'}
        >
            {children}
        </Text>
    )
}
