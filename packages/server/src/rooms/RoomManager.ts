import * as mediasoup from 'mediasoup'
import { Room } from './Room'
import type { WorkerManager } from '../workers/WorkerManager'
import type { RoomRegistry } from '../registry/RoomRegistry'

export class RoomManager {
  private rooms: Map<string, Room> = new Map()

  constructor(
    private readonly workerManager: WorkerManager,
    private readonly registry: RoomRegistry,
    private readonly nodeId: string,
    private readonly roomTtlSeconds: number,
    private readonly mediaCodecs: mediasoup.types.RouterRtpCodecCapability[],
  ) {}

  async createRoom(roomId: string): Promise<Room> {
    const worker = this.workerManager.getLeastLoadedWorker()
    const router = await worker.createRouter({ mediaCodecs: this.mediaCodecs })
    this.workerManager.incrementRouterCount(worker.pid)

    const room = new Room(roomId, router)
    this.rooms.set(roomId, room)

    await this.registry.set(
      roomId,
      {
        nodeId: this.nodeId,
        workerId: String(worker.pid),
        createdAt: Date.now(),
        participantCount: 0,
      },
      this.roomTtlSeconds,
    )

    return room
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId)
  }

  getRooms(): Room[] {
    return Array.from(this.rooms.values())
  }

  getActiveRoomCount(): number {
    return this.rooms.size
  }

  async closeRoom(roomId: string): Promise<void> {
    const room = this.rooms.get(roomId)
    if (!room) return
    room.close()
    this.rooms.delete(roomId)
    await this.registry.delete(roomId)
  }
}
