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

  it("should not open the device step of a run cancelled before it", async () => {
    const harness = createHarness();
    harness.persist.mockImplementationOnce(async () => harness.runner.cancel());

    await harness.runner.start(harness.input);

    expect(harness.steps).toHaveLength(0);
    expect(harness.lastState()).toEqual({ status: "idle" });
  });
});
