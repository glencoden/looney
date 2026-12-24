import { formatLogEntry, type ToolLogEntry } from '@looney/domain/stage'
import { api } from '../_generated/api'
import { seedKaraoke } from '../karaoke/test.setup'
import type { Test } from '../lib/test.setup'

export async function seedStage(t?: Test, slug?: string) {
    const band = await seedKaraoke(t, slug)
    const stageKey = await band.admin.as.mutation(api.stage.stageKey.create, {
        organizationId: band.organizationId,
        name: ' Stage left ',
    })

    return {
        ...band,
        stageKey,
        upload: (
            sessionId: string | null,
            entries: ToolLogEntry[],
            { runId = 'run', key = stageKey } = {}
        ) =>
            band.t.mutation(api.stage.diagnostic.upload, {
                stageKey: key,
                runId,
                machineId: 'machine',
                version: '1.0.0',
                system: 'darwin',
                sessionId,
                log: entries.map(formatLogEntry).join(''),
            }),
    }
}
