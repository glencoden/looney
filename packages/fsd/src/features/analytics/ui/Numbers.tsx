import { Text } from '@looney/ui/components/text'

export type Figure = { label: string; value: string; notes?: string[] }

export function Numbers({ figures }: { figures: Figure[] }) {
    return (
        <dl className="surface-paper grid grid-cols-2 gap-px paper-sheet bg-neutral-300 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
            {figures.map(({ label, value, notes = [] }) => (
                <div
                    key={label}
                    className="min-w-0 bg-white px-4 py-3 last:odd:col-span-2 lg:last:odd:col-span-1"
                >
                    <Text as="dt" variant="meta" muted>
                        {label}
                    </Text>
                    <Text as="dd" variant="title" className="mt-0.5">
                        {value}
                    </Text>
                    {notes.map((note) => (
                        <Text key={note} as="dd" variant="meta" muted>
                            {note}
                        </Text>
                    ))}
                </div>
            ))}
        </dl>
    )
}
