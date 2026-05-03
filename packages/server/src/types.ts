import type * as mediasoup from 'mediasoup'
import type { WebSocket } from 'ws'

export interface Config {
  nodeId: string
  port: number
  jwtSecret: string
  redis: {
    host: string
    port: number
    password?: string
  }
  postgres: {
    connectionString: string
  }
  mediasoup: {
    numWorkers: number
    rtcMinPort: number
    rtcMaxPort: number
    announcedIp: string
  }
  room: {
    maxDurationSeconds: number
    maxParticipants: number
    autoRecord: boolean
  }
}

export interface JwtPayload {
  roomId: string
  participantId: string
  role: 'host' | 'guest'
  displayName: string
}

export interface RoomEntry {
  nodeId: string
  workerId: string
  createdAt: number
  participantCount: number
}

export interface Participant {
  id: string
  displayName: string
  role: 'host' | 'guest'
  ws: WebSocket
  sendTransport: mediasoup.types.WebRtcTransport | null
  recvTransport: mediasoup.types.WebRtcTransport | null
  producers: Map<string, mediasoup.types.Producer>
  consumers: Map<string, mediasoup.types.Consumer>
}

export interface WsMessage {
  id?: string
  type: string
  data?: unknown
}

export interface ApiError {
  code: string
  message: string
  statusCode: number
}
