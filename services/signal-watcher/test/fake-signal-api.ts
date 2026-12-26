import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { WebSocketServer, type WebSocket } from 'ws'

/**
 * Stands in for signal-cli-rest-api in one of its json-rpc modes: the list of
 * accounts, and the socket on which received envelopes arrive.
 */
export async function startFakeSignalApi(number: string, port = 0) {
    const sockets = new Set<WebSocket>()
    const server = createServer((request, response) => {
        response.writeHead(request.url === '/v1/accounts' ? 200 : 404, {
            'content-type': 'application/json',
        })
        response.end(JSON.stringify([{ number, aci: null }]))
    })
    const socketServer = new WebSocketServer({
        server,
        path: `/v1/receive/${encodeURIComponent(number)}`,
    })

    socketServer.on('connection', (socket) => {
        sockets.add(socket)
        socket.on('close', () => sockets.delete(socket))
    })
    await new Promise<void>((resolve) => server.listen(port, resolve))

    return {
        url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
        connections: () => sockets.size,
        send: (frame: unknown) => {
            for (const socket of sockets) {
                socket.send(JSON.stringify(frame))
            }
        },
        /** Drops who is connected, as a restart does. */
        drop: () => {
            for (const socket of sockets) {
                socket.terminate()
            }
        },
        close: () => {
            socketServer.close()
            server.closeAllConnections()
            server.close()
        },
    }
}
