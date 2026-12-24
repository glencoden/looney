/**
 * Spread on a button whose act is running: it is disabled and pulses, and
 * keeps its label and so its size.
 */
export function busy(isPending: boolean) {
    return { disabled: isPending, 'aria-busy': isPending || undefined }
}
