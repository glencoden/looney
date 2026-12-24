import { createGateway } from '@ai-sdk/gateway'
import { generateText, NoObjectGeneratedError, Output } from 'ai'
import type { GenerationRecord, GenerationStore } from './generation-record'
import type { Harness } from './harness'

const ATTEMPTS = 2

/**
 * The one place a model is called. Every request is recorded, including those
 * that fail. An answer `isValid` refuses is asked for once more. Null when no
 * attempt gave a valid answer.
 */
export async function generate<Answer>({
    harness,
    prompt,
    isValid,
    store,
    apiKey,
}: {
    harness: Harness<Answer>
    prompt: string
    isValid: (answer: Answer) => boolean
    store: GenerationStore
    apiKey: string
}): Promise<Answer | null> {
    const gateway = createGateway({ apiKey })

    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        const startedAt = Date.now()
        const record = (
            end: Pick<
                GenerationRecord,
                'outcome' | 'inputTokens' | 'outputTokens' | 'error'
            >
        ) =>
            store.record({
                harness: harness.key,
                model: harness.model,
                durationMs: Date.now() - startedAt,
                ...end,
            })

        let answer: Answer
        let usage

        try {
            const result = await generateText({
                model: gateway(harness.model),
                instructions: harness.instructions,
                prompt,
                output: Output.object({ schema: harness.schema }),
                maxOutputTokens: harness.maxOutputTokens,
                // Each attempt is one request, so that each one is recorded.
                maxRetries: 0,
                providerOptions: { anthropic: { effort: harness.effort } },
            })

            usage = result.usage
            answer = result.output
        } catch (error) {
            const spent = NoObjectGeneratedError.isInstance(error)
                ? error.usage
                : undefined

            await record({
                outcome: 'error',
                inputTokens: spent?.inputTokens ?? 0,
                outputTokens: spent?.outputTokens ?? 0,
                error: error instanceof Error ? error.name : 'unknown',
            })
            continue
        }

        const isAccepted = isValid(answer)

        await record({
            outcome: isAccepted ? 'ok' : 'invalid',
            inputTokens: usage.inputTokens ?? 0,
            outputTokens: usage.outputTokens ?? 0,
        })

        if (isAccepted) {
            return answer
        }
    }

    return null
}
