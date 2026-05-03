import type * as mediasoup from 'mediasoup'
import type { Participant, WsMessage } from '../types'

export class Room {
  private participants: Map<string, Participant> = new Map()

  constructor(
    readonly id: string,
    readonly router: mediasoup.types.Router,
  ) {}

  addParticipant(participant: Participant): void {
    this.participants.set(participant.id, participant)
  }

  removeParticipant(participantId: string): void {
    this.participants.delete(participantId)
  }

  getParticipant(participantId: string): Participant | undefined {
    return this.participants.get(participantId)
  }

  getAllParticipants(): Participant[] {
    return Array.from(this.participants.values())
  }

  getProducers(): mediasoup.types.Producer[] {
    const producers: mediasoup.types.Producer[] = []
    for (const p of this.participants.values()) {
      producers.push(...p.producers.values())
    }
    return producers
  }

  broadcast(message: WsMessage, excludeParticipantId?: string): void {
    const payload = JSON.stringify(message)
    for (const p of this.participants.values()) {
      if (p.id === excludeParticipantId) continue
      if ((p.ws as unknown as { readyState: number }).readyState === 1) {
        p.ws.send(payload)
      }
    }
  }

  close(): void {
    this.router.close()
    this.participants.clear()
  }
}
