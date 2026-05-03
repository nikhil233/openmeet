import { Router } from 'express'
import type { RoomsController } from '../controllers/RoomsController'

export function createRoomsRouter(controller: RoomsController): Router {
  const router = Router()
  router.post('/', controller.create)
  router.get('/', controller.list)
  router.get('/:roomId', controller.get)
  router.delete('/:roomId', controller.remove)
  return router
}
