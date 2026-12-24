import type { KeyboardEvent, PointerEvent } from 'react'

/**
 * Lies over a chart and tells the place in it under the pointer, the finger or
 * the arrow keys, from 0 to `max`. A finger that moves up or down still scrolls.
 */
export function Scrubber({
    label,
    max,
    value,
    valueText,
    onChange,
}: {
    label: string
    max: number
    /** Null as long as nobody asks for a place. */
    value: number | null
    valueText: string
    onChange: (value: number | null) => void
}) {
    const clamp = (next: number) => Math.min(max, Math.max(0, next))

    function point({ currentTarget, clientX }: PointerEvent<HTMLDivElement>) {
        const { left, width } = currentTarget.getBoundingClientRect()

        onChange(clamp(Math.floor(((clientX - left) / width) * (max + 1))))
    }

    function press(event: KeyboardEvent) {
        const page = Math.max(1, Math.round(max / 10))
        const next = {
            ArrowLeft: (value ?? max + 1) - 1,
            ArrowDown: (value ?? max + 1) - 1,
            ArrowRight: (value ?? -1) + 1,
            ArrowUp: (value ?? -1) + 1,
            PageDown: (value ?? max) - page,
            PageUp: (value ?? 0) + page,
            Home: 0,
            End: max,
        }[event.key]

        if (next !== undefined) {
            event.preventDefault()
            onChange(clamp(next))
        }
    }

    return (
        <div
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={value ?? max}
            aria-valuetext={valueText}
            className="absolute inset-0 cursor-crosshair touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onKeyDown={press}
            onPointerDown={point}
            onPointerMove={point}
            onPointerLeave={({ pointerType }) => {
                if (pointerType === 'mouse') {
                    onChange(null)
                }
            }}
            onBlur={() => onChange(null)}
        />
    )
}
