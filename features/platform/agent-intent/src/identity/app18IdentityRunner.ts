import type { App18Identity } from "@domain/entity-agent-intent-identity";
import { App18IdentityCancelledError } from "../errors";
import { completeApp18Identity, type CompleteApp18IdentityInput } from "./completeApp18Identity";
import { ensureApp18Identity, type EnsureApp18IdentityDependencies } from "./ensureApp18Identity";
import type { App18DeviceStep, ResolveApp18IdentityOptions } from "./resolveApp18Identity";

type DeviceStepResult = CompleteApp18IdentityInput["result"];

export type App18IdentityStepState<Step> =
  | { readonly status: "idle" }
  | { readonly status: "resolving" }
  | { readonly status: "device-step"; readonly step: Step }
  | { readonly status: "completing" }
  | { readonly status: "ready"; readonly identity: App18Identity }
  | { readonly status: "failed"; readonly error: unknown };

/** How the app's device step reports back. */
export type App18DeviceStepOutcome = {
  /** The device added the credentials: call it with every result, also one delivered late. */
  readonly deliver: (result: DeviceStepResult) => void;
  readonly fail: (error: unknown) => void;
};

export type App18IdentityRunInput<Step> = {
  readonly dependencies: Omit<EnsureApp18IdentityDependencies, "runDeviceStep">;
  readonly options?: ResolveApp18IdentityOptions;
  /** Builds what the app mounts for the device step, such as a Device Intent. */
  readonly createDeviceStep: (deviceStep: App18DeviceStep, outcome: App18DeviceStepOutcome) => Step;
};

export type App18IdentityRunner<Step> = {
  /** Starts a run once the previous one has settled; settles when the run ends. */
  start(input: App18IdentityRunInput<Step>): Promise<void>;
  /**
   * Back to idle. A result the device step delivers afterwards is still stored, unless a newer run
   * already stored its identity or replaced these credentials.
   */
  cancel(): void;
  /**
   * Cancels this device step, as `cancel` does, while it is the one in progress: once it settled or
   * a newer run's step replaced it, a close of its sheet changes nothing.
   */
  cancelDeviceStep(step: Step): void;
};

/**
 * Runs the App-18 identity one run at a time and reports its state to the app. A new run or a
 * cancel ends the device step in progress, and a run never starts before the previous one stopped
 * writing to the store.
 */
export function createApp18IdentityRunner<Step>(
  onState: (state: App18IdentityStepState<Step>) => void,
): App18IdentityRunner<Step> {
  let currentRun = 0;
  // The newest run whose identity reached the store: a late result of it, or of an older run, must
  // not replace it.
  let committedRun = 0;
  let previousRun: Promise<void> = Promise.resolve();
  let stopDeviceStep: (() => void) | undefined;
  let stepInProgress: Step | undefined;

  function stop() {
    currentRun++;
    stopDeviceStep?.();
    stopDeviceStep = undefined;
    stepInProgress = undefined;
  }

  const commit = (runId: number) => {
    committedRun = Math.max(committedRun, runId);
  };

  async function run(
    { dependencies, options, createDeviceStep }: App18IdentityRunInput<Step>,
    runId: number,
  ): Promise<void> {
    const isCurrent = () => runId === currentRun;
    const update = (state: App18IdentityStepState<Step>) => {
      if (isCurrent()) onState(state);
    };
    if (!isCurrent()) return;
    update({ status: "resolving" });

    // The device added the member after the run stopped: store it so it is not lost.
    const storeLateResult = (deviceStep: App18DeviceStep, result: DeviceStepResult) => {
      previousRun = previousRun
        .then(async () => {
          if (committedRun >= runId) return;
          await completeApp18Identity(dependencies, { deviceStep, result });
          commit(runId);
        })
        .then(
          () => undefined,
          () => undefined,
        );
    };

    const runDeviceStep = (deviceStep: App18DeviceStep) =>
      new Promise<DeviceStepResult>((resolve, reject) => {
        if (!isCurrent()) {
          reject(new App18IdentityCancelledError());
          return;
        }
        // A result after the step settled (a retry delivering twice, or after a failure) is late.
        let settled = false;
        const settle = () => {
          settled = true;
          stopDeviceStep = undefined;
          stepInProgress = undefined;
        };
        stopDeviceStep = () => {
          settle();
          reject(new App18IdentityCancelledError());
        };
        const step = createDeviceStep(deviceStep, {
          deliver: result => {
            if (isCurrent() && !settled) {
              settle();
              update({ status: "completing" });
              resolve(result);
              return;
            }
            storeLateResult(deviceStep, result);
          },
          fail: error => {
            if (settled) return;
            settle();
            reject(error);
          },
        });
        if (!settled) stepInProgress = step;
        update({ status: "device-step", step });
      });

    try {
      const identity = await ensureApp18Identity({ ...dependencies, runDeviceStep }, options);
      commit(runId);
      update({ status: "ready", identity });
    } catch (error) {
      update({ status: "failed", error });
    }
  }

  function cancel() {
    stop();
    onState({ status: "idle" });
  }

  return {
    start(input) {
      stop();
      const runId = currentRun;
      const started = previousRun.then(() => run(input, runId));
      previousRun = started;
      return started;
    },
    cancel,
    cancelDeviceStep(step) {
      if (stopDeviceStep !== undefined && step === stepInProgress) cancel();
    },
  };
}

/**
 * The result order of the App-18 device step: it passes every result on, also between the
 * executor's retries, since the runner keeps the newest identity that reached the store.
 */
export const app18ResultOrder = {
  take: () => 0,
  isStale: () => false,
  markDelivered: () => undefined,
};

export type SharedApp18IdentityRunner<Step> = App18IdentityRunner<Step> & {
  getState(): App18IdentityStepState<Step>;
  /** Called with every state; returns the unsubscribe, and the last one cancels the run. */
  subscribe(listener: (state: App18IdentityStepState<Step>) => void): () => void;
  /** Called with every state, like `subscribe`, but its unsubscribe never cancels the run. */
  watch(listener: (state: App18IdentityStepState<Step>) => void): () => void;
};

const sharedRunners = new WeakMap<object, SharedApp18IdentityRunner<never>>();

/**
 * The runner of one app store, shared by every mount of the identity step: a remount cannot start
 * a second queue whose late result would land after the newer run stored its identity.
 */
export function sharedApp18IdentityRunner<Step>(owner: object): SharedApp18IdentityRunner<Step> {
  const existing = sharedRunners.get(owner);
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  if (existing !== undefined) return existing as unknown as SharedApp18IdentityRunner<Step>;
  let current: App18IdentityStepState<Step> = { status: "idle" };
  const listeners = new Set<(state: App18IdentityStepState<Step>) => void>();
  let holders = 0;
  const runner = createApp18IdentityRunner<Step>(state => {
    current = state;
    listeners.forEach(listener => listener(state));
  });
  const shared: SharedApp18IdentityRunner<Step> = {
    ...runner,
    getState: () => current,
    subscribe(listener) {
      const unwatch = shared.watch(listener);
      holders++;
      let subscribed = true;
      return () => {
        if (!subscribed) return;
        subscribed = false;
        unwatch();
        holders--;
        // The last screen that mounts the step is gone: the run settles, a later result is stored.
        if (holders === 0) runner.cancel();
      };
    },
    watch(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  sharedRunners.set(owner, shared as unknown as SharedApp18IdentityRunner<never>);
  return shared;
}
