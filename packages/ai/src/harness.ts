import type { ZodType } from 'zod'

/** Everything about a model call that does not depend on its input. */
export type Harness<Output> = {
    key: string
    model: string
    effort: 'low' | 'medium' | 'high'
    maxOutputTokens: number
    instructions: string
    schema: ZodType<Output>
}
