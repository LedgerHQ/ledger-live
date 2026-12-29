import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, mock, test } from "node:test";
import { LOCK_DEFERRAL_PASSES } from "@ledgerhq/live-e2e-shared/exclusiveLock/deferralPasses";
import { ExclusiveLockService } from "@e2e-mobile/services/ExclusiveLockService";
import {
  writeLockAttemptReport,
  type DeclaredLockKeys,
  type LockAttemptReport,
} from "@e2e-mobile/utils/ExclusiveLockAttempts";
import { testCapabilities } from "@e2e-mobile/utils/testCapabilities";

const RUNNING_LAUNCHER = Symbol.for("@ledgerhq/e2e-mobile-v2/runningWdioLauncher");
const CID = "0-3";
const SPEC = ["file:///repo/e2e/mobile-v2/specs/send.spec.ts"];
const OTHER_SPEC = { files: ["file:///repo/e2e/mobile-v2/specs/swap.spec.ts"], retries: 0 };
const KEYS: DeclaredLockKeys = {
  appAccounts: ["ethereum:44'/60'/0'/0/0"],
  cliAccounts: [],
  resources: [],
};

function fakeLauncher(queued: unknown[] = [OTHER_SPEC]) {
  const queue = [...queued];
  Reflect.set(globalThis, RUNNING_LAUNCHER, { _schedule: [{ specs: queue }] });
  return queue;
}

function startWorker(service: ExclusiveLockService) {
  const caps = testCapabilities();
  service.onWorkerStart(CID, caps, SPEC);
  return caps["custom:exclusiveLock"];
}

type EndWorkerOptions = {
  readonly service: ExclusiveLockService;
  readonly exitCode: number;
  readonly report?: LockAttemptReport;
};

function endWorker({ service, exitCode, report }: EndWorkerOptions) {
  if (report) writeLockAttemptReport(CID, report);
  service.onWorkerEnd(CID, exitCode, SPEC, 1);
}

const discovered: LockAttemptReport = { outcome: "discovered", keys: KEYS };
const deferred: LockAttemptReport = { outcome: "deferred", keys: KEYS };

function writeTruncatedReport() {
  writeLockAttemptReport(CID, discovered);
  writeFileSync(path.join("artifacts/exclusive-lock-attempts", `${CID}.json`), '{"outcome":');
}

