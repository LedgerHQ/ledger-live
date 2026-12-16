const os = require("node:os");
const wt = require("node:worker_threads");
const mod = require("node:module");
if (wt.isMainThread) {
  let spawned = 0;
  let live = 0;
  let peakLive = 0;
  const Base = wt.Worker;
  wt.Worker = class extends Base {
    constructor(...args) {
      super(...args);
      spawned++;
      live++;
      peakLive = Math.max(peakLive, live);
      this.once("exit", () => live--);
    }
  };
  mod.syncBuiltinESMExports();
  const t0 = process.hrtime.bigint();
  process.on("exit", () => {
    const cpu = process.cpuUsage();
    const ru = process.resourceUsage();
    const wallS = Number(process.hrtime.bigint() - t0) / 1e9;
    console.error(
      "[probe] " +
        JSON.stringify({
          cpus: os.cpus().length,
          availableParallelism: os.availableParallelism(),
          RAYON_NUM_THREADS: process.env.RAYON_NUM_THREADS,
          TOKIO_WORKER_THREADS: process.env.TOKIO_WORKER_THREADS,
          RSPACK_LOADER_WORKER_THREADS: process.env.RSPACK_LOADER_WORKER_THREADS ?? null,
          workersSpawned: spawned,
          peakLiveWorkers: peakLive,
          wallS: +wallS.toFixed(1),
          cpuS: +((cpu.user + cpu.system) / 1e6).toFixed(1),
          maxRssMB: Math.round(ru.maxRSS / 1024),
        }),
    );
  });
}
