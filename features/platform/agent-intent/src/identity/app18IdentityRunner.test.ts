import type { App18Identity } from "@domain/entity-agent-intent-identity";
import type { Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";
import {
  buildCredentials,
  buildMember,
  buildStream,
  createDependencies,
  GENERATED_PUBKEY,
} from "../__tests__/identityTestKit";
import {
  createApp18IdentityRunner,
  sharedApp18IdentityRunner,
  type App18DeviceStepOutcome,
  type App18IdentityStepState,
} from "./app18IdentityRunner";
import type { App18DeviceStep } from "./resolveApp18Identity";

const TRUSTCHAIN: Trustchain = {
  rootId: "root",
  applicationPath: "m/0'/18'/0'",
  walletSyncEncryptionKey: "key",
};

type Step = { readonly deviceStep: App18DeviceStep; readonly outcome: App18DeviceStepOutcome };

function createHarness() {
  const harness = createDependencies();
  // Like the store: what was saved loads back.
  harness.store.savePending.mockImplementation(async memberCredentials => {
    harness.store.load.mockResolvedValue({ status: "pending", memberCredentials });
  });
  harness.store.saveComplete.mockImplementation(async identity => {
    harness.store.load.mockResolvedValue({ status: "unverified", identity });
  });
  harness.trustchain.getApplicationStream.mockImplementation(async (_trustchain, credentials) =>
    buildStream([buildMember({ id: credentials.pubkey })]),
  );
  const persist = jest.fn<Promise<void>, []>().mockResolvedValue(undefined);
  const states: App18IdentityStepState<Step>[] = [];
  const runner = createApp18IdentityRunner<Step>(state => states.push(state));
  const steps: Step[] = [];
  const input = {
    dependencies: { ...harness.dependencies, persist },
    createDeviceStep: (deviceStep: App18DeviceStep, outcome: App18DeviceStepOutcome) => {
      const step = { deviceStep, outcome };
      steps.push(step);
      return step;
    },
  };
  const lastState = () => states.at(-1);
  async function untilDeviceStep(count = 1) {
    while (steps.length < count) await new Promise(resolve => setImmediate(resolve));
    return steps[count - 1];
  }
  return { ...harness, persist, states, runner, steps, input, lastState, untilDeviceStep };
}

const generated = buildCredentials({ pubkey: GENERATED_PUBKEY });
const identity: App18Identity = { memberCredentials: generated, trustchain: TRUSTCHAIN };

async function storeWritesDone() {
  for (let i = 0; i < 10; i++) await new Promise(resolve => setImmediate(resolve));
}

describe("createApp18IdentityRunner", () => {
  it("should go through the device step to a stored identity", async () => {
    const harness = createHarness();

    const started = harness.runner.start(harness.input);
    const step = await harness.untilDeviceStep();
    step.outcome.deliver({ trustchain: TRUSTCHAIN });
    await started;

    expect(harness.states.map(state => state.status)).toEqual([
      "resolving",
      "device-step",
      "completing",
      "ready",
    ]);
    expect(harness.lastState()).toEqual({ status: "ready", identity });
    expect(harness.store.saveComplete).toHaveBeenCalledWith(identity);
  });

  it("should fail with the device step's error and keep the pending credentials", async () => {
    const harness = createHarness();
    const error = new Error("refused");

    const started = harness.runner.start(harness.input);
    (await harness.untilDeviceStep()).outcome.fail(error);
    await started;

    expect(harness.lastState()).toEqual({ status: "failed", error });
    expect(harness.store.clear).not.toHaveBeenCalled();
  });

  it("should store a result delivered after a cancel, without reporting it", async () => {
    const harness = createHarness();

    const started = harness.runner.start(harness.input);
    const step = await harness.untilDeviceStep();
    harness.runner.cancel();
    await started;
    step.outcome.deliver({ trustchain: TRUSTCHAIN });
    await harness.runner.start(harness.input);

    expect(harness.store.saveComplete).toHaveBeenCalledWith(identity);
    expect(harness.steps).toHaveLength(1);
    expect(harness.lastState()).toEqual({ status: "ready", identity });
  });

  it("should end the device step in progress when a new run starts", async () => {
    const harness = createHarness();

    const first = harness.runner.start(harness.input);
    await harness.untilDeviceStep();
    const second = harness.runner.start(harness.input);
    await first;
    const step = await harness.untilDeviceStep(2);

    expect(step.deviceStep.memberCredentials).toEqual(generated);
    expect(harness.store.savePending).toHaveBeenCalledTimes(1);
    expect(harness.states.some(state => state.status === "failed")).toBe(false);

    step.outcome.deliver({ trustchain: TRUSTCHAIN });
    await second;
    expect(harness.lastState()).toEqual({ status: "ready", identity });
  });

  it("should start a new run only once the cancelled one stopped storing", async () => {
    const harness = createHarness();
    const restore: { finish?: () => void } = {};
    harness.trustchain.restoreTrustchain.mockImplementationOnce(
      restored =>
        new Promise(resolve => {
          restore.finish = () => resolve(restored);
        }),
    );

    const started = harness.runner.start(harness.input);
    (await harness.untilDeviceStep()).outcome.deliver({ trustchain: TRUSTCHAIN });
    harness.runner.cancel();
    const next = harness.runner.start(harness.input);
    while (harness.trustchain.restoreTrustchain.mock.calls.length === 0) {
      await new Promise(resolve => setImmediate(resolve));
    }
    restore.finish?.();
    await started;
    await next;

    expect(harness.steps).toHaveLength(1);
    expect(harness.lastState()).toEqual({ status: "ready", identity });
  });

  it("should store a result delivered after a failure, without leaving the failure", async () => {
    const harness = createHarness();
    const error = new Error("disconnected");

    const started = harness.runner.start(harness.input);
    const step = await harness.untilDeviceStep();
    step.outcome.fail(error);
    await started;
    step.outcome.deliver({ trustchain: TRUSTCHAIN });
    await storeWritesDone();

    expect(harness.lastState()).toEqual({ status: "failed", error });
    expect(harness.store.saveComplete).toHaveBeenCalledWith(identity);
  });

  it("should stay ready, and keep the stored identity, when a retry delivers a second result", async () => {
    const harness = createHarness();

    const started = harness.runner.start(harness.input);
    const step = await harness.untilDeviceStep();
    step.outcome.deliver({ trustchain: TRUSTCHAIN });
    await started;
    step.outcome.deliver({ trustchain: { ...TRUSTCHAIN, rootId: "other-root" } });
    await storeWritesDone();

    expect(harness.lastState()).toEqual({ status: "ready", identity });
    expect(harness.store.saveComplete).toHaveBeenCalledTimes(1);
    expect(harness.states.filter(state => state.status === "completing")).toHaveLength(1);
  });

  it("should not let a cancelled run's late result replace the identity a newer run stored", async () => {
    const harness = createHarness();
    const otherSeed = { ...TRUSTCHAIN, rootId: "other-root" };

    const first = harness.runner.start(harness.input);
    const late = await harness.untilDeviceStep();
    const second = harness.runner.start(harness.input);
    await first;
    const current = await harness.untilDeviceStep(2);
    late.outcome.deliver({ trustchain: otherSeed });
    current.outcome.deliver({ trustchain: TRUSTCHAIN });
    await second;
    await storeWritesDone();

    expect(harness.store.saveComplete).toHaveBeenCalledTimes(1);
    expect(harness.store.saveComplete).toHaveBeenCalledWith(identity);
    expect(harness.lastState()).toEqual({ status: "ready", identity });
  });

  it("should store a cancelled run's late result when the newer run fails", async () => {
    const harness = createHarness();

    const first = harness.runner.start(harness.input);
    const late = await harness.untilDeviceStep();
    const second = harness.runner.start(harness.input);
    await first;
    const current = await harness.untilDeviceStep(2);
    late.outcome.deliver({ trustchain: TRUSTCHAIN });
    current.outcome.fail(new Error("refused"));
    await second;
    await storeWritesDone();

    expect(harness.store.saveComplete).toHaveBeenCalledWith(identity);
  });

  it.each([
    ["delivered", (step: Step) => step.outcome.deliver({ trustchain: TRUSTCHAIN }), "ready"],
    ["failed", (step: Step) => step.outcome.fail(new Error("refused")), "failed"],
  ])(
    "should keep the result when the device step is cancelled after it %s",
    async (_label, settle, status) => {
      const harness = createHarness();

      const started = harness.runner.start(harness.input);
      const step = await harness.untilDeviceStep();
      settle(step);
      await started;
      harness.runner.cancelDeviceStep(step);

      expect(harness.lastState()?.status).toBe(status);
    },
  );

  it("should cancel a device step still in progress", async () => {
    const harness = createHarness();

    const started = harness.runner.start(harness.input);
    harness.runner.cancelDeviceStep(await harness.untilDeviceStep());
    await started;

    expect(harness.lastState()).toEqual({ status: "idle" });
  });

  it("should not cancel a newer run's device step when the replaced step's sheet closes", async () => {
    const harness = createHarness();
    const first = harness.runner.start(harness.input);
    const replaced = await harness.untilDeviceStep();
    const second = harness.runner.start(harness.input);
    const current = await harness.untilDeviceStep(2);

    harness.runner.cancelDeviceStep(replaced);

    expect(harness.lastState()).toEqual({ status: "device-step", step: current });
    current.outcome.deliver({ trustchain: TRUSTCHAIN });
    await Promise.all([first, second]);
    expect(harness.lastState()?.status).toBe("ready");
  });

  it("should not open the device step of a run cancelled before it", async () => {
    const harness = createHarness();
    harness.persist.mockImplementationOnce(async () => harness.runner.cancel());

    await harness.runner.start(harness.input);

    expect(harness.steps).toHaveLength(0);
    expect(harness.lastState()).toEqual({ status: "idle" });
  });
});

describe("sharedApp18IdentityRunner", () => {
  it("should give every user of one owner the same runner, and another owner its own", () => {
    const owner = {};

    expect(sharedApp18IdentityRunner(owner)).toBe(sharedApp18IdentityRunner(owner));
    expect(sharedApp18IdentityRunner(owner)).not.toBe(sharedApp18IdentityRunner({}));
  });

  it("should report each state to every subscriber, and none after unsubscribing", async () => {
    const harness = createHarness();
    const runner = sharedApp18IdentityRunner<Step>({});
    const first: string[] = [];
    const second: string[] = [];
    runner.subscribe(state => first.push(state.status));
    const unsubscribe = runner.subscribe(state => second.push(state.status));

    unsubscribe();
    const started = runner.start(harness.input);
    while (harness.steps.length === 0) await new Promise(resolve => setImmediate(resolve));
    harness.steps[0].outcome.deliver({ trustchain: TRUSTCHAIN });
    await started;

    expect(first).toEqual(["resolving", "device-step", "completing", "ready"]);
    expect(second).toEqual([]);
    expect(runner.getState()).toEqual({ status: "ready", identity });
  });

  it("should cancel the run only when its last subscriber leaves", async () => {
    const harness = createHarness();
    const runner = sharedApp18IdentityRunner<Step>({});
    const leaveFirst = runner.subscribe(() => undefined);
    const leaveSecond = runner.subscribe(() => undefined);
    const started = runner.start(harness.input);
    while (harness.steps.length === 0) await new Promise(resolve => setImmediate(resolve));

    leaveFirst();
    expect(runner.getState().status).toBe("device-step");
    leaveSecond();
    await started;

    expect(runner.getState()).toEqual({ status: "idle" });
  });

  it("should cancel the run when the last screen leaves, while the step host still watches", async () => {
    const harness = createHarness();
    const runner = sharedApp18IdentityRunner<Step>({});
    const hostStates: string[] = [];
    runner.watch(state => hostStates.push(state.status));
    const leaveScreen = runner.subscribe(() => undefined);
    const started = runner.start(harness.input);
    while (harness.steps.length === 0) await new Promise(resolve => setImmediate(resolve));

    leaveScreen();
    await started;

    expect(runner.getState()).toEqual({ status: "idle" });
    expect(hostStates.at(-1)).toBe("idle");
  });

  it("should keep the run when only a watcher leaves", async () => {
    const harness = createHarness();
    const runner = sharedApp18IdentityRunner<Step>({});
    const unwatch = runner.watch(() => undefined);
    runner.subscribe(() => undefined);
    void runner.start(harness.input);
    while (harness.steps.length === 0) await new Promise(resolve => setImmediate(resolve));

    unwatch();

    expect(runner.getState().status).toBe("device-step");
  });

  it("should count an unsubscribe called twice once", async () => {
    const harness = createHarness();
    const runner = sharedApp18IdentityRunner<Step>({});
    const leaveFirst = runner.subscribe(() => undefined);
    runner.subscribe(() => undefined);
    void runner.start(harness.input);
    while (harness.steps.length === 0) await new Promise(resolve => setImmediate(resolve));

    leaveFirst();
    leaveFirst();

    expect(runner.getState().status).toBe("device-step");
  });

  it("should not let a remount's earlier run replace the identity the later mount stored", async () => {
    const harness = createHarness();
    const owner = {};
    const otherSeed = { ...TRUSTCHAIN, rootId: "other-root" };

    const earlier = sharedApp18IdentityRunner<Step>(owner).start(harness.input);
    while (harness.steps.length < 1) await new Promise(resolve => setImmediate(resolve));
    sharedApp18IdentityRunner<Step>(owner).cancel();
    await earlier;
    const later = sharedApp18IdentityRunner<Step>(owner).start(harness.input);
    while (harness.steps.length < 2) await new Promise(resolve => setImmediate(resolve));
    harness.steps[0].outcome.deliver({ trustchain: otherSeed });
    harness.steps[1].outcome.deliver({ trustchain: TRUSTCHAIN });
    await later;
    await storeWritesDone();

    expect(harness.store.saveComplete).toHaveBeenCalledTimes(1);
    expect(harness.store.saveComplete).toHaveBeenCalledWith(identity);
  });
});
