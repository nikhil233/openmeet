import * as mediasoup from 'mediasoup'

interface WorkerState {
  worker: mediasoup.types.Worker
  routerCount: number
}

export class WorkerManager {
  private states: WorkerState[] = []

  async init(
    numWorkers: number,
    rtcPorts: { rtcMinPort: number; rtcMaxPort: number },
  ): Promise<void> {
    const promises = Array.from({ length: numWorkers }, () =>
      mediasoup.createWorker({
        rtcMinPort: rtcPorts.rtcMinPort,
        rtcMaxPort: rtcPorts.rtcMaxPort,
        logLevel: 'warn',
      }),
    )
    const workers = await Promise.all(promises)
    this.states = workers.map((worker) => {
      worker.on('died', (err) => {
        console.error(`mediasoup Worker died [pid:${worker.pid}]:`, err)
      })
      return { worker, routerCount: 0 }
    })
  }

  getLeastLoadedWorker(): mediasoup.types.Worker {
    if (this.states.length === 0) throw new Error('WorkerManager not initialized')
    const state = this.states.reduce((min, s) =>
      s.routerCount < min.routerCount ? s : min,
    )
    return state.worker
  }

  incrementRouterCount(pid: number): void {
    const state = this.states.find((s) => s.worker.pid === pid)
    if (state) state.routerCount++
  }

  decrementRouterCount(pid: number): void {
    const state = this.states.find((s) => s.worker.pid === pid)
    if (state && state.routerCount > 0) state.routerCount--
  }

  getAll(): mediasoup.types.Worker[] {
    return this.states.map((s) => s.worker)
  }

  async close(): Promise<void> {
    await Promise.all(this.states.map((s) => s.worker.close()))
    this.states = []
  }
}
