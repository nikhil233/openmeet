import type Redis from 'ioredis'
import type { RoomEntry } from '../types'

const ROOM_KEY = (id: string) => `room:${id}`
const PARTICIPANTS_KEY = (id: string) => `room:${id}:participants`

export class RoomRegistry {
  constructor(private readonly redis: Redis) {}

  async set(roomId: string, entry: RoomEntry, ttlSeconds: number): Promise<void> {
    const key = ROOM_KEY(roomId)
    await this.redis.hset(key, {
      nodeId: entry.nodeId,
      workerId: entry.workerId,
      createdAt: String(entry.createdAt),
      participantCount: String(entry.participantCount),
    })
    await this.redis.expire(key, ttlSeconds)
  }

  async get(roomId: string): Promise<RoomEntry | null> {
    const data = await this.redis.hgetall(ROOM_KEY(roomId))
    if (!data || !data.nodeId) return null
    return {
      nodeId: data.nodeId,
      workerId: data.workerId,
      createdAt: Number(data.createdAt),
      participantCount: Number(data.participantCount),
    }
  }

  async delete(roomId: string): Promise<void> {
    await Promise.all([
      this.redis.del(ROOM_KEY(roomId)),
      this.redis.del(PARTICIPANTS_KEY(roomId)),
    ])
  }

  async addParticipant(roomId: string, participantId: string): Promise<void> {
    await this.redis.sadd(PARTICIPANTS_KEY(roomId), participantId)
  }

  async removeParticipant(roomId: string, participantId: string): Promise<void> {
    await this.redis.srem(PARTICIPANTS_KEY(roomId), participantId)
  }

  async getParticipants(roomId: string): Promise<string[]> {
    return this.redis.smembers(PARTICIPANTS_KEY(roomId))
  }

  async incrementParticipantCount(roomId: string): Promise<void> {
    await this.redis.hincrby(ROOM_KEY(roomId), 'participantCount', 1)
  }

  async decrementParticipantCount(roomId: string): Promise<void> {
    await this.redis.hincrby(ROOM_KEY(roomId), 'participantCount', -1)
  }
}
