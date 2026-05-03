import jwt from 'jsonwebtoken'
import type { WebSocket } from 'ws'
import type { RoomManager } from '../rooms/RoomManager'
import type { Room } from '../rooms/Room'
import type { JwtPayload, Participant, WsMessage } from '../types'

export class SignalingHandler {
  constructor(
    private readonly roomManager: RoomManager,
    private readonly jwtSecret: string,
    private readonly nodeId: string,
  ) {}

  private send(ws: WebSocket, message: WsMessage): void {
    ws.send(JSON.stringify(message))
  }

  private sendError(ws: WebSocket, code: string, message: string): void {
    this.send(ws, { type: 'error', data: { code, message } })
  }

  async handleConnection(ws: WebSocket, roomId: string, token: string): Promise<void> {
    let payload: JwtPayload
    try {
      payload = jwt.verify(token, this.jwtSecret) as JwtPayload
    } catch {
      this.sendError(ws, 'INVALID_TOKEN', 'Token is invalid or expired')
      ws.close()
      return
    }

    const room = this.roomManager.getRoom(roomId)
    if (!room) {
      this.sendError(ws, 'ROOM_NOT_FOUND', 'Room not found on this node')
      ws.close()
      return
    }

    const participant: Participant = {
      id: payload.participantId,
      displayName: payload.displayName,
      role: payload.role,
      ws,
      sendTransport: null,
      recvTransport: null,
      producers: new Map(),
      consumers: new Map(),
    }
    room.addParticipant(participant)

    room.broadcast(
      {
        type: 'participantJoined',
        data: {
          participantId: payload.participantId,
          displayName: payload.displayName,
          role: payload.role,
        },
      },
      payload.participantId,
    )

    this.send(ws, {
      type: 'connected',
      data: {
        participantId: payload.participantId,
        rtpCapabilities: room.router.rtpCapabilities,
      },
    })

    ws.on('message', (raw) => {
      this.handleMessage(ws, participant, room, raw.toString()).catch((err) => {
        console.error('SignalingHandler error:', err)
        this.sendError(ws, 'INTERNAL_ERROR', 'Server error')
      })
    })

    ws.on('close', () => {
      this.handleDisconnect(participant, room)
    })
  }

  private async handleMessage(
    ws: WebSocket,
    participant: Participant,
    room: Room,
    raw: string,
  ): Promise<void> {
    const message = JSON.parse(raw) as WsMessage
    const { id, type, data } = message

    switch (type) {
      case 'createTransport': {
        const { direction } = data as { direction: 'send' | 'recv' }
        const transport = await room.router.createWebRtcTransport({
          listenIps: [{ ip: '0.0.0.0', announcedIp: undefined }],
          enableUdp: true,
          enableTcp: true,
          preferUdp: true,
        })
        if (direction === 'send') participant.sendTransport = transport
        else participant.recvTransport = transport

        this.send(ws, {
          id,
          type: 'transportCreated',
          data: {
            transportId: transport.id,
            iceParameters: transport.iceParameters,
            iceCandidates: transport.iceCandidates,
            dtlsParameters: transport.dtlsParameters,
          },
        })
        break
      }

      case 'connectTransport': {
        const { transportId, dtlsParameters } = data as {
          transportId: string
          dtlsParameters: import('mediasoup').types.DtlsParameters
        }
        const transport =
          participant.sendTransport?.id === transportId
            ? participant.sendTransport
            : participant.recvTransport
        if (!transport) {
          this.sendError(ws, 'TRANSPORT_NOT_FOUND', 'Transport not found')
          return
        }
        await transport.connect({ dtlsParameters })
        this.send(ws, { id, type: 'transportConnected', data: {} })
        break
      }

      case 'produce': {
        const { kind, rtpParameters } = data as {
          kind: import('mediasoup').types.MediaKind
          rtpParameters: import('mediasoup').types.RtpParameters
        }
        if (!participant.sendTransport) {
          this.sendError(ws, 'TRANSPORT_NOT_FOUND', 'Send transport not found')
          return
        }
        const producer = await participant.sendTransport.produce({ kind, rtpParameters })
        participant.producers.set(producer.id, producer)
        this.send(ws, { id, type: 'produced', data: { producerId: producer.id } })
        room.broadcast(
          { type: 'newProducer', data: { producerId: producer.id, participantId: participant.id, kind } },
          participant.id,
        )
        break
      }

      case 'consume': {
        const { producerId, rtpCapabilities } = data as {
          producerId: string
          rtpCapabilities: import('mediasoup').types.RtpCapabilities
        }
        if (!participant.recvTransport) {
          this.sendError(ws, 'TRANSPORT_NOT_FOUND', 'Recv transport not found')
          return
        }
        if (!room.router.canConsume({ producerId, rtpCapabilities })) {
          this.sendError(ws, 'CANNOT_CONSUME', 'Cannot consume this producer')
          return
        }
        const consumer = await participant.recvTransport.consume({
          producerId,
          rtpCapabilities,
          paused: true,
        })
        participant.consumers.set(consumer.id, consumer)
        this.send(ws, {
          id,
          type: 'consumed',
          data: {
            consumerId: consumer.id,
            producerId,
            kind: consumer.kind,
            rtpParameters: consumer.rtpParameters,
          },
        })
        break
      }

      case 'resumeConsumer': {
        const { consumerId } = data as { consumerId: string }
        const consumer = participant.consumers.get(consumerId)
        if (!consumer) {
          this.sendError(ws, 'CONSUMER_NOT_FOUND', 'Consumer not found')
          return
        }
        await consumer.resume()
        this.send(ws, { id, type: 'consumerResumed', data: {} })
        break
      }

      case 'closeProducer': {
        const { producerId } = data as { producerId: string }
        const producer = participant.producers.get(producerId)
        if (producer) {
          producer.close()
          participant.producers.delete(producerId)
        }
        this.send(ws, { id, type: 'producerClosed', data: {} })
        break
      }

      default:
        this.sendError(ws, 'UNKNOWN_MESSAGE', `Unknown message type: ${type}`)
    }
  }

  private handleDisconnect(participant: Participant, room: Room): void {
    for (const producer of participant.producers.values()) producer.close()
    for (const consumer of participant.consumers.values()) consumer.close()
    participant.sendTransport?.close()
    participant.recvTransport?.close()
    room.removeParticipant(participant.id)
    room.broadcast({ type: 'participantLeft', data: { participantId: participant.id } })
  }
}