describe("ExclusiveLockService", () => {
  let warn: ReturnType<typeof mock.method>;

  beforeEach(() => {
    process.chdir(mkdtempSync(path.join(tmpdir(), "exclusive-lock-service-")));
    Reflect.deleteProperty(globalThis, RUNNING_LAUNCHER);
    mock.restoreAll();
    warn = mock.method(console, "warn", () => {});
    mock.method(console, "error", () => {});
  });

  test("lets a spec's first attempt defer while other specs are queued", () => {
    fakeLauncher();

    const plan = startWorker(new ExclusiveLockService());

    assert.deepEqual(plan, { keys: undefined, canRequeue: true, mayDefer: true, testRuns: 0 });
  });

  test("does not defer when no other spec is queued to run meanwhile", () => {
    fakeLauncher([]);

    const plan = startWorker(new ExclusiveLockService());

    assert.equal(plan?.mayDefer, false);
  });

  test("queues a spec that discovered its keys first in line, and passes it the keys", () => {
    const queue = fakeLauncher();
    const service = new ExclusiveLockService();
    startWorker(service);

    endWorker({ service, exitCode: 0, report: discovered });

    assert.deepEqual(queue, [{ files: SPEC, retries: 1, rid: CID }, OTHER_SPEC]);
    assert.deepEqual(startWorker(service)?.keys, KEYS);
  });

  test("queues a deferred spec last, until it has deferred LOCK_DEFERRAL_PASSES times", () => {
    const queue = fakeLauncher();
    const service = new ExclusiveLockService();

    for (let deferral = 1; deferral <= LOCK_DEFERRAL_PASSES; deferral++) {
      assert.equal(startWorker(service)?.mayDefer, true);
      endWorker({ service, exitCode: 0, report: deferred });
      assert.deepEqual(queue.at(-1), { files: SPEC, retries: 1, rid: CID });
    }

    assert.equal(startWorker(service)?.mayDefer, false);
  });

  test("leaves a failed attempt to WDIO's own retry instead of queuing it again", () => {
    const queue = fakeLauncher();
    const service = new ExclusiveLockService();
    startWorker(service);

    endWorker({ service, exitCode: 1, report: discovered });

    assert.deepEqual(queue, [OTHER_SPEC]);
  });

  test("counts a failed lock-only attempt as a WDIO retry, so the final retry is known", () => {
    fakeLauncher();
    const service = new ExclusiveLockService();
    startWorker(service);
    endWorker({ service, exitCode: 1, report: discovered });

    const retry = startWorker(service);

    assert.deepEqual(retry, {
      keys: KEYS,
      canRequeue: true,
      mayDefer: false,
      testRuns: 1,
    });
  });

  test("never defers a WDIO retry of a spec whose tests ran", () => {
    fakeLauncher();
    const service = new ExclusiveLockService();
    startWorker(service);
    endWorker({ service, exitCode: 1 });

    const retry = startWorker(service);

    assert.deepEqual(retry, { keys: undefined, canRequeue: true, mayDefer: false, testRuns: 1 });
  });

  test("never defers a retry, even once a lock-only attempt has passed since the failure", () => {
    fakeLauncher();
    const service = new ExclusiveLockService();
    startWorker(service);
    endWorker({ service, exitCode: 1 });
    startWorker(service);
    endWorker({ service, exitCode: 0, report: discovered });

    assert.equal(startWorker(service)?.mayDefer, false);
  });

  test("never defers, and warns once, when WDIO's queue is out of reach", () => {
    const service = new ExclusiveLockService();

    const plans = [startWorker(service), startWorker(service)];

    assert.deepEqual(
      plans,
      Array.from({ length: 2 }, () => ({
        keys: undefined,
        canRequeue: false,
        mayDefer: false,
        testRuns: 0,
      })),
    );
    assert.equal(warn.mock.callCount(), 1);
    assert.match(String(warn.mock.calls[0]?.arguments[0]), /queue is out of reach/);
  });

  test("sums up the attempts that ran no test, which WDIO counts as skipped", () => {
    fakeLauncher();
    const service = new ExclusiveLockService();
    startWorker(service);
    endWorker({ service, exitCode: 0, report: discovered });
    startWorker(service);
    endWorker({ service, exitCode: 0, report: deferred });
    startWorker(service);
    endWorker({ service, exitCode: 0, report: { outcome: "ran", waitedMs: 0 } });

    service.onComplete();

    assert.equal(warn.mock.callCount(), 1);
    assert.match(
      String(warn.mock.calls[0]?.arguments[0]),
      /1 spec\(s\) loaded once.*1 spec\(s\) moved to the end of the queue.*send\.spec\.ts \(1x\).*these 2 attempt\(s\)/,
    );
  });

  test("fails the run when a spec that ran no test can no longer be queued again", () => {
    fakeLauncher();
    const service = new ExclusiveLockService();
    startWorker(service);
    Reflect.deleteProperty(globalThis, RUNNING_LAUNCHER);
    endWorker({ service, exitCode: 0, report: discovered });

    assert.throws(() => service.onComplete(), {
      name: "SevereServiceError",
      message: /send\.spec\.ts \(could not be queued again\)/,
    });
  });

  test("fails the run when a passing attempt's report cannot be read", () => {
    fakeLauncher();
    const service = new ExclusiveLockService();
    startWorker(service);
    writeTruncatedReport();
    endWorker({ service, exitCode: 0 });

    assert.throws(() => service.onComplete(), {
      name: "SevereServiceError",
      message: /send\.spec\.ts \(unreadable lock attempt report\)/,
    });
  });

  test("leaves a failed attempt with an unreadable report to WDIO's own retry", () => {
    fakeLauncher();
    const service = new ExclusiveLockService();
    startWorker(service);
    writeTruncatedReport();
    endWorker({ service, exitCode: 1 });

    assert.doesNotThrow(() => service.onComplete());
  });
});
