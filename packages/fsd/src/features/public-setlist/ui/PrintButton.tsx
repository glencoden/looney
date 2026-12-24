'use client'

import { Button } from '@looney/ui/components/button'
import { PrinterIcon } from '@phosphor-icons/react'

export function PrintButton() {
    return (
        <Button variant="outline" onClick={() => window.print()}>
            <PrinterIcon weight="bold" />
            Drucken
        </Button>
    )
}
