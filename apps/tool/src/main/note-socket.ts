import { createSocket, type Socket } from 'node:dgram'
import { isIPv4 } from 'node:net'

export type UdpStatus = {
    isListening: boolean
    address: string
    port: number
    problem: string | null
}

const RETRY_MS = 5000

export const isListenable = (address: string, port: number): boolean =>
    isIPv4(address) && Number.isInteger(port) && port > 0 && port < 65536

/**
 * Listens for the note signal. Where the port is taken it tries again until it
 * is free, since the old relay may still be running.
 */
export class NoteSocket {
    private socket: Socket | null = null
    private timer: ReturnType<typeof setTimeout> | undefined
    private lastProblem: string | null = null

    constructor(
        private readonly onDatagram: (
            datagram: Uint8Array,
            from: string
        ) => void,
        private readonly onStatus: (status: UdpStatus) => void
    ) {}

    /** Resolves to whether it listens there now. */
    listen(address: string, port: number): Promise<boolean> {
        this.close()

        const socket = createSocket('udp4')

        this.socket = socket

        return new Promise((resolve) => {
            socket.on('message', (datagram, { address: from }) => {
                if (this.socket === socket) {
                    this.onDatagram(datagram, from)
                }
            })
            socket.on('error', (error) => {
                resolve(false)

                if (this.socket !== socket) {
                    return
                }

                this.close()

                // Said once, not with every further try.
                if (this.lastProblem !== error.message) {
                    this.lastProblem = error.message
                    this.onStatus({
                        isListening: false,
                        address,
                        port,
                        problem: error.message,
                    })
                }

                this.timer = setTimeout(
                    () => void this.listen(address, port),
                    RETRY_MS
                )
            })
            socket.bind({ address, port, exclusive: true }, () => {
                this.lastProblem = null
                this.onStatus({
                    isListening: true,
                    address,
                    port: socket.address().port,
                    problem: null,
                })
                resolve(true)
            })
        })
    }

    close() {
        clearTimeout(this.timer)

        const { socket } = this

        this.socket = null

        try {
            socket?.close()
        } catch {
            // It never opened.
        }
    }
}
