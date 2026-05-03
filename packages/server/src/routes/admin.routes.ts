import { Router } from 'express'
import type { AdminController } from '../controllers/AdminController'

export function createAdminRouter(controller: AdminController): Router {
  const router = Router()
  router.get('/stats', controller.stats)
  router.get('/nodes', controller.nodes)
  return router
}
