import type { Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import type { RoomManager } from '../rooms/RoomManager'

const tokenBodySchema = z.object({
  participantId: z.string().min(1),
  displayName: z.string().min(1),
  role: z.enum(['host', 'guest']),
})

export class TokensController {
  constructor(
    private readonly roomManager: RoomManager,
    private readonly jwtSecret: string,
  ) {}

  generate = (req: Request, res: Response): void => {
    const room = this.roomManager.getRoom(req.params.roomId)
    if (!room) {
      res.status(404).json({
        error: { code: 'ROOM_NOT_FOUND', message: 'Room not found', statusCode: 404 },
      })
      return
    }

    const parsed = tokenBodySchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: { code: 'INVALID_BODY', message: parsed.error.message, statusCode: 400 },
      })
      return
    }

    const { participantId, displayName, role } = parsed.data
    const expiresIn = 60 * 60 * 4
    const token = jwt.sign(
      { roomId: room.id, participantId, displayName, role },
      this.jwtSecret,
      { expiresIn },
    )
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString()
    res.json({ token, expiresAt })
  }
}
