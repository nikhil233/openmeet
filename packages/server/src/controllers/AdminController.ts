import type { Request, Response } from 'express'
import type { RoomManager } from '../rooms/RoomManager'
import type { WorkerManager } from '../workers/WorkerManager'

export class AdminController {
  constructor(
    private readonly roomManager: RoomManager,
    private readonly nodeId: string,
    private readonly workerManager?: WorkerManager,
  ) {}

  stats = (req: Request, res: Response): void => {
    const rooms = this.roomManager.getRooms()
    const activeParticipants = rooms.reduce(
      (sum, r) => sum + r.getAllParticipants().length,
      0,
    )
    res.json({ activeRooms: rooms.length, activeParticipants, nodeId: this.nodeId })
  }

  nodes = (req: Request, res: Response): void => {
    const workerCount = this.workerManager ? this.workerManager.getAll().length : 0
    res.json({
      nodes: [
        {
          nodeId: this.nodeId,
          workerCount,
          activeRooms: this.roomManager.getActiveRoomCount(),
          status: 'live',
        },
      ],
    })
  }
}
