import { createSocket } from 'node:dgram'
import { afterEach, expect, test } from 'vitest'
import { isListenable, NoteSocket, type UdpStatus } from './note-socket'

const open: { close: () => void }[] = []

afterEach(() => open.splice(0).forEach((socket) => socket.close()))

function listener() {
    const received: string[] = []
    const statuses: UdpStatus[] = []
    const socket = new NoteSocket(
        (datagram) => received.push(Buffer.from(datagram).toString('hex')),
        (status) => statuses.push(status)
    )

    open.push(socket)

    return { socket, received, statuses }
}

test('passes datagrams on in their order', async () => {
    const { socket, received, statuses } = listener()

    expect(await socket.listen('127.0.0.1', 0)).toBe(true)

    const sender = createSocket('udp4')

    open.push(sender)

    for (const byte of [1, 2, 3]) {
        sender.send(Buffer.from([byte]), statuses[0]!.port, '127.0.0.1')
    }

    await expect.poll(() => received).toEqual(['01', '02', '03'])
})

test('says when the port is taken', async () => {
    const first = listener()

    await first.socket.listen('127.0.0.1', 0)

    const { port } = first.statuses[0]!
    const second = listener()

    expect(await second.socket.listen('127.0.0.1', port)).toBe(false)
    expect(second.statuses).toEqual([
        expect.objectContaining({ isListening: false, port }),
    ])
})

test.each([
    ['0.0.0.0', 5555, true],
    ['127.0.0.1', 1, true],
    ['localhost', 5555, false],
    ['0.0.0.0', 0, false],
    ['0.0.0.0', 70000, false],
    ['0.0.0.0', NaN, false],
])('%s:%d', (address, port, expected) => {
    expect(isListenable(address, port)).toBe(expected)
})
