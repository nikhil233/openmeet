import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import type { Pool } from 'pg'
import type { JwtPayload } from '../types'

export interface AuthenticatedRequest extends Request {
  jwtPayload: JwtPayload
}

function apiError(res: Response, code: string, message: string, statusCode: number) {
  return res.status(statusCode).json({ error: { code, message, statusCode } })
}

export function makeRequireJwt(jwtSecret: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization
    if (!header?.startsWith('Bearer ')) {
      apiError(res, 'MISSING_TOKEN', 'Authorization header required', 401)
      return
    }
    const token = header.slice(7)
    try {
      const payload = jwt.verify(token, jwtSecret) as JwtPayload
      ;(req as AuthenticatedRequest).jwtPayload = payload
      next()
    } catch {
      apiError(res, 'INVALID_TOKEN', 'Token is invalid or expired', 401)
    }
  }
}

export function makeRequireApiKey(pool: Pool) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const key = req.headers['x-api-key'] as string | undefined
    if (!key) {
      apiError(res, 'MISSING_API_KEY', 'X-API-Key header required', 401)
      return
    }
    const keyHash = crypto.createHash('sha256').update(key).digest('hex')
    const { rows } = await pool.query(
      'SELECT id FROM api_keys WHERE key_hash = $1 AND revoked_at IS NULL',
      [keyHash],
    )
    if (rows.length === 0) {
      apiError(res, 'INVALID_API_KEY', 'API key is invalid or revoked', 401)
      return
    }
    next()
  }
}
