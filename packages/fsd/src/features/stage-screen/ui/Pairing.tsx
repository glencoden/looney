import { Button } from '@looney/ui/components/button'
import { Card, CardContent } from '@looney/ui/components/card'
import { Field, FieldLabel } from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import { busy } from '@looney/ui/lib/busy'
import { useState, type FormEvent } from 'react'
import type { StageTool } from '../model/stage-tool'
import { Party } from './Party'

/** Read by whoever sits at the computer, so nothing here is large. */
export function Pairing({
    isKeyRefused,
    tool,
}: {
    isKeyRefused: boolean
    tool: StageTool
}) {
    const [stageKey, setStageKey] = useState('')
    const [isPending, setIsPending] = useState(false)
    const [problem, setProblem] = useState(
        isKeyRefused ? 'The stage key was revoked.' : null
    )

    async function submit(event: FormEvent) {
        event.preventDefault()
        setIsPending(true)
        setProblem(null)

        const isPaired = await tool.pair(stageKey)

        setIsPending(false)

        if (!isPaired) {
            setProblem(
                isPaired === null
                    ? 'No connection. Try again.'
                    : 'This is not a valid stage key.'
            )
        }
    }

    return (
        <Party>
            <Card className="w-full max-w-md text-left">
                <CardContent>
                    <form className="flex flex-col gap-4" onSubmit={submit}>
                        <Field>
                            <FieldLabel htmlFor="stage-key">
                                Stage key
                            </FieldLabel>
                            <Input
                                id="stage-key"
                                type="password"
                                autoFocus
                                autoComplete="off"
                                spellCheck={false}
                                placeholder="From Settings in Looney"
                                value={stageKey}
                                onChange={(event) => {
                                    setProblem(null)
                                    setStageKey(event.target.value)
                                }}
                            />
                        </Field>
                        {problem && (
                            <p
                                role="alert"
                                className="border-2 border-black bg-red-100 px-3 py-2 text-sm font-medium text-red-950"
                            >
                                {problem}
                            </p>
                        )}
                        <Button
                            type="submit"
                            variant="accent"
                            {...busy(isPending)}
                            disabled={isPending || stageKey.trim() === ''}
                        >
                            Connect
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </Party>
    )
}
