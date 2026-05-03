import express from 'express'
import type { Pool } from 'pg'
import type { RoomManager } from './rooms/RoomManager'
import type { WorkerManager } from './workers/WorkerManager'
import { makeRequireApiKey } from './middleware/auth'
import { createRoomsRouter } from './api/rooms'
import { createTokensRouter } from './api/tokens'
import { createAdminRouter } from './api/admin'

interface AppDeps {
  roomManager: RoomManager
  pool: Pool
  jwtSecret: string
  nodeId: string
  workerManager?: WorkerManager
}

export function createApp(deps: AppDeps): express.Application {
  const app = express()
  app.use(express.json())

  const requireApiKey = makeRequireApiKey(deps.pool)

  app.use('/api/v1/rooms', requireApiKey, createRoomsRouter(deps.roomManager))
  app.use('/api/v1/rooms', requireApiKey, createTokensRouter(deps.roomManager, deps.jwtSecret))
  app.use('/api/v1/admin', requireApiKey, createAdminRouter(deps.roomManager, deps.nodeId, deps.workerManager))

  app.use(
    (err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error(err)
      res.status(500).json({
        error: { code: 'INTERNAL_ERROR', message: 'Internal server error', statusCode: 500 },
      })
    },
  )

  return app
}
