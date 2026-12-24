'use client'

import { Button } from '@looney/ui/components/button'
import { Input } from '@looney/ui/components/input'
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { useRef } from 'react'

export function SearchField({
    label,
    value,
    onValueChange,
}: {
    /** Read out, and shown as the placeholder. */
    label: string
    value: string
    onValueChange: (value: string) => void
}) {
    const input = useRef<HTMLInputElement>(null)

    function clear() {
        onValueChange('')
        input.current?.focus()
    }

    return (
        <div role="search" className="relative w-full text-black">
            <MagnifyingGlassIcon
                aria-hidden
                weight="bold"
                className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2"
            />
            <Input
                ref={input}
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                aria-label={label}
                placeholder={label}
                value={value}
                onChange={(event) => onValueChange(event.target.value)}
                className="pr-11 pl-9 [&::-webkit-search-cancel-button]:hidden"
            />
            {value !== '' && (
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Clear search"
                    className="absolute top-0 right-0 hover:bg-transparent active:bg-black/15"
                    onClick={clear}
                >
                    <XIcon weight="bold" />
                </Button>
            )}
        </div>
    )
}
