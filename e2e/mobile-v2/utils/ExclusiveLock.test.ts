import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, mock, test } from "node:test";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { accountLockKey } from "@ledgerhq/live-e2e-shared/exclusiveLock";
import {
  declareBroadcastAccounts,
  declareSharedResources,
  disableAppBroadcast,
  gateSpecOnceLoaded,
  lockSpecBeforeItLoads,
  SpecLoadedGate,
} from "@e2e-mobile/utils/ExclusiveLock";
import {
  takeLockAttemptReport,
  type LockAttemptPlan,
} from "@e2e-mobile/utils/ExclusiveLockAttempts";
import { testCapabilities } from "@e2e-mobile/utils/testCapabilities";

const SPEC_LOCK_STATE = Symbol.for("@ledgerhq/e2e-mobile-v2/specExclusiveLock");
const CID = "0-1";

type MochaRunsOptions = { readonly grep: RegExp; readonly invert: boolean; readonly title: string };

/** How mocha applies `grep` and `invert` to a test's full title. */
const mochaRuns = ({ grep, invert, title }: MochaRunsOptions) => grep.test(title) !== invert;

const countingDecision = (verdict: boolean) => {
  const decision = { calls: 0, decide: () => (decision.calls++, verdict) };
  return decision;
};

describe("SpecLoadedGate", () => {
  const cases = [
    { filter: undefined, invert: false, title: "Send ETH", decision: true, runs: true },
    { filter: undefined, invert: false, title: "Send ETH", decision: false, runs: false },
    { filter: undefined, invert: true, title: "Send ETH", decision: true, runs: true },
    { filter: undefined, invert: true, title: "Send ETH", decision: false, runs: false },
    { filter: /send/i, invert: false, title: "Send ETH", decision: true, runs: true },
    { filter: /send/i, invert: false, title: "Send ETH", decision: false, runs: false },
    { filter: /send/i, invert: false, title: "Swap ETH", decision: true, runs: false },
    { filter: /send/i, invert: true, title: "Send ETH", decision: true, runs: false },
    { filter: /send/i, invert: true, title: "Swap ETH", decision: true, runs: true },
    { filter: /send/i, invert: true, title: "Swap ETH", decision: false, runs: false },
  ];

  for (const { filter, invert, title, decision, runs } of cases) {
    test(`${runs ? "runs" : "skips"} "${title}" with filter ${filter} invert=${invert} and lock decision ${decision}`, () => {
      const gate = new SpecLoadedGate({ decide: () => decision, userFilter: filter, invert });

      assert.equal(mochaRuns({ grep: gate, invert, title }), runs);
    });
  }

  test("never asks for the lock decision for a test the user filtered out", () => {
    const filteredOut = [
      { filter: /send/i, invert: false, title: "Swap ETH" },
      { filter: /send/i, invert: true, title: "Send ETH" },
    ];

    for (const { filter, invert, title } of filteredOut) {
      const decision = countingDecision(true);
      const gate = new SpecLoadedGate({ decide: decision.decide, userFilter: filter, invert });

      gate.test(title);

      assert.equal(decision.calls, 0);
    }
  });

  test("asks for the lock decision once for all the spec's tests", () => {
    const decision = countingDecision(false);
    const gate = new SpecLoadedGate({ decide: decision.decide, invert: false });

    for (const title of ["first", "second", "third"]) gate.test(title);

    assert.equal(decision.calls, 1);
  });
});

type AttemptSpecOptions = {
  readonly plan?: LockAttemptPlan;
  readonly mochaOpts?: WebdriverIO.MochaOpts;
  readonly loadSpec?: () => void;
  readonly titles?: readonly string[];
};

/** WDIO's order: `beforeSession`, then mocha loads the spec, then filters its tests. */
async function attemptSpec({ plan, mochaOpts, loadSpec, titles = ["test"] }: AttemptSpecOptions) {
  const config: WebdriverIO.Config = { capabilities: [], mochaOpts };
  const caps = testCapabilities({
    platformName: "Android",
    "appium:optionalIntentArguments": "-e disable_broadcast 1",
    "custom:exclusiveLock": plan,
  });
  await lockSpecBeforeItLoads({ caps, specs: ["/specs/send.spec.ts"], cid: CID });
  gateSpecOnceLoaded(config, caps);
  loadSpec?.();
  const grep = config.mochaOpts?.grep;
  assert.ok(grep instanceof RegExp);
  const runs = titles.map(title => mochaRuns({ grep, invert: false, title }));
  return { runs, caps, config, report: takeLockAttemptReport(CID) };
}

