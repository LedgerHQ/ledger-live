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
  /** Back to idle. A result the device step delivers afterwards is still stored. */
  cancel(): void;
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
  let previousRun: Promise<void> = Promise.resolve();
  let cancelDeviceStep: (() => void) | undefined;

  function stop() {
    currentRun++;
    cancelDeviceStep?.();
    cancelDeviceStep = undefined;
  }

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

    const runDeviceStep = (deviceStep: App18DeviceStep) =>
      new Promise<DeviceStepResult>((resolve, reject) => {
        if (!isCurrent()) {
          reject(new App18IdentityCancelledError());
          return;
        }
        cancelDeviceStep = () => reject(new App18IdentityCancelledError());
        const step = createDeviceStep(deviceStep, {
          deliver: result => {
            if (isCurrent()) {
              cancelDeviceStep = undefined;
              update({ status: "completing" });
              resolve(result);
              return;
            }
            // The device added the member after the run stopped: store it so it is not lost.
            previousRun = previousRun.then(() =>
              completeApp18Identity(dependencies, { deviceStep, result }).then(
                () => undefined,
                () => undefined,
              ),
            );
          },
          fail: reject,
        });
        update({ status: "device-step", step });
      });

    try {
      const identity = await ensureApp18Identity({ ...dependencies, runDeviceStep }, options);
      update({ status: "ready", identity });
    } catch (error) {
      update({ status: "failed", error });
    }
  }

  return {
    start(input) {
      stop();
      const runId = currentRun;
      const started = previousRun.then(() => run(input, runId));
      previousRun = started;
      return started;
    },
    cancel() {
      stop();
      onState({ status: "idle" });
    },
  };
}
