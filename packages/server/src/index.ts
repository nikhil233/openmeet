import http from 'http'
import type * as mediasoup from 'mediasoup'
import { loadConfig } from './config'
import { getPool, closePool } from './db/client'
import { runMigrations } from './db/migrate'
import { getRedis, closeRedis } from './redis/client'
import { WorkerManager } from './workers/WorkerManager'
import { RoomRegistry } from './registry/RoomRegistry'
import { RoomManager } from './rooms/RoomManager'
import { createApp } from './app'
import { attachSignalingServer } from './signaling/SignalingServer'

const MEDIA_CODECS: mediasoup.types.RouterRtpCodecCapability[] = [
  { kind: 'audio', mimeType: 'audio/opus', clockRate: 48000, channels: 2 },
  { kind: 'video', mimeType: 'video/VP8', clockRate: 90000 },
  {
    kind: 'video',
    mimeType: 'video/H264',
    clockRate: 90000,
    parameters: { 'packetization-mode': 1, 'profile-level-id': '42e01f' },
  },
]

async function main() {
  const config = loadConfig()

  const pool = getPool(config.postgres.connectionString)
  await runMigrations(pool)

  const redis = getRedis(config.redis)
  await redis.connect()

  const workerManager = new WorkerManager()
  await workerManager.init(config.mediasoup.numWorkers, {
    rtcMinPort: config.mediasoup.rtcMinPort,
    rtcMaxPort: config.mediasoup.rtcMaxPort,
  })
  console.log(`Started ${config.mediasoup.numWorkers} mediasoup workers`)

  const registry = new RoomRegistry(redis)
  const roomManager = new RoomManager(
    workerManager,
    registry,
    config.nodeId,
    config.room.maxDurationSeconds,
    MEDIA_CODECS,
  )

  const app = createApp({
    roomManager,
    pool,
    jwtSecret: config.jwtSecret,
    nodeId: config.nodeId,
    workerManager,
  })
  const httpServer = http.createServer(app)
  attachSignalingServer(httpServer, roomManager, config.jwtSecret, config.nodeId)

  httpServer.listen(config.port, () => {
    console.log(`OpenMeet SFU node [${config.nodeId}] listening on port ${config.port}`)
  })

  const shutdown = async () => {
    console.log('Shutting down...')
    httpServer.close()
    await workerManager.close()
    await closeRedis()
    await closePool()
    process.exit(0)
  }
  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)
}

main().catch((err) => {
  console.error('Fatal error:', err)
  process.exit(1)
})
