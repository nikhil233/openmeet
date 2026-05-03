import type { Request, Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import type { RoomManager } from '../rooms/RoomManager'

export class RoomsController {
  constructor(private readonly roomManager: RoomManager) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const roomId = uuidv4()
    await this.roomManager.createRoom(roomId)
    res.status(201).json({ roomId })
  }

  list = (req: Request, res: Response): void => {
    const rooms = this.roomManager.getRooms().map((r) => ({
      roomId: r.id,
      participantCount: r.getAllParticipants().length,
    }))
    res.json({ rooms })
  }

  get = (req: Request, res: Response): void => {
    const room = this.roomManager.getRoom(req.params.roomId)
    if (!room) {
      res.status(404).json({
        error: { code: 'ROOM_NOT_FOUND', message: 'Room not found', statusCode: 404 },
      })
      return
    }
    res.json({ roomId: room.id, participantCount: room.getAllParticipants().length })
  }

  remove = async (req: Request, res: Response): Promise<void> => {
    const room = this.roomManager.getRoom(req.params.roomId)
    if (!room) {
      res.status(404).json({
        error: { code: 'ROOM_NOT_FOUND', message: 'Room not found', statusCode: 404 },
      })
      return
    }
    await this.roomManager.closeRoom(req.params.roomId)
    res.json({ ok: true })
  }
}
