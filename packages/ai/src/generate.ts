import { createGateway } from '@ai-sdk/gateway'
import {
    generateText,
    isStepCount,
    NoObjectGeneratedError,
    Output,
    type ProviderMetadata,
    type ToolSet,
} from 'ai'
import type { GenerationRecord, GenerationStore } from './generation-record'
import type { AnswerHarness, Harness, ToolHarness } from './harness'

// The one place a model is called. Every request is recorded, including those
// that fail.

const ATTEMPTS = 2

type RequestEnd = Pick<
    GenerationRecord,
    'outcome' | 'inputTokens' | 'outputTokens' | 'costUsd' | 'error'
>

/** Records one request after the other, each with the time since the last. */
function recorder(harness: Harness, store: GenerationStore) {
    let startedAt = Date.now()

    return async (end: RequestEnd) => {
        const now = Date.now()
        const durationMs = now - startedAt

        startedAt = now
        await store.record({
            harness: harness.key,
            model: harness.model,
            durationMs,
            ...end,
        })
    }
}

function spentOf(
    usage: { inputTokens?: number; outputTokens?: number } | undefined,
    metadata?: ProviderMetadata
) {
    // `cost` leaves out what the gateway charges on top.
    const billed = metadata?.gateway?.gatewayCost ?? metadata?.gateway?.cost
    const costUsd = Number(billed ?? NaN)

    return {
        inputTokens: usage?.inputTokens ?? 0,
        outputTokens: usage?.outputTokens ?? 0,
        ...(Number.isFinite(costUsd) && { costUsd }),
    }
}

const nameOf = (error: unknown) =>
    error instanceof Error ? error.name : 'unknown'

/**
 * Asks for one value. An answer `isValid` refuses is asked for once more. Null when no
 * attempt gave a valid answer.
 */
export async function generate<Answer>({
    harness,
    prompt,
    isValid,
    store,
    apiKey,
}: {
    harness: AnswerHarness<Answer>
    prompt: string
    isValid: (answer: Answer) => boolean
    store: GenerationStore
    apiKey: string
}): Promise<Answer | null> {
    const gateway = createGateway({ apiKey })

    const record = recorder(harness, store)

    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        let answer: Answer
        let spent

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

            spent = spentOf(result.usage, result.providerMetadata)
            answer = result.output
        } catch (error) {
            await record({
                outcome: 'error',
                ...spentOf(
                    NoObjectGeneratedError.isInstance(error)
                        ? error.usage
                        : undefined
                ),
                error: nameOf(error),
            })
            continue
        }

        const isAccepted = isValid(answer)

        await record({ outcome: isAccepted ? 'ok' : 'invalid', ...spent })

        if (isAccepted) {
            return answer
        }
    }

    return null
}

/**
 * Lets the model act through tools, and returns its closing words. Null when a
 * request failed or was cut off. Nothing is asked again, as the tools may have
 * acted already. One that reaches its last request ends there, without words.
 */
export async function generateWithTools({
    harness,
    prompt,
    tools,
    store,
    apiKey,
}: {
    harness: ToolHarness
    prompt: string
    tools: ToolSet
    store: GenerationStore
    apiKey: string
}): Promise<string | null> {
    const gateway = createGateway({ apiKey })
    const record = recorder(harness, store)

    try {
        const { text, finishReason } = await generateText({
            model: gateway(harness.model),
            instructions: harness.instructions,
            prompt,
            tools,
            stopWhen: isStepCount(harness.maxRequests),
            maxOutputTokens: harness.maxOutputTokens,
            maxRetries: 0,
            providerOptions: { anthropic: { effort: harness.effort } },
            onStepEnd: ({ usage, providerMetadata, finishReason }) =>
                record({
                    outcome: isWhole(finishReason) ? 'ok' : 'invalid',
                    ...spentOf(usage, providerMetadata),
                }),
        })

        return isWhole(finishReason) ? text.trim() : null
    } catch (error) {
        await record({
            outcome: 'error',
            ...spentOf(undefined),
            error: nameOf(error),
        })

        return null
    }
}

const isWhole = (finishReason: string) =>
    finishReason === 'stop' || finishReason === 'tool-calls'
