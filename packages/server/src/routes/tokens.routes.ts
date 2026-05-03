import { Router } from 'express'
import type { TokensController } from '../controllers/TokensController'

export function createTokensRouter(controller: TokensController): Router {
  const router = Router()
  router.post('/:roomId/token', controller.generate)
  return router
}