describe("a worker's spec attempt", () => {
  const launcherWithoutKeys: LockAttemptPlan = { canRequeue: true, mayDefer: true, testRuns: 0 };

  beforeEach(() => {
    process.chdir(mkdtempSync(path.join(tmpdir(), "exclusive-lock-")));
    Reflect.deleteProperty(globalThis, SPEC_LOCK_STATE);
    process.env.DISABLE_TRANSACTION_BROADCAST = "0";
    Reflect.set(globalThis, "before", () => {});
    Reflect.set(globalThis, "after", () => {});
    mock.restoreAll();
    mock.method(console, "warn", () => {});
  });

  test("compiles the user's grep string as mocha does", async () => {
    const { runs } = await attemptSpec({
      mochaOpts: { grep: "/^send/i" },
      titles: ["SEND eth", "swap then send"],
    });

    assert.deepEqual(runs, [true, false]);
  });

  test("matches the user's fgrep literally, then clears it so mocha keeps the gate", async () => {
    const { runs, config } = await attemptSpec({
      mochaOpts: { fgrep: "ETH (USDT)" },
      titles: ["Send ETH (USDT)", "Send ETH USDT"],
    });

    assert.deepEqual(runs, [true, false]);
    assert.equal(config.mochaOpts?.fgrep, undefined);
  });

  test("lets the app broadcast when the run allows it and the spec declares no lock", async () => {
    const { runs, caps, report } = await attemptSpec({ plan: launcherWithoutKeys });

    assert.deepEqual(runs, [true]);
    assert.equal(caps["appium:optionalIntentArguments"], "-e disable_broadcast 0");
    assert.equal(report, undefined);
  });

  test("keeps the app from broadcasting, and locks nothing, when the spec opts out", async () => {
    const { runs, caps, report } = await attemptSpec({
      plan: launcherWithoutKeys,
      loadSpec: () => {
        disableAppBroadcast();
        declareBroadcastAccounts(Account.ETH_1);
      },
    });

    assert.deepEqual(runs, [true]);
    assert.equal(caps["appium:optionalIntentArguments"], "-e disable_broadcast 1");
    assert.equal(report, undefined);
  });

  test("stops before the app starts and reports the keys the spec declares", async () => {
    const { runs, report } = await attemptSpec({
      plan: launcherWithoutKeys,
      loadSpec: () => {
        declareBroadcastAccounts(Account.ETH_1);
        declareSharedResources({ lockKey: "pay-card" });
      },
      titles: ["first", "second"],
    });

    assert.deepEqual(runs, [false, false]);
    assert.deepEqual(report, {
      outcome: "discovered",
      keys: {
        appAccounts: [accountLockKey(Account.ETH_1)],
        cliAccounts: [],
        resources: ["pay-card"],
      },
    });
  });

  test("does not report keys for a spec the user's grep filters out", async () => {
    const { runs, report } = await attemptSpec({
      plan: launcherWithoutKeys,
      mochaOpts: { grep: "swap" },
      loadSpec: () => declareBroadcastAccounts(Account.ETH_1),
      titles: ["Send ETH"],
    });

    assert.deepEqual(runs, [false]);
    assert.equal(report, undefined);
  });

  test("runs and locks once the app has started when no launcher can queue it again", async () => {
    const { runs, caps, report } = await attemptSpec({
      plan: { canRequeue: false, mayDefer: false, testRuns: 0 },
      loadSpec: () => declareBroadcastAccounts(Account.ETH_1),
    });

    assert.deepEqual(runs, [true]);
    assert.equal(report, undefined);
    assert.equal(caps["appium:optionalIntentArguments"], "-e disable_broadcast 0");
    assert.ok(Number(caps["appium:newCommandTimeout"]) > 300);
  });
});
