'use client'

import { Autocomplete as AutocompletePrimitive } from '@base-ui/react/autocomplete'
import { cn } from 'cn'

import { Input } from '@looney/ui/components/input'

/** A text field that suggests, and takes any other text as well. */
const Autocomplete = AutocompletePrimitive.Root

function AutocompleteInput(props: React.ComponentProps<'input'>) {
    return <AutocompletePrimitive.Input render={<Input {...props} />} />
}

/** Shows nothing while no suggestion matches. */
function AutocompleteContent({
    className,
    children,
    ...props
}: AutocompletePrimitive.List.Props) {
    return (
        <AutocompletePrimitive.Portal>
            <AutocompletePrimitive.Positioner
                sideOffset={4}
                className="isolate z-50 data-empty:hidden"
            >
                <AutocompletePrimitive.Popup
                    data-slot="popover-content"
                    className="max-h-[min(18rem,var(--available-height))] w-(--anchor-width) overflow-y-auto border-2 border-black bg-popover text-popover-foreground shadow-brutal outline-none"
                >
                    <AutocompletePrimitive.List
                        data-slot="autocomplete-list"
                        className={cn(className)}
                        {...props}
                    >
                        {children}
                    </AutocompletePrimitive.List>
                </AutocompletePrimitive.Popup>
            </AutocompletePrimitive.Positioner>
        </AutocompletePrimitive.Portal>
    )
}

function AutocompleteItem({
    className,
    ...props
}: AutocompletePrimitive.Item.Props) {
    return (
        <AutocompletePrimitive.Item
            data-slot="autocomplete-item"
            className={cn(
                'flex min-h-11 cursor-default items-center px-3 py-2 text-sm font-medium outline-none select-none active:bg-yellow-300 data-highlighted:bg-accent data-highlighted:text-accent-foreground',
                className
            )}
            {...props}
        />
    )
}

export {
    Autocomplete,
    AutocompleteContent,
    AutocompleteInput,
    AutocompleteItem,
}
