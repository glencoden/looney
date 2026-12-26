import type { ZodType } from 'zod'

/** Everything about a model call that does not depend on its input. */
export type Harness = {
    key: string
    model: string
    effort: 'low' | 'medium' | 'high'
    /** Of one request. */
    maxOutputTokens: number
    instructions: string
}

/** For a call that is answered with one value. */
export type AnswerHarness<Answer> = Harness & { schema: ZodType<Answer> }

/** For a call that acts through tools until it has nothing left to do. */
export type ToolHarness = Harness & { maxRequests: number }
