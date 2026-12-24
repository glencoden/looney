'use client'

import { Button } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Text } from '@looney/ui/components/text'
import { busy } from '@looney/ui/lib/busy'
import { cn } from '@looney/ui/lib/utils'
import { DownloadSimpleIcon, WaveformIcon } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { formatInstant } from '../../../shared/calendar'
import { useAct } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import { BackLink, EmptyState, PageHeader, Refusal } from '../../../shared/ui'
import {
    useDiagnostics,
    useLogDownload,
    type DiagnosedSong,
    type SessionDiagnostics,
} from '../model/diagnostics'
import { SongNotes } from './SongNotes'

type StageDiagnosticsProps = {
    /** As the address carries it. */
    sessionId: string
    Link: AppLink
    /** Shown to a member who is not an admin, and for an unknown session. */
    missing: ReactNode
}

/** What the tool heard and showed during a session. */
export function StageDiagnostics(props: StageDiagnosticsProps) {
    const { role } = useMembership()

    return role === 'admin' ? <Loaded {...props} /> : props.missing
}

function Loaded({ sessionId, Link, missing }: StageDiagnosticsProps) {
    const { organization } = useMembership()
    const diagnostics = useDiagnostics(sessionId)

    if (diagnostics === null) {
        return missing
    }

    return (
        <article>
            <BackLink
                href={`/${organization.slug}/events/sessions/${sessionId}`}
                label={diagnostics?.title ?? 'Session'}
                Link={Link}
            />
            {!diagnostics ? (
                <Pending />
            ) : diagnostics.firstAt === null ? (
                <>
                    <PageHeader title="Stage diagnostics" />
                    <EmptyState
                        icon={WaveformIcon}
                        line="No stage app has shown this session."
                    />
                </>
            ) : (
                <Content sessionId={sessionId} diagnostics={diagnostics} />
            )}
        </article>
    )
}

function Pending() {
    return (
        <div aria-busy className="flex flex-col gap-6">
            <PageHeader title="Stage diagnostics" />
            <Skeleton className="h-36" />
            <Skeleton className="h-64" />
        </div>
    )
}

function Content({
    sessionId,
    diagnostics,
}: {
    sessionId: string
    diagnostics: SessionDiagnostics
}) {
    const { title, songs, tools } = diagnostics
    const download = useLogDownload(sessionId, title)
    const { run, isPending, error } = useAct()
    const [chosen, setChosen] = useState<string | null>(null)
    const song = songs.find((one) => idOf(one) === chosen) ?? songs.at(-1)

    return (
        <>
            <PageHeader
                title="Stage diagnostics"
                actions={
                    <Button
                        variant="outline"
                        onClick={() => run(download)}
                        {...busy(isPending)}
                    >
                        <DownloadSimpleIcon weight="bold" />
                        Download log
                    </Button>
                }
            />
            <div className="flex flex-col gap-6">
                <Refusal error={error} />
                <Numbers diagnostics={diagnostics} />
                {song && (
                    <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
                        <SongPicker
                            songs={songs}
                            chosen={song}
                            onChoose={(next) => setChosen(idOf(next))}
                        />
                        <SongNotes
                            key={idOf(song)}
                            sessionId={sessionId}
                            song={song}
                        />
                    </div>
                )}
                <ul className="flex flex-col gap-1">
                    {tools.map(
                        ({ machineId, version, system, stageKeyName }) => (
                            <Text
                                key={`${machineId}${version}${stageKeyName}`}
                                as="li"
                                variant="support"
                                muted
                                className="break-words"
                            >
                                {stageKeyName} · version {version} · {system} ·
                                machine {machineId.slice(0, 8)}
                            </Text>
                        )
                    )}
                </ul>
            </div>
        </>
    )
}

const idOf = ({ runId, fromSeq }: DiagnosedSong) => `${runId}-${fromSeq}`

function Numbers({
    diagnostics: { summary },
}: {
    diagnostics: SessionDiagnostics
}) {
    const numbers: {
        label: string
        value: number | string
        isBad?: boolean
    }[] = [
        { label: 'Datagrams', value: summary.datagrams },
        { label: 'Notes', value: summary.notes },
        {
            label: 'Torn phases',
            value: summary.tornPhases,
            isBad: summary.tornPhases > 0,
        },
        {
            label: 'Mismatches',
            value: summary.mismatches,
            isBad: summary.mismatches > 0,
        },
        { label: 'Steps by note', value: summary.steps.note },
        { label: 'Steps by key', value: summary.steps.key },
        { label: 'Resets', value: summary.steps.reset },
        { label: 'Notes without a step', value: summary.idleNotes },
        { label: 'Pauses over 5 s', value: summary.pauses },
        {
            label: 'Longest pause',
            value: `${(summary.longestPauseMs / 1000).toFixed(1)} s`,
        },
        {
            label: 'Connection lost',
            value: summary.disconnects,
            isBad: summary.disconnects > 0,
        },
        {
            label: 'Errors',
            value: summary.errors,
            isBad: summary.errors > 0,
        },
    ]

    return (
        <dl className="surface-paper grid grid-cols-2 gap-px overflow-hidden paper-sheet bg-neutral-300 sm:grid-cols-3 lg:grid-cols-6">
            {numbers.map(({ label, value, isBad }) => (
                <div
                    key={label}
                    className={cn(
                        'flex flex-col-reverse justify-end bg-white px-4 py-3',
                        isBad && 'bg-yellow-200'
                    )}
                >
                    <Text as="dt" variant="meta" muted>
                        {label}
                    </Text>
                    <Text as="dd" variant="title" numeric>
                        {typeof value === 'number'
                            ? value.toLocaleString('en-GB')
                            : value}
                    </Text>
                </div>
            ))}
        </dl>
    )
}

function SongPicker({
    songs,
    chosen,
    onChoose,
}: {
    songs: DiagnosedSong[]
    chosen: DiagnosedSong
    onChoose: (song: DiagnosedSong) => void
}) {
    return (
        <Card className="max-h-72 gap-0 overflow-y-auto py-0 lg:max-h-[70vh]">
            <ul className="divide-y divide-black/15">
                {songs.map((one) => {
                    const isChosen = idOf(one) === idOf(chosen)

                    return (
                        <li key={idOf(one)}>
                            <button
                                type="button"
                                aria-pressed={isChosen}
                                onClick={() => onChoose(one)}
                                className={cn(
                                    'block w-full pressable-row px-4 py-2.5 text-left',
                                    isChosen && 'bg-accent hover:bg-accent'
                                )}
                            >
                                <Text
                                    as="span"
                                    strong
                                    className="block truncate"
                                >
                                    {one.song.title}
                                </Text>
                                <Text
                                    as="span"
                                    variant="meta"
                                    className="block truncate"
                                >
                                    {formatInstant(one.at)} · {one.song.artist}
                                </Text>
                            </button>
                        </li>
                    )
                })}
            </ul>
        </Card>
    )
}
