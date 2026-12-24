export class WorkerPool {
  private readonly freeWorkers: WebdriverIO.Capabilities[];
  private readonly busyWorkers = new Map<string, WebdriverIO.Capabilities>();
  private readonly queue: Array<(capa: WebdriverIO.Capabilities) => void> = [];
  private readonly leaseWaiters = new Map<string, Array<() => void>>();

  constructor(freeWorkers: WebdriverIO.Capabilities[]) {
    this.freeWorkers = freeWorkers;
  }

  public async acquire(cid: string): Promise<WebdriverIO.Capabilities> {
    while (this.busyWorkers.has(cid)) {
      await new Promise<void>(resolve => {
        this.leaseWaiters.set(cid, [...(this.leaseWaiters.get(cid) ?? []), resolve]);
      });
    }
    const worker = this.freeWorkers.pop();
    if (worker !== undefined) {
      this.busyWorkers.set(cid, worker);
      return worker;
    }
    return new Promise<WebdriverIO.Capabilities>(resolve => {
      this.queue.push((s: WebdriverIO.Capabilities) => {
        this.busyWorkers.set(cid, s);
        resolve(s);
      });
    });
  }

  public release(cid: string): void {
    const worker = this.busyWorkers.get(cid);
    if (worker === undefined) return;
    this.busyWorkers.delete(cid);
    const next = this.queue.shift();
    if (next) next(worker);
    else this.freeWorkers.push(worker);
    const waiters = this.leaseWaiters.get(cid) ?? [];
    this.leaseWaiters.delete(cid);
    for (const wake of waiters) wake();
  }
}

export default WorkerPool;
