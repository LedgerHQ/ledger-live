# Stall watchdog

How a frozen WDIO worker is turned into a failed, retried spec instead of a shard that hangs until
the CI job times out.

## Why it exists

When a worker's event loop stops advancing, every timeout that could end the spec lives on that same
loop: mocha's `timeout`, WDIO's `waitforTimeout` and the WebDriver request timeouts. None of them
fire, and the launcher waits on the worker until the job's `timeout-minutes`. WDIO does handle a
dead worker: it reports the spec as failed and, with `specFileRetries`, runs it again. The watchdog
turns "stuck" into "dead".

## How it works

1. **Arm.** `StallWatchdogService.beforeSession` starts the watchdog thread, so session creation and
   app install are watched too. It arms only on CI (`CI` set) or with `E2E_STALL_WATCHDOG=1`, and
   never with `E2E_STALL_WATCHDOG=0`.
2. **Beat.** The worker's main thread posts a beat to the thread every second, carrying the spec,
   the phase and the running test. It beats for the worker's whole life.
3. **Watch.** `utils/stallWatchdog.thread.cjs` runs on its own thread and event loop. After 90s
   without a beat it captures the frozen stack through `node:inspector`, maps each frame to its
   TypeScript line through the module's source map, writes
   `artifacts/stall-watchdog-<cid>.json`, kills the worker's child processes (the iOS screen
   recorder) and SIGKILLs the worker.
4. **Retry.** WDIO reports the spec as failed and `specFileRetries` runs it again.
5. **Annotate and clean up.** The platform configs' `onWorkerEnd` awaits
   `cleanUpStalledWorker` before it returns the device to the pool. It reads the stall report,
   prints the `::error::[stall-watchdog]` annotation, deletes the worker's Appium session and
   calls `releaseOrphanedSpeculos`: a killed worker never reaches the teardown that releases its
   devices, so the next worker would find the device's ports taken and hold twice the Speculinho
   instances.
6. **Report.** The Allure reporter never writes the test that froze. In `onComplete`, once every
   retry has run, the service writes a `broken` result for it: the message names the frozen phase,
   the trace holds the frozen frames, and it gets `tag: stall-watchdog` and `host`. When the freeze
   was inside a test, the result reuses the `historyId`, `fullName`, labels and links of that
   test's retry (a result that finished after the stall), so a retry that passes clears it. A
   freeze in a `before all` or `after all` hook is reported at spec level (`<spec>#stall-watchdog`) and stays broken.

## Phases

The phase is what the worker last started:

| Label | Running |
| --- | --- |
| `session setup` | session creation and app install |
| `"before all" hook…`, `"before each" hook…`, … | a mocha hook, by its own title |
| `test: <test>` | the test body |
| `done: <test>` | after a test, until the next hook or test |
| `session teardown` | after the session |

## Traps

- The watchdog never breaks a suite: any failure of its own logs `[stall-watchdog] disabled: …`
  and leaves the run unwatched.
- A thread's `console` goes through the frozen main thread, so the thread writes to fd 2.
- WDIO prefixes every worker output line with its cid (`[0-0] `), and GitHub only reads a workflow
  command at the start of a line, so the launcher prints the annotation, not the worker.
- The reporter's `fullName` uses a dotted title (`Suite.test`) that differs from the hooks' one, so
  the retry's result is found by spec path and test title.
- `Debugger.pause` lands through a V8 interrupt, so a busy JS loop pauses with its frames. A thread
  blocked in native code never pauses: after 5s the watchdog kills it with no JS frames.
- Stall reports are named by worker cid, which the retry reuses and which repeats between runs, so
  `cleanUpStalledWorker` deletes a report once read and `onPrepare` deletes the previous run's
  reports.
- WDIO frees the worker's slot before `onWorkerEnd` runs, so the cleanup goes in the platform
  configs' hook, before `workerPool.release`: a waiting worker gets the device only after it.
  The retry reuses the cid, so `WorkerPool.acquire` waits for that cid's previous lease first.

## Local use

Local runs are not watched, so pausing in a debugger never kills the worker. Set
`E2E_STALL_WATCHDOG=1` to watch a local run, and `E2E_STALL_WATCHDOG=0` to turn the watchdog off on
CI.
