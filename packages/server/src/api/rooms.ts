import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import type { RoomManager } from '../rooms/RoomManager'

export function createRoomsRouter(roomManager: RoomManager): Router {
  const router = Router()

  router.post('/', async (req, res) => {
    const roomId = uuidv4()
    await roomManager.createRoom(roomId)
    res.status(201).json({ roomId })
  })

  router.get('/', (req, res) => {
    const rooms = roomManager.getRooms().map((r) => ({
      roomId: r.id,
      participantCount: r.getAllParticipants().length,
    }))
    res.json({ rooms })
  })

  router.get('/:roomId', (req, res) => {
    const room = roomManager.getRoom(req.params.roomId)
    if (!room) {
      res.status(404).json({
        error: { code: 'ROOM_NOT_FOUND', message: 'Room not found', statusCode: 404 },
      })
      return
    }
    res.json({ roomId: room.id, participantCount: room.getAllParticipants().length })
  })

  router.delete('/:roomId', async (req, res) => {
    const room = roomManager.getRoom(req.params.roomId)
    if (!room) {
      res.status(404).json({
        error: { code: 'ROOM_NOT_FOUND', message: 'Room not found', statusCode: 404 },
      })
      return
    }
    await roomManager.closeRoom(req.params.roomId)
    res.json({ ok: true })
  })

  return router
}
