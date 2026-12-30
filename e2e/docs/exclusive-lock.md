# Exclusive lock

How E2E tests on every CI machine (desktop legs, iOS and Android shards, and their workers) take
turns on the shared QAA accounts and on shared state such as the Pay card. Two broadcasts from one
account at once reuse its nonce or UTXOs, and one is rejected. The lock lives in
`libs/live-e2e-shared/src/exclusiveLock.ts`.

## Declare what a test broadcasts from

What to declare: [E2E conventions](e2e-conventions.md#tests-must-declare-what-they-broadcast-from-or-what-state-they-change). How:
[Mobile](../mobile/docs/e2e-mobile-conventions.md#tests-that-broadcast-or-change-shared-state-must-declare-it-before-their-describe),
[Mobile WDIO](../mobile-v2/docs/e2e-mobile-conventions.md#tests-that-broadcast-or-change-shared-state-must-declare-it-while-the-spec-loads)
and [Desktop](../desktop/docs/e2e-desktop-conventions.md#tests-that-broadcast-or-change-shared-state-must-lock-with-exclusivelockfor).

| Target | Mobile | Desktop | Locked |
| --- | --- | --- | --- |
| Account the app broadcasts from | `declareBroadcastAccounts` | `broadcastAccounts` | When the app broadcasts |
| Account a CLI command broadcasts from | `declareCliBroadcastAccounts` | `cliBroadcastAccounts` | Every run |
| Account whose on-chain state must not change during the test, e.g. a stake it withdraws | `declareLiveStateAccounts` (Detox only) | Not available | Every run |
| Shared state, e.g. `PAY_CARD` | `declareSharedResources` | `sharedResources` | Every run |

The app broadcasts only when `DISABLE_TRANSACTION_BROADCAST` is `0`, and a mobile spec can still
turn it off: Detox with `setEnv`, WDIO with `disableAppBroadcast()`. CI turns it on for the Monday
desktop nightly, the Wednesday iOS nightly, the Friday Android nightly, and `enable_broadcast` runs,
WDIO ones included. CLI token approvals broadcast whatever the flag says.

A test that withdraws an existing stake needs that stake on-chain even with broadcast off, since
the fee estimate reads it. It declares the account with `declareLiveStateAccounts` as well as
`declareBroadcastAccounts`, which keeps the settle window on broadcast runs.

## How it works

1. **Key.** `<currency id>:<account path>` of the account, or of its parent for a token account.
   `PAY_CARD` uses `pay-card`. A holder of several keys takes them in sorted order, so two holders
   never deadlock.
2. **When.** Mobile locks before the app starts and holds the lock for the whole spec file: Detox
   in `setup.ts`, WDIO (`e2e/mobile-v2`) in `beforeSession`. Desktop locks in the automatic
   `exclusiveLock` fixture, before Speculos and the app, for each test.
3. **Store.** Each key is one object under `e2e-broadcast-locks/` in the `ledger-live-cache` R2
   bucket. Claims are conditional writes on the object's ETag. The record names the holder
   (`host:pid:uuid`) and a label (platform, spec and test).
4. **Lease.** The holder renews its 120 s lease every 20 s. If a holder dies, its lease expires and
   a waiter takes the key over.
5. **Settle.** After a release, the key stays closed for 45 s, so the next holder reads a nonce
   that includes the last transaction. The settle window is skipped when nothing was broadcast,
   when the CLI waited for confirmation, or for shared state.
6. **Wait.** A waiter polls every 5–7.5 s for up to 30 min (`EXCLUSIVE_LOCK_ACQUIRE_TIMEOUT_MS`),
   then fails. When a settle window ends, the waiter that has waited longest claims first. If every
   R2 request fails for 2 min, it fails then with `ExclusiveLockStoreDownError`.
   With `E2E_EXCLUSIVE_LOCK_PRIORITY=high` (release and hotfix runs), a waiter polls every 1–1.5 s
   and claims within 1.5 s of a settle window's end, before the others, who claim 3.5–5 s after
   it. Each group still goes longest-waiting first. The others' delay shrinks as they wait, so
   after about 10 min they claim with high-priority waiters instead of after them. A
   high-priority waiter still waits for the current holder.
7. **Nesting.** A CLI approval inside a test that already holds the account joins that hold instead
   of waiting for it. The test's release waits for the approval to finish.
8. **Without R2.** If `E2E_EXCLUSIVE_LOCK_*` is unset, or `E2E_EXCLUSIVE_LOCK_MODE` is `local`, a
   file lock under `$TMPDIR/ll-e2e-locks` serializes processes on this machine only. It keeps the
   settle window: the next holder takes the lock, then waits out what is left of it. A dead
   holder's lock is taken over 30 s after its last heartbeat, or 75 s on an account, to cover its
   settle window. On CI (`CI` set), only `local` allows it.

If a mobile spec cannot get its lock, its tests fail. Its other hooks still run, so the app starts
with broadcast disabled, and any later lock on those keys in the spec fails at once.

## Deferral passes

Pass 1 tries each lock without waiting. When a lock is busy, the test (desktop) or spec file
(mobile) is skipped, and a later pass runs it again. After 2 passes (`LOCK_DEFERRAL_PASSES`), the
next pass waits for busy locks.

- **Desktop.** `pnpm e2e:desktop test:playwright` runs `scripts/playwrightWithDeferrals.mjs`. The
  `lockDeferralReporter` lists the deferred tests, and the next pass selects them with
  `--test-list`. The script drops their skipped results from Allure, prints the totals of all
  passes, and merges `.last-run.json`. `--ui`, `--debug` and `--list` run Playwright directly, and
  `--repeat-each` turns deferral off.
- **Mobile.** `e2e/mobile/scripts/run-ci.mjs` runs the passes. At `run_start`,
  `jest.environment.ts` skips the deferred file and leaves a marker in
  `artifacts/lock-deferrals`. `jest.config.js` drops the file's results from Allure. The time
  each spec waited for its locks is left out of the shard timings. Mock runs do not defer.
- **Mobile WDIO.** No passes: `services/ExclusiveLockService.ts` moves a spec whose lock is busy to
  the end of the shard's spec queue, up to `LOCK_DEFERRAL_PASSES` times, then it waits. It does not
  defer when nothing else is queued. A spec that declares targets is first loaded without running,
  to learn its keys, then queued again in front to lock them before the app starts. Neither attempt
  starts a session or writes Allure results, but WDIO counts each as a skipped spec file, and the
  run ends with an `[exclusiveLock]` line that counts them and names the deferred specs. Lock waits
  are left out of the shard timings. If such a spec cannot be queued again, or the launcher cannot
  read how its attempt ended, the run fails at the end and names it, so it is never silently
  skipped. The launcher's queue is WDIO's private `Launcher._schedule`; recheck it after a
  `@wdio/cli` upgrade.
- Retries (Playwright `retry > 0`, Detox `--retries`, WDIO `specFileRetries`) never defer; they
  wait.
- Without R2, a lock never counts as busy, so local runs wait instead of deferring.

## CI

| Variable | Set by |
| --- | --- |
| `E2E_EXCLUSIVE_LOCK_ENDPOINT`, `_BUCKET`, `_ACCESS_KEY_ID`, `_SECRET_ACCESS_KEY` | The workflows, from the `R2_*` secrets. Set all four or none. Desktop removes them from the app's env |
| `E2E_EXCLUSIVE_LOCK_DEFER` | The pass runners, on each pass. Do not set it |
| `E2E_EXCLUSIVE_LOCK_MODE` | The R2 check before the tests: `local` when R2 fails it, otherwise `remote` |
| `E2E_EXCLUSIVE_LOCK_PRIORITY` | The workflows: `high` when the ref under test is `release` or `hotfix`, otherwise `normal` |

Before its tests, each desktop, iOS and Android job runs the `check-exclusive-lock` composite
action, which runs `pnpm --dir libs/live-e2e-shared e2e-cli check-exclusive-lock`. It creates, reads
and replaces a check key the way a lock claim does, so a missing bucket, credentials that cannot
read or write, a write outage, or an If-None-Match or If-Match that R2 ignores fail it too. It
retries for about 15 s while R2 fails. When R2 fails, the job's tests lock in `local` mode and the
job shows an `Exclusive lock on this machine only` warning annotation with the R2 error. The machine
still keeps its own tests apart, but no longer keeps other CI machines away. When
`E2E_EXCLUSIVE_LOCK_*` is missing, the check fails the job.

Every run gets time for one full lock wait, since a run without broadcast still locks the Pay card,
CLI approval accounts and live state accounts. The iOS step's timeout includes 30 extra minutes (60
to 120 min, 120 on a broadcast run), and the desktop test step gets 70 min. Android's 90 min already
covers it. The WDIO test steps use the same iOS and Android timeouts. The timeout is on the test
step, so the results finished before it are still uploaded. Desktop broadcast runs share the
`desktop-e2e-broadcast` concurrency group, so two never overlap.

## Reading the logs

Every line starts with `[exclusiveLock]` and is logged with `console.warn`, because Detox on CI
hides `info`.

| Line or error | Meaning |
| --- | --- |
| `waiting for "<key>", held by <holder> (<label>) [ETag …]` | Another test holds the key. The label names it, and the brackets show the lock record as read: its ETag, age, and whether it was released |
| `moved to a later pass` | Deferred. The test runs again in the next pass |
| `moved to the end of the queue` | WDIO: deferred. The spec runs again after the specs queued behind it |
| `queued again to lock them before the app starts` | WDIO: the spec's first attempt learned what it declares. Its next attempt locks them |
| `took over "<key>" … its lease expired` | The previous holder died or stalled for over 120 s |
| `ExclusiveLockLostError` | This holder stalled past its lease, so broadcasts may have overlapped |
| `ExclusiveLockBusyError` | Waited 30 min without getting the key |
| `ExclusiveLockRefusedError` | Mobile: the spec's own lock failed earlier |
| `ExclusiveLockConfigError` | `E2E_EXCLUSIVE_LOCK_*` is missing on CI, or only partly set |
| `ExclusiveLockStoreFatalError` | R2 rejected the request in a way retrying cannot fix |
| `ExclusiveLockStoreDownError` | Every R2 request failed for 2 min, after the job's R2 check passed. Rerun the job: while R2 is down, its check switches it to `local` |
