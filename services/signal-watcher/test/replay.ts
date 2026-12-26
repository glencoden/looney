// Usage: node test/replay.ts <port> <group name> [<sender>: ]<text> ...
// Plays the Signal API for one watcher and sends it these texts, as of now.
import { setTimeout as pause } from 'node:timers/promises'
import { startFakeSignalApi } from './fake-signal-api.ts'
import frames from './fixtures/frames.json' with { type: 'json' }

const [port, groupName = '', ...texts] = process.argv.slice(2)
const api = await startFakeSignalApi(frames.account, Number(port))

console.log(`${api.url} is the Signal API of ${frames.account}`)

while (api.connections() === 0) {
    await pause(100)
}

for (const said of texts) {
    const [, sender = 'Jonas', text = said] = /^(\w+): (.*)$/s.exec(said) ?? []
    const frame = structuredClone(frames.messages.text)
    const { envelope } = frame

    Object.assign(envelope, {
        sourceNumber: null,
        sourceUuid: `replay-${groupName}-${sender}`,
        sourceName: sender,
        timestamp: Date.now(),
    })
    Object.assign(envelope.dataMessage, {
        timestamp: Date.now(),
        message: text,
        groupInfo: {
            ...envelope.dataMessage.groupInfo,
            groupId: `replay-${groupName}`,
            groupName,
        },
    })
    api.send(frame)
    await pause(50)
}

console.log(`Sent ${texts.length}. Ctrl+C ends it.`)
