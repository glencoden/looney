import type { Id } from '@looney/api/convex/dataModel'
import { applySplits, unsplitWords } from '@looney/domain/catalog'
import { Button } from '@looney/ui/components/button'
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@looney/ui/components/tabs'
import { Text } from '@looney/ui/components/text'
import { busy } from '@looney/ui/lib/busy'
import { SparkleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Refusal } from '../../../shared/ui'
import { useSyllableCheck } from '../model/syllable-check'
import { LyricsBar } from './LyricsBar'
import { LyricsText } from './LyricsText'
import { StepCount } from './StepCount'
import { SyllableProposal } from './SyllableProposal'
import { SyllableWords } from './SyllableWords'

/** Shows syllable breaks and pauses as the marks they are stored as. */
export function LyricsEditor({
    organizationId,
    maxLength,
    value,
    onValueChange,
}: {
    organizationId: Id<'organization'>
    maxLength: number
    value: string
    onValueChange: (lyrics: string) => void
}) {
    const { ask, dismiss, isPending, error, splits } =
        useSyllableCheck(organizationId)
    // The lyrics may have changed since the model was asked.
    const proposed = splits && applySplits(value, splits)
    const [savedLyrics] = useState(value)
    const stepCount = (
        <StepCount lyrics={proposed ?? value} savedLyrics={savedLyrics} />
    )

    return (
        <section aria-label="Lyrics" className="flex flex-col gap-4">
            <Text variant="heading">Lyrics</Text>
            {proposed && proposed !== value ? (
                <SyllableProposal
                    current={value}
                    proposed={proposed}
                    onAccept={() => {
                        onValueChange(proposed)
                        dismiss()
                    }}
                    onDiscard={dismiss}
                    stepCount={stepCount}
                />
            ) : (
                <Tabs defaultValue="text" className="gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <TabsList>
                            <TabsTrigger value="text">Text</TabsTrigger>
                            <TabsTrigger
                                value="syllables"
                                disabled={value.trim() === ''}
                            >
                                Syllables
                            </TabsTrigger>
                        </TabsList>
                        <Button
                            type="button"
                            variant="secondary"
                            {...busy(isPending)}
                            disabled={
                                isPending || unsplitWords(value).length === 0
                            }
                            onClick={() => ask(value)}
                        >
                            <SparkleIcon weight="bold" />
                            Find syllables
                        </Button>
                    </div>
                    <Refusal error={error} />
                    {proposed === value && (
                        <Text variant="support" strong role="status">
                            No more words to split
                        </Text>
                    )}
                    <TabsContent value="text">
                        <LyricsText
                            maxLength={maxLength}
                            value={value}
                            onValueChange={onValueChange}
                            stepCount={stepCount}
                        />
                    </TabsContent>
                    <TabsContent value="syllables">
                        <LyricsBar>{stepCount}</LyricsBar>
                        <SyllableWords
                            lyrics={value}
                            onLyricsChange={onValueChange}
                        />
                    </TabsContent>
                </Tabs>
            )}
        </section>
    )
}
