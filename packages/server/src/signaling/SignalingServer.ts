import { WebSocketServer } from 'ws'
import type { Server } from 'http'
import { SignalingHandler } from './SignalingHandler'
import type { RoomManager } from '../rooms/RoomManager'

export function attachSignalingServer(
  httpServer: Server,
  roomManager: RoomManager,
  jwtSecret: string,
  nodeId: string,
): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer })
  const handler = new SignalingHandler(roomManager, jwtSecret, nodeId)

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url ?? '', 'http://localhost')
    const roomId = url.searchParams.get('roomId') ?? ''
    const token = url.searchParams.get('token') ?? ''

    if (!roomId || !token) {
      ws.send(
        JSON.stringify({
          type: 'error',
          data: { code: 'MISSING_PARAMS', message: 'roomId and token required' },
        }),
      )
      ws.close()
      return
    }

    handler.handleConnection(ws, roomId, token).catch((err) => {
      console.error('SignalingServer error:', err)
      ws.close()
    })
  })

  return wss
}
