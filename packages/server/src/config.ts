import { z } from 'zod'
import { randomUUID } from 'crypto'
import type { Config } from './types'

const envSchema = z.object({
  NODE_ID: z.string().default(() => randomUUID()),
  PORT: z.coerce.number().default(3000),
  JWT_SECRET: z.string().min(32),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  DATABASE_URL: z.string(),
  MEDIASOUP_NUM_WORKERS: z.coerce.number().default(0),
  MEDIASOUP_RTC_MIN_PORT: z.coerce.number().default(40000),
  MEDIASOUP_RTC_MAX_PORT: z.coerce.number().default(49999),
  MEDIASOUP_ANNOUNCED_IP: z.string().default('127.0.0.1'),
  ROOM_MAX_DURATION_SECONDS: z.coerce.number().default(14400),
  ROOM_MAX_PARTICIPANTS: z.coerce.number().default(200),
  ROOM_AUTO_RECORD: z.coerce.boolean().default(false),
})

export function loadConfig(): Config {
  const env = envSchema.parse(process.env)
  const os = require('os') as typeof import('os')

  return {
    nodeId: env.NODE_ID,
    port: env.PORT,
    jwtSecret: env.JWT_SECRET,
    redis: {
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
      password: env.REDIS_PASSWORD,
    },
    postgres: {
      connectionString: env.DATABASE_URL,
    },
    mediasoup: {
      numWorkers: env.MEDIASOUP_NUM_WORKERS || os.cpus().length,
      rtcMinPort: env.MEDIASOUP_RTC_MIN_PORT,
      rtcMaxPort: env.MEDIASOUP_RTC_MAX_PORT,
      announcedIp: env.MEDIASOUP_ANNOUNCED_IP,
    },
    room: {
      maxDurationSeconds: env.ROOM_MAX_DURATION_SECONDS,
      maxParticipants: env.ROOM_MAX_PARTICIPANTS,
      autoRecord: env.ROOM_AUTO_RECORD,
    },
  }
}
