import express from 'express'
import type { Pool } from 'pg'
import type { RoomManager } from './rooms/RoomManager'
import type { WorkerManager } from './workers/WorkerManager'
import { createApiRouter } from './routes'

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
  app.use('/api/v1', createApiRouter(deps))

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
