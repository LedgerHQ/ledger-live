import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import {
  isDeviceDisconnectedError,
  type DeviceConnectionResult,
  type DeviceInitializerDefinition,
} from "@features/platform-device-intent";
import { Observable } from "rxjs";
import { FinalStateType, type EnsureAppReadyState } from "../device-action/EnsureAppReady/state";

export type RunEnsureAppReady<Input> = (params: {
  dmk: DeviceManagementKit;
  sessionId: string;
  input: Input;
}) => Observable<EnsureAppReadyState>;

export type ConnectAppDeviceInitializerDependencies<Input> = {
  /** Opens the app the input asks for and emits the states of the flow. */
  runEnsureAppReady: RunEnsureAppReady<Input>;
  /** Called with every state the job emits, e.g. to track failures. */
  onState?: (state: EnsureAppReadyState, connectionResult: DeviceConnectionResult) => void;
};

/**
 * The device initializer that opens the requested app with Connect App.
 *
 * Its job emits the Connect App states, and reports the extracted device
 * context once the app is ready. A disconnection error makes the job fail with
 * that error; every other failure is emitted as a state.
 */
export function createConnectAppDeviceInitializer<Input>({
  runEnsureAppReady,
  onState,
}: ConnectAppDeviceInitializerDependencies<Input>): DeviceInitializerDefinition<
  EnsureAppReadyState,
  Input
> {
  return {
    label: "Connect App",
    job: ({ deviceConnectionResult, input, onResult }) =>
      new Observable<EnsureAppReadyState>(subscriber => {
        const emit = (state: EnsureAppReadyState) => {
          onState?.(state, deviceConnectionResult);
          subscriber.next(state);
        };

        const subscription = runEnsureAppReady({
          dmk: deviceConnectionResult.dmk,
          sessionId: deviceConnectionResult.sessionId,
          input,
        }).subscribe({
          next: state => {
            if (state.type === FinalStateType.Error && isDeviceDisconnectedError(state.error)) {
              subscriber.error(state.error);
              return;
            }
            emit(state);
            if (state.type === FinalStateType.Success) {
              onResult(state.extractedContext);
            }
          },
          error: (error: unknown) => {
            if (isDeviceDisconnectedError(error)) {
              subscriber.error(error);
              return;
            }
            emit({ type: FinalStateType.Error, error });
            subscriber.complete();
          },
          complete: () => subscriber.complete(),
        });

        return () => subscription.unsubscribe();
      }),
  };
}
