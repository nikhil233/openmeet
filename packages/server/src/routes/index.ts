import { Router } from 'express'
import type { Pool } from 'pg'
import type { RoomManager } from '../rooms/RoomManager'
import type { WorkerManager } from '../workers/WorkerManager'
import { makeRequireApiKey } from '../middleware/auth'
import { RoomsController } from '../controllers/RoomsController'
import { TokensController } from '../controllers/TokensController'
import { AdminController } from '../controllers/AdminController'
import { createRoomsRouter } from './rooms.routes'
import { createTokensRouter } from './tokens.routes'
import { createAdminRouter } from './admin.routes'

interface ApiRouterDeps {
  roomManager: RoomManager
  pool: Pool
  jwtSecret: string
  nodeId: string
  workerManager?: WorkerManager
}

export function createApiRouter(deps: ApiRouterDeps): Router {
  const api = Router()
  const requireApiKey = makeRequireApiKey(deps.pool)

  const rooms = new RoomsController(deps.roomManager)
  const tokens = new TokensController(deps.roomManager, deps.jwtSecret)
  const admin = new AdminController(deps.roomManager, deps.nodeId, deps.workerManager)

  api.use('/rooms', requireApiKey, createRoomsRouter(rooms))
  api.use('/rooms', requireApiKey, createTokensRouter(tokens))
  api.use('/admin', requireApiKey, createAdminRouter(admin))

  return api
}
