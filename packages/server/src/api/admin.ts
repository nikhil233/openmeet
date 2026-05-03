import { Router } from 'express'
import type { RoomManager } from '../rooms/RoomManager'
import type { WorkerManager } from '../workers/WorkerManager'

export function createAdminRouter(
  roomManager: RoomManager,
  nodeId: string,
  workerManager?: WorkerManager,
): Router {
  const router = Router()

  router.get('/stats', (req, res) => {
    const rooms = roomManager.getRooms()
    const activeParticipants = rooms.reduce(
      (sum, r) => sum + r.getAllParticipants().length,
      0,
    )
    res.json({ activeRooms: rooms.length, activeParticipants, nodeId })
  })

  router.get('/nodes', (req, res) => {
    const workerCount = workerManager ? workerManager.getAll().length : 0
    res.json({
      nodes: [
        {
          nodeId,
          workerCount,
          activeRooms: roomManager.getActiveRoomCount(),
          status: 'live',
        },
      ],
    })
  })

  return router
}
