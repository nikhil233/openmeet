import Redis from 'ioredis'
import type { Config } from '../types'

let redis: Redis | null = null

export function getRedis(config: Config['redis']): Redis {
  if (!redis) {
    redis = new Redis({
      host: config.host,
      port: config.port,
      password: config.password,
      lazyConnect: true,
      maxRetriesPerRequest: 3,
    })
  }
  return redis
}

export async function closeRedis(): Promise<void> {
  if (redis) {
    await redis.quit()
    redis = null
  }
}
