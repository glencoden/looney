export const GENERATION_OUTCOMES = ['ok', 'invalid', 'error'] as const

/**
 * What one model request cost and how it ended. `invalid` means the model
 * answered and the answer was refused.
 */
export type GenerationRecord = {
    harness: string
    model: string
    outcome: (typeof GENERATION_OUTCOMES)[number]
    inputTokens: number
    outputTokens: number
    durationMs: number
    /** What the gateway billed, in US dollars. Absent where it did not say. */
    costUsd?: number
    /** Never holds what was sent or answered. */
    error?: string
}

/** Implemented by the caller, which owns the storage. */
export type GenerationStore = {
    record: (generation: GenerationRecord) => Promise<unknown>
}
